package br.edu.ifms.soundprofile.biblioteca;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class BibliotecaRepository {

    private final JdbcClient jdbc;

    public BibliotecaRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record AlbumBiblioteca(
            long idAlbum,
            String slug,
            String titulo,
            String artista,
            String capa,
            Integer ano,
            String status,
            OffsetDateTime atualizadoEm) {
    }

    public List<AlbumBiblioteca> listar(long idUsuario, String status) {
        return jdbc.sql("""
                SELECT a.idalbum, a.slug, a.titulo, ar.nome AS artista, a.capa, a.ano,
                       b.status, b.atualizadoem
                  FROM bibliotecaalbum b
                  JOIN album a ON a.idalbum = b.idalbum
                  JOIN artista ar ON ar.idartista = a.idartista
                 WHERE b.idusuario = :idUsuario
                   AND (CAST(:status AS text) IS NULL OR b.status = :status)
                 ORDER BY b.atualizadoem DESC, LOWER(a.titulo)
                """)
            .param("idUsuario", idUsuario)
            .param("status", status)
            .query((rs, n) -> new AlbumBiblioteca(
                rs.getLong("idalbum"),
                rs.getString("slug"),
                rs.getString("titulo"),
                rs.getString("artista"),
                rs.getString("capa"),
                (Integer) rs.getObject("ano"),
                rs.getString("status"),
                rs.getObject("atualizadoem", OffsetDateTime.class)))
            .list();
    }

    public boolean salvarStatus(long idUsuario, long idAlbum, String status) {
        return jdbc.sql("""
                INSERT INTO bibliotecaalbum (idusuario, idalbum, status)
                SELECT :idUsuario, idalbum, :status
                  FROM album
                 WHERE idalbum = :idAlbum
                ON CONFLICT (idusuario, idalbum)
                DO UPDATE SET status = EXCLUDED.status, atualizadoem = now()
                RETURNING idbiblioteca
                """)
            .param("idUsuario", idUsuario)
            .param("idAlbum", idAlbum)
            .param("status", status)
            .query(Long.class)
            .optional()
            .isPresent();
    }

    public void remover(long idUsuario, long idAlbum) {
        jdbc.sql("DELETE FROM bibliotecaalbum WHERE idusuario = :idUsuario AND idalbum = :idAlbum")
            .param("idUsuario", idUsuario)
            .param("idAlbum", idAlbum)
            .update();
    }
}
