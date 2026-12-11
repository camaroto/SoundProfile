package br.edu.ifms.soundprofile.musica;

import java.util.List;
import java.util.Map;
import java.io.IOException;

import br.edu.ifms.soundprofile.security.UsuarioAtual;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/estatisticas-musicais")
public class EstatisticasMusicaisController {
    private final EstatisticasMusicaisService estatisticas;

    public EstatisticasMusicaisController(EstatisticasMusicaisService estatisticas) {
        this.estatisticas = estatisticas;
    }

    @GetMapping("/publico/{username}")
    public Map<String, Object> globalPublico(@PathVariable String username) {
        return estatisticas.globalPorUsername(username);
    }

    @GetMapping("/publico/{username}/mais-ouvidos")
    public Map<String, Object> maisOuvidosPublico(@PathVariable String username,
            @RequestParam(name = "periodo", defaultValue = "tudo") String periodo) {
        return estatisticas.maisOuvidosPorUsername(username, periodo);
    }

    @GetMapping("/publico/{username}/{ano}/{mes}")
    public Map<String, Object> mesPublico(@PathVariable String username, @PathVariable int ano, @PathVariable int mes) {
        return estatisticas.mesPorUsername(username, ano, mes);
    }

    @GetMapping("/global")
    public Map<String, Object> global() {
        return estatisticas.global(UsuarioAtual.exigir().idUsuario());
    }

    @PostMapping("/importar/youtube-music")
    public Map<String, Object> importarYoutube(@RequestPart("arquivo") MultipartFile arquivo) throws IOException {
        if (arquivo.isEmpty() || arquivo.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Envie um JSON de até 5 MB.");
        }
        var json = tools.jackson.databind.json.JsonMapper.builder().build().readTree(arquivo.getBytes());
        return estatisticas.importarHistoricoYoutube(UsuarioAtual.exigir().idUsuario(), json);
    }

    @PostMapping("/importar/spotify")
    public Map<String, Object> importarSpotify(@RequestBody List<ReproducaoSpotifyImportada> reproducoes) {
        return estatisticas.importarHistoricoSpotify(UsuarioAtual.exigir().idUsuario(), reproducoes);
    }

    @GetMapping("/arquivo")
    public List<Map<String, Object>> arquivo() {
        return estatisticas.arquivo(UsuarioAtual.exigir().idUsuario());
    }

    @GetMapping("/{ano}/{mes}")
    public Map<String, Object> mes(@PathVariable int ano, @PathVariable int mes) {
        return estatisticas.mes(UsuarioAtual.exigir().idUsuario(), ano, mes);
    }
}
