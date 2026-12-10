package br.edu.ifms.soundprofile.musica;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class ReproducaoSpotifyImportadaTest {

    private static final Instant AGORA = Instant.parse("2026-12-10T12:00:00Z");
    private static final String ID = "4uLU6hMCjMI75M1A2tKUQC";

    private static ReproducaoSpotifyImportada item(String fim, long ms, String id, String nome) {
        return new ReproducaoSpotifyImportada(fim, ms, id, nome, "Artista", "Álbum");
    }

    @Test
    void aceitaReproducaoValidaEGeraChaveEstavel() {
        var linha = item("2025-03-01T10:00:00Z", 180_000, ID, "Música").normalizar(AGORA);

        assertThat(linha).isPresent();
        assertThat((String) linha.get().get("chave")).startsWith("export:").hasSize(7 + 64);
        assertThat(item("2025-03-01T10:00:00Z", 180_000, ID, "Música").normalizar(AGORA).get().get("chave"))
                .isEqualTo(linha.get().get("chave"));
    }

    @Test
    void ignoraDadosInvalidos() {
        assertThat(item("2025-03-01T10:00:00Z", 0, ID, "Música").normalizar(AGORA)).isEmpty();
        assertThat(item("2025-03-01T10:00:00Z", 90_000_000, ID, "Música").normalizar(AGORA)).isEmpty();
        assertThat(item("lixo", 1_000, ID, "Música").normalizar(AGORA)).isEmpty();
        assertThat(item("2001-01-01T00:00:00Z", 1_000, ID, "Música").normalizar(AGORA)).isEmpty();
        assertThat(item("2030-01-01T00:00:00Z", 1_000, ID, "Música").normalizar(AGORA)).isEmpty();
        assertThat(item("2025-03-01T10:00:00Z", 1_000, ID, "   ").normalizar(AGORA)).isEmpty();
        assertThat(item("2025-03-01T10:00:00Z", 1_000, ID, null).normalizar(AGORA)).isEmpty();
    }

    @Test
    void idMalformadoEAlbumVazioViramNulos() {
        var linha = new ReproducaoSpotifyImportada("2025-03-01T10:00:00Z", 1_000, "id inválido!", "Música", "Artista", " ")
                .normalizar(AGORA);

        assertThat(linha).isPresent();
        assertThat(linha.get().get("idfaixa")).isNull();
        assertThat(linha.get().get("album")).isNull();
    }

    @Test
    void truncaTextosMuitoLongos() {
        var linha = item("2025-03-01T10:00:00Z", 1_000, null, "a".repeat(900)).normalizar(AGORA);

        assertThat(linha).isPresent();
        assertThat((String) linha.get().get("nome")).hasSize(500);
    }

    @Test
    void semIdAChaveIgnoraMaiusculas() {
        var a = new ReproducaoSpotifyImportada("2025-03-01T10:00:00Z", 1_000, null, "Música", "ARTISTA", null);
        var b = new ReproducaoSpotifyImportada("2025-03-01T10:00:00Z", 1_000, null, "música", "artista", null);

        assertThat(a.normalizar(AGORA).get().get("chave")).isEqualTo(b.normalizar(AGORA).get().get("chave"));
    }
}
