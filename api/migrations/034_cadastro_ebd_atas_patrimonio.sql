-- 1. Quem não usa o app também entra no cadastro: sem e-mail e sem senha, até receber o link e criar os dois.
ALTER TABLE usuarios ALTER COLUMN email DROP NOT NULL;
ALTER TABLE usuarios ALTER COLUMN senha_hash DROP NOT NULL;
ALTER TABLE usuarios ADD CONSTRAINT usuarios_conta_inteira CHECK ((email IS NULL) = (senha_hash IS NULL));
-- A secretaria anota o que souber. O termo fica vazio até a própria pessoa aceitar.
ALTER TABLE fichas ALTER COLUMN termo_aceito_em DROP NOT NULL;
ALTER TABLE fichas DROP CONSTRAINT fichas_celular_check;
ALTER TABLE fichas DROP CONSTRAINT fichas_cep_check;
ALTER TABLE fichas DROP CONSTRAINT fichas_uf_check;
ALTER TABLE fichas ADD CONSTRAINT fichas_celular_check CHECK (celular ~ '^([0-9]{10,11})?$');
ALTER TABLE fichas ADD CONSTRAINT fichas_cep_check CHECK (cep ~ '^([0-9]{8})?$');
ALTER TABLE fichas ADD CONSTRAINT fichas_uf_check CHECK (uf ~ '^([A-Z]{2})?$');

-- 2. Duas funções novas: quem cuida da Escola Bíblica (numa congregação) e quem edita o site (na igreja toda).
ALTER TABLE funcoes DROP CONSTRAINT funcoes_funcao_check;
ALTER TABLE funcoes DROP CONSTRAINT funcoes_alcance_check;
ALTER TABLE funcoes ADD CONSTRAINT funcoes_funcao_check CHECK (funcao IN (
  'presidente', 'secretaria_geral', 'tesouraria_geral', 'editor_site', 'dirigente', 'secretario', 'pregador', 'tesoureiro_congregacao', 'midia',
  'recepcao', 'intercessao', 'escola', 'lider', 'tesoureiro'));
ALTER TABLE funcoes ADD CONSTRAINT funcoes_alcance_check CHECK (CASE
  WHEN funcao IN ('presidente', 'secretaria_geral', 'tesouraria_geral', 'editor_site') THEN congregacao_id IS NULL AND departamento_id IS NULL
  WHEN funcao IN ('lider', 'tesoureiro') THEN congregacao_id IS NOT NULL AND departamento_id IS NOT NULL
  ELSE congregacao_id IS NOT NULL AND departamento_id IS NULL
END);

-- 3. As turmas da Escola Bíblica e a chamada.
CREATE TABLE ebd_turmas (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  nome           text NOT NULL,
  publico        text NOT NULL DEFAULT '',
  ativa          boolean NOT NULL DEFAULT true,
  criado_em      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ebd_turmas_congregacao_idx ON ebd_turmas (congregacao_id);
CREATE TABLE ebd_professores (
  turma_id   uuid NOT NULL REFERENCES ebd_turmas (id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES membros (usuario_id) ON DELETE CASCADE,
  PRIMARY KEY (turma_id, usuario_id)
);
CREATE INDEX ebd_professores_usuario_idx ON ebd_professores (usuario_id);
-- O aluno é alguém do cadastro ou só um nome, como uma criança ou um amigo da turma.
CREATE TABLE ebd_alunos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  turma_id   uuid NOT NULL REFERENCES ebd_turmas (id) ON DELETE CASCADE,
  usuario_id uuid REFERENCES membros (usuario_id) ON DELETE CASCADE,
  nome       text NOT NULL DEFAULT '',
  entrou_em  date NOT NULL DEFAULT current_date,
  saiu_em    date,
  UNIQUE (turma_id, usuario_id),
  CHECK (usuario_id IS NOT NULL OR nome <> '')
);
CREATE INDEX ebd_alunos_usuario_idx ON ebd_alunos (usuario_id);
CREATE TABLE ebd_aulas (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  turma_id   uuid NOT NULL REFERENCES ebd_turmas (id) ON DELETE CASCADE,
  data       date NOT NULL,
  licao      text NOT NULL DEFAULT '',
  visitantes integer NOT NULL DEFAULT 0 CHECK (visitantes >= 0),
  biblias    integer NOT NULL DEFAULT 0 CHECK (biblias >= 0),
  revistas   integer NOT NULL DEFAULT 0 CHECK (revistas >= 0),
  -- Em centavos. É só para o relatório da Escola: não entra em nenhum caixa.
  oferta     integer NOT NULL DEFAULT 0 CHECK (oferta >= 0),
  autor_id   uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  criado_em  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (turma_id, data)
);
CREATE TABLE ebd_presencas (
  aula_id  uuid NOT NULL REFERENCES ebd_aulas (id) ON DELETE CASCADE,
  aluno_id uuid NOT NULL REFERENCES ebd_alunos (id) ON DELETE CASCADE,
  PRIMARY KEY (aula_id, aluno_id)
);
CREATE INDEX ebd_presencas_aluno_idx ON ebd_presencas (aluno_id);

-- 4. Atas das reuniões. O número sai quando a ata é fechada, e segue o livro da congregação.
CREATE TABLE atas (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id),
  autor_id       uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  numero         integer CHECK (numero > 0),
  titulo         text NOT NULL,
  data           date NOT NULL,
  hora           text NOT NULL DEFAULT '',
  local          text NOT NULL DEFAULT '',
  presidiu       text NOT NULL DEFAULT '',
  secretariou    text NOT NULL DEFAULT '',
  presentes      text NOT NULL DEFAULT '',
  texto          text NOT NULL DEFAULT '',
  fechada_em     timestamptz,
  criado_em      timestamptz NOT NULL DEFAULT now(),
  atualizado_em  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (congregacao_id, numero),
  CHECK (fechada_em IS NULL OR numero IS NOT NULL)
);
CREATE INDEX atas_igreja_idx ON atas (igreja_id, data DESC);

-- 5. Os bens da igreja. Quem sai recebe baixa, com o motivo, e continua no registro.
CREATE TABLE patrimonio (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id),
  numero         integer NOT NULL,
  nome           text NOT NULL,
  categoria      text NOT NULL,
  quantidade     integer NOT NULL DEFAULT 1 CHECK (quantidade > 0),
  estado         text NOT NULL CHECK (estado IN ('novo', 'bom', 'regular', 'ruim')),
  local          text NOT NULL DEFAULT '',
  responsavel    text NOT NULL DEFAULT '',
  origem         text NOT NULL CHECK (origem IN ('compra', 'doacao', 'outro')),
  adquirido_em   date,
  -- Em centavos, do conjunto todo.
  valor          bigint CHECK (valor >= 0),
  observacao     text NOT NULL DEFAULT '',
  baixa_em       date,
  baixa_motivo   text NOT NULL DEFAULT '',
  criado_em      timestamptz NOT NULL DEFAULT now(),
  atualizado_em  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (igreja_id, numero),
  CHECK (baixa_em IS NULL OR baixa_motivo <> '')
);
CREATE INDEX patrimonio_congregacao_idx ON patrimonio (congregacao_id);

-- 6. As pregações no site: o vídeo ou o áudio fica onde a igreja publicou; aqui fica o endereço.
CREATE TABLE site_pregacoes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id  uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  titulo     text NOT NULL,
  pregador   text NOT NULL DEFAULT '',
  data       date NOT NULL,
  referencia text NOT NULL DEFAULT '',
  resumo     text NOT NULL DEFAULT '',
  url        text NOT NULL,
  no_ar      boolean NOT NULL DEFAULT true,
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_pregacoes_igreja_idx ON site_pregacoes (igreja_id, data DESC);
