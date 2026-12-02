package br.edu.ifms.soundprofile.musica;

import java.time.YearMonth;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** Consolida reproduções de todas as plataformas em uma única visão por usuário. */
@Service
public class EstatisticasMusicaisService {
    private final JdbcClient jdbc;

    public EstatisticasMusicaisService(JdbcClient jdbc) {
        this.jdbc = jdbc;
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
                ORDER BY reproducoes DESC, minutos DESC, nomefaixa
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
