package br.edu.ifms.soundprofile.spotify;

import java.net.URLEncoder;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

@Service
public class SpotifyOAuthService {

    private static final String ESCOPO = "user-top-read user-read-recently-played";
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final SpotifyPropriedades propriedades;
    private final SpotifyOAuthRepository repository;
    private final RestClient spotifyApi = RestClient.create();

    public SpotifyOAuthService(SpotifyPropriedades propriedades, SpotifyOAuthRepository repository) {
        this.propriedades = propriedades;
        this.repository = repository;
    }

    public record StatusConexao(boolean conectado, String nomeExibicao) {}
    public record FaixaDestaque(String spotifyId, String titulo, String artista, String album,
            String capa, Integer duracaoMs, String urlSpotify) {}
    public record ArtistaDestaque(String spotifyId, String nome, String imagem, List<String> generos) {}
    public record ReproducaoRecente(String spotifyId, String titulo, String artista, String capa,
            String tocadaEm, String urlSpotify) {}
    public record Estatisticas(String periodo, String nomeSpotify, String conectadoEm,
            List<FaixaDestaque> musicas, List<ArtistaDestaque> artistas,
            List<ReproducaoRecente> recentes) {}

    public String iniciarConexao(long idUsuario) {
        if (propriedades.clientId() == null || propriedades.clientId().isBlank()
                || propriedades.clientSecret() == null || propriedades.clientSecret().isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "A integração com Spotify ainda não está configurada no servidor.");
        }
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        String estado = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        repository.salvarEstado(estado, idUsuario);

        String url = "https://accounts.spotify.com/authorize"
                + "?client_id=" + codificar(propriedades.clientId())
                + "&response_type=code"
                + "&redirect_uri=" + codificar(propriedades.redirectUri())
                + "&scope=" + codificar(ESCOPO)
                + "&state=" + codificar(estado);
        return url;
    }

    public String concluirConexao(String code, String state, String erro) {
        long idUsuario = repository.consumirEstado(state == null ? "" : state)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "A autorização expirou ou não é válida. Tente conectar novamente."));
        if (erro != null || code == null || code.isBlank()) {
            return propriedades.frontendUrl() + "/spotify/estatisticas?erro=autorizacao";
        }

        try {
            LinkedMultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
            formulario.add("grant_type", "authorization_code");
            formulario.add("code", code);
            formulario.add("redirect_uri", propriedades.redirectUri());

            JsonNode token = RestClient.create().post()
                    .uri(propriedades.tokenUri())
                    .headers(h -> h.setBasicAuth(propriedades.clientId(), propriedades.clientSecret()))
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(formulario)
                    .retrieve()
                    .body(JsonNode.class);

            String accessToken = token == null ? null : token.path("access_token").asText(null);
            String refreshToken = token == null ? null : token.path("refresh_token").asText(null);
            long segundos = token == null ? 0 : token.path("expires_in").asLong(0);
            if (accessToken == null || refreshToken == null || segundos <= 0) {
                throw new IllegalStateException("Resposta de token incompleta.");
            }

            JsonNode perfil = spotifyApi.get()
                    .uri(propriedades.apiBaseUrl() + "/me")
                    .headers(h -> h.setBearerAuth(accessToken))
                    .retrieve()
                    .body(JsonNode.class);
            String spotifyId = perfil == null ? null : perfil.path("id").asText(null);
            String nome = perfil == null ? null : perfil.path("display_name").asText(null);
            if (spotifyId == null || spotifyId.isBlank()) {
                throw new IllegalStateException("O Spotify não retornou o identificador da conta.");
            }

            repository.salvarConta(idUsuario, spotifyId, nome,
                    criptografar(accessToken), criptografar(refreshToken),
                    OffsetDateTime.now(ZoneOffset.UTC).plusSeconds(segundos - 30));
            return propriedades.frontendUrl() + "/spotify/estatisticas?conectado=1";
        } catch (Exception e) {
            return propriedades.frontendUrl() + "/spotify/estatisticas?erro=conexao";
        }
    }

    public StatusConexao status(long idUsuario) {
        return repository.buscarConta(idUsuario)
                .map(c -> new StatusConexao(true, c.nomeExibicao()))
                .orElseGet(() -> new StatusConexao(false, null));
    }

    public void desconectar(long idUsuario) {
        repository.desconectar(idUsuario);
    }

    public Estatisticas obterEstatisticas(long idUsuario, String periodo) {
        String faixaPeriodo = switch (periodo == null ? "medium_term" : periodo) {
            case "short_term", "medium_term", "long_term" -> periodo;
            default -> "medium_term";
        };
        SpotifyOAuthRepository.Conta conta = repository.buscarConta(idUsuario)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Conecte sua conta do Spotify para ver suas estatísticas."));

        String accessToken = obterAccessToken(conta);
        JsonNode topMusicas = getSpotify(accessToken, "/me/top/tracks?time_range=" + faixaPeriodo + "&limit=10");
        JsonNode topArtistas = getSpotify(accessToken, "/me/top/artists?time_range=" + faixaPeriodo + "&limit=10");
        JsonNode recentes = getSpotify(accessToken, "/me/player/recently-played?limit=50");

        List<FaixaDestaque> musicas = new ArrayList<>();
        for (JsonNode item : topMusicas.path("items")) {
            JsonNode album = item.path("album");
            musicas.add(new FaixaDestaque(
                    item.path("id").asText(),
                    item.path("name").asText(),
                    primeiroArtista(item.path("artists")),
                    album.path("name").asText(),
                    imagem(album.path("images")),
                    item.path("duration_ms").asInt(),
                    item.path("external_urls").path("spotify").asText(null)));
        }

        List<ArtistaDestaque> artistas = new ArrayList<>();
        for (JsonNode item : topArtistas.path("items")) {
            List<String> generos = new ArrayList<>();
            for (JsonNode genero : item.path("genres")) generos.add(genero.asText());
            artistas.add(new ArtistaDestaque(
                    item.path("id").asText(), item.path("name").asText(),
                    imagem(item.path("images")), generos));
        }

        List<ReproducaoRecente> historico = new ArrayList<>();
        for (JsonNode item : recentes.path("items")) {
            JsonNode faixa = item.path("track");
            JsonNode album = faixa.path("album");
            historico.add(new ReproducaoRecente(
                    faixa.path("id").asText(),
                    faixa.path("name").asText(),
                    primeiroArtista(faixa.path("artists")),
                    imagem(album.path("images")),
                    item.path("played_at").asText(),
                    faixa.path("external_urls").path("spotify").asText(null)));
        }

        return new Estatisticas(faixaPeriodo, conta.nomeExibicao(),
                conta.conectadaEm().toString(), musicas, artistas, historico);
    }

    private String obterAccessToken(SpotifyOAuthRepository.Conta conta) {
        if (conta.expiraEm().isAfter(OffsetDateTime.now(ZoneOffset.UTC).plusSeconds(30))) {
            return descriptografar(conta.accessToken());
        }

        try {
            LinkedMultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
            formulario.add("grant_type", "refresh_token");
            formulario.add("refresh_token", descriptografar(conta.refreshToken()));
            JsonNode resposta = RestClient.create().post()
                    .uri(propriedades.tokenUri())
                    .headers(h -> h.setBasicAuth(propriedades.clientId(), propriedades.clientSecret()))
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(formulario)
                    .retrieve()
                    .body(JsonNode.class);

            String novoAccess = resposta == null ? null : resposta.path("access_token").asText(null);
            if (novoAccess == null) throw new IllegalStateException("Token de atualização inválido.");
            String novoRefresh = resposta.path("refresh_token").asText(null);
            if (novoRefresh == null || novoRefresh.isBlank()) novoRefresh = descriptografar(conta.refreshToken());
            long segundos = resposta.path("expires_in").asLong(3600);
            repository.atualizarTokens(conta.idUsuario(), criptografar(novoAccess),
                    criptografar(novoRefresh),
                    OffsetDateTime.now(ZoneOffset.UTC).plusSeconds(segundos - 30));
            return novoAccess;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Não foi possível renovar o acesso ao Spotify. Desconecte e conecte novamente.");
        }
    }

    private JsonNode getSpotify(String token, String caminho) {
        try {
            JsonNode resposta = spotifyApi.get()
                    .uri(propriedades.apiBaseUrl() + caminho)
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(JsonNode.class);
            return resposta == null ? tools.jackson.databind.node.JsonNodeFactory.instance.objectNode() : resposta;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "O Spotify não conseguiu fornecer as estatísticas agora.");
        }
    }

    private static String primeiroArtista(JsonNode artistas) {
        return artistas.isArray() && !artistas.isEmpty()
                ? artistas.path(0).path("name").asText() : "Artista desconhecido";
    }

    private static String imagem(JsonNode imagens) {
        return imagens.isArray() && !imagens.isEmpty()
                ? imagens.path(0).path("url").asText(null) : null;
    }

    private String criptografar(String texto) {
        try {
            byte[] nonce = new byte[12];
            ALEATORIO.nextBytes(nonce);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, chave(), new GCMParameterSpec(128, nonce));
            byte[] cifrado = cipher.doFinal(texto.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(ByteBuffer.allocate(nonce.length + cifrado.length)
                    .put(nonce).put(cifrado).array());
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível proteger os tokens do Spotify.", e);
        }
    }

    private String descriptografar(String texto) {
        try {
            byte[] bytes = Base64.getDecoder().decode(texto);
            ByteBuffer buffer = ByteBuffer.wrap(bytes);
            byte[] nonce = new byte[12];
            buffer.get(nonce);
            byte[] cifrado = new byte[buffer.remaining()];
            buffer.get(cifrado);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, chave(), new GCMParameterSpec(128, nonce));
            return new String(cipher.doFinal(cifrado), StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível ler os tokens protegidos do Spotify.", e);
        }
    }

    private SecretKeySpec chave() throws Exception {
        String segredo = propriedades.tokenEncryptionKey();
        if (segredo == null || segredo.isBlank()) segredo = propriedades.clientSecret();
        byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest(("SoundProfile/Spotify/" + segredo).getBytes(StandardCharsets.UTF_8));
        return new SecretKeySpec(hash, "AES");
    }

    private static String codificar(String valor) {
        return URLEncoder.encode(valor, StandardCharsets.UTF_8);
    }
}
