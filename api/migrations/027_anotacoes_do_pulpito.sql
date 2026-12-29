-- O que a pessoa anota na coleção particular: por semana do plano (s2027-01-03), por mês (m2027-01) e por esboço (e0001).
CREATE TABLE pulpito_anotacoes (
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  chave      text NOT NULL,
  dados      jsonb NOT NULL,
  PRIMARY KEY (usuario_id, chave)
);
