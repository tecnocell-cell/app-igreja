-- Quem contribuiu, quando a entrada é identificada. O nome não é copiado: se a pessoa excluir a conta (LGPD),
-- o valor continua no caixa, sem nome.
ALTER TABLE lancamentos ADD COLUMN contribuinte uuid REFERENCES usuarios (id) ON DELETE SET NULL;
ALTER TABLE lancamentos ADD CONSTRAINT lancamentos_contribuinte_em_contribuicao CHECK (
  contribuinte IS NULL OR categoria IN ('dizimos', 'ofertas', 'campanhas', 'doacoes', 'contribuicoes'));
CREATE INDEX lancamentos_contribuinte_idx ON lancamentos (contribuinte, data) WHERE contribuinte IS NOT NULL;

-- O termo padrão passou a falar das contribuições: quem já tinha aceitado recebe o lembrete para aceitar de novo.
UPDATE igrejas SET termo_em = now() WHERE termo IS NULL;
