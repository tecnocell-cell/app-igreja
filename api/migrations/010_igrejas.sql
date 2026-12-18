-- Igreja (sede) → congregações → pessoas. Os departamentos são da igreja, e cada pessoa participa
-- deles na própria congregação. Uma igreja nunca vê os dados de outra.
CREATE TABLE igrejas (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome          text NOT NULL,
  -- Código de uso único para a primeira pessoa da administração de uma igreja nova (npm run igreja).
  convite_admin text UNIQUE,
  criado_em     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE congregacoes (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  nome      text NOT NULL,
  sede      boolean NOT NULL DEFAULT false,
  -- Quem tem o código pede para entrar; o pastor aprova.
  convite   text NOT NULL UNIQUE,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX congregacoes_uma_sede ON congregacoes (igreja_id) WHERE sede;
CREATE INDEX congregacoes_igreja_idx ON congregacoes (igreja_id);

CREATE TABLE departamentos (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  nome      text NOT NULL,
  UNIQUE (igreja_id, nome)
);

-- Uma pessoa pertence a uma congregação. O papel diz o que ela pode fazer no app.
CREATE TABLE membros (
  usuario_id     uuid PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id),
  papel          text NOT NULL DEFAULT 'membro' CHECK (papel IN ('membro', 'pregador', 'pastor', 'admin')),
  situacao       text NOT NULL DEFAULT 'pendente' CHECK (situacao IN ('pendente', 'ativo', 'bloqueado')),
  entrou_em      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX membros_congregacao_idx ON membros (congregacao_id);
CREATE INDEX membros_igreja_idx ON membros (igreja_id);

CREATE TABLE membros_departamentos (
  usuario_id      uuid NOT NULL REFERENCES membros (usuario_id) ON DELETE CASCADE,
  departamento_id uuid NOT NULL REFERENCES departamentos (id) ON DELETE CASCADE,
  lider           boolean NOT NULL DEFAULT false,
  PRIMARY KEY (usuario_id, departamento_id)
);
CREATE INDEX membros_departamentos_dep_idx ON membros_departamentos (departamento_id);

-- Quem já usava o app: a conta mais antiga passa a administrar a igreja, e as outras continuam pregando.
INSERT INTO igrejas (nome) SELECT 'Minha igreja' WHERE EXISTS (SELECT 1 FROM usuarios);
INSERT INTO congregacoes (igreja_id, nome, sede, convite)
  SELECT id, 'Sede', true, upper(substr(md5(random()::text || id::text), 1, 8)) FROM igrejas;
-- A mesma lista de igrejas.ts (DEPARTAMENTOS_INICIAIS).
INSERT INTO departamentos (igreja_id, nome)
  SELECT i.id, d.nome FROM igrejas i
  CROSS JOIN (VALUES ('Infantil'), ('Adolescentes'), ('Jovens'), ('Círculo de Oração'), ('Escola Bíblica Dominical'),
                     ('Missões')) AS d (nome);
INSERT INTO membros (usuario_id, igreja_id, congregacao_id, papel, situacao)
  SELECT u.id, c.igreja_id, c.id,
         CASE WHEN u.id = (SELECT id FROM usuarios ORDER BY criado_em, id LIMIT 1) THEN 'admin' ELSE 'pregador' END,
         'ativo'
    FROM usuarios u CROSS JOIN congregacoes c;
