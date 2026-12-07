package br.edu.ifms.soundprofile.musica;

import java.net.URI;
import java.util.Map;

import br.edu.ifms.soundprofile.security.UsuarioAtual;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/soundcloud/conectar")
public class SoundCloudConexaoController {
    private final SoundCloudConexaoService service;
    public SoundCloudConexaoController(SoundCloudConexaoService service) { this.service = service; }

    @GetMapping("/iniciar")
    public Map<String, String> iniciar() {
        return Map.of("url", service.iniciar(UsuarioAtual.exigir().idUsuario()));
    }

    @GetMapping("/callback")
    public ResponseEntity<Void> callback(@RequestParam(required = false) String code,
            @RequestParam(required = false) String state, @RequestParam(required = false) String error) {
        String destino = error == null ? service.callback(code, state)
                : "https://soundprofile-nine.vercel.app/perfil/editar?soundcloud=cancelado";
        return ResponseEntity.status(302).location(URI.create(destino)).build();
    }

    @GetMapping("/status")
    public Map<String, Object> status() { return service.status(UsuarioAtual.exigir().idUsuario()); }

    @GetMapping("/sincronizar")
    public Map<String, Object> sincronizar() { return service.sincronizar(UsuarioAtual.exigir().idUsuario()); }

    @DeleteMapping
    public ResponseEntity<Void> desconectar() {
        service.desconectar(UsuarioAtual.exigir().idUsuario());
        return ResponseEntity.noContent().build();
    }
}
