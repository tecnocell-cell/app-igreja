-- O tema Noite passa a ser o de todas as igrejas. As cores soltas saem: cada tema já vem com as suas.
UPDATE igrejas SET aparencia = aparencia || '{"tema": "noite", "cor": "", "destaque": ""}'::jsonb;

-- Qual versão do site pronto a igreja já recebeu (VERSAO_DO_SITE, em cms.ts).
ALTER TABLE igrejas ADD COLUMN site_versao integer NOT NULL DEFAULT 0;
