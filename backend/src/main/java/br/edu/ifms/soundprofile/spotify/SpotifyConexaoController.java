package br.edu.ifms.soundprofile.spotify;

import java.net.URI;
import java.util.Map;

import br.edu.ifms.soundprofile.security.UsuarioAtual;
import br.edu.ifms.soundprofile.security.UsuarioLogado;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/spotify/conectar")
public class SpotifyConexaoController {
    private final SpotifyConexaoService conexao;

    public SpotifyConexaoController(SpotifyConexaoService conexao) {
        this.conexao = conexao;
    }

    @GetMapping("/iniciar")
    public Map<String, String> iniciar() {
        UsuarioLogado usuario = UsuarioAtual.exigir();
        return Map.of("url", conexao.criarUrlAutorizacao(usuario.idUsuario()));
    }

    /** Callback público do Spotify: o parâmetro state recupera com segurança o usuário que iniciou o fluxo. */
    @GetMapping("/callback")
    public ResponseEntity<Void> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error) {
        String destino = error == null
                ? conexao.concluirAutorizacao(code, state)
                : conexao.frontendResultado("spotify_cancelado");
        return ResponseEntity.status(302).location(URI.create(destino)).build();
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return conexao.status(UsuarioAtual.exigir().idUsuario());
    }

    @GetMapping("/observar")
    public Map<String, Object> observar() {
        return conexao.observarReproducaoAtual(UsuarioAtual.exigir().idUsuario());
    }

    @GetMapping("/sincronizar")
    public Map<String, Object> sincronizar() {
        return conexao.sincronizarRecentes(UsuarioAtual.exigir().idUsuario());
    }

    @GetMapping("/estatisticas")
    public Object estatisticas() {
        return conexao.estatisticas(UsuarioAtual.exigir().idUsuario());
    }

    @DeleteMapping
    public ResponseEntity<Void> desconectar() {
        conexao.desconectar(UsuarioAtual.exigir().idUsuario());
        return ResponseEntity.noContent().build();
    }
}
