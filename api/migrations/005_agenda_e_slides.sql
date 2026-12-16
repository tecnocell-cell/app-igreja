CREATE TABLE slides (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mensagem_id   uuid NOT NULL REFERENCES mensagens (id) ON DELETE CASCADE,
  -- Nulo nos slides de abertura e encerramento, e nos de um tópico que foi excluído.
  topico_id     uuid REFERENCES topicos (id) ON DELETE SET NULL,
  ordem         integer NOT NULL CHECK (ordem >= 1),
  titulo        text NOT NULL DEFAULT '',
  subtitulo     text NOT NULL DEFAULT '',
  texto         text NOT NULL DEFAULT '',
  fundo         text NOT NULL DEFAULT 'mata',
  criado_em     timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT slides_ordem_unica UNIQUE (mensagem_id, ordem) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX slides_topico_idx ON slides (topico_id);

ALTER TABLE sessoes_projecao ADD COLUMN slide_atual_id uuid REFERENCES slides (id) ON DELETE SET NULL;

CREATE TABLE compromissos (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id          uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  -- Excluir a mensagem não apaga o compromisso: a pessoa ainda vai pregar naquele dia.
  mensagem_id         uuid REFERENCES mensagens (id) ON DELETE SET NULL,
  titulo              text NOT NULL CHECK (length(trim(titulo)) > 0),
  local               text NOT NULL DEFAULT '',
  inicio              timestamptz NOT NULL,
  -- Fuso de quem marcou, para o lembrete dizer a hora certa.
  fuso                text NOT NULL DEFAULT 'America/Sao_Paulo',
  lembrete_minutos    integer CHECK (lembrete_minutos BETWEEN 0 AND 20160),
  lembrete_enviado_em timestamptz,
  criado_em           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX compromissos_usuario_idx ON compromissos (usuario_id, inicio);
CREATE INDEX compromissos_lembrete_idx ON compromissos (inicio)
  WHERE lembrete_enviado_em IS NULL AND lembrete_minutos IS NOT NULL;

-- Um registro por aparelho que aceitou receber lembretes.
CREATE TABLE inscricoes_push (
  endpoint   text PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  p256dh     text NOT NULL,
  auth       text NOT NULL,
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inscricoes_push_usuario_idx ON inscricoes_push (usuario_id);

-- Valores que o próprio sistema gera, como as chaves que assinam os lembretes.
CREATE TABLE configuracoes (
  chave text PRIMARY KEY,
  valor jsonb NOT NULL
);
