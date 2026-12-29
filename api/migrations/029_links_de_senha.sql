-- Para quem esqueceu a senha: a secretaria gera um link que vale uma vez, por um dia. Só o resumo do código fica guardado.
CREATE TABLE links_de_senha (
  usuario_id uuid PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
  codigo_hash bytea NOT NULL UNIQUE,
  expira_em  timestamptz NOT NULL
);
