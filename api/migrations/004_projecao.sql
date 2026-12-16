-- Cada pessoa tem uma projeção por vez, que pode trocar de mensagem sem perder o pareamento do telão.
-- A tabela não era usada até aqui.
DELETE FROM sessoes_projecao;
ALTER TABLE sessoes_projecao ADD COLUMN usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE;
-- Cresce a cada mudança, para o telão ignorar um aviso que chegue fora de ordem.
ALTER TABLE sessoes_projecao ADD COLUMN versao integer NOT NULL DEFAULT 1;
CREATE UNIQUE INDEX sessoes_usuario_ativa_idx ON sessoes_projecao (usuario_id) WHERE ativa;
