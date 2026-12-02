package br.edu.ifms.soundprofile.musica;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Criptografa tokens OAuth das plataformas antes de persistir no PostgreSQL. */
@Component
public class TokenPlataformaCrypto {
    private final String segredo;
    private final SecureRandom aleatorio = new SecureRandom();

    public TokenPlataformaCrypto(@Value("${app.musica.token-encryption-key:}") String segredo) {
        this.segredo = segredo;
    }

    public String criptografar(String valor) {
        return processar(valor, Cipher.ENCRYPT_MODE);
    }

    public String descriptografar(String valor) {
        return processar(valor, Cipher.DECRYPT_MODE);
    }

    private String processar(String valor, int modo) {
        try {
            if (segredo == null || segredo.length() < 32) {
                throw new IllegalStateException("Configure MUSICA_TOKEN_ENCRYPTION_KEY com pelo menos 32 caracteres.");
            }
            SecretKeySpec chave = new SecretKeySpec(
                    MessageDigest.getInstance("SHA-256").digest(segredo.getBytes(StandardCharsets.UTF_8)), "AES");
            if (modo == Cipher.ENCRYPT_MODE) {
                byte[] iv = new byte[12];
                aleatorio.nextBytes(iv);
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(modo, chave, new GCMParameterSpec(128, iv));
                byte[] cifrado = cipher.doFinal(valor.getBytes(StandardCharsets.UTF_8));
                byte[] combinado = new byte[iv.length + cifrado.length];
                System.arraycopy(iv, 0, combinado, 0, iv.length);
                System.arraycopy(cifrado, 0, combinado, iv.length, cifrado.length);
                return Base64.getEncoder().encodeToString(combinado);
            }
            byte[] combinado = Base64.getDecoder().decode(valor);
            byte[] iv = Arrays.copyOfRange(combinado, 0, 12);
            byte[] cifrado = Arrays.copyOfRange(combinado, 12, combinado.length);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(modo, chave, new GCMParameterSpec(128, iv));
            return new String(cipher.doFinal(cifrado), StandardCharsets.UTF_8);
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível proteger ou recuperar o token da plataforma.", e);
        }
    }
}
