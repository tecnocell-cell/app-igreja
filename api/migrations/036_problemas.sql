-- O que as pessoas contam que não funcionou e as falhas que o app percebe sozinho.
-- A falha automática não guarda quem estava usando: só a tela, o aparelho e o erro.
CREATE TABLE problemas (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id    uuid REFERENCES igrejas (id) ON DELETE CASCADE,
  usuario_id   uuid REFERENCES usuarios (id) ON DELETE CASCADE,
  origem       text NOT NULL CHECK (origem IN ('pessoa', 'tela', 'servidor')),
  texto        text NOT NULL,
  tela         text NOT NULL DEFAULT '',
  aparelho     text NOT NULL DEFAULT '',
  detalhe      text NOT NULL DEFAULT '',
  -- A mesma falha soma na mesma linha, em vez de encher a lista.
  assinatura   text UNIQUE,
  vezes        integer NOT NULL DEFAULT 1,
  primeira_em  timestamptz NOT NULL DEFAULT now(),
  ultima_em    timestamptz NOT NULL DEFAULT now(),
  resolvido_em timestamptz,
  CHECK ((origem = 'pessoa') = (assinatura IS NULL)),
  CHECK (origem = 'pessoa' OR usuario_id IS NULL)
);
CREATE INDEX problemas_abertos_idx ON problemas (ultima_em DESC) WHERE resolvido_em IS NULL;
