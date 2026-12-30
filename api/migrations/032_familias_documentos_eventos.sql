-- Famílias, documentos emitidos pela secretaria e inscrição em eventos.

CREATE TABLE familias (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  nome           text NOT NULL,
  observacao     text NOT NULL DEFAULT '',
  criado_em      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX familias_congregacao_idx ON familias (congregacao_id, nome);

CREATE TABLE familia_pessoas (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  familia_id uuid NOT NULL REFERENCES familias (id) ON DELETE CASCADE,
  -- Cada pessoa com cadastro fica numa família só.
  usuario_id uuid UNIQUE REFERENCES usuarios (id) ON DELETE CASCADE,
  -- Para as crianças e quem não usa o app. De quem tem cadastro, o nome e o nascimento vêm da ficha.
  nome       text NOT NULL DEFAULT '',
  nascimento date,
  parentesco text NOT NULL CHECK (parentesco IN ('responsavel', 'conjuge', 'filho', 'pai', 'irmao', 'neto', 'avo', 'outro')),
  ordem      integer NOT NULL,
  CHECK ((usuario_id IS NULL) = (nome <> '')),
  CHECK (usuario_id IS NULL OR nascimento IS NULL)
);
CREATE INDEX familia_pessoas_familia_idx ON familia_pessoas (familia_id, ordem);

-- O documento guarda o texto como saiu: corrigir a ficha depois não muda o que já foi assinado.
CREATE TABLE documentos (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id      uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  -- De quem é, quando a pessoa tem cadastro. Se ela excluir a conta, os documentos dela saem junto.
  usuario_id     uuid REFERENCES usuarios (id) ON DELETE CASCADE,
  autor_id       uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  tipo           text NOT NULL CHECK (tipo IN ('carteirinha', 'membro', 'recomendacao', 'mudanca', 'batismo', 'apresentacao')),
  ano            integer NOT NULL,
  numero         integer NOT NULL,
  nome           text NOT NULL,
  data           date NOT NULL,
  validade       date,
  conteudo       jsonb NOT NULL,
  cancelado_em   timestamptz,
  motivo         text NOT NULL DEFAULT '',
  criado_em      timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (igreja_id, ano, numero)
);
CREATE INDEX documentos_congregacao_idx ON documentos (congregacao_id, criado_em DESC);
CREATE INDEX documentos_usuario_idx ON documentos (usuario_id);

-- O último número usado em cada ano: um número já impresso não volta, nem se o documento for apagado.
CREATE TABLE documentos_numeros (
  igreja_id uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  ano       integer NOT NULL,
  ultimo    integer NOT NULL,
  PRIMARY KEY (igreja_id, ano)
);

-- Um evento do mural que pede inscrição.
CREATE TABLE eventos_inscricao (
  publicacao_id uuid PRIMARY KEY REFERENCES publicacoes (id) ON DELETE CASCADE,
  -- Vazio: sem limite.
  vagas         integer CHECK (vagas > 0),
  ate           timestamptz,
  -- Em centavos, só para informar. O dinheiro é lançado no caixa.
  valor         integer CHECK (valor > 0),
  -- Quem não tem conta também se inscreve, pelo site.
  no_site       boolean NOT NULL DEFAULT false,
  encerrada     boolean NOT NULL DEFAULT false
);

CREATE TABLE inscricoes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  publicacao_id uuid NOT NULL REFERENCES eventos_inscricao (publicacao_id) ON DELETE CASCADE,
  usuario_id    uuid REFERENCES usuarios (id) ON DELETE CASCADE,
  nome          text NOT NULL DEFAULT '',
  celular       text NOT NULL DEFAULT '',
  -- Quantas vagas ocupa, contando a própria pessoa.
  pessoas       integer NOT NULL DEFAULT 1 CHECK (pessoas BETWEEN 1 AND 10),
  observacao    text NOT NULL DEFAULT '',
  situacao      text NOT NULL CHECK (situacao IN ('confirmada', 'espera')),
  pago          boolean NOT NULL DEFAULT false,
  presente      boolean NOT NULL DEFAULT false,
  do_site       boolean NOT NULL DEFAULT false,
  -- Saiu da espera e ainda não recebeu o aviso.
  avisar        boolean NOT NULL DEFAULT false,
  lembrado_em   timestamptz,
  criado_em     timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (publicacao_id, usuario_id),
  CHECK ((usuario_id IS NULL) = (nome <> ''))
);
CREATE INDEX inscricoes_ordem_idx ON inscricoes (publicacao_id, criado_em);
CREATE INDEX inscricoes_usuario_idx ON inscricoes (usuario_id);
