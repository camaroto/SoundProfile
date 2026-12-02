package br.edu.ifms.soundprofile.spotify.dto;

public record SpotifyAlbumDTO(
        String spotifyId,
        String titulo,
        String artista,
        String capa,
        Integer ano,
        Long idAlbum,
        String slug) {
}
