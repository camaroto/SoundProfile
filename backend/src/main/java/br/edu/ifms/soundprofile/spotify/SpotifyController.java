
package br.edu.ifms.soundprofile.spotify;

import java.util.List;

import br.edu.ifms.soundprofile.security.UsuarioAtual;
import br.edu.ifms.soundprofile.security.UsuarioLogado;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyImportacaoDTO;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyMusicaDTO;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyArtistaDTO;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyMusicaImportadaDTO;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyAlbumDTO;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/spotify")
public class SpotifyController {

    private final SpotifyService spotifyService;

    public SpotifyController(SpotifyService spotifyService) {
        this.spotifyService = spotifyService;
    }

    @GetMapping("/search")
    public List<SpotifyMusicaDTO> pesquisar(
            @RequestParam String q
    ) {
        return spotifyService.pesquisarMusicas(q);
    }

    @GetMapping("/albuns/search")
    public List<SpotifyAlbumDTO> pesquisarAlbuns(@RequestParam String q) {
        return spotifyService.pesquisarAlbuns(q);
    }

    @PostMapping("/albuns/{spotifyId}/importar")
    public SpotifyAlbumDTO importarAlbum(@PathVariable String spotifyId) {
        UsuarioAtual.exigir();
        return spotifyService.importarAlbum(spotifyId);
    }

    @GetMapping("/artistas/search")
    public List<SpotifyArtistaDTO> pesquisarArtistas(@RequestParam String q) {
        return spotifyService.pesquisarArtistas(q);
    }

    @PostMapping("/artistas/{spotifyId}/importar")
    public SpotifyArtistaDTO importarArtista(@PathVariable String spotifyId) {
        UsuarioAtual.exigir();
        return spotifyService.importarArtista(spotifyId);
    }

    @PostMapping("/artistas/{idArtista}/albuns/sincronizar")
    public int sincronizarAlbunsArtista(@PathVariable long idArtista) {
        return spotifyService.garantirAlbunsDoArtista(idArtista);
    }

    /** Botão "Avaliar": importa só esta música e devolve o slug dela no catálogo. Exige login. */
    @PostMapping("/musicas/{spotifyId}/importar")
    public SpotifyMusicaImportadaDTO importarMusica(@PathVariable String spotifyId) {
        UsuarioLogado usuario = UsuarioAtual.exigir();

        return spotifyService.importarMusica(spotifyId, usuario.idUsuario());
    }

    /** Sincroniza as faixas que ainda faltam no catálogo para este álbum. */
    @PostMapping("/albuns/{idAlbum}/faixas/sincronizar")
    public int sincronizarFaixasAlbum(@PathVariable long idAlbum) {
        return spotifyService.garantirFaixasDoAlbum(idAlbum);
    }

    @PostMapping("/import")
    public SpotifyImportacaoDTO importar(
            @RequestParam String q
    ) {
        UsuarioLogado usuario = UsuarioAtual.exigir();

        return spotifyService.importarMusicas(
                q,
                usuario.idUsuario()
        );
    }
}