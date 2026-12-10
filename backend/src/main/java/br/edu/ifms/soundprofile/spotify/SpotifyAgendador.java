package br.edu.ifms.soundprofile.spotify;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Importa o histórico recente do Spotify de todos os usuários conectados, mesmo sem ninguém com o
 * site aberto. O Spotify guarda só as últimas 50 reproduções; sem isso, quem ouve mais do que isso
 * entre uma visita e outra perde o que passou da janela.
 *
 * <p>Configurável por variáveis de ambiente (nomes relaxados do Spring):
 * APP_SPOTIFY_AGENDADOR_ATIVO (padrão true), APP_SPOTIFY_AGENDADOR_INTERVALO_MS (padrão 30 min).
 * Se a API estiver numa hospedagem que "dorme" por inatividade, a tarefa só roda enquanto ela está acordada.
 */
@Component
@ConditionalOnProperty(name = "app.spotify.agendador.ativo", havingValue = "true", matchIfMissing = true)
public class SpotifyAgendador {

    private static final Logger LOG = LoggerFactory.getLogger(SpotifyAgendador.class);

    private final SpotifyConexaoService conexao;

    public SpotifyAgendador(SpotifyConexaoService conexao) {
        this.conexao = conexao;
    }

    @Scheduled(
            initialDelayString = "${app.spotify.agendador.atraso-inicial-ms:120000}",
            fixedDelayString = "${app.spotify.agendador.intervalo-ms:1800000}")
    public void sincronizarHistoricoRecente() {
        try {
            int total = conexao.sincronizarTodosRecentes();
            if (total > 0) LOG.info("Histórico recente do Spotify sincronizado para {} usuário(s).", total);
        } catch (RuntimeException e) {
            LOG.warn("A sincronização agendada do Spotify falhou.", e);
        }
    }
}
