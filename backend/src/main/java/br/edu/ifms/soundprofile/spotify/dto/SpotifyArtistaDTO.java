package br.edu.ifms.soundprofile.spotify.dto;

public record SpotifyArtistaDTO(
        String spotifyId,
        String nome,
        String imagem,
        String slug
) {
}
