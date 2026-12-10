package br.edu.ifms.soundprofile.security;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import java.util.function.LongSupplier;

/**
 * Limita quantas vezes uma ação pode falhar (ou ser pedida) por chave dentro de uma janela de tempo.
 * Fica na memória da instância: serve para frear força bruta e abuso de envio de e-mail, não
 * substitui um limitador distribuído caso a API rode em várias instâncias.
 *
 * <p>Se a quantidade de chaves rastreadas passar da capacidade, os registros vencidos são
 * descartados; se ainda assim passar, tudo é zerado (o limitador nunca cresce sem controle).
 */
public class LimiteTentativas {

    private static final int CAPACIDADE_PADRAO = 10_000;

    private final int maximo;
    private final long janelaMs;
    private final int capacidade;
    private final LongSupplier relogioMs;
    private final Map<String, Deque<Long>> registros = new HashMap<>();

    public LimiteTentativas(int maximo, Duration janela) {
        this(maximo, janela, CAPACIDADE_PADRAO, System::currentTimeMillis);
    }

    LimiteTentativas(int maximo, Duration janela, int capacidade, LongSupplier relogioMs) {
        if (maximo < 1) throw new IllegalArgumentException("maximo deve ser pelo menos 1");
        this.maximo = maximo;
        this.janelaMs = janela.toMillis();
        this.capacidade = capacidade;
        this.relogioMs = relogioMs;
    }

    /** Indica se a chave já atingiu o máximo de ocorrências dentro da janela. */
    public synchronized boolean estaBloqueado(String chave) {
        Deque<Long> datas = registros.get(chave);
        if (datas == null) return false;
        descartarVencidas(datas, relogioMs.getAsLong());
        if (datas.isEmpty()) {
            registros.remove(chave);
            return false;
        }
        return datas.size() >= maximo;
    }

    /** Registra uma ocorrência (por exemplo, uma senha errada) para a chave. */
    public synchronized void registrar(String chave) {
        long agora = relogioMs.getAsLong();
        if (registros.size() >= capacidade && !registros.containsKey(chave)) {
            limparVencidos(agora);
            if (registros.size() >= capacidade) registros.clear();
        }
        Deque<Long> datas = registros.computeIfAbsent(chave, k -> new ArrayDeque<>());
        descartarVencidas(datas, agora);
        datas.addLast(agora);
    }

    /**
     * Conta um pedido e diz se ele pode seguir: devolve false (sem contar) quando a chave já
     * está no limite. Útil para ações em que todo pedido conta, como reenviar um código por e-mail.
     */
    public synchronized boolean tentar(String chave) {
        if (estaBloqueado(chave)) return false;
        registrar(chave);
        return true;
    }

    /** Esquece as ocorrências da chave (por exemplo, depois de um login bem-sucedido). */
    public synchronized void limpar(String chave) {
        registros.remove(chave);
    }

    private void limparVencidos(long agora) {
        Iterator<Map.Entry<String, Deque<Long>>> it = registros.entrySet().iterator();
        while (it.hasNext()) {
            Deque<Long> datas = it.next().getValue();
            descartarVencidas(datas, agora);
            if (datas.isEmpty()) it.remove();
        }
    }

    private void descartarVencidas(Deque<Long> datas, long agora) {
        while (!datas.isEmpty() && agora - datas.peekFirst() >= janelaMs) {
            datas.pollFirst();
        }
    }
}
