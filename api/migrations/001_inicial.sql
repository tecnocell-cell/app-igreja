CREATE TABLE mensagens (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo          text NOT NULL CHECK (length(trim(titulo)) > 0),
  texto_base      text NOT NULL DEFAULT '',
  duracao_minutos integer NOT NULL DEFAULT 40 CHECK (duracao_minutos BETWEEN 1 AND 300),
  criado_em       timestamptz NOT NULL DEFAULT now(),
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX mensagens_atualizado_idx ON mensagens (atualizado_em DESC);

CREATE TABLE topicos (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mensagem_id    uuid NOT NULL REFERENCES mensagens (id) ON DELETE CASCADE,
  ordem          integer NOT NULL CHECK (ordem >= 1),
  titulo         text NOT NULL DEFAULT '',
  versiculo_base text NOT NULL DEFAULT '',
  observacao     text NOT NULL DEFAULT '',
  aplicacao      text NOT NULL DEFAULT '',
  ilustracao     text NOT NULL DEFAULT '',
  frase_chave    text NOT NULL DEFAULT '',
  notas          text NOT NULL DEFAULT '',
  criado_em      timestamptz NOT NULL DEFAULT now(),
  atualizado_em  timestamptz NOT NULL DEFAULT now(),
  -- Adiável: durante a reordenação duas linhas podem repetir a ordem até o COMMIT.
  CONSTRAINT topicos_ordem_unica UNIQUE (mensagem_id, ordem) DEFERRABLE INITIALLY DEFERRED
);

-- Usada a partir da Fase 3. O estado (tópico atual, slide, versículo) fica no servidor
-- para que o telão se recupere sozinho depois de uma queda de rede.
CREATE TABLE sessoes_projecao (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mensagem_id     uuid NOT NULL REFERENCES mensagens (id) ON DELETE CASCADE,
  codigo          char(6) NOT NULL CHECK (codigo ~ '^[0-9]{6}$'),
  topico_atual_id uuid REFERENCES topicos (id) ON DELETE SET NULL,
  estado          jsonb NOT NULL DEFAULT '{}'::jsonb,
  ativa           boolean NOT NULL DEFAULT true,
  criado_em       timestamptz NOT NULL DEFAULT now(),
  expira_em       timestamptz NOT NULL DEFAULT now() + interval '12 hours'
);

-- Um código só precisa ser único enquanto a sessão está ativa.
CREATE UNIQUE INDEX sessoes_codigo_ativo_idx ON sessoes_projecao (codigo) WHERE ativa;
CREATE INDEX sessoes_mensagem_idx ON sessoes_projecao (mensagem_id);
