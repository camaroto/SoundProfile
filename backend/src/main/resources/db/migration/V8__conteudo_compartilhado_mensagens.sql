-- V8: guarda o conteúdo musical compartilhado em cada mensagem do Direct.
ALTER TABLE Mensagem ADD COLUMN IF NOT EXISTS tipoConteudo VARCHAR(10);
ALTER TABLE Mensagem ADD COLUMN IF NOT EXISTS tituloConteudo VARCHAR(150);
ALTER TABLE Mensagem ADD COLUMN IF NOT EXISTS artistaConteudo VARCHAR(100);
ALTER TABLE Mensagem ADD COLUMN IF NOT EXISTS capaConteudo TEXT;
ALTER TABLE Mensagem ADD COLUMN IF NOT EXISTS urlConteudo VARCHAR(300);
