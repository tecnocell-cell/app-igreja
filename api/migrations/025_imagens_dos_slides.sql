-- As fotos que a pessoa põe nos slides. Ficam no banco, como as do site, e somem junto com a mensagem.
CREATE TABLE mensagem_imagens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mensagem_id uuid NOT NULL REFERENCES mensagens (id) ON DELETE CASCADE,
  tipo        text NOT NULL,
  dados       bytea NOT NULL,
  criado_em   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mensagem_imagens_mensagem_idx ON mensagem_imagens (mensagem_id);

ALTER TABLE slides
  ADD COLUMN imagem uuid REFERENCES mensagem_imagens (id) ON DELETE SET NULL,
  ADD COLUMN imagem_modo text NOT NULL DEFAULT 'fundo' CHECK (imagem_modo IN ('fundo', 'lado', 'inteira'));
CREATE INDEX slides_imagem_idx ON slides (imagem);
