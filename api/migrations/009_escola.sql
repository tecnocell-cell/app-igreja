-- Escola Bíblica Dominical: as revistas que o professor traz e as lições de cada uma.
CREATE TABLE revistas (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  titulo     text NOT NULL CHECK (length(trim(titulo)) > 0),
  turma      text NOT NULL DEFAULT '',
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX revistas_usuario_idx ON revistas (usuario_id, criado_em DESC);

CREATE TABLE licoes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  revista_id    uuid NOT NULL REFERENCES revistas (id) ON DELETE CASCADE,
  ordem         integer NOT NULL CHECK (ordem >= 1),
  titulo        text NOT NULL CHECK (length(trim(titulo)) > 0),
  data          date,
  texto_aureo   text NOT NULL DEFAULT '',
  leitura       text NOT NULL DEFAULT '',
  texto         text NOT NULL DEFAULT '',
  notas         text NOT NULL DEFAULT '',
  dada          boolean NOT NULL DEFAULT false,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (revista_id, ordem)
);

-- Cronograma do panorama: um por pessoa, com as datas e o que já foi estudado (formato em esquemas.ts).
CREATE TABLE planos_estudo (
  usuario_id uuid PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
  plano      jsonb NOT NULL
);
