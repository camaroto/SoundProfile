
package br.edu.ifms.soundprofile.spotify;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import br.edu.ifms.soundprofile.spotify.dto.SpotifyImportacaoDTO;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyMusicaDTO;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyMusicaImportadaDTO;
import br.edu.ifms.soundprofile.spotify.dto.SpotifyAlbumDTO;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;

import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class SpotifyService {

    private final RestClient spotifyRestClient;
    private final SpotifyTokenService tokenService;
    private final SpotifyRepository repository;
    private final DeezerClient deezer;

    private static final int LIMITE_IMPORTACOES_POR_HORA = 60;
    private static final long INTERVALO_SINCRONIZACAO_ALBUM_MS = 30 * 60 * 1000L;
    private final Map<String, Long> ultimasSincronizacoesAlbum = new ConcurrentHashMap<>();
    private final Map<String, Long> ultimasSincronizacoesArtista = new ConcurrentHashMap<>();

    public SpotifyService(
            RestClient spotifyRestClient,
            SpotifyTokenService tokenService,
            SpotifyRepository repository,
            DeezerClient deezer) {
        this.spotifyRestClient = spotifyRestClient;
        this.tokenService = tokenService;
        this.repository = repository;
        this.deezer = deezer;
    }

    public List<SpotifyMusicaDTO> pesquisarMusicas(String consulta) {
        JsonNode musicas = buscarMusicas(consulta);

        List<SpotifyMusicaDTO> resultado = new ArrayList<>();

        for (JsonNode musica : musicas) {
            resultado.add(converterMusica(musica));
        }

        return resultado;
    }

    @Transactional
    public SpotifyImportacaoDTO importarMusicas(
            String consulta,
            long idUsuario) {

        if (consulta == null || consulta.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe o que deseja pesquisar.");
        }

        if (repository.contarImportacoesRecentes(idUsuario) >= 10) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Você atingiu o limite de 10 importações por hora.");
        }

        JsonNode musicas = buscarMusicas(consulta);

        int totalMusicas = 0;
        Set<String> artistasProcessados = new HashSet<>();
        Set<String> albunsProcessados = new HashSet<>();

        for (JsonNode musica : musicas) {
            String spotifyId = musica.path("id").asText();
            String nome = musica.path("name").asText();

            JsonNode artista = musica.path("artists").path(0);
            String artistaSpotifyId = artista.path("id").asText();
            String nomeArtista = artista.path("name").asText();

            JsonNode album = musica.path("album");
            String albumSpotifyId = album.path("id").asText();
            String nomeAlbum = album.path("name").asText();

            if (spotifyId.isBlank()
                    || nome.isBlank()
                    || artistaSpotifyId.isBlank()
                    || nomeArtista.isBlank()
                    || albumSpotifyId.isBlank()
                    || nomeAlbum.isBlank()) {
                continue;
            }

            String slugArtista = criarSlug(
                    nomeArtista,
                    artistaSpotifyId,
                    80);

            long idArtista = repository.salvarArtista(
                    slugArtista,
                    nomeArtista,
                    artistaSpotifyId);

            String slugAlbum = criarSlug(
                    nomeAlbum,
                    albumSpotifyId,
                    80);

            String capa = album.path("images")
                    .path(0)
                    .path("url")
                    .asText(null);

            Integer ano = extrairAno(
                    album.path("release_date").asText());

            long idAlbum = repository.salvarAlbum(
                    slugAlbum,
                    nomeAlbum,
                    idArtista,
                    ano,
                    capa,
                    albumSpotifyId);

            Integer faixa = musica.path("track_number").asInt();

            if (faixa < 1 || faixa > 500) {
                faixa = null;
            }

            String slugMusica = criarSlug(
                    nome,
                    spotifyId,
                    100);

            repository.salvarMusica(
                    slugMusica,
                    nome,
                    idArtista,
                    idAlbum,
                    faixa,
                    spotifyId);

            if (albunsProcessados.add(albumSpotifyId)) {
                totalMusicas += importarFaixasDoAlbum(
                        albumSpotifyId,
                        idArtista,
                        idAlbum);
            }

            artistasProcessados.add(artistaSpotifyId);
        }

        if (totalMusicas > 0) {
            repository.registrarImportacao(idUsuario);
        }

        return new SpotifyImportacaoDTO(
                totalMusicas,
                artistasProcessados.size(),
                albunsProcessados.size());
    }

    /**
     * Importa uma música e completa todas as faixas do álbum.
     * Também completa álbuns que já estavam cadastrados.
     */
    @Transactional
    public SpotifyMusicaImportadaDTO importarMusica(
            String spotifyId,
            long idUsuario) {

        if (spotifyId == null || !spotifyId.matches("[A-Za-z0-9]{22}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Música inválida.");
        }

        boolean jaExistia = repository.slugDaMusica(spotifyId).isPresent();

        if (!jaExistia
                && repository.contarImportacoesRecentes(idUsuario) >= LIMITE_IMPORTACOES_POR_HORA) {

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Você atingiu o limite de importações por hora. Tente novamente mais tarde.");
        }

        JsonNode faixa;

        try {
            faixa = spotifyRestClient.get()
                    .uri("/tracks/{id}", spotifyId)
                    .headers(headers -> headers.setBearerAuth(
                            tokenService.obterToken()))
                    .retrieve()
                    .body(JsonNode.class);

        } catch (HttpClientErrorException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Música não encontrada no Spotify.");

        } catch (RestClientException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível falar com o Spotify agora.");
        }

        if (faixa == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Música não encontrada no Spotify.");
        }

        String slug = salvarFaixaCompleta(faixa);

        if (!jaExistia) {
            repository.registrarImportacao(idUsuario);
        }

        return new SpotifyMusicaImportadaDTO(
                slug,
                faixa.path("name").asText(null));
    }

    /**
     * Salva artista, álbum e música.
     * Depois importa todas as faixas do álbum pelo Spotify.
     */
    @Transactional
    public String salvarFaixaCompleta(JsonNode musica) {

        String spotifyId = musica.path("id").asText();
        String nome = musica.path("name").asText();

        JsonNode artista = musica.path("artists").path(0);
        String artistaSpotifyId = artista.path("id").asText();
        String nomeArtista = artista.path("name").asText();

        JsonNode album = musica.path("album");
        String albumSpotifyId = album.path("id").asText();
        String nomeAlbum = album.path("name").asText();

        if (spotifyId.isBlank()
                || nome.isBlank()
                || artistaSpotifyId.isBlank()
                || nomeArtista.isBlank()
                || albumSpotifyId.isBlank()
                || nomeAlbum.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Música sem dados suficientes no Spotify.");
        }

        long idArtista = repository.salvarArtista(
                criarSlug(nomeArtista, artistaSpotifyId, 80),
                nomeArtista,
                artistaSpotifyId);

        enriquecerArtista(
                idArtista,
                artistaSpotifyId,
                nomeArtista,
                nome);

        long idAlbum = repository.salvarAlbum(
                criarSlug(nomeAlbum, albumSpotifyId, 80),
                nomeAlbum,
                idArtista,
                extrairAno(album.path("release_date").asText()),
                album.path("images").path(0).path("url").asText(null),
                albumSpotifyId);

        Integer faixa = musica.path("track_number").asInt();

        if (faixa < 1 || faixa > 500) {
            faixa = null;
        }

        repository.salvarMusica(
                criarSlug(nome, spotifyId, 100),
                nome,
                idArtista,
                idAlbum,
                faixa,
                spotifyId);

        importarFaixasDoAlbum(
                albumSpotifyId,
                idArtista,
                idAlbum);

        return repository.slugDaMusica(spotifyId).orElseThrow();
    }

    /**
     * Garante que todas as faixas do álbum local estejam cadastradas.
     * A sincronização é limitada a uma vez a cada 30 minutos por álbum.
     */
    @Transactional
    public synchronized int garantirFaixasDoAlbum(long idAlbum) {
        SpotifyRepository.AlbumParaImportacao album = repository.buscarAlbumParaImportacao(idAlbum)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Álbum não encontrado ou sem vínculo com o Spotify."));

        long agora = System.currentTimeMillis();
        Long ultima = ultimasSincronizacoesAlbum.get(album.spotifyId());
        if (ultima != null && agora - ultima < INTERVALO_SINCRONIZACAO_ALBUM_MS) {
            return 0;
        }

        int total = importarFaixasDoAlbum(
                album.spotifyId(), album.idArtista(), album.idAlbum());
        ultimasSincronizacoesAlbum.put(album.spotifyId(), agora);
        return total;
    }

    /** Pesquisa álbuns no Spotify e, ao reconhecer um artista, sincroniza sua discografia completa. */
    @Transactional
    public List<SpotifyAlbumDTO> pesquisarAlbuns(String consulta) {
        if (consulta == null || consulta.isBlank()) return List.of();
        JsonNode resposta = spotifyRestClient.get()
                .uri(uriBuilder -> uriBuilder.path("/search")
                        .queryParam("q", consulta.trim())
                        .queryParam("type", "album")
                        .queryParam("market", "BR")
                        .queryParam("limit", 50)
                        .build())
                .headers(headers -> headers.setBearerAuth(tokenService.obterToken()))
                .retrieve().body(JsonNode.class);

        List<SpotifyAlbumDTO> itens = new ArrayList<>();
        Set<String> ids = new HashSet<>();
        if (resposta != null && resposta.path("albums").path("items").isArray()) {
            for (JsonNode a : resposta.path("albums").path("items")) {
                String id = a.path("id").asText();
                String titulo = a.path("name").asText();
                String artista = a.path("artists").path(0).path("name").asText("Artista desconhecido");
                String capa = a.path("images").path(0).path("url").asText(null);
                Integer ano = extrairAno(a.path("release_date").asText());
                if (!id.isBlank() && !titulo.isBlank() && ids.add(id)) {
                    itens.add(new SpotifyAlbumDTO(id, titulo, artista, capa, ano, null, null));
                }
            }
        }

        // Quando a busca é pelo nome de um artista, não ficamos limitados aos
        // primeiros resultados da pesquisa de álbuns: sincronizamos a discografia.
        String consultaNormalizada = Normalizer.normalize(consulta.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
        if (consultaNormalizada.length() >= 3) {
            try {
                JsonNode artistas = spotifyRestClient.get()
                        .uri(uriBuilder -> uriBuilder.path("/search")
                                .queryParam("q", consulta.trim())
                                .queryParam("type", "artist")
                                .queryParam("limit", 6)
                                .build())
                        .headers(headers -> headers.setBearerAuth(tokenService.obterToken()))
                        .retrieve().body(JsonNode.class);

                if (artistas != null && artistas.path("artists").path("items").isArray()) {
                    for (JsonNode artista : artistas.path("artists").path("items")) {
                        String nome = artista.path("name").asText();
                        String nomeNormalizado = Normalizer.normalize(nome, Normalizer.Form.NFD)
                                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
                        if (!nomeNormalizado.equals(consultaNormalizada)
                                && !nomeNormalizado.startsWith(consultaNormalizada)) {
                            continue;
                        }
                        String artistaSpotifyId = artista.path("id").asText();
                        if (artistaSpotifyId.isBlank()) continue;
                        long idArtista = repository.salvarArtista(
                                criarSlug(nome, artistaSpotifyId, 80), nome, artistaSpotifyId);
                        enriquecerArtista(idArtista, artistaSpotifyId, nome, null);
                        long agora = System.currentTimeMillis();
                        Long ultimaSincronizacao = ultimasSincronizacoesArtista.get(artistaSpotifyId);
                        if (ultimaSincronizacao == null
                                || agora - ultimaSincronizacao >= INTERVALO_SINCRONIZACAO_ALBUM_MS) {
                            sincronizarAlbunsDoArtista(artistaSpotifyId, idArtista);
                            ultimasSincronizacoesArtista.put(artistaSpotifyId, agora);
                        }
                        for (SpotifyAlbumDTO album : repository.listarAlbunsDoArtista(idArtista)) {
                            if (ids.add(album.spotifyId())) itens.add(album);
                        }
                        break;
                    }
                }
            } catch (RestClientException e) {
                // Os resultados de álbuns já encontrados continuam disponíveis.
            }
        }
        return itens;
    }

    /** Importa o álbum escolhido e suas faixas para o catálogo local. */
    @Transactional
    public SpotifyAlbumDTO importarAlbum(String spotifyId) {
        if (spotifyId == null || !spotifyId.matches("[A-Za-z0-9]{22}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Álbum inválido.");
        }
        JsonNode album = spotifyRestClient.get().uri("/albums/{id}?market=BR", spotifyId)
                .headers(headers -> headers.setBearerAuth(tokenService.obterToken()))
                .retrieve().body(JsonNode.class);
        if (album == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Álbum não encontrado.");
        String titulo = album.path("name").asText();
        JsonNode artista = album.path("artists").path(0);
        String nomeArtista = artista.path("name").asText();
        String artistaSpotifyId = artista.path("id").asText();
        if (titulo.isBlank() || nomeArtista.isBlank() || artistaSpotifyId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "O Spotify retornou dados incompletos do álbum.");
        }
        long idArtista = repository.salvarArtista(
                criarSlug(nomeArtista, artistaSpotifyId, 80), nomeArtista, artistaSpotifyId);
        String imagemArtista = artista.path("images").path(0).path("url").asText(null);
        repository.atualizarImagemArtista(idArtista, imagemArtista);
        long idAlbum = repository.salvarAlbum(
                criarSlug(titulo, spotifyId, 80), titulo, idArtista,
                extrairAno(album.path("release_date").asText()),
                album.path("images").path(0).path("url").asText(null), spotifyId);
        importarFaixasDoAlbum(spotifyId, idArtista, idAlbum);
        return new SpotifyAlbumDTO(spotifyId, titulo, nomeArtista,
                album.path("images").path(0).path("url").asText(null),
                extrairAno(album.path("release_date").asText()), idAlbum,
                repository.slugDoAlbum(spotifyId).orElse(null));
    }

    /** Busca artistas no Spotify para permitir encontrá-los antes de avaliar uma música. */
    public List<br.edu.ifms.soundprofile.spotify.dto.SpotifyArtistaDTO> pesquisarArtistas(String consulta) {
        if (consulta == null || consulta.isBlank()) return List.of();
        JsonNode resposta = spotifyRestClient.get()
                .uri(uriBuilder -> uriBuilder.path("/search")
                        .queryParam("q", consulta.trim()).queryParam("type", "artist")
                        .queryParam("limit", 6).build())
                .headers(headers -> headers.setBearerAuth(tokenService.obterToken()))
                .retrieve().body(JsonNode.class);
        if (resposta == null || !resposta.path("artists").path("items").isArray()) return List.of();
        List<br.edu.ifms.soundprofile.spotify.dto.SpotifyArtistaDTO> itens = new ArrayList<>();
        for (JsonNode a : resposta.path("artists").path("items")) {
            String id = a.path("id").asText();
            String nome = a.path("name").asText();
            String imagem = a.path("images").path(0).path("url").asText(null);
            if (!id.isBlank() && !nome.isBlank()) itens.add(new br.edu.ifms.soundprofile.spotify.dto.SpotifyArtistaDTO(id, nome, imagem, null));
        }
        return itens;
    }

    /** Importa o artista e seu catálogo de álbuns sem exigir uma avaliação prévia. */
    @Transactional
    public br.edu.ifms.soundprofile.spotify.dto.SpotifyArtistaDTO importarArtista(String spotifyId) {
        if (spotifyId == null || !spotifyId.matches("[A-Za-z0-9]{22}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Artista inválido.");
        }
        JsonNode artista = spotifyRestClient.get().uri("/artists/{id}", spotifyId)
                .headers(headers -> headers.setBearerAuth(tokenService.obterToken()))
                .retrieve().body(JsonNode.class);
        if (artista == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Artista não encontrado.");
        String nome = artista.path("name").asText();
        long id = repository.salvarArtista(criarSlug(nome, spotifyId, 80), nome, spotifyId);
        String imagem = artista.path("images").path(0).path("url").asText(null);
        repository.atualizarImagemArtista(id, imagem);
        List<String> origem = new ArrayList<>();
        for (JsonNode genero : artista.path("genres")) origem.add(genero.asText());
        repository.vincularGeneros(id, MapaGeneros.slugs(origem));
        sincronizarAlbunsDoArtista(spotifyId, id);
        return new br.edu.ifms.soundprofile.spotify.dto.SpotifyArtistaDTO(
                spotifyId, nome, imagem, criarSlug(nome, spotifyId, 80));
    }

    /** Atualiza os álbuns de artistas já cadastrados, inclusive os importados por músicas. */
    @Transactional
    public synchronized int garantirAlbunsDoArtista(long idArtista) {
        SpotifyRepository.ArtistaParaImportacao artista = repository.buscarArtistaParaImportacao(idArtista)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Artista sem vínculo com o Spotify."));
        long agora = System.currentTimeMillis();
        Long ultima = ultimasSincronizacoesArtista.get(artista.spotifyId());
        if (ultima != null && agora - ultima < INTERVALO_SINCRONIZACAO_ALBUM_MS) return 0;
        int total = sincronizarAlbunsDoArtista(artista.spotifyId(), idArtista);
        ultimasSincronizacoesArtista.put(artista.spotifyId(), agora);
        return total;
    }

    private int sincronizarAlbunsDoArtista(String spotifyId, long idArtista) {
        int offset = 0;
        int totalImportados = 0;
        int paginas = 0;
        Set<String> albunsProcessados = new HashSet<>();

        // O Spotify pode retornar um campo "total" inconsistente quando
        // include_groups é utilizado. Por isso, percorremos as páginas até
        // receber uma página vazia, sem depender desse total.
        while (paginas++ < 100) {
            final int atual = offset;
            JsonNode resposta = spotifyRestClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/artists/{id}/albums")
                            .queryParam("include_groups", "album,single,compilation")
                            .queryParam("market", "BR")
                            .queryParam("limit", 10)
                            .queryParam("offset", atual)
                            .build(spotifyId))
                    .headers(headers -> headers.setBearerAuth(tokenService.obterToken()))
                    .retrieve()
                    .body(JsonNode.class);

            if (resposta == null || !resposta.path("items").isArray()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "O Spotify retornou uma lista de álbuns inválida.");
            }

            JsonNode itens = resposta.path("items");
            int quantidade = itens.size();

            for (JsonNode album : itens) {
                String albumId = album.path("id").asText();
                String titulo = album.path("name").asText();
                if (albumId.isBlank() || titulo.isBlank() || !albunsProcessados.add(albumId)) {
                    continue;
                }

                repository.salvarAlbum(
                        criarSlug(titulo, albumId, 80),
                        titulo,
                        idArtista,
                        extrairAno(album.path("release_date").asText()),
                        album.path("images").path(0).path("url").asText(null),
                        albumId);
                totalImportados++;
            }

            // A página pode conter apenas edições duplicadas de álbuns já vistos.
            // Não interrompa a paginação por isso: ainda podem existir lançamentos
            // diferentes nas próximas páginas.
            if (quantidade == 0 || resposta.path("next").isNull()
                    || resposta.path("next").asText("").isBlank()) {
                break;
            }

            // O Spotify limita este endpoint a 10 itens por página.
            offset += quantidade;
        }

        return totalImportados;
    }

    /**
     * Busca e salva todas as músicas de um álbum.
     * A API retorna no máximo 50 faixas por página.
     * O offset permite percorrer álbuns maiores.
     */
    private int importarFaixasDoAlbum(
            String albumSpotifyId,
            long idArtistaAlbum,
            long idAlbum) {

        int offset = 0;
        int totalImportadas = 0;

        while (true) {

            JsonNode resposta;

            try {
                int offsetAtual = offset;

                resposta = spotifyRestClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/albums/{id}/tracks")
                                .queryParam("limit", 50)
                                .queryParam("offset", offsetAtual)
                                .build(albumSpotifyId))
                        .headers(headers -> headers.setBearerAuth(
                                tokenService.obterToken()))
                        .retrieve()
                        .body(JsonNode.class);

            } catch (RestClientException e) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Não foi possível obter as faixas do álbum no Spotify.");
            }

            if (resposta == null || !resposta.path("items").isArray()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "O Spotify retornou uma lista de faixas inválida.");
            }

            JsonNode faixas = resposta.path("items");

            int quantidade = faixas.size();

            for (JsonNode musica : faixas) {

                String spotifyId = musica.path("id").asText();
                String nome = musica.path("name").asText();

                if (spotifyId.isBlank() || nome.isBlank()) {
                    continue;
                }

                JsonNode artista = musica.path("artists").path(0);

                String artistaSpotifyId = artista.path("id").asText();
                String nomeArtista = artista.path("name").asText();

                long idArtistaMusica = idArtistaAlbum;

                if (!artistaSpotifyId.isBlank()
                        && !nomeArtista.isBlank()) {

                    idArtistaMusica = repository.salvarArtista(
                            criarSlug(nomeArtista, artistaSpotifyId, 80),
                            nomeArtista,
                            artistaSpotifyId);
                }

                Integer numeroFaixa = musica.path("track_number").asInt();

                if (numeroFaixa < 1 || numeroFaixa > 500) {
                    numeroFaixa = null;
                }

                repository.salvarMusica(
                        criarSlug(nome, spotifyId, 100),
                        nome,
                        idArtistaMusica,
                        idAlbum,
                        numeroFaixa,
                        spotifyId);

                totalImportadas++;
            }

            int totalAlbum = resposta.path("total")
                    .asInt(offset + quantidade);

            if (quantidade == 0
                    || offset + quantidade >= totalAlbum) {
                break;
            }

            offset += quantidade;
        }

        return totalImportadas;
    }

    /**
     * Foto e gêneros do artista.
     * O Spotify é a primeira fonte; quando ele não informa os gêneros,
     * usa o Deezer.
     */
    private void enriquecerArtista(
            long idArtista,
            String artistaSpotifyId,
            String nomeArtista,
            String tituloFaixa) {

        if (repository.artistaCompleto(idArtista)) {
            return;
        }

        String imagem = null;
        Set<String> generos = new LinkedHashSet<>();

        try {
            JsonNode dados = spotifyRestClient.get()
                    .uri("/artists/{id}", artistaSpotifyId)
                    .headers(headers -> headers.setBearerAuth(
                            tokenService.obterToken()))
                    .retrieve()
                    .body(JsonNode.class);

            if (dados != null) {

                imagem = dados.path("images")
                        .path(0)
                        .path("url")
                        .asText(null);

                List<String> origem = new ArrayList<>();

                for (JsonNode g : dados.path("genres")) {
                    origem.add(g.asText());
                }

                generos.addAll(MapaGeneros.slugs(origem));
            }

        } catch (RestClientException e) {
            // Uma próxima importação poderá completar os dados.
        }

        if (generos.isEmpty() && tituloFaixa != null) {
            generos.addAll(
                    MapaGeneros.slugs(
                            deezer.generosDaFaixa(tituloFaixa, nomeArtista)));
        }

        repository.atualizarImagemArtista(idArtista, imagem);
        repository.vincularGeneros(idArtista, generos);
    }

    /**
     * Completa foto e gêneros dos artistas importados anteriormente.
     */
    public int enriquecerArtistasPendentes(int limite) {

        int tratados = 0;

        for (SpotifyRepository.ArtistaPendente a : repository.artistasPendentes(limite)) {

            enriquecerArtista(
                    a.idArtista(),
                    a.spotifyId(),
                    a.nome(),
                    a.tituloFaixa());

            tratados++;
        }

        return tratados;
    }

    /**
     * Primeira faixa que combina com a consulta.
     */
    public Optional<JsonNode> buscarPrimeiraFaixa(String consulta) {

        JsonNode resposta = spotifyRestClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/search")
                        .queryParam("q", "{q}")
                        .queryParam("type", "track")
                        .queryParam("limit", 1)
                        .build(java.util.Map.of("q", consulta)))
                .headers(headers -> headers.setBearerAuth(
                        tokenService.obterToken()))
                .retrieve()
                .body(JsonNode.class);

        if (resposta == null) {
            return Optional.empty();
        }

        JsonNode primeira = resposta.path("tracks")
                .path("items")
                .path(0);

        return primeira.isMissingNode() || primeira.isNull()
                ? Optional.empty()
                : Optional.of(primeira);
    }

    private JsonNode buscarMusicas(String consulta) {

        if (consulta == null || consulta.isBlank()) {
            return tools.jackson.databind.node.JsonNodeFactory.instance.arrayNode();
        }

        JsonNode resposta = spotifyRestClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/search")
                        .queryParam("q", consulta.trim())
                        .queryParam("type", "track")
                        .queryParam("limit", 10)
                        .build())
                .headers(headers -> headers.setBearerAuth(
                        tokenService.obterToken()))
                .retrieve()
                .body(JsonNode.class);

        if (resposta == null) {
            return tools.jackson.databind.node.JsonNodeFactory.instance.arrayNode();
        }

        return resposta.path("tracks").path("items");
    }

    private SpotifyMusicaDTO converterMusica(JsonNode musica) {

        String spotifyId = musica.path("id").asText();
        String nome = musica.path("name").asText();

        String artista = musica.path("artists")
                .path(0)
                .path("name")
                .asText();

        String album = musica.path("album")
                .path("name")
                .asText();

        String imagem = musica.path("album")
                .path("images")
                .path(0)
                .path("url")
                .asText(null);

        Integer duracao = musica.path("duration_ms").asInt();

        String urlSpotify = musica.path("external_urls")
                .path("spotify")
                .asText();

        return new SpotifyMusicaDTO(
                spotifyId,
                nome,
                artista,
                album,
                imagem,
                duracao,
                urlSpotify);
    }

    private Integer extrairAno(String data) {

        if (data == null || data.length() < 4) {
            return null;
        }

        try {
            int ano = Integer.parseInt(data.substring(0, 4));

            if (ano >= 1900 && ano <= 2100) {
                return ano;
            }

        } catch (NumberFormatException ignored) {
            return null;
        }

        return null;
    }

    private String criarSlug(
            String nome,
            String spotifyId,
            int limite) {

        String base = Normalizer.normalize(
                nome,
                Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");

        if (base.isBlank()) {
            base = "item";
        }

        String sufixo = "-" + spotifyId;
        int limiteBase = limite - sufixo.length();

        if (base.length() > limiteBase) {
            base = base.substring(0, limiteBase);
        }

        return base + sufixo;
    }
}
