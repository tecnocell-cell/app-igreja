CREATE TABLE usuarios (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Sempre em minúsculas (esquemas.ts), para o mesmo endereço não abrir duas contas.
  email      text NOT NULL UNIQUE CHECK (email = lower(email)),
  senha_hash text NOT NULL,
  criado_em  timestamptz NOT NULL DEFAULT now()
);

-- O aparelho guarda o token; o banco, só o resumo dele. Quem ler esta tabela não consegue entrar.
CREATE TABLE sessoes_login (
  token_hash bytea PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  criado_em  timestamptz NOT NULL DEFAULT now(),
  expira_em  timestamptz NOT NULL
);
CREATE INDEX sessoes_login_usuario_idx ON sessoes_login (usuario_id);

-- Fica nulo só no que foi criado antes de existir login: a primeira conta assume esses dados.
ALTER TABLE mensagens ADD COLUMN usuario_id uuid REFERENCES usuarios (id) ON DELETE CASCADE;
DROP INDEX mensagens_atualizado_idx;
CREATE INDEX mensagens_usuario_idx ON mensagens (usuario_id, atualizado_em DESC);

ALTER TABLE marcacoes ADD COLUMN usuario_id uuid REFERENCES usuarios (id) ON DELETE CASCADE;
ALTER TABLE marcacoes DROP CONSTRAINT marcacoes_pkey;
ALTER TABLE marcacoes ADD CONSTRAINT marcacoes_unica UNIQUE (usuario_id, livro, capitulo, versiculo);
