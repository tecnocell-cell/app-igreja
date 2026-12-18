-- Como a pessoa aparece para a igreja. Fica vazio em quem entrou antes de existir: o app pede depois.
ALTER TABLE usuarios ADD COLUMN nome text NOT NULL DEFAULT '';

-- Avisos e eventos. Sem congregação, valem para a igreja toda; sem departamento, para a congregação toda.
CREATE TABLE publicacoes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id       uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id  uuid REFERENCES congregacoes (id) ON DELETE CASCADE,
  departamento_id uuid REFERENCES departamentos (id) ON DELETE CASCADE,
  autor_id        uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  tipo            text NOT NULL CHECK (tipo IN ('aviso', 'evento')),
  titulo          text NOT NULL,
  texto           text NOT NULL DEFAULT '',
  inicio          timestamptz,
  local           text NOT NULL DEFAULT '',
  fixado          boolean NOT NULL DEFAULT false,
  criado_em       timestamptz NOT NULL DEFAULT now(),
  CHECK ((tipo = 'evento') = (inicio IS NOT NULL))
);
CREATE INDEX publicacoes_igreja_idx ON publicacoes (igreja_id, criado_em DESC);
CREATE INDEX publicacoes_eventos_idx ON publicacoes (igreja_id, inicio) WHERE tipo = 'evento';
