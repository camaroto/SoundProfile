package br.edu.ifms.soundprofile.biblioteca;

import br.edu.ifms.soundprofile.security.UsuarioAtual;
import br.edu.ifms.soundprofile.biblioteca.BibliotecaRepository.AlbumBiblioteca;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/biblioteca/albuns")
public class BibliotecaController {

    private final BibliotecaService service;

    public BibliotecaController(BibliotecaService service) {
        this.service = service;
    }

    @GetMapping
    public List<AlbumBiblioteca> listar(@RequestParam(required = false) String status) {
        return service.listar(UsuarioAtual.exigir().idUsuario(), status);
    }

    @GetMapping("/{idAlbum}/musicas")
    public List<BibliotecaRepository.MusicaBiblioteca> listarMusicas(@PathVariable long idAlbum) {
        return service.listarMusicas(UsuarioAtual.exigir().idUsuario(), idAlbum);
    }

    @DeleteMapping("/musicas/{idMusica}")
    public ResponseEntity<Void> removerMusica(@PathVariable long idMusica) {
        service.removerMusica(UsuarioAtual.exigir().idUsuario(), idMusica);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/musicas/{idMusica}")
    public ResponseEntity<Void> salvarStatusMusica(
            @PathVariable long idMusica,
            @RequestBody StatusRequest request) {
        service.salvarStatusMusica(UsuarioAtual.exigir().idUsuario(), idMusica, request.status());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{idAlbum}")
    public ResponseEntity<Void> salvar(
            @PathVariable long idAlbum,
            @RequestBody StatusRequest request) {
        service.salvarStatus(UsuarioAtual.exigir().idUsuario(), idAlbum, request.status());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{idAlbum}")
    public ResponseEntity<Void> remover(@PathVariable long idAlbum) {
        service.remover(UsuarioAtual.exigir().idUsuario(), idAlbum);
        return ResponseEntity.noContent().build();
    }

    public record StatusRequest(String status) {
    }
}
