package br.edu.ifms.soundprofile.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Liga as tarefas agendadas (@Scheduled), como a sincronização periódica do histórico do Spotify. */
@Configuration
@EnableScheduling
public class AgendamentoConfig {
}
