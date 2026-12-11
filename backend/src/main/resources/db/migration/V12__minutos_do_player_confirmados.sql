-- O tempo medido pelo player do Spotify (diferença de progresso entre duas observações, limitada
-- ao intervalo real) é tempo realmente ouvido. Antes ele era gravado como 'estimada' e só aparecia
-- numa linha secundária, deixando o contador principal de minutos sempre zerado.
UPDATE reproducaomusical
   SET precisao_duracao = 'exata'
 WHERE origem_registro = 'player'
   AND precisao_duracao = 'estimada';
