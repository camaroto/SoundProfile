package br.edu.ifms.soundprofile.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;

class LimiteTentativasTest {

    private final AtomicLong agora = new AtomicLong(1_000_000L);
    private final LimiteTentativas limite = new LimiteTentativas(3, Duration.ofMinutes(10), 100, agora::get);

    @Test
    void bloqueiaSoDepoisDoMaximoDeFalhas() {
        limite.registrar("ana");
        limite.registrar("ana");
        assertThat(limite.estaBloqueado("ana")).isFalse();

        limite.registrar("ana");
        assertThat(limite.estaBloqueado("ana")).isTrue();
    }

    @Test
    void chavesSaoIndependentes() {
        for (int i = 0; i < 3; i++) limite.registrar("ana");

        assertThat(limite.estaBloqueado("ana")).isTrue();
        assertThat(limite.estaBloqueado("bia")).isFalse();
    }

    @Test
    void liberaQuandoAJanelaPassa() {
        for (int i = 0; i < 3; i++) limite.registrar("ana");
        assertThat(limite.estaBloqueado("ana")).isTrue();

        agora.addAndGet(Duration.ofMinutes(10).toMillis());
        assertThat(limite.estaBloqueado("ana")).isFalse();
    }

    @Test
    void limparLiberaAChave() {
        for (int i = 0; i < 3; i++) limite.registrar("ana");

        limite.limpar("ana");
        assertThat(limite.estaBloqueado("ana")).isFalse();
    }

    @Test
    void tentarContaCadaPedidoEnegaDepoisDoLimite() {
        assertThat(limite.tentar("ana")).isTrue();
        assertThat(limite.tentar("ana")).isTrue();
        assertThat(limite.tentar("ana")).isTrue();
        assertThat(limite.tentar("ana")).isFalse();
    }

    @Test
    void naoCresceSemLimiteQuandoHaMuitasChaves() {
        LimiteTentativas pequeno = new LimiteTentativas(3, Duration.ofMinutes(10), 5, agora::get);
        for (int i = 0; i < 50; i++) pequeno.registrar("usuario" + i);

        // Nada quebra e uma chave nova continua funcionando normalmente.
        assertThat(pequeno.estaBloqueado("novo")).isFalse();
        pequeno.registrar("novo");
        assertThat(pequeno.estaBloqueado("novo")).isFalse();
    }
}
