-- Destaques na Bíblia. Um versículo tem no máximo uma cor.
CREATE TABLE marcacoes (
  livro     char(3) NOT NULL CHECK (livro ~ '^[1-3A-Z][A-Z]{2}$'),
  capitulo  smallint NOT NULL CHECK (capitulo BETWEEN 1 AND 150),
  versiculo smallint NOT NULL CHECK (versiculo BETWEEN 1 AND 176),
  cor       text NOT NULL CHECK (cor IN ('amarelo', 'verde', 'rosa')),
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (livro, capitulo, versiculo)
);
