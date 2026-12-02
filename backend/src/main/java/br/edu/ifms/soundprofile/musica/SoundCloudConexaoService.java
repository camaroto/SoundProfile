package br.edu.ifms.soundprofile.musica;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import tools.jackson.databind.JsonNode;

@Service
public class SoundCloudConexaoService {
    private final JdbcClient jdbc;
    private final RestClient http = RestClient.create();
    private final TokenPlataformaCrypto crypto;
    private final String clientId, clientSecret, callbackUri, frontendUrl;
    private final SecureRandom random = new SecureRandom();

    public SoundCloudConexaoService(JdbcClient jdbc, TokenPlataformaCrypto crypto,
            @Value("${soundcloud.client-id:}") String clientId,
            @Value("${soundcloud.client-secret:}") String clientSecret,
            @Value("${soundcloud.callback-uri:}") String callbackUri,
            @Value("${soundcloud.frontend-url:https://soundprofile-nine.vercel.app}") String frontendUrl) {
        this.jdbc = jdbc; this.crypto = crypto; this.clientId = clientId;
        this.clientSecret = clientSecret; this.callbackUri = callbackUri; this.frontendUrl = frontendUrl;
    }

    public String iniciar(long idUsuario) {
        validarConfiguracao();
        byte[] bytes = new byte[48];
        random.nextBytes(bytes);
        String verifier = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String challenge;
        try {
            challenge = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII)));
        } catch (Exception e) { throw new IllegalStateException("Não foi possível preparar o OAuth PKCE.", e); }
        byte[] stateBytes = new byte[32];
        random.nextBytes(stateBytes);
        String state = java.util.HexFormat.of().formatHex(stateBytes);

        jdbc.sql("DELETE FROM oauthmusicalestado WHERE criadaem < now() - interval '15 minutes'").update();
        jdbc.sql("""
                INSERT INTO oauthmusicalestado (estado, idusuario, plataforma, code_verifier)
                VALUES (:estado, :usuario, 'soundcloud', :verifier)
                """).param("estado", state).param("usuario", idUsuario).param("verifier", verifier).update();

        return UriComponentsBuilder.fromUriString("https://secure.soundcloud.com/authorize")
                .queryParam("client_id", clientId).queryParam("response_type", "code")
                .queryParam("redirect_uri", callbackUri).queryParam("state", state)
                .queryParam("code_challenge", challenge).queryParam("code_challenge_method", "S256")
                .build().encode().toUriString();
    }

    public String callback(String code, String state) {
        if (code == null || code.isBlank() || code.length() > 2000
                || state == null || !state.matches("[a-f0-9]{64}")) return resultado("soundcloud_erro");
        record Estado(long usuario, String verifier) {}
        Estado estado = jdbc.sql("""
                DELETE FROM oauthmusicalestado
                 WHERE estado = :estado AND plataforma = 'soundcloud'
                   AND criadaem > now() - interval '15 minutes'
                RETURNING idusuario, code_verifier
                """).param("estado", state)
                .query((rs, n) -> new Estado(rs.getLong("idusuario"), rs.getString("code_verifier")))
                .optional().orElse(null);
        if (estado == null) return resultado("soundcloud_estado_invalido");

        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code"); form.add("code", code);
        form.add("client_id", clientId); form.add("client_secret", clientSecret);
        form.add("redirect_uri", callbackUri); form.add("code_verifier", estado.verifier());
        JsonNode token = http.post().uri("https://secure.soundcloud.com/oauth/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(JsonNode.class);
        if (token == null || token.path("access_token").asText("").isBlank()) return resultado("soundcloud_erro");

        String access = token.path("access_token").asText();
        String refresh = token.path("refresh_token").asText("");
        long expires = token.path("expires_in").asLong(3600);
        JsonNode perfil = me(access);
        if (perfil == null || perfil.has("errors")) return resultado("soundcloud_erro");

        jdbc.sql("""
                INSERT INTO conexaoplataforma
                    (idusuario, plataforma, accesstoken, refreshtoken, expiraem,
                     idusuarioexterno, nomeusuarioexterno, conectadaem, atualizadaem)
                VALUES (:usuario, 'soundcloud', :access, :refresh, :expira, :externo, :nome, now(), now())
                ON CONFLICT (idusuario, plataforma) DO UPDATE SET
                    accesstoken = EXCLUDED.accesstoken, refreshtoken = EXCLUDED.refreshtoken,
                    expiraem = EXCLUDED.expiraem, idusuarioexterno = EXCLUDED.idusuarioexterno,
                    nomeusuarioexterno = EXCLUDED.nomeusuarioexterno, atualizadaem = now(),
                    erro_sincronizacao = NULL
                """)
                .param("usuario", estado.usuario()).param("access", crypto.criptografar(access))
                .param("refresh", refresh.isBlank() ? null : crypto.criptografar(refresh))
                .param("expira", Instant.now().plusSeconds(Math.max(60, expires - 60)))
                .param("externo", perfil.path("urn").asText(perfil.path("id").asText("")))
                .param("nome", perfil.path("username").asText("SoundCloud")).update();
        return resultado("soundcloud_conectado");
    }

    public Map<String, Object> status(long idUsuario) {
        return jdbc.sql("""
                SELECT nomeusuarioexterno, conectadaem FROM conexaoplataforma
                 WHERE idusuario = :usuario AND plataforma = 'soundcloud'
                """).param("usuario", idUsuario)
                .query((rs, n) -> Map.<String, Object>of("conectado", true,
                        "nome", rs.getString("nomeusuarioexterno") == null ? "" : rs.getString("nomeusuarioexterno"),
                        "conectadoEm", rs.getTimestamp("conectadaem").toInstant().toString()))
                .optional().orElse(Map.of("conectado", false));
    }

    /** A API devolve até 25 faixas distintas, sem timestamp individual de reprodução. */
    public Map<String, Object> sincronizar(long idUsuario) {
        String access = accessToken(idUsuario);
        JsonNode resposta = http.get().uri("https://api.soundcloud.com/me/recently-played/tracks")
                .header("Authorization", "OAuth " + access).retrieve().body(JsonNode.class);
        int quantidade = resposta != null && resposta.path("collection").isArray()
                ? resposta.path("collection").size() : resposta != null && resposta.isArray() ? resposta.size() : 0;
        jdbc.sql("""
                UPDATE conexaoplataforma SET ultima_sincronizacao = now(),
                    status_sincronizacao = 'parcial',
                    erro_sincronizacao = 'API retorna até 25 faixas distintas sem data individual de reprodução; não contabilizadas.',
                    atualizadaem = now()
                WHERE idusuario = :usuario AND plataforma = 'soundcloud'
                """).param("usuario", idUsuario).update();
        return Map.of("faixasRecentesEncontradas", quantidade, "reproducoesContabilizadas", 0,
                "observacao", "O endpoint do SoundCloud omite repetições e não informa o horário de cada reprodução. Para não inventar estatísticas, essas faixas não entram nos totais.");
    }

    public void desconectar(long idUsuario) {
        jdbc.sql("DELETE FROM conexaoplataforma WHERE idusuario = :usuario AND plataforma = 'soundcloud'")
                .param("usuario", idUsuario).update();
    }

    private String accessToken(long idUsuario) {
        record C(String access, String refresh, Instant expira) {}
        C c = jdbc.sql("""
                SELECT accesstoken, refreshtoken, expiraem FROM conexaoplataforma
                 WHERE idusuario = :usuario AND plataforma = 'soundcloud'
                """).param("usuario", idUsuario)
                .query((rs, n) -> new C(crypto.descriptografar(rs.getString("accesstoken")),
                        rs.getString("refreshtoken") == null ? null : crypto.descriptografar(rs.getString("refreshtoken")),
                        rs.getTimestamp("expiraem").toInstant()))
                .optional().orElseThrow(() -> new IllegalStateException("Conecte sua conta SoundCloud primeiro."));
        if (Instant.now().isBefore(c.expira())) return c.access();
        if (c.refresh() == null) throw new IllegalStateException("Reconecte sua conta SoundCloud.");
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "refresh_token"); form.add("client_id", clientId);
        form.add("client_secret", clientSecret); form.add("refresh_token", c.refresh());
        JsonNode token = http.post().uri("https://secure.soundcloud.com/oauth/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(JsonNode.class);
        if (token == null || token.path("access_token").asText("").isBlank())
            throw new IllegalStateException("Não foi possível renovar o SoundCloud. Reconecte sua conta.");
        String access = token.path("access_token").asText();
        String refresh = token.path("refresh_token").asText("");
        jdbc.sql("""
                UPDATE conexaoplataforma SET accesstoken = :access, refreshtoken = :refresh,
                    expiraem = :expira, atualizadaem = now()
                WHERE idusuario = :usuario AND plataforma = 'soundcloud'
                """).param("access", crypto.criptografar(access))
                .param("refresh", refresh.isBlank() ? c.refresh() : crypto.criptografar(refresh))
                .param("expira", Instant.now().plusSeconds(Math.max(60, token.path("expires_in").asLong(3600) - 60)))
                .param("usuario", idUsuario).update();
        return access;
    }

    private JsonNode me(String access) {
        return http.get().uri("https://api.soundcloud.com/me")
                .header("Authorization", "OAuth " + access).retrieve().body(JsonNode.class);
    }

    private void validarConfiguracao() {
        if (clientId.isBlank() || clientSecret.isBlank() || callbackUri.isBlank())
            throw new IllegalStateException("Configure SOUNDCLOUD_CLIENT_ID, SOUNDCLOUD_CLIENT_SECRET e SOUNDCLOUD_CALLBACK_URI.");
    }

    private String resultado(String valor) {
        return frontendUrl.replaceAll("/+$", "") + "/perfil/editar?soundcloud=" + valor;
    }
}
