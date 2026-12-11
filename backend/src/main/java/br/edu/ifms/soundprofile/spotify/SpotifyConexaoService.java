package br.edu.ifms.soundprofile.spotify;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

import br.edu.ifms.soundprofile.comum.ErroNegocio;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;

/** OAuth individual do Spotify e leitura dos dados privados autorizados pelo próprio usuário. */
@Service
public class SpotifyConexaoService {
    private static final Logger LOG = LoggerFactory.getLogger(SpotifyConexaoService.class);
    private static final String ESCOPO = "user-top-read user-read-recently-played user-read-private user-read-currently-playing user-read-playback-state";
    private final SpotifyPropriedades propriedades;
    private final JdbcClient jdbc;
    private final RestClient http = RestClient.create();
    private final SecureRandom aleatorio = new SecureRandom();

    public SpotifyConexaoService(SpotifyPropriedades propriedades, JdbcClient jdbc) {
        this.propriedades = propriedades;
        this.jdbc = jdbc;
    }

    public String criarUrlAutorizacao(long idUsuario) {
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        String estado = HexFormat.of().formatHex(bytes);
        jdbc.sql("DELETE FROM spotifyconexaoestado WHERE criadaem < now() - interval '15 minutes'").update();
        jdbc.sql("INSERT INTO spotifyconexaoestado (estado, idusuario) VALUES (:estado, :usuario)")
                .param("estado", estado).param("usuario", idUsuario).update();

        return UriComponentsBuilder.fromUriString("https://accounts.spotify.com/authorize")
                .queryParam("client_id", propriedades.clientId())
                .queryParam("response_type", "code")
                .queryParam("redirect_uri", propriedades.callbackUri())
                .queryParam("scope", ESCOPO)
                .queryParam("state", estado)
                .build().encode().toUriString();
    }

    public String concluirAutorizacao(String codigo, String estado) {
        if (codigo == null || codigo.isBlank() || codigo.length() > 2000
                || estado == null || !estado.matches("[a-f0-9]{64}")) {
            return frontendResultado("spotify_erro");
        }

        Long idUsuario = jdbc.sql("""
                DELETE FROM spotifyconexaoestado
                 WHERE estado = :estado AND criadaem > now() - interval '15 minutes'
                RETURNING idusuario
                """).param("estado", estado).query(Long.class).optional().orElse(null);
        if (idUsuario == null) return frontendResultado("spotify_estado_invalido");

        LinkedMultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
        formulario.add("grant_type", "authorization_code");
        formulario.add("code", codigo);
        formulario.add("redirect_uri", propriedades.callbackUri());

        JsonNode resposta = http.post().uri(propriedades.tokenUri())
                .headers(h -> h.setBasicAuth(propriedades.clientId(), propriedades.clientSecret()))
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(formulario)
                .retrieve().body(JsonNode.class);
        if (resposta == null || resposta.path("access_token").asText("").isBlank()
                || resposta.path("refresh_token").asText("").isBlank()) {
            return frontendResultado("spotify_erro");
        }

        String access = resposta.path("access_token").asText();
        String refresh = resposta.path("refresh_token").asText();
        long segundos = resposta.path("expires_in").asLong(3600);
        JsonNode perfil = http.get().uri("https://api.spotify.com/v1/me")
                .headers(h -> h.setBearerAuth(access)).retrieve().body(JsonNode.class);

        jdbc.sql("""
                INSERT INTO spotifyconexao
                    (idusuario, accesstoken, refreshtoken, expiraem, spotifyuserid, nomespotify)
                VALUES (:usuario, :access, :refresh, :expira, :spotifyId, :nome)
                ON CONFLICT (idusuario) DO UPDATE SET
                    accesstoken = EXCLUDED.accesstoken,
                    refreshtoken = EXCLUDED.refreshtoken,
                    expiraem = EXCLUDED.expiraem,
                    spotifyuserid = EXCLUDED.spotifyuserid,
                    nomespotify = EXCLUDED.nomespotify,
                    atualizadaem = now()
                """)
                .param("usuario", idUsuario)
                .param("access", proteger(access))
                .param("refresh", proteger(refresh))
                .param("expira", java.sql.Timestamp.from(Instant.now().plusSeconds(Math.max(60, segundos - 60))))
                .param("spotifyId", perfil == null ? null : perfil.path("id").asText(null))
                .param("nome", perfil == null ? null : perfil.path("display_name").asText(null))
                .update();

        jdbc.sql("""
                INSERT INTO conexaoplataforma
                    (idusuario, plataforma, accesstoken, refreshtoken, expiraem,
                     idusuarioexterno, nomeusuarioexterno, conectadaem, atualizadaem)
                VALUES (:usuario, 'spotify', :access, :refresh, :expira, :spotifyId, :nome, now(), now())
                ON CONFLICT (idusuario, plataforma) DO UPDATE SET
                    accesstoken = EXCLUDED.accesstoken,
                    refreshtoken = EXCLUDED.refreshtoken,
                    expiraem = EXCLUDED.expiraem,
                    idusuarioexterno = EXCLUDED.idusuarioexterno,
                    nomeusuarioexterno = EXCLUDED.nomeusuarioexterno,
                    status_sincronizacao = 'pendente',
                    erro_sincronizacao = NULL,
                    atualizadaem = now()
                """)
                .param("usuario", idUsuario).param("access", proteger(access))
                .param("refresh", proteger(refresh))
                .param("expira", java.sql.Timestamp.from(Instant.now().plusSeconds(Math.max(60, segundos - 60))))
                .param("spotifyId", perfil == null ? null : perfil.path("id").asText(null))
                .param("nome", perfil == null ? null : perfil.path("display_name").asText(null))
                .update();
        return frontendResultado("spotify_conectado");
    }

    public Map<String, Object> status(long idUsuario) {
        Map<String, Object> resultado = jdbc.sql("""
                SELECT nomespotify, conectadaem
                  FROM spotifyconexao WHERE idusuario = :usuario
                """).param("usuario", idUsuario)
                .query((rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("conectado", true);
                    m.put("nome", rs.getString("nomespotify") == null ? "" : rs.getString("nomespotify"));
                    m.put("conectadoEm", rs.getTimestamp("conectadaem").toInstant().toString());
                    return m;
                })
                .optional().orElse(null);
        if (resultado == null) return Map.of("conectado", false);

        // O estado da última sincronização permite à tela avisar quando é preciso reconectar.
        record Sincronizacao(String status, String erro, Instant ultima) {}
        Sincronizacao s = jdbc.sql("""
                SELECT status_sincronizacao, erro_sincronizacao, ultima_sincronizacao
                  FROM conexaoplataforma WHERE idusuario = :usuario AND plataforma = 'spotify'
                """).param("usuario", idUsuario)
                .query((rs, n) -> new Sincronizacao(
                        rs.getString("status_sincronizacao"),
                        rs.getString("erro_sincronizacao"),
                        rs.getTimestamp("ultima_sincronizacao") == null
                                ? null : rs.getTimestamp("ultima_sincronizacao").toInstant()))
                .optional().orElse(null);
        if (s != null) {
            resultado.put("statusSincronizacao", s.status());
            if (s.erro() != null) resultado.put("erroSincronizacao", s.erro());
            if (s.ultima() != null) resultado.put("ultimaSincronizacao", s.ultima().toString());
            resultado.put("precisaReconectar",
                    "reconectar".equals(s.status()) || "sem_permissao".equals(s.status()));
        }
        return resultado;
    }

    public ObjectNode estatisticas(long idUsuario) {
        return comTratamentoDeErro(idUsuario, () -> estatisticasInterno(idUsuario));
    }

    private ObjectNode estatisticasInterno(long idUsuario) {
        String token = obterAccessToken(idUsuario);
        ObjectNode resultado = tools.jackson.databind.node.JsonNodeFactory.instance.objectNode();
        resultado.set("quatroSemanas", buscar(token, "/me/top/tracks?time_range=short_term&limit=10"));
        resultado.set("seisMeses", buscar(token, "/me/top/tracks?time_range=medium_term&limit=10"));
        resultado.set("umAno", buscar(token, "/me/top/tracks?time_range=long_term&limit=10"));
        resultado.set("artistasQuatroSemanas", buscar(token, "/me/top/artists?time_range=short_term&limit=10"));
        resultado.set("artistasSeisMeses", buscar(token, "/me/top/artists?time_range=medium_term&limit=10"));
        resultado.set("artistasUmAno", buscar(token, "/me/top/artists?time_range=long_term&limit=10"));
        resultado.set("recentes", buscar(token, "/me/player/recently-played?limit=50"));
        return resultado;
    }


    /**
     * Importa o histórico recente disponível pelo Spotify. A API não informa quanto de cada faixa
     * foi efetivamente ouvido; por isso a duração fica desconhecida e não é somada aos minutos.
     */

    /**
     * Mede somente o intervalo entre duas observações do player. A amostragem é limitada
     * a 90 segundos para não atribuir ao Spotify períodos em que o SoundProfile estava fechado.
     */
    public Map<String, Object> observarReproducaoAtual(long idUsuario) {
        Map<String, Object> resultado = comTratamentoDeErro(idUsuario, () -> observarReproducaoAtualInterno(idUsuario));
        limparFalhaTransitoria(idUsuario);
        return resultado;
    }

    private Map<String, Object> observarReproducaoAtualInterno(long idUsuario) {
        String token = obterAccessToken(idUsuario);
        JsonNode estado = buscar(token, "/me/player");
        if (estado == null || !estado.path("is_playing").asBoolean(false)
                || estado.path("item").isMissingNode()) {
            return Map.of("registrada", false, "motivo", "Nenhuma reprodução ativa.");
        }

        JsonNode faixa = estado.path("item");
        String idFaixa = faixa.path("id").asText("");
        if (idFaixa.isBlank()) return Map.of("registrada", false, "motivo", "Faixa sem identificador.");
        long progresso = estado.path("progress_ms").asLong(-1);
        if (progresso < 0) return Map.of("registrada", false, "motivo", "Progresso indisponível.");

        record Observacao(String faixa, long progresso, java.time.Instant observado, boolean tocando) {}
        Observacao anterior = jdbc.sql("""
                SELECT idfaixaexterna, progresso_ms, observadoem, tocando
                  FROM spotifyobservacaoreproducao WHERE idusuario = :usuario
                """).param("usuario", idUsuario)
                .query((rs, n) -> new Observacao(rs.getString("idfaixaexterna"),
                        rs.getLong("progresso_ms"), rs.getTimestamp("observadoem").toInstant(),
                        rs.getBoolean("tocando"))).optional().orElse(null);

        long contabilizado = 0;
        java.time.Instant agora = java.time.Instant.now();
        if (anterior != null && anterior.tocando() && anterior.faixa().equals(idFaixa)) {
            long deltaProgresso = progresso - anterior.progresso();
            long intervalo = java.time.Duration.between(anterior.observado(), agora).toMillis();
            if (deltaProgresso > 0 && intervalo > 0 && intervalo <= 90_000
                    && deltaProgresso <= intervalo + 5_000) {
                contabilizado = Math.min(deltaProgresso, intervalo);
                String nome = faixa.path("name").asText("Faixa sem nome");
                String artista = faixa.path("artists").isArray() && !faixa.path("artists").isEmpty()
                        ? faixa.path("artists").get(0).path("name").asText("") : "";
                String album = faixa.path("album").path("name").asText("");
                JsonNode imagensAlbum = faixa.path("album").path("images");
                String capa = imagensAlbum.isArray() && !imagensAlbum.isEmpty()
                        ? imagensAlbum.get(0).path("url").asText("") : "";
                String chave = "spotify-live:" + idFaixa + ":" + anterior.observado().toEpochMilli();
                jdbc.sql("""
                        INSERT INTO reproducaomusical
                            (idusuario, plataforma, chave_evento, idfaixaexterna, nomefaixa,
                             nomeartista, nomealbum, imagemcapa, datareproducao, duracao_ms, ouvido_ms,
                             precisao_duracao, origem_registro)
                        VALUES (:usuario, 'spotify', :chave, :faixa, :nome, :artista,
                                :album, :capa, :data, :duracao, :ouvido, 'exata', 'player')
                        ON CONFLICT (idusuario, plataforma, chave_evento) DO NOTHING
                        """)
                        .param("usuario", idUsuario).param("chave", chave)
                        .param("faixa", idFaixa).param("nome", nome)
                        .param("artista", artista.isBlank() ? null : artista)
                        .param("album", album.isBlank() ? null : album)
                        .param("capa", capa.isBlank() ? null : capa)
                        .param("data", java.sql.Timestamp.from(anterior.observado()))
                        .param("duracao", faixa.path("duration_ms").asLong(0))
                        .param("ouvido", contabilizado).update();
            }
        }

        jdbc.sql("""
                INSERT INTO spotifyobservacaoreproducao
                    (idusuario, idfaixaexterna, progresso_ms, observadoem, tocando)
                VALUES (:usuario, :faixa, :progresso, :agora, true)
                ON CONFLICT (idusuario) DO UPDATE SET
                    idfaixaexterna = EXCLUDED.idfaixaexterna,
                    progresso_ms = EXCLUDED.progresso_ms,
                    observadoem = EXCLUDED.observadoem,
                    tocando = true
                """).param("usuario", idUsuario).param("faixa", idFaixa)
                .param("progresso", progresso).param("agora", java.sql.Timestamp.from(agora)).update();

        return Map.of("registrada", contabilizado > 0,
                "milissegundosContabilizados", contabilizado);
    }

    public Map<String, Object> sincronizarRecentes(long idUsuario) {
        return comTratamentoDeErro(idUsuario, () -> sincronizarRecentesInterno(idUsuario));
    }

    /**
     * Sincroniza o histórico recente de todos os usuários conectados. O Spotify guarda só as últimas
     * 50 reproduções, então rodar isso de tempos em tempos evita perder o que passa dessa janela.
     * Conexões que precisam de ação do usuário (reconectar/autorizar) são puladas.
     */
    public int sincronizarTodosRecentes() {
        List<Long> usuarios = jdbc.sql("""
                SELECT idusuario FROM conexaoplataforma
                 WHERE plataforma = 'spotify'
                   AND status_sincronizacao NOT IN ('reconectar', 'sem_permissao')
                 ORDER BY ultima_sincronizacao ASC NULLS FIRST
                """).query(Long.class).list();
        int sincronizados = 0;
        for (Long id : usuarios) {
            try {
                sincronizarRecentes(id);
                sincronizados++;
            } catch (ErroNegocio e) {
                // Já registrado em conexaoplataforma. Se o Spotify limitou as consultas, para por agora.
                if (e.getStatus() == HttpStatus.TOO_MANY_REQUESTS) break;
            } catch (RuntimeException e) {
                LOG.warn("Falha inesperada ao sincronizar o Spotify do usuário {}", id, e);
            }
        }
        return sincronizados;
    }

    private Map<String, Object> sincronizarRecentesInterno(long idUsuario) {
        String token = obterAccessToken(idUsuario);
        JsonNode resposta = buscar(token, "/me/player/recently-played?limit=50");
        JsonNode itens = resposta == null ? null : resposta.path("items");
        int importadas = 0;
        if (itens != null && itens.isArray()) {
            for (JsonNode item : itens) {
                JsonNode faixa = item.path("track");
                String idFaixa = faixa.path("id").asText("");
                String tocadaEm = item.path("played_at").asText("");
                String nome = faixa.path("name").asText("");
                if (nome.isBlank() || tocadaEm.isBlank()) continue;
                String chave = !idFaixa.isBlank() ? idFaixa + ":" + tocadaEm : nome + ":" + tocadaEm;
                String artista = "";
                JsonNode artistas = faixa.path("artists");
                if (artistas.isArray() && !artistas.isEmpty()) {
                    artista = artistas.get(0).path("name").asText("");
                }
                String album = faixa.path("album").path("name").asText("");
                String imagem = "";
                JsonNode imagens = faixa.path("album").path("images");
                if (imagens.isArray() && !imagens.isEmpty()) {
                    imagem = imagens.get(0).path("url").asText("");
                }
                String url = faixa.path("external_urls").path("spotify").asText("");
                java.time.Instant data = java.time.Instant.parse(tocadaEm);
                int inserida = jdbc.sql("""
                        INSERT INTO reproducaomusical
                            (idusuario, plataforma, chave_evento, idfaixaexterna, nomefaixa,
                             nomeartista, nomealbum, imagemcapa, urlfaixa, datareproducao,
                             duracao_ms, ouvido_ms, precisao_duracao, origem_registro)
                        VALUES
                            (:usuario, 'spotify', :chave, :idFaixa, :nome, :artista, :album,
                             :imagem, :url, :data, :duracao, NULL, 'desconhecida', 'api')
                        ON CONFLICT (idusuario, plataforma, chave_evento) DO NOTHING
                        """)
                        .param("usuario", idUsuario).param("chave", chave)
                        .param("idFaixa", idFaixa.isBlank() ? null : idFaixa)
                        .param("nome", nome).param("artista", artista.isBlank() ? null : artista)
                        .param("album", album.isBlank() ? null : album)
                        .param("imagem", imagem.isBlank() ? null : imagem)
                        .param("url", url.isBlank() ? null : url)
                        .param("data", java.sql.Timestamp.from(data))
                        .param("duracao", faixa.path("duration_ms").asLong(0) > 0
                                ? faixa.path("duration_ms").asLong() : null)
                        .update();
                importadas += inserida;
            }
        }

        jdbc.sql("""
                UPDATE conexaoplataforma
                   SET ultima_sincronizacao = now(), status_sincronizacao = 'concluida',
                       erro_sincronizacao = NULL, atualizadaem = now()
                 WHERE idusuario = :usuario AND plataforma = 'spotify'
                """).param("usuario", idUsuario).update();

        return Map.of("recebidas", itens != null && itens.isArray() ? itens.size() : 0,
                "novas", importadas,
                "observacao", "O Spotify não informa a duração efetivamente ouvida neste histórico; os minutos não são estimados.");
    }

    public void desconectar(long idUsuario) {
        jdbc.sql("DELETE FROM spotifyconexao WHERE idusuario = :usuario").param("usuario", idUsuario).update();
        jdbc.sql("DELETE FROM conexaoplataforma WHERE idusuario = :usuario AND plataforma = 'spotify'")
                .param("usuario", idUsuario).update();
        jdbc.sql("DELETE FROM spotifyconexaoestado WHERE idusuario = :usuario").param("usuario", idUsuario).update();
    }

    private <T> T comTratamentoDeErro(long idUsuario, Supplier<T> acao) {
        try {
            return acao.get();
        } catch (ErroNegocio e) {
            registrarFalha(idUsuario, e);
            throw e;
        } catch (RestClientResponseException e) {
            LOG.warn("Spotify respondeu {} para o usuário {}: {}", e.getStatusCode().value(), idUsuario, resumo(e));
            ErroNegocio erro = traduzir(e);
            registrarFalha(idUsuario, erro);
            throw erro;
        } catch (RestClientException e) {
            LOG.warn("Não foi possível falar com o Spotify (usuário {}): {}", idUsuario, e.getMessage());
            ErroNegocio erro = new ErroNegocio(HttpStatus.BAD_GATEWAY, "SPOTIFY_INDISPONIVEL",
                    "Não foi possível falar com o Spotify agora. Tente novamente em instantes.", Map.of());
            registrarFalha(idUsuario, erro);
            throw erro;
        } catch (IllegalStateException e) {
            // Token salvo ilegível (ex.: o segredo do app mudou): só reconectar resolve.
            LOG.warn("Conexão salva do Spotify ilegível para o usuário {}: {}", idUsuario, e.getMessage());
            ErroNegocio erro = reconectar();
            registrarFalha(idUsuario, erro);
            throw erro;
        }
    }

    private ErroNegocio traduzir(RestClientResponseException e) {
        int status = e.getStatusCode().value();
        if (status == 401) return reconectar();
        if (status == 403) {
            return new ErroNegocio(HttpStatus.FAILED_DEPENDENCY, "SPOTIFY_SEM_PERMISSAO",
                    "O Spotify negou o acesso. Se o aplicativo ainda está em modo de desenvolvimento, sua conta "
                            + "precisa ser autorizada pelo administrador. Caso contrário, reconecte sua conta para "
                            + "conceder as permissões.", Map.of());
        }
        if (status == 429) {
            return new ErroNegocio(HttpStatus.TOO_MANY_REQUESTS, "SPOTIFY_LIMITE",
                    "O Spotify limitou as consultas por enquanto. Tente novamente em alguns minutos.", Map.of());
        }
        return new ErroNegocio(HttpStatus.BAD_GATEWAY, "SPOTIFY_INDISPONIVEL",
                "O Spotify não respondeu como esperado. Tente novamente em instantes.", Map.of());
    }

    private ErroNegocio reconectar() {
        return new ErroNegocio(HttpStatus.FAILED_DEPENDENCY, "SPOTIFY_RECONECTAR",
                "Sua conexão com o Spotify expirou. Reconecte sua conta para continuar.", Map.of());
    }

    private String resumo(RestClientResponseException e) {
        String corpo = e.getResponseBodyAsString();
        return corpo.length() > 200 ? corpo.substring(0, 200) : corpo;
    }

    private void registrarFalha(long idUsuario, ErroNegocio erro) {
        String codigo = erro.getCodigo();
        if (codigo == null || !codigo.startsWith("SPOTIFY_") || "SPOTIFY_NAO_CONECTADO".equals(codigo)) return;
        String status = "SPOTIFY_RECONECTAR".equals(codigo) ? "reconectar"
                : "SPOTIFY_SEM_PERMISSAO".equals(codigo) ? "sem_permissao" : "falhou";
        try {
            jdbc.sql("""
                    UPDATE conexaoplataforma
                       SET status_sincronizacao = :status, erro_sincronizacao = :erro, atualizadaem = now()
                     WHERE idusuario = :usuario AND plataforma = 'spotify'
                    """)
                    .param("status", status).param("erro", erro.getMessage()).param("usuario", idUsuario).update();
        } catch (RuntimeException e) {
            LOG.warn("Não foi possível registrar a falha do Spotify do usuário {}", idUsuario, e);
        }
    }

    /** Depois de uma consulta bem-sucedida, apaga o aviso de uma falha passageira anterior. */
    private void limparFalhaTransitoria(long idUsuario) {
        jdbc.sql("""
                UPDATE conexaoplataforma
                   SET status_sincronizacao = 'concluida', erro_sincronizacao = NULL
                 WHERE idusuario = :usuario AND plataforma = 'spotify' AND status_sincronizacao = 'falhou'
                """).param("usuario", idUsuario).update();
    }

    private JsonNode buscar(String token, String caminho) {
        return http.get().uri("https://api.spotify.com/v1" + caminho)
                .headers(h -> h.setBearerAuth(token)).retrieve().body(JsonNode.class);
    }

    private String obterAccessToken(long idUsuario) {
        record Credenciais(String access, String refresh, Instant expira) {}
        Credenciais c = jdbc.sql("""
                SELECT accesstoken, refreshtoken, expiraem FROM spotifyconexao WHERE idusuario = :usuario
                """).param("usuario", idUsuario)
                .query((rs, n) -> new Credenciais(
                        desproteger(rs.getString("accesstoken")),
                        desproteger(rs.getString("refreshtoken")),
                        rs.getTimestamp("expiraem").toInstant()))
                .optional().orElseThrow(() -> new ErroNegocio(HttpStatus.CONFLICT, "SPOTIFY_NAO_CONECTADO",
                        "Conecte sua conta Spotify primeiro.", Map.of()));
        if (Instant.now().isBefore(c.expira())) return c.access();

        LinkedMultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
        formulario.add("grant_type", "refresh_token");
        formulario.add("refresh_token", c.refresh());
        JsonNode resposta;
        try {
            resposta = http.post().uri(propriedades.tokenUri())
                    .headers(h -> h.setBasicAuth(propriedades.clientId(), propriedades.clientSecret()))
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(formulario)
                    .retrieve().body(JsonNode.class);
        } catch (RestClientResponseException e) {
            // 4xx ao renovar (ex.: invalid_grant) significa que a autorização foi revogada ou expirou.
            if (e.getStatusCode().is4xxClientError()) {
                LOG.warn("Spotify recusou renovar o token do usuário {}: {}", idUsuario, resumo(e));
                throw reconectar();
            }
            throw e;
        }
        if (resposta == null || resposta.path("access_token").asText("").isBlank())
            throw reconectar();

        String access = resposta.path("access_token").asText();
        String refresh = resposta.path("refresh_token").asText(c.refresh());
        long segundos = resposta.path("expires_in").asLong(3600);
        jdbc.sql("""
                UPDATE spotifyconexao SET accesstoken = :access, refreshtoken = :refresh,
                    expiraem = :expira, atualizadaem = now() WHERE idusuario = :usuario
                """)
                .param("access", proteger(access)).param("refresh", proteger(refresh))
                .param("expira", java.sql.Timestamp.from(Instant.now().plusSeconds(Math.max(60, segundos - 60))))
                .param("usuario", idUsuario).update();
        jdbc.sql("""
                UPDATE conexaoplataforma
                   SET accesstoken = :access, refreshtoken = :refresh,
                       expiraem = :expira, atualizadaem = now()
                 WHERE idusuario = :usuario AND plataforma = 'spotify'
                """)
                .param("access", proteger(access)).param("refresh", proteger(refresh))
                .param("expira", java.sql.Timestamp.from(Instant.now().plusSeconds(Math.max(60, segundos - 60))))
                .param("usuario", idUsuario).update();
        return access;
    }

    private String proteger(String valor) {
        try {
            byte[] iv = new byte[12];
            aleatorio.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, chave(), new GCMParameterSpec(128, iv));
            byte[] criptografado = cipher.doFinal(valor.getBytes(StandardCharsets.UTF_8));
            byte[] combinado = new byte[iv.length + criptografado.length];
            System.arraycopy(iv, 0, combinado, 0, iv.length);
            System.arraycopy(criptografado, 0, combinado, iv.length, criptografado.length);
            return Base64.getEncoder().encodeToString(combinado);
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível proteger o token do Spotify.", e);
        }
    }

    private String desproteger(String valor) {
        try {
            byte[] combinado = Base64.getDecoder().decode(valor);
            byte[] iv = java.util.Arrays.copyOfRange(combinado, 0, 12);
            byte[] dados = java.util.Arrays.copyOfRange(combinado, 12, combinado.length);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, chave(), new GCMParameterSpec(128, iv));
            return new String(cipher.doFinal(dados), StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível ler a conexão salva do Spotify.", e);
        }
    }

    private SecretKeySpec chave() throws Exception {
        byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest(propriedades.clientSecret().getBytes(StandardCharsets.UTF_8));
        return new SecretKeySpec(hash, "AES");
    }

    public String frontendResultado(String resultado) {
        return propriedades.frontendUrl().replaceAll("/+$", "") + "/perfil/editar?spotify=" + resultado;
    }
}
