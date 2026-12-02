package br.edu.ifms.soundprofile.spotify;

import br.edu.ifms.soundprofile.security.UsuarioAtual;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/spotify")
public class SpotifyOAuthController {

    private final SpotifyOAuthService service;

    public SpotifyOAuthController(SpotifyOAuthService service) {
        this.service = service;
    }

    @GetMapping("/conectar")
    public RespostaConexao conectar() {
        long idUsuario = UsuarioAtual.exigir().idUsuario();
        return new RespostaConexao(service.iniciarConexao(idUsuario));
    }

    @GetMapping("/conectar/callback")
    public ResponseEntity<Void> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error) {
        String destino = service.concluirConexao(code, state, error);
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(destino)).build();
    }

    @GetMapping("/conectar/status")
    public SpotifyOAuthService.StatusConexao status() {
        return service.status(UsuarioAtual.exigir().idUsuario());
    }

    @GetMapping("/estatisticas")
    public SpotifyOAuthService.Estatisticas estatisticas(
            @RequestParam(defaultValue = "medium_term") String periodo) {
        return service.obterEstatisticas(UsuarioAtual.exigir().idUsuario(), periodo);
    }

    @PostMapping("/desconectar")
    public ResponseEntity<Void> desconectar() {
        service.desconectar(UsuarioAtual.exigir().idUsuario());
        return ResponseEntity.noContent().build();
    }

    public record RespostaConexao(String url) {}
}
