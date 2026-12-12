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
            boolean favorito,
            OffsetDateTime atualizadoEm) {
    }

    public List<AlbumBiblioteca> listar(long idUsuario, String status) {
        return jdbc.sql("""
                SELECT a.idalbum, a.slug, a.titulo, ar.nome AS artista, a.capa, a.ano::int AS ano,
                       CASE WHEN b.status = 'FAVORITO' THEN 'QUERO_OUVIR' ELSE b.status END AS status,
                       EXISTS (
                           SELECT 1 FROM favorito f
                            WHERE f.idusuario = b.idusuario AND f.idalbum = b.idalbum
                       ) AS favorito,
                       b.atualizadoem
                  FROM bibliotecaalbum b
                  JOIN album a ON a.idalbum = b.idalbum
                  JOIN artista ar ON ar.idartista = a.idartista
                 WHERE b.idusuario = :idUsuario
                   AND (
                       CAST(:status AS text) IS NULL
                       OR (:status = 'FAVORITO' AND EXISTS (
                           SELECT 1 FROM favorito f
                            WHERE f.idusuario = b.idusuario AND f.idalbum = b.idalbum
                       ))
                       OR (:status = 'QUERO_OUVIR' AND b.status IN ('QUERO_OUVIR', 'FAVORITO'))
                       OR (CAST(:status AS text) NOT IN ('FAVORITO', 'QUERO_OUVIR') AND b.status = :status)
                   )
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
                rs.getBoolean("favorito"),
                rs.getObject("atualizadoem", OffsetDateTime.class)))
            .list();
    }

    public record MusicaBiblioteca(long idMusica, String slug, String titulo, Integer faixa, String status) {
    }

    public List<MusicaBiblioteca> listarMusicas(long idUsuario, long idAlbum) {
        return jdbc.sql("""
                SELECT m.idmusica, m.slug, m.titulo, m.faixa, bm.status
                  FROM musica m
                  JOIN bibliotecaalbum b ON b.idalbum = m.idalbum AND b.idusuario = :idUsuario
                  LEFT JOIN bibliotecamusica bm
                    ON bm.idmusica = m.idmusica AND bm.idusuario = :idUsuario
                 WHERE m.idalbum = :idAlbum
                 ORDER BY m.faixa NULLS LAST, m.titulo
                """)
            .param("idUsuario", idUsuario)
            .param("idAlbum", idAlbum)
            .query((rs, n) -> {
                Number faixa = (Number) rs.getObject("faixa");
                return new MusicaBiblioteca(
                    rs.getLong("idmusica"), rs.getString("slug"), rs.getString("titulo"),
                    faixa == null ? null : faixa.intValue(), rs.getString("status"));
            })
            .list();
    }

    public boolean salvarStatusMusica(long idUsuario, long idMusica, String status) {
        return jdbc.sql("""
                INSERT INTO bibliotecamusica (idusuario, idalbum, idmusica, status)
                SELECT :idUsuario, m.idalbum, m.idmusica, :status
                  FROM musica m
                  JOIN bibliotecaalbum b ON b.idalbum = m.idalbum AND b.idusuario = :idUsuario
                 WHERE m.idmusica = :idMusica AND m.idalbum IS NOT NULL
                ON CONFLICT (idusuario, idmusica)
                DO UPDATE SET status = EXCLUDED.status, atualizadoem = now()
                RETURNING idbibliotecamusica
                """)
            .param("idUsuario", idUsuario)
            .param("idMusica", idMusica)
            .param("status", status)
            .query(Long.class)
            .optional()
            .isPresent();
    }

    public void removerMusica(long idUsuario, long idMusica) {
        jdbc.sql("DELETE FROM bibliotecamusica WHERE idusuario = :idUsuario AND idmusica = :idMusica")
            .param("idUsuario", idUsuario)
            .param("idMusica", idMusica)
            .update();
    }

    public void atualizarStatusAlbumPeloProgresso(long idUsuario, long idMusica) {
        jdbc.sql("""
                UPDATE bibliotecaalbum b
                   SET status = CASE
                       WHEN EXISTS (
                           SELECT 1 FROM musica m
                           WHERE m.idalbum = b.idalbum
                       ) AND NOT EXISTS (
                           SELECT 1 FROM musica m
                           LEFT JOIN bibliotecamusica bm
                             ON bm.idmusica = m.idmusica AND bm.idusuario = b.idusuario
                           WHERE m.idalbum = b.idalbum
                             AND COALESCE(bm.status, '') <> 'JA_OUVI'
                       ) THEN 'JA_OUVI'
                       WHEN b.status = 'QUERO_OUVIR' AND EXISTS (
                           SELECT 1 FROM bibliotecamusica bm
                           JOIN musica ouvida ON ouvida.idmusica = bm.idmusica
                           WHERE bm.idusuario = b.idusuario
                             AND bm.idalbum = b.idalbum
                             AND bm.status = 'JA_OUVI'
                       ) THEN 'OUVINDO'
                       ELSE b.status
                   END,
                   atualizadoem = now()
                  FROM musica m
                 WHERE m.idmusica = :idMusica
                   AND b.idalbum = m.idalbum
                   AND b.idusuario = :idUsuario
                """)
            .param("idUsuario", idUsuario)
            .param("idMusica", idMusica)
            .update();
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
            .map(id -> true)
            .orElse(false);
    }

    public void remover(long idUsuario, long idAlbum) {
        jdbc.sql("DELETE FROM bibliotecaalbum WHERE idusuario = :idUsuario AND idalbum = :idAlbum")
            .param("idUsuario", idUsuario)
            .param("idAlbum", idAlbum)
            .update();
        // O progresso por música também sai, para o álbum voltar "do zero" se for adicionado de novo.
        jdbc.sql("DELETE FROM bibliotecamusica WHERE idusuario = :idUsuario AND idalbum = :idAlbum")
            .param("idUsuario", idUsuario)
            .param("idAlbum", idAlbum)
            .update();
        jdbc.sql("DELETE FROM favorito WHERE idusuario = :idUsuario AND idalbum = :idAlbum")
            .param("idUsuario", idUsuario)
            .param("idAlbum", idAlbum)
            .update();
    }
}
