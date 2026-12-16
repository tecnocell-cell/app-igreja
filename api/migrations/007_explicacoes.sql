-- Explicação de cada versículo feita pela IA. Vale para todas as contas, para não pagar duas vezes pela mesma.
CREATE TABLE explicacoes (
  livro text NOT NULL,
  capitulo integer NOT NULL,
  versiculo integer NOT NULL,
  simples text NOT NULL,
  detalhes text NOT NULL,
  contexto text NOT NULL,
  criada_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (livro, capitulo, versiculo)
);
