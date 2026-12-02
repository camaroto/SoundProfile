package br.edu.ifms.soundprofile.musica;

import java.util.List;
import java.util.Map;\nimport java.io.IOException;

import br.edu.ifms.soundprofile.security.UsuarioAtual;
import org.springframework.web.bind.annotation.GetMapping;\nimport org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.RequestPart;\nimport org.springframework.web.multipart.MultipartFile;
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
        Long idUsuario = org.springframework.jdbc.core.JdbcTemplate.class == null ? null : null;
        return estatisticas.globalPorUsername(username);
    }

    @GetMapping("/global")
    public Map<String, Object> global() {
        return estatisticas.global(UsuarioAtual.exigir().idUsuario());
    }

    @PostMapping("/importar/youtube-music")\n    public Map<String, Object> importarYoutube(@RequestPart("arquivo") MultipartFile arquivo) throws IOException {\n        if (arquivo.isEmpty() || arquivo.getSize() > 5 * 1024 * 1024) {\n            throw new IllegalArgumentException("Envie um JSON de até 5 MB.");\n        }\n        var json = tools.jackson.databind.json.JsonMapper.builder().build().readTree(arquivo.getBytes());\n        return estatisticas.importarHistoricoYoutube(UsuarioAtual.exigir().idUsuario(), json);\n    }\n\n    @GetMapping("/arquivo")
    public List<Map<String, Object>> arquivo() {
        return estatisticas.arquivo(UsuarioAtual.exigir().idUsuario());
    }

    @GetMapping("/{ano}/{mes}")
    public Map<String, Object> mes(@PathVariable int ano, @PathVariable int mes) {
        return estatisticas.mes(UsuarioAtual.exigir().idUsuario(), ano, mes);
    }
}
