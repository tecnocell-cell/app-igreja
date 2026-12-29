-- De qual esboço da coleção particular a mensagem nasceu, para o app avisar que ele já foi usado.
ALTER TABLE mensagens ADD COLUMN esboco text;
