package br.edu.ifms.soundprofile.spotify;

import java.time.OffsetDateTime;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class SpotifyOAuthRepository {

    private final JdbcClient jdbc;

    public SpotifyOAuthRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record Conta(
            long idUsuario,
            String spotifyId,
            String nomeExibicao,
            String accessToken,
            String refreshToken,
            OffsetDateTime expiraEm,
            OffsetDateTime conectadaEm) {
    }

    public void salvarEstado(String estado, long idUsuario) {
        jdbc.sql("""
                INSERT INTO SpotifyOAuthEstado (estado, idUsuario, expiraEm)
                VALUES (:estado, :idUsuario, now() + interval '10 minutes')
                """)
                .param("estado", estado)
                .param("idUsuario", idUsuario)
                .update();
    }

    public Optional<Long> consumirEstado(String estado) {
        return jdbc.sql("""
                DELETE FROM SpotifyOAuthEstado
                 WHERE estado = :estado AND expiraEm > now()
                RETURNING idUsuario
                """)
                .param("estado", estado)
                .query(Long.class)
                .optional();
    }

    public void salvarConta(long idUsuario, String spotifyId, String nomeExibicao,
            String accessToken, String refreshToken, OffsetDateTime expiraEm) {
        jdbc.sql("""
                INSERT INTO SpotifyConta
                    (idUsuario, spotifyId, nomeExibicao, accessToken, refreshToken, expiraEm, conectadaEm)
                VALUES
                    (:idUsuario, :spotifyId, :nomeExibicao, :accessToken, :refreshToken, :expiraEm, now())
                ON CONFLICT (idUsuario) DO UPDATE SET
                    spotifyId = EXCLUDED.spotifyId,
                    nomeExibicao = EXCLUDED.nomeExibicao,
                    accessToken = EXCLUDED.accessToken,
                    refreshToken = EXCLUDED.refreshToken,
                    expiraEm = EXCLUDED.expiraEm
                """)
                .param("idUsuario", idUsuario)
                .param("spotifyId", spotifyId)
                .param("nomeExibicao", nomeExibicao)
                .param("accessToken", accessToken)
                .param("refreshToken", refreshToken)
                .param("expiraEm", expiraEm)
                .update();
    }

    public Optional<Conta> buscarConta(long idUsuario) {
        return jdbc.sql("""
                SELECT idUsuario, spotifyId, nomeExibicao, accessToken, refreshToken, expiraEm, conectadaEm
                  FROM SpotifyConta
                 WHERE idUsuario = :idUsuario
                """)
                .param("idUsuario", idUsuario)
                .query((rs, n) -> new Conta(
                        rs.getLong("idUsuario"),
                        rs.getString("spotifyId"),
                        rs.getString("nomeExibicao"),
                        rs.getString("accessToken"),
                        rs.getString("refreshToken"),
                        rs.getObject("expiraEm", OffsetDateTime.class),
                        rs.getObject("conectadaEm", OffsetDateTime.class)))
                .optional();
    }

    public void atualizarTokens(long idUsuario, String accessToken, String refreshToken, OffsetDateTime expiraEm) {
        jdbc.sql("""
                UPDATE SpotifyConta
                   SET accessToken = :accessToken,
                       refreshToken = :refreshToken,
                       expiraEm = :expiraEm
                 WHERE idUsuario = :idUsuario
                """)
                .param("idUsuario", idUsuario)
                .param("accessToken", accessToken)
                .param("refreshToken", refreshToken)
                .param("expiraEm", expiraEm)
                .update();
    }

    public void desconectar(long idUsuario) {
        jdbc.sql("DELETE FROM SpotifyConta WHERE idUsuario = :idUsuario")
                .param("idUsuario", idUsuario)
                .update();
    }
}
