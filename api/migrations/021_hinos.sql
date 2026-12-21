-- Hinários da igreja (Harpa Cristã, Cantor Cristão, corinhos). As letras são cadastradas pela própria igreja.
CREATE TABLE hinarios (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  nome      text NOT NULL CHECK (length(trim(nome)) > 0),
  criado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (igreja_id, nome)
);

CREATE TABLE hinos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hinario_id    uuid NOT NULL REFERENCES hinarios (id) ON DELETE CASCADE,
  -- Corinho pode não ter número.
  numero        integer CHECK (numero >= 1),
  titulo        text NOT NULL CHECK (length(trim(titulo)) > 0),
  -- Estrofes separadas por linha em branco; o coro começa com "Coro" (ver web/src/letras.ts).
  letra         text NOT NULL DEFAULT '',
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hinario_id, numero)
);

-- O telão pode mostrar hinos sem uma mensagem aberta.
ALTER TABLE sessoes_projecao ALTER COLUMN mensagem_id DROP NOT NULL;
