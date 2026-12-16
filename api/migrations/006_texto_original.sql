-- O que a pessoa colou ou enviou ao importar, para conferir com o que foi separado em tópicos.
ALTER TABLE mensagens ADD COLUMN texto_original text NOT NULL DEFAULT '';
