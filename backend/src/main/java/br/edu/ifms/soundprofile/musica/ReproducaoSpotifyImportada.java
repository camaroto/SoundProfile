package br.edu.ifms.soundprofile.musica;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Uma reprodução vinda do arquivo "Extended streaming history" (ou do histórico básico) que o
 * Spotify entrega ao usuário. O navegador converte os dois formatos para este e envia em lotes.
 *
 * @param fim      instante em que a reprodução terminou (ISO-8601, UTC)
 * @param ms       milissegundos efetivamente tocados
 * @param idFaixa  id da faixa no Spotify (pode faltar no histórico básico)
 */
public record ReproducaoSpotifyImportada(String fim, long ms, String idFaixa, String nome, String artista, String album) {

    public static final int LIMITE_LOTE = 2000;

    private static final long UM_DIA_MS = 24L * 60 * 60 * 1000;
    private static final Instant LANCAMENTO_SPOTIFY = Instant.parse("2008-10-07T00:00:00Z");
    private static final Pattern ID_SPOTIFY = Pattern.compile("[A-Za-z0-9]{10,40}");
    private static final int MAX_TEXTO = 500;

    /**
     * Valida e normaliza a reprodução. Devolve vazio quando ela deve ser ignorada (dados inválidos,
     * instantânea, data impossível). O mapa devolvido tem as colunas usadas pela consulta de importação.
     */
    public Optional<Map<String, Object>> normalizar(Instant agora) {
        String nomeLimpo = limpar(nome);
        if (nomeLimpo == null || ms < 1 || ms > UM_DIA_MS) return Optional.empty();

        Instant instanteFim;
        try {
            instanteFim = Instant.parse(fim == null ? "" : fim.trim());
        } catch (DateTimeParseException e) {
            return Optional.empty();
        }
        if (instanteFim.isBefore(LANCAMENTO_SPOTIFY) || instanteFim.isAfter(agora.plusSeconds(86_400))) {
            return Optional.empty();
        }

        String id = idFaixa == null ? null : idFaixa.trim();
        if (id != null && !ID_SPOTIFY.matcher(id).matches()) id = null;
        String artistaLimpo = limpar(artista);
        String albumLimpo = limpar(album);

        Map<String, Object> linha = new LinkedHashMap<>();
        linha.put("chave", chave(instanteFim, ms, id, nomeLimpo, artistaLimpo));
        linha.put("idfaixa", id);
        linha.put("nome", nomeLimpo);
        linha.put("artista", artistaLimpo);
        linha.put("album", albumLimpo);
        linha.put("fim", instanteFim.toString());
        linha.put("ms", ms);
        return Optional.of(linha);
    }

    private static String limpar(String texto) {
        if (texto == null) return null;
        String t = texto.trim();
        if (t.isEmpty()) return null;
        return t.length() > MAX_TEXTO ? t.substring(0, MAX_TEXTO) : t;
    }

    /** Chave estável: importar o mesmo arquivo (ou arquivos que se sobrepõem) não duplica reproduções. */
    static String chave(Instant fim, long ms, String id, String nome, String artista) {
        String identidade = id != null ? id : (nome + "|" + (artista == null ? "" : artista)).toLowerCase(Locale.ROOT);
        String bruto = fim + "|" + ms + "|" + identidade;
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(bruto.getBytes(StandardCharsets.UTF_8));
            return "export:" + HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível.", e);
        }
    }
}
