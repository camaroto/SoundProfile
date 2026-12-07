package br.edu.ifms.soundprofile.musica;

import java.net.URI;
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
public class DeezerConexaoService {
    private final JdbcClient jdbc;
    private final RestClient http = RestClient.create();
    private final TokenPlataformaCrypto crypto;
    private final String appId;
    private final String appSecret;
    private final String callbackUri;
    private final String frontendUrl;
    private final SecureRandom random = new SecureRandom();

    public DeezerConexaoService(JdbcClient jdbc, TokenPlataformaCrypto crypto,
            @Value("${deezer.app-id:}") String appId,
            @Value("${deezer.app-secret:}") String appSecret,
            @Value("${deezer.callback-uri:}") String callbackUri,
            @Value("${deezer.frontend-url:https://soundprofile-nine.vercel.app}") String frontendUrl) {
        this.jdbc = jdbc;
        this.crypto = crypto;
        this.appId = appId;
        this.appSecret = appSecret;
        this.callbackUri = callbackUri;
        this.frontendUrl = frontendUrl;
    }

    public String iniciar(long idUsuario) {
        validarConfiguracao();
        String estado = novoEstado();
        jdbc.sql("DELETE FROM oauthmusicalestado WHERE criadaem < now() - interval '15 minutes'").update();
        jdbc.sql("""
                INSERT INTO oauthmusicalestado (estado, idusuario, plataforma)
                VALUES (:estado, :usuario, 'deezer')
                """).param("estado", estado).param("usuario", idUsuario).update();
        return UriComponentsBuilder.fromUriString("https://connect.deezer.com/oauth/auth.php")
                .queryParam("app_id", appId).queryParam("redirect_uri", callbackUri)
                .queryParam("perms", "basic_access,listening_history,offline_access")
                .queryParam("response_type", "code").queryParam("state", estado)
                .build().encode().toUriString();
    }

    public String callback(String code, String state) {
        if (code == null || code.isBlank() || code.length() > 2000
                || state == null || !state.matches("[a-f0-9]{64}")) return resultado("deezer_erro");
        Long idUsuario = jdbc.sql("""
                DELETE FROM oauthmusicalestado
                 WHERE estado = :estado AND plataforma = 'deezer'
                   AND criadaem > now() - interval '15 minutes'
                RETURNING idusuario
                """).param("estado", state).query(Long.class).optional().orElse(null);
        if (idUsuario == null) return resultado("deezer_estado_invalido");

        String url = UriComponentsBuilder.fromUriString("https://connect.deezer.com/oauth/access_token.php")
                .queryParam("app_id", appId).queryParam("secret", appSecret)
                .queryParam("code", code).queryParam("output", "json").build().encode().toUriString();
        JsonNode token = http.get().uri(URI.create(url)).retrieve().body(JsonNode.class);
        if (token == null || token.has("error") || token.path("access_token").asText("").isBlank())
            return resultado("deezer_erro");

        String access = token.path("access_token").asText();
        long expires = token.path("expires").asLong(0);
        JsonNode perfil = get("/user/me", access);
        if (perfil == null || perfil.has("error")) return resultado("deezer_erro");

        jdbc.sql("""
                INSERT INTO conexaoplataforma
                    (idusuario, plataforma, accesstoken, expiraem,
                     idusuarioexterno, nomeusuarioexterno, conectadaem, atualizadaem)
                VALUES (:usuario, 'deezer', :access, :expira, :externo, :nome, now(), now())
                ON CONFLICT (idusuario, plataforma) DO UPDATE SET
                    accesstoken = EXCLUDED.accesstoken,
                    expiraem = EXCLUDED.expiraem,
                    idusuarioexterno = EXCLUDED.idusuarioexterno,
                    nomeusuarioexterno = EXCLUDED.nomeusuarioexterno,
                    atualizadaem = now(), erro_sincronizacao = NULL
                """)
                .param("usuario", idUsuario).param("access", crypto.criptografar(access))
                .param("expira", expires > 0 ? Instant.now().plusSeconds(expires) : null)
                .param("externo", perfil.path("id").asText(""))
                .param("nome", perfil.path("name").asText("Deezer"))
                .update();
        return resultado("deezer_conectado");
    }

    public Map<String, Object> status(long idUsuario) {
        return jdbc.sql("""
                SELECT nomeusuarioexterno, conectadaem
                  FROM conexaoplataforma WHERE idusuario = :usuario AND plataforma = 'deezer'
                """).param("usuario", idUsuario)
                .query((rs, n) -> Map.<String, Object>of("conectado", true,
                        "nome", rs.getString("nomeusuarioexterno") == null ? "" : rs.getString("nomeusuarioexterno"),
                        "conectadoEm", rs.getTimestamp("conectadaem").toInstant().toString()))
                .optional().orElse(Map.of("conectado", false));
    }

    public Map<String, Object> sincronizar(long idUsuario) {
        String access = token(idUsuario);
        JsonNode historico = get("/user/me/history?limit=50&index=0", access);
        if (historico == null || historico.has("error")) {
            String mensagem = historico == null ? "Resposta vazia do Deezer."
                    : historico.path("error").path("message").asText("Permissão listening_history não concedida.");
            jdbc.sql("""
                    UPDATE conexaoplataforma SET status_sincronizacao = 'falhou',
                        erro_sincronizacao = :erro, atualizadaem = now()
                    WHERE idusuario = :usuario AND plataforma = 'deezer'
                    """).param("erro", mensagem).param("usuario", idUsuario).update();
            throw new IllegalStateException(mensagem);
        }

        JsonNode itens = historico.path("data");
        int novas = 0;
        if (itens.isArray()) for (JsonNode faixa : itens) {
            String id = faixa.path("id").asText("");
            long timestamp = faixa.path("timestamp").asLong(0);
            String nome = faixa.path("title").asText("");
            if (id.isBlank() || nome.isBlank() || timestamp <= 0) continue;
            String artista = faixa.path("artist").path("name").asText("");
            String album = faixa.path("album").path("title").asText("");
            String capa = faixa.path("album").path("cover_medium").asText("");
            String link = faixa.path("link").asText("https://www.deezer.com/track/" + id);
            int inserida = jdbc.sql("""
                    INSERT INTO reproducaomusical
                        (idusuario, plataforma, chave_evento, idfaixaexterna, nomefaixa,
                         nomeartista, nomealbum, imagemcapa, urlfaixa, datareproducao,
                         duracao_ms, ouvido_ms, precisao_duracao, origem_registro)
                    VALUES (:usuario, 'deezer', :chave, :idfaixa, :nome, :artista,
                            :album, :capa, :url, :data, :duracao, NULL, 'desconhecida', 'api')
                    ON CONFLICT (idusuario, plataforma, chave_evento) DO NOTHING
                    """)
                    .param("usuario", idUsuario).param("chave", id + ":" + timestamp)
                    .param("idfaixa", id).param("nome", nome)
                    .param("artista", artista.isBlank() ? null : artista)
                    .param("album", album.isBlank() ? null : album)
                    .param("capa", capa.isBlank() ? null : capa).param("url", link)
                    .param("data", Instant.ofEpochSecond(timestamp))
                    .param("duracao", faixa.path("duration").asLong(0) > 0
                            ? faixa.path("duration").asLong() * 1000 : null)
                    .update();
            novas += inserida;
        }

        jdbc.sql("""
                UPDATE conexaoplataforma SET ultima_sincronizacao = now(),
                    status_sincronizacao = 'concluida', erro_sincronizacao = NULL, atualizadaem = now()
                WHERE idusuario = :usuario AND plataforma = 'deezer'
                """).param("usuario", idUsuario).update();
        return Map.of("recebidas", itens.isArray() ? itens.size() : 0, "novas", novas,
                "observacao", "O Deezer fornece o horário da reprodução, mas não a duração efetivamente ouvida.");
    }

    public void desconectar(long idUsuario) {
        jdbc.sql("DELETE FROM conexaoplataforma WHERE idusuario = :usuario AND plataforma = 'deezer'")
                .param("usuario", idUsuario).update();
    }

    private String token(long idUsuario) {
        record Credencial(String token, Instant expira) {}
        Credencial c = jdbc.sql("""
                SELECT accesstoken, expiraem FROM conexaoplataforma
                 WHERE idusuario = :usuario AND plataforma = 'deezer'
                """).param("usuario", idUsuario)
                .query((rs, n) -> new Credencial(crypto.descriptografar(rs.getString("accesstoken")),
                        rs.getTimestamp("expiraem") == null ? null : rs.getTimestamp("expiraem").toInstant()))
                .optional().orElseThrow(() -> new IllegalStateException("Conecte sua conta Deezer primeiro."));
        if (c.expira() != null && Instant.now().isAfter(c.expira()))
            throw new IllegalStateException("O token do Deezer expirou. Reconecte sua conta.");
        return c.token();
    }

    private JsonNode get(String caminho, String access) {
        String url = "https://api.deezer.com" + caminho + (caminho.contains("?") ? "&" : "?")
                + "access_token=" + java.net.URLEncoder.encode(access, java.nio.charset.StandardCharsets.UTF_8);
        return http.get().uri(url).retrieve().body(JsonNode.class);
    }

    private String novoEstado() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return java.util.HexFormat.of().formatHex(bytes);
    }

    private void validarConfiguracao() {
        if (appId.isBlank() || appSecret.isBlank() || callbackUri.isBlank())
            throw new IllegalStateException("Configure DEEZER_APP_ID, DEEZER_APP_SECRET e DEEZER_CALLBACK_URI no servidor.");
    }

    private String resultado(String valor) {
        return frontendUrl.replaceAll("/+$", "") + "/perfil/editar?deezer=" + valor;
    }
}
