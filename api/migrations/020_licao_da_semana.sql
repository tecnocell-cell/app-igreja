-- O professor escolhe mostrar a revista para a congregação dele: só título, data, leitura e texto áureo das lições.
ALTER TABLE revistas ADD COLUMN compartilhada boolean NOT NULL DEFAULT false;
-- Material para o professor, escrito por IA quando ele pede (formato em ia.ts).
ALTER TABLE licoes ADD COLUMN apoio jsonb;
