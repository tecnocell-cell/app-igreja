-- Visitantes, pedidos de oração, escalas e presença. Tudo pertence a uma congregação.

-- Duas funções novas: quem recebe na porta e a equipe de oração.
ALTER TABLE funcoes DROP CONSTRAINT funcoes_funcao_check;
ALTER TABLE funcoes DROP CONSTRAINT funcoes_alcance_check;
ALTER TABLE funcoes ADD CONSTRAINT funcoes_funcao_check CHECK (funcao IN (
  'presidente', 'secretaria_geral', 'tesouraria_geral', 'dirigente', 'secretario', 'pregador', 'tesoureiro_congregacao', 'midia',
  'recepcao', 'intercessao', 'lider', 'tesoureiro'));
ALTER TABLE funcoes ADD CONSTRAINT funcoes_alcance_check CHECK (CASE
  WHEN funcao IN ('presidente', 'secretaria_geral', 'tesouraria_geral') THEN congregacao_id IS NULL AND departamento_id IS NULL
  WHEN funcao IN ('dirigente', 'secretario', 'pregador', 'tesoureiro_congregacao', 'midia', 'recepcao', 'intercessao') THEN congregacao_id IS NOT NULL AND departamento_id IS NULL
  ELSE congregacao_id IS NOT NULL AND departamento_id IS NOT NULL
END);

CREATE TABLE visitantes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id       uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id  uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  nome            text NOT NULL,
  -- Só dígitos, com o DDD; vazio quando a pessoa não quis dar.
  celular         text NOT NULL DEFAULT '',
  bairro          text NOT NULL DEFAULT '',
  como_conheceu   text NOT NULL DEFAULT '' CHECK (como_conheceu IN ('', 'convite', 'perto', 'redes', 'site', 'evento', 'outro')),
  convidado_por   text NOT NULL DEFAULT '',
  observacao      text NOT NULL DEFAULT '',
  situacao        text NOT NULL DEFAULT 'novo' CHECK (situacao IN ('novo', 'em_contato', 'frequentando', 'membro', 'encerrado')),
  responsavel_id  uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  primeira_visita date NOT NULL,
  ultima_visita   date NOT NULL,
  visitas         integer NOT NULL DEFAULT 1,
  do_site         boolean NOT NULL DEFAULT false,
  criado_em       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX visitantes_congregacao_idx ON visitantes (congregacao_id, ultima_visita DESC);
CREATE INDEX visitantes_igreja_idx ON visitantes (igreja_id, criado_em DESC);

-- O acompanhamento: cada conversa, visita ou telefonema.
CREATE TABLE visitante_contatos (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitante_id uuid NOT NULL REFERENCES visitantes (id) ON DELETE CASCADE,
  autor_id     uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  texto        text NOT NULL,
  em           timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX visitante_contatos_idx ON visitante_contatos (visitante_id, em DESC);

CREATE TABLE pedidos_oracao (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  -- Vazio nos que chegam pelo site.
  autor_id       uuid REFERENCES usuarios (id) ON DELETE CASCADE,
  nome           text NOT NULL DEFAULT '',
  celular        text NOT NULL DEFAULT '',
  texto          text NOT NULL,
  -- 'equipe': só quem dirige e a equipe de oração.
  quem_ve        text NOT NULL CHECK (quem_ve IN ('congregacao', 'equipe')),
  anonimo        boolean NOT NULL DEFAULT false,
  situacao       text NOT NULL DEFAULT 'aberto' CHECK (situacao IN ('aberto', 'respondido', 'encerrado')),
  testemunho     text NOT NULL DEFAULT '',
  criado_em      timestamptz NOT NULL DEFAULT now(),
  mudou_em       timestamptz NOT NULL DEFAULT now(),
  -- O que chega pelo site nunca fica à vista de todos.
  CHECK (autor_id IS NOT NULL OR quem_ve = 'equipe')
);
CREATE INDEX pedidos_oracao_idx ON pedidos_oracao (congregacao_id, situacao, criado_em DESC);
CREATE INDEX pedidos_oracao_igreja_idx ON pedidos_oracao (igreja_id, criado_em DESC);

CREATE TABLE pedidos_orando (
  pedido_id  uuid NOT NULL REFERENCES pedidos_oracao (id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  PRIMARY KEY (pedido_id, usuario_id)
);

CREATE TABLE escalas (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id       uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id  uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  departamento_id uuid REFERENCES departamentos (id) ON DELETE CASCADE,
  autor_id        uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  titulo          text NOT NULL,
  inicio          timestamptz NOT NULL,
  fuso            text NOT NULL,
  observacao      text NOT NULL DEFAULT '',
  criado_em       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX escalas_congregacao_idx ON escalas (congregacao_id, inicio);

CREATE TABLE escala_pessoas (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  escala_id   uuid NOT NULL REFERENCES escalas (id) ON DELETE CASCADE,
  usuario_id  uuid REFERENCES usuarios (id) ON DELETE CASCADE,
  -- Para quem serve e ainda não usa o app.
  nome        text NOT NULL DEFAULT '',
  tarefa      text NOT NULL,
  ordem       integer NOT NULL,
  resposta    text NOT NULL DEFAULT 'pendente' CHECK (resposta IN ('pendente', 'aceita', 'recusada')),
  motivo      text NOT NULL DEFAULT '',
  lembrado_em timestamptz,
  CHECK ((usuario_id IS NULL) = (nome <> ''))
);
CREATE INDEX escala_pessoas_escala_idx ON escala_pessoas (escala_id);
CREATE INDEX escala_pessoas_usuario_idx ON escala_pessoas (usuario_id);

CREATE TABLE reunioes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id       uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id  uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  departamento_id uuid REFERENCES departamentos (id) ON DELETE CASCADE,
  autor_id        uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  titulo          text NOT NULL,
  data            date NOT NULL,
  -- Quem não tem o nome na lista entra só na soma.
  visitantes      integer NOT NULL DEFAULT 0 CHECK (visitantes >= 0),
  outros          integer NOT NULL DEFAULT 0 CHECK (outros >= 0),
  criado_em       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reunioes_congregacao_idx ON reunioes (congregacao_id, data DESC);

CREATE TABLE reuniao_presentes (
  reuniao_id uuid NOT NULL REFERENCES reunioes (id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  PRIMARY KEY (reuniao_id, usuario_id)
);
CREATE INDEX reuniao_presentes_usuario_idx ON reuniao_presentes (usuario_id);
