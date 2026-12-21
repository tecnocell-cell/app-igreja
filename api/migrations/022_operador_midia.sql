-- O operador de mídia de uma congregação: cuida dos hinos e do telão, sem as pregações, o cadastro e as finanças.

ALTER TABLE funcoes DROP CONSTRAINT funcoes_funcao_check;
ALTER TABLE funcoes DROP CONSTRAINT funcoes_alcance_check;
ALTER TABLE funcoes ADD CONSTRAINT funcoes_funcao_check CHECK (funcao IN (
  'presidente', 'secretaria_geral', 'tesouraria_geral', 'dirigente', 'secretario', 'pregador', 'tesoureiro_congregacao', 'midia', 'lider', 'tesoureiro'));
ALTER TABLE funcoes ADD CONSTRAINT funcoes_alcance_check CHECK (CASE
  WHEN funcao IN ('presidente', 'secretaria_geral', 'tesouraria_geral') THEN congregacao_id IS NULL AND departamento_id IS NULL
  WHEN funcao IN ('dirigente', 'secretario', 'pregador', 'tesoureiro_congregacao', 'midia') THEN congregacao_id IS NOT NULL AND departamento_id IS NULL
  ELSE congregacao_id IS NOT NULL AND departamento_id IS NOT NULL
END);
