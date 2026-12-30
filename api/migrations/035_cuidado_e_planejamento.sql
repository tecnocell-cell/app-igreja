-- 1. Eventos que se repetem (cada data é uma publicação, com a mesma série) e o lembrete na véspera.
ALTER TABLE publicacoes ADD COLUMN serie uuid;
ALTER TABLE publicacoes ADD COLUMN lembrar boolean NOT NULL DEFAULT false;
ALTER TABLE publicacoes ADD COLUMN lembrado_em timestamptz;
CREATE INDEX publicacoes_serie_idx ON publicacoes (serie, inicio) WHERE serie IS NOT NULL;

-- 2. Os dias em que a pessoa não pode servir, e o aviso a quem montou a escala sobre quem não confirmou.
CREATE TABLE indisponibilidades (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  de         date NOT NULL,
  ate        date NOT NULL,
  criado_em  timestamptz NOT NULL DEFAULT now(),
  CHECK (ate >= de)
);
CREATE INDEX indisponibilidades_usuario_idx ON indisponibilidades (usuario_id, ate);
ALTER TABLE escalas ADD COLUMN cobrado_em timestamptz;

-- 3. As visitas pastorais. Sem `feita_em`, a visita ainda está por fazer.
CREATE TABLE visitas_pastorais (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  usuario_id     uuid REFERENCES usuarios (id) ON DELETE CASCADE,
  -- Para quem não está no cadastro.
  nome           text NOT NULL DEFAULT '',
  celular        text NOT NULL DEFAULT '',
  endereco       text NOT NULL DEFAULT '',
  motivo         text NOT NULL CHECK (motivo IN ('acompanhamento', 'enfermidade', 'luto', 'familia', 'ausente', 'novo', 'outro')),
  prevista       date,
  feita_em       date,
  visitou        text NOT NULL DEFAULT '',
  anotacao       text NOT NULL DEFAULT '',
  autor_id       uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  criado_em      timestamptz NOT NULL DEFAULT now(),
  CHECK ((usuario_id IS NULL) = (nome <> ''))
);
CREATE INDEX visitas_pastorais_idx ON visitas_pastorais (congregacao_id, feita_em, prevista);
CREATE INDEX visitas_pastorais_usuario_idx ON visitas_pastorais (usuario_id);

-- 4. O caminho do novo convertido, da decisão até ser recebido como membro.
CREATE TABLE convertidos (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  usuario_id     uuid UNIQUE REFERENCES usuarios (id) ON DELETE CASCADE,
  visitante_id   uuid UNIQUE REFERENCES visitantes (id) ON DELETE SET NULL,
  nome           text NOT NULL,
  celular        text NOT NULL DEFAULT '',
  decidiu_em     date NOT NULL,
  etapa          text NOT NULL DEFAULT 'decisao' CHECK (etapa IN ('decisao', 'discipulado', 'batismo', 'membro', 'encerrado')),
  batizado_em    date,
  responsavel_id uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  observacao     text NOT NULL DEFAULT '',
  criado_em      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX convertidos_congregacao_idx ON convertidos (congregacao_id, etapa);
CREATE INDEX convertidos_responsavel_idx ON convertidos (responsavel_id);
CREATE TABLE convertido_passos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  convertido_id uuid NOT NULL REFERENCES convertidos (id) ON DELETE CASCADE,
  autor_id      uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  texto         text NOT NULL,
  em            timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX convertido_passos_idx ON convertido_passos (convertido_id, em DESC);

-- 5. O orçamento do ano de cada caixa, em centavos.
CREATE TABLE orcamentos (
  caixa_id  uuid NOT NULL REFERENCES caixas (id) ON DELETE CASCADE,
  ano       integer NOT NULL CHECK (ano BETWEEN 2000 AND 2100),
  tipo      text NOT NULL CHECK (tipo IN ('entrada', 'saida')),
  categoria text NOT NULL,
  valor     bigint NOT NULL CHECK (valor > 0),
  PRIMARY KEY (caixa_id, ano, tipo, categoria)
);
