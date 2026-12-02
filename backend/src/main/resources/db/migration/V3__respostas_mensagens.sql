-- V3: permite que uma mensagem do direct responda a outra mensagem.
-- SET NULL preserva a resposta mesmo se a mensagem original for removida futuramente.
ALTER TABLE Mensagem
  ADD COLUMN IF NOT EXISTS idMensagemRespondida INTEGER
  REFERENCES Mensagem(idMensagem) ON DELETE SET NULL;
