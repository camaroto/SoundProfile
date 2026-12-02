package br.edu.ifms.soundprofile.biblioteca;

import br.edu.ifms.soundprofile.comum.ErroNegocio;
import br.edu.ifms.soundprofile.biblioteca.BibliotecaRepository.AlbumBiblioteca;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BibliotecaService {

    private static final Set<String> STATUS_VALIDOS =
        Set.of("QUERO_OUVIR", "OUVINDO", "JA_OUVI", "FAVORITO");

    private final BibliotecaRepository repository;

    public BibliotecaService(BibliotecaRepository repository) {
        this.repository = repository;
    }

    public List<AlbumBiblioteca> listar(long idUsuario, String status) {
        String filtro = status == null || status.isBlank() ? null : status.trim().toUpperCase();
        if (filtro != null && !STATUS_VALIDOS.contains(filtro)) {
            throw new ErroNegocio(HttpStatus.BAD_REQUEST, "Filtro de biblioteca inválido.");
        }
        return repository.listar(idUsuario, filtro);
    }

    public List<BibliotecaRepository.MusicaBiblioteca> listarMusicas(long idUsuario, long idAlbum) {
        if (idAlbum <= 0) throw new ErroNegocio(HttpStatus.BAD_REQUEST, "Álbum inválido.");
        return repository.listarMusicas(idUsuario, idAlbum);
    }

    @Transactional
    public void salvarStatusMusica(long idUsuario, long idMusica, String status) {
        String valor = status == null ? "" : status.trim().toUpperCase();
        if (!Set.of("QUERO_OUVIR", "JA_OUVI").contains(valor)) {
            throw new ErroNegocio(HttpStatus.BAD_REQUEST, "Selecione uma situação válida para a música.");
        }
        if (idMusica <= 0 || !repository.salvarStatusMusica(idUsuario, idMusica, valor)) {
            throw new ErroNegocio(HttpStatus.NOT_FOUND, "Adicione o álbum à biblioteca antes de marcar suas músicas.");
        }
        repository.atualizarStatusAlbumPeloProgresso(idUsuario, idMusica);
    }

    @Transactional
    public void removerMusica(long idUsuario, long idMusica) {
        if (idMusica <= 0) throw new ErroNegocio(HttpStatus.BAD_REQUEST, "Música inválida.");
        repository.removerMusica(idUsuario, idMusica);
    }

    @Transactional
    public void salvarStatus(long idUsuario, long idAlbum, String status) {
        String valor = status == null ? "" : status.trim().toUpperCase();
        if (!STATUS_VALIDOS.contains(valor)) {
            throw new ErroNegocio(HttpStatus.BAD_REQUEST, "Selecione um status válido.");
        }
        if (idAlbum <= 0 || !repository.salvarStatus(idUsuario, idAlbum, valor)) {
            throw new ErroNegocio(HttpStatus.NOT_FOUND, "Álbum não encontrado.");
        }
    }

    @Transactional
    public void remover(long idUsuario, long idAlbum) {
        if (idAlbum <= 0) {
            throw new ErroNegocio(HttpStatus.BAD_REQUEST, "Álbum inválido.");
        }
        repository.remover(idUsuario, idAlbum);
    }
}
