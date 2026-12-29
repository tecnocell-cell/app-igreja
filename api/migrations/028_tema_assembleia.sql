-- O tema Assembleia passa a ser o de todas as igrejas, com as cores dele.
UPDATE igrejas SET aparencia = aparencia || '{"tema": "assembleia", "cor": "", "destaque": ""}'::jsonb;
