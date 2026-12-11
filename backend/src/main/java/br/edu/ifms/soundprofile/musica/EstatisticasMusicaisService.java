package br.edu.ifms.soundprofile.musica;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

import br.edu.ifms.soundprofile.comum.ErroNegocio;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** Consolida reproduções de todas as plataformas em uma única visão por usuário. */
@Service
public class EstatisticasMusicaisService {
    private final JdbcClient jdbc;

    public EstatisticasMusicaisService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }


    /**
     * Importa somente itens identificados pelo Google Takeout como histórico do YouTube Music.
     * O Takeout não informa a duração efetivamente ouvida; os registros ficam com duração desconhecida.
     */
    public Map<String, Object> importarHistoricoYoutube(long idUsuario, JsonNode historico) {
        if (historico == null || !historico.isArray()) {
            throw new IllegalArgumentException("O arquivo precisa conter uma lista JSON do Google Takeout.");
        }

        int novas = 0;
        int ignoradas = 0;
        int analisadas = 0;

        for (JsonNode item : historico) {
            analisadas++;
            String cabecalho = item.path("header").asText("");
            boolean produtoYoutubeMusic = false;
            JsonNode produtos = item.path("products");
            if (produtos.isArray()) {
                for (JsonNode produto : produtos) {
                    if ("YouTube Music".equalsIgnoreCase(produto.asText())) {
                        produtoYoutubeMusic = true;
                        break;
                    }
                }
            }
            if (!"YouTube Music".equalsIgnoreCase(cabecalho) && !produtoYoutubeMusic) {
                ignoradas++;
                continue;
            }

            String tituloOriginal = item.path("title").asText("").trim();
            String url = item.path("titleUrl").asText("").trim();
            String dataTexto = item.path("time").asText("").trim();
            if (tituloOriginal.isBlank() || url.isBlank()
                    || !(url.contains("youtube.com/watch") || url.contains("youtu.be/"))) {
                ignoradas++;
                continue;
            }

            String nomeFaixa = tituloOriginal.replaceFirst("^(Watched|Assistiu)\\s+", "").trim();
            if (nomeFaixa.isBlank()) {
                ignoradas++;
                continue;
            }

            Instant data;
            try {
                data = Instant.parse(dataTexto);
            } catch (DateTimeParseException e) {
                ignoradas++;
                continue;
            }

            String artista = "";
            JsonNode subtitulos = item.path("subtitles");
            if (subtitulos.isArray() && !subtitulos.isEmpty()) {
                artista = subtitulos.get(0).path("name").asText("").trim();
            }

            String identificador = url + "|" + dataTexto + "|" + nomeFaixa;
            String chave;
            try {
                byte[] hash = MessageDigest.getInstance("SHA-256")
                        .digest(identificador.getBytes(StandardCharsets.UTF_8));
                chave = "takeout:" + HexFormat.of().formatHex(hash);
            } catch (Exception e) {
                throw new IllegalStateException("Não foi possível identificar as reproduções importadas.", e);
            }

            int inserida = jdbc.sql("""
                    INSERT INTO reproducaomusical
                        (idusuario, plataforma, chave_evento, idfaixaexterna, nomefaixa,
                         nomeartista, urlfaixa, datareproducao, duracao_ms, ouvido_ms,
                         precisao_duracao, origem_registro)
                    VALUES
                        (:usuario, 'youtube_music', :chave, :idFaixa, :nome,
                         :artista, :url, :data, NULL, NULL, 'desconhecida', 'importacao')
                    ON CONFLICT (idusuario, plataforma, chave_evento) DO NOTHING
                    """)
                    .param("usuario", idUsuario)
                    .param("chave", chave)
                    .param("idFaixa", url)
                    .param("nome", nomeFaixa)
                    .param("artista", artista.isBlank() ? null : artista)
                    .param("url", url)
                    .param("data", data)
                    .update();
            novas += inserida;
            if (inserida == 0) ignoradas++;
        }

        jdbc.sql("""
                UPDATE conexaoplataforma
                   SET ultima_sincronizacao = now(), status_sincronizacao = 'concluida',
                       erro_sincronizacao = NULL, atualizadaem = now()
                 WHERE idusuario = :usuario AND plataforma = 'youtube_music'
                """).param("usuario", idUsuario).update();

        return Map.of(
                "novas", novas,
                "ignoradas", ignoradas,
                "analisadas", analisadas,
                "observacao", "O Google Takeout não informa o tempo efetivamente ouvido. As reproduções foram importadas sem inventar minutos.");
    }

    /**
     * Importa o histórico entregue pelo próprio Spotify (com o tempo realmente tocado de cada reprodução).
     * Evita contar duas vezes: reproduções que já existem (vindas da API ou medidas pelo player) não são
     * duplicadas; as vindas da API que ainda não tinham tempo ouvido são completadas com o tempo do arquivo.
     */
    public Map<String, Object> importarHistoricoSpotify(long idUsuario, List<ReproducaoSpotifyImportada> itens) {
        if (itens == null || itens.isEmpty()) {
            throw new ErroNegocio(HttpStatus.BAD_REQUEST, "Nenhuma reprodução para importar.");
        }
        if (itens.size() > ReproducaoSpotifyImportada.LIMITE_LOTE) {
            throw new ErroNegocio(HttpStatus.BAD_REQUEST,
                    "Envie no máximo " + ReproducaoSpotifyImportada.LIMITE_LOTE + " reproduções por vez.");
        }

        Instant agora = Instant.now();
        List<Map<String, Object>> linhas = new ArrayList<>();
        for (ReproducaoSpotifyImportada item : itens) {
            if (item == null) continue;
            item.normalizar(agora).ifPresent(linhas::add);
        }

        int novas = 0;
        int completadas = 0;
        if (!linhas.isEmpty()) {
            String dados = JsonMapper.builder().build().writeValueAsString(linhas);
            Map<String, Object> contagem = jdbc.sql("""
                    WITH entrada AS (
                        SELECT chave, idfaixa, nome, artista, album, fim, ms
                          FROM jsonb_to_recordset(CAST(:dados AS jsonb))
                            AS t(chave text, idfaixa text, nome text, artista text, album text,
                                 fim timestamptz, ms bigint)
                    ), atualizadas AS (
                        UPDATE reproducaomusical r
                           SET ouvido_ms = e.ms, precisao_duracao = 'exata'
                          FROM entrada e
                         WHERE r.idusuario = :usuario AND r.plataforma = 'spotify'
                           AND r.origem_registro = 'api' AND r.ouvido_ms IS NULL
                           AND e.idfaixa IS NOT NULL AND r.idfaixaexterna = e.idfaixa
                           AND r.datareproducao BETWEEN e.fim - (e.ms * INTERVAL '1 millisecond') - INTERVAL '2 minutes'
                                                    AND e.fim + INTERVAL '2 minutes'
                        RETURNING r.id
                    ), novas AS (
                        INSERT INTO reproducaomusical
                            (idusuario, plataforma, chave_evento, idfaixaexterna, nomefaixa, nomeartista,
                             nomealbum, urlfaixa, datareproducao, duracao_ms, ouvido_ms,
                             precisao_duracao, origem_registro)
                        SELECT :usuario, 'spotify', e.chave, e.idfaixa, e.nome, e.artista, e.album,
                               CASE WHEN e.idfaixa IS NULL THEN NULL
                                    ELSE 'https://open.spotify.com/track/' || e.idfaixa END,
                               e.fim - (e.ms * INTERVAL '1 millisecond'), NULL, e.ms, 'exata', 'importacao'
                          FROM entrada e
                         WHERE NOT EXISTS (
                               SELECT 1 FROM reproducaomusical r
                                WHERE r.idusuario = :usuario AND r.plataforma = 'spotify'
                                  AND r.origem_registro IN ('api', 'player')
                                  AND e.idfaixa IS NOT NULL AND r.idfaixaexterna = e.idfaixa
                                  AND r.datareproducao BETWEEN e.fim - (e.ms * INTERVAL '1 millisecond') - INTERVAL '2 minutes'
                                                           AND e.fim + INTERVAL '2 minutes')
                        ON CONFLICT (idusuario, plataforma, chave_evento) DO NOTHING
                        RETURNING id
                    )
                    SELECT (SELECT count(*) FROM atualizadas) AS atualizadas,
                           (SELECT count(*) FROM novas) AS novas
                    """)
                    .param("usuario", idUsuario)
                    .param("dados", dados)
                    .query().singleRow();
            completadas = ((Number) contagem.get("atualizadas")).intValue();
            novas = ((Number) contagem.get("novas")).intValue();
        }

        int analisadas = itens.size();
        return Map.of(
                "analisadas", analisadas,
                "novas", novas,
                "completadas", completadas,
                "ignoradas", analisadas - novas - completadas);
    }

    /** Artistas, álbuns e músicas do Spotify mais ouvidos de um perfil. Períodos: 30d, 6m, 1a ou tudo. */
    public Map<String, Object> maisOuvidosPorUsername(String username, String periodo) {
        Long idUsuario = jdbc.sql("SELECT idusuario FROM usuario WHERE lower(username) = lower(:username)")
                .param("username", username).query(Long.class).optional()
                .orElseThrow(() -> new ErroNegocio(HttpStatus.NOT_FOUND, "Perfil não encontrado."));
        return maisOuvidos(idUsuario, periodo);
    }

    public Map<String, Object> maisOuvidos(long idUsuario, String periodo) {
        Instant agora = Instant.now();
        String normalizado = periodo == null ? "tudo" : periodo;
        Instant desde = switch (normalizado) {
            case "30d" -> agora.minus(30, ChronoUnit.DAYS);
            case "6m" -> agora.minus(182, ChronoUnit.DAYS);
            case "1a" -> agora.minus(365, ChronoUnit.DAYS);
            default -> {
                normalizado = "tudo";
                yield Instant.EPOCH;
            }
        };

        List<Map<String, Object>> artistas = jdbc.sql("""
                SELECT MIN(nomeartista) AS nome, CAST(NULL AS text) AS artista,
                       (array_agg(imagemcapa ORDER BY datareproducao DESC)
                            FILTER (WHERE imagemcapa IS NOT NULL AND imagemcapa <> ''))[1] AS capa,
                       COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes,
                       COALESCE(SUM(ouvido_ms), 0) / 60000 AS minutos
                  FROM reproducaomusical
                 WHERE idusuario = :usuario AND plataforma = 'spotify' AND datareproducao >= :desde
                   AND nomeartista IS NOT NULL AND nomeartista <> ''
                 GROUP BY lower(trim(nomeartista))
                 ORDER BY reproducoes DESC, minutos DESC, nome
                 LIMIT 10
                """).param("usuario", idUsuario).param("desde", desde)
                .query((rs, n) -> linhaMaisOuvido(rs)).list();

        List<Map<String, Object>> albuns = jdbc.sql("""
                SELECT MIN(nomealbum) AS nome, MIN(nomeartista) AS artista,
                       (array_agg(imagemcapa ORDER BY datareproducao DESC)
                            FILTER (WHERE imagemcapa IS NOT NULL AND imagemcapa <> ''))[1] AS capa,
                       COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes,
                       COALESCE(SUM(ouvido_ms), 0) / 60000 AS minutos
                  FROM reproducaomusical
                 WHERE idusuario = :usuario AND plataforma = 'spotify' AND datareproducao >= :desde
                   AND nomealbum IS NOT NULL AND nomealbum <> ''
                 GROUP BY lower(trim(nomealbum)), lower(trim(COALESCE(nomeartista, '')))
                 ORDER BY reproducoes DESC, minutos DESC, nome
                 LIMIT 10
                """).param("usuario", idUsuario).param("desde", desde)
                .query((rs, n) -> linhaMaisOuvido(rs)).list();

        List<Map<String, Object>> faixas = jdbc.sql("""
                SELECT MIN(nomefaixa) AS nome, MIN(nomeartista) AS artista,
                       (array_agg(imagemcapa ORDER BY datareproducao DESC)
                            FILTER (WHERE imagemcapa IS NOT NULL AND imagemcapa <> ''))[1] AS capa,
                       COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes,
                       COALESCE(SUM(ouvido_ms), 0) / 60000 AS minutos
                  FROM reproducaomusical
                 WHERE idusuario = :usuario AND plataforma = 'spotify' AND datareproducao >= :desde
                 GROUP BY lower(trim(nomefaixa)), lower(trim(COALESCE(nomeartista, '')))
                 ORDER BY reproducoes DESC, minutos DESC, nome
                 LIMIT 10
                """).param("usuario", idUsuario).param("desde", desde)
                .query((rs, n) -> linhaMaisOuvido(rs)).list();

        return Map.of("periodo", normalizado, "artistas", artistas, "albuns", albuns, "faixas", faixas);
    }

    private static Map<String, Object> linhaMaisOuvido(ResultSet rs) throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nome", rs.getString("nome"));
        String artista = rs.getString("artista");
        if (artista != null && !artista.isBlank()) m.put("artista", artista);
        String capa = rs.getString("capa");
        if (capa != null && !capa.isBlank()) m.put("capa", capa);
        m.put("reproducoes", rs.getLong("reproducoes"));
        m.put("minutos", rs.getLong("minutos"));
        return m;
    }

    public Map<String, Object> globalPorUsername(String username) {
        Long idUsuario = jdbc.sql("SELECT idusuario FROM usuario WHERE lower(username) = lower(:username)")
                .param("username", username).query(Long.class).optional()
                .orElseThrow(() -> new IllegalArgumentException("Perfil não encontrado."));
        return global(idUsuario);
    }

    public Map<String, Object> global(long idUsuario) {
        Map<String, Object> totais = jdbc.sql("""
                SELECT
                    COALESCE(SUM(ouvido_ms) FILTER (WHERE precisao_duracao = 'exata'), 0) AS minutos_exatos_ms,
                    COALESCE(SUM(ouvido_ms) FILTER (WHERE precisao_duracao = 'estimada'), 0) AS minutos_estimados_ms,
                    COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes_registradas,
                    COUNT(DISTINCT (lower(trim(nomefaixa)), lower(trim(COALESCE(nomeartista, ''))))) AS faixas_diferentes
                FROM reproducaomusical
                WHERE idusuario = :usuario
                """).param("usuario", idUsuario)
                .query((rs, n) -> Map.<String, Object>of(
                        "minutosExatos", rs.getLong("minutos_exatos_ms") / 60000,
                        "minutosEstimados", rs.getLong("minutos_estimados_ms") / 60000,
                        "reproducoesRegistradas", rs.getLong("reproducoes_registradas"),
                        "faixasDiferentes", rs.getLong("faixas_diferentes")))
                .single();

        List<Map<String, Object>> artistas = jdbc.sql("""
                SELECT MIN(nomeartista) AS nome, COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes,
                       COALESCE(SUM(ouvido_ms), 0) / 60000 AS minutos
                FROM reproducaomusical
                WHERE idusuario = :usuario AND nomeartista IS NOT NULL AND nomeartista <> ''
                GROUP BY lower(trim(nomeartista)) ORDER BY reproducoes DESC, minutos DESC, nome
                LIMIT 1
                """).param("usuario", idUsuario).query((rs, n) -> Map.<String, Object>of(
                        "nome", rs.getString("nome"),
                        "reproducoes", rs.getLong("reproducoes"),
                        "minutos", rs.getLong("minutos"))).list();

        List<Map<String, Object>> faixas = jdbc.sql("""
                SELECT MIN(nomefaixa) AS nome, COALESCE(MIN(nomeartista), '') AS artista,
                       COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes, COALESCE(SUM(ouvido_ms), 0) / 60000 AS minutos
                FROM reproducaomusical
                WHERE idusuario = :usuario
                GROUP BY lower(trim(nomefaixa)), lower(trim(COALESCE(nomeartista, '')))
                ORDER BY reproducoes DESC, minutos DESC, nome
                LIMIT 1
                """).param("usuario", idUsuario).query((rs, n) -> Map.<String, Object>of(
                        "nome", rs.getString("nome"),
                        "artista", rs.getString("artista"),
                        "reproducoes", rs.getLong("reproducoes"),
                        "minutos", rs.getLong("minutos"))).list();

        return Map.of(
                "totais", totais,
                "artistaMaisOuvido", artistas.isEmpty() ? Map.of() : artistas.get(0),
                "musicaMaisOuvida", faixas.isEmpty() ? Map.of() : faixas.get(0));
    }

    public List<Map<String, Object>> arquivo(long idUsuario) {
        return jdbc.sql("""
                SELECT EXTRACT(YEAR FROM datareproducao AT TIME ZONE 'America/Campo_Grande')::INTEGER AS ano,
                       EXTRACT(MONTH FROM datareproducao AT TIME ZONE 'America/Campo_Grande')::INTEGER AS mes,
                       COALESCE(SUM(ouvido_ms) FILTER (WHERE precisao_duracao = 'exata'), 0) / 60000 AS minutos_exatos,
                       COALESCE(SUM(ouvido_ms) FILTER (WHERE precisao_duracao = 'estimada'), 0) / 60000 AS minutos_estimados,
                       COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes
                FROM reproducaomusical
                WHERE idusuario = :usuario
                GROUP BY ano, mes
                ORDER BY ano DESC, mes DESC
                """).param("usuario", idUsuario).query((rs, n) -> Map.<String, Object>of(
                        "ano", rs.getInt("ano"),
                        "mes", rs.getInt("mes"),
                        "minutosExatos", rs.getLong("minutos_exatos"),
                        "minutosEstimados", rs.getLong("minutos_estimados"),
                        "reproducoes", rs.getLong("reproducoes"))).list();
    }

    public Map<String, Object> mesPorUsername(String username, int ano, int mes) {
        Long idUsuario = jdbc.sql("SELECT idusuario FROM usuario WHERE lower(username) = lower(:username)")
                .param("username", username).query(Long.class).optional()
                .orElseThrow(() -> new IllegalArgumentException("Perfil não encontrado."));
        return mes(idUsuario, ano, mes);
    }

    public Map<String, Object> mes(long idUsuario, int ano, int mes) {
        YearMonth periodo = YearMonth.of(ano, mes);
        var inicio = periodo.atDay(1).atStartOfDay(java.time.ZoneId.of("America/Campo_Grande")).toInstant();
        var fim = periodo.plusMonths(1).atDay(1).atStartOfDay(java.time.ZoneId.of("America/Campo_Grande")).toInstant();

        Map<String, Object> totais = jdbc.sql("""
                SELECT COALESCE(SUM(ouvido_ms) FILTER (WHERE precisao_duracao = 'exata'), 0) / 60000 AS minutos_exatos,
                       COALESCE(SUM(ouvido_ms) FILTER (WHERE precisao_duracao = 'estimada'), 0) / 60000 AS minutos_estimados,
                       COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes
                FROM reproducaomusical
                WHERE idusuario = :usuario AND datareproducao >= :inicio AND datareproducao < :fim
                """).param("usuario", idUsuario).param("inicio", inicio).param("fim", fim)
                .query((rs, n) -> Map.<String, Object>of(
                        "minutosExatos", rs.getLong("minutos_exatos"),
                        "minutosEstimados", rs.getLong("minutos_estimados"),
                        "reproducoes", rs.getLong("reproducoes"))).single();

        List<Map<String, Object>> topArtistas = jdbc.sql("""
                SELECT MIN(nomeartista) AS nome, COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes,
                       COALESCE(SUM(ouvido_ms), 0) / 60000 AS minutos
                FROM reproducaomusical
                WHERE idusuario = :usuario AND datareproducao >= :inicio AND datareproducao < :fim
                  AND nomeartista IS NOT NULL AND nomeartista <> ''
                GROUP BY lower(trim(nomeartista)) ORDER BY reproducoes DESC, minutos DESC, nome LIMIT 5
                """).param("usuario", idUsuario).param("inicio", inicio).param("fim", fim)
                .query((rs, n) -> Map.<String, Object>of(
                        "nome", rs.getString("nome"),
                        "reproducoes", rs.getLong("reproducoes"),
                        "minutos", rs.getLong("minutos"))).list();

        List<Map<String, Object>> topMusicas = jdbc.sql("""
                SELECT MIN(nomefaixa) AS nome, COALESCE(MIN(nomeartista), '') AS artista,
                       COUNT(*) FILTER (WHERE origem_registro <> 'player') AS reproducoes, COALESCE(SUM(ouvido_ms), 0) / 60000 AS minutos
                FROM reproducaomusical
                WHERE idusuario = :usuario AND datareproducao >= :inicio AND datareproducao < :fim
                GROUP BY lower(trim(nomefaixa)), lower(trim(COALESCE(nomeartista, '')))
                ORDER BY reproducoes DESC, minutos DESC, nome LIMIT 5
                """).param("usuario", idUsuario).param("inicio", inicio).param("fim", fim)
                .query((rs, n) -> Map.<String, Object>of(
                        "nome", rs.getString("nome"),
                        "artista", rs.getString("artista"),
                        "reproducoes", rs.getLong("reproducoes"),
                        "minutos", rs.getLong("minutos"))).list();

        return Map.of("ano", ano, "mes", mes, "totais", totais,
                "topArtistas", topArtistas, "topMusicas", topMusicas);
    }
}
