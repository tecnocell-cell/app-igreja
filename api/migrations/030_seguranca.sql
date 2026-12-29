-- Entrada em duas etapas: além da senha, o número que muda a cada 30 segundos no celular da pessoa.
CREATE TABLE duas_etapas (
  usuario_id   uuid PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
  segredo      text NOT NULL,
  -- Nulo enquanto a pessoa não confirma o primeiro número.
  ativa_em     timestamptz,
  -- O último número aceito: o mesmo não vale duas vezes.
  ultimo_passo bigint NOT NULL DEFAULT 0
);
-- Para quem perde o celular. Cada código vale uma vez, e só o resumo fica guardado.
CREATE TABLE codigos_reserva (
  usuario_id  uuid NOT NULL REFERENCES duas_etapas (usuario_id) ON DELETE CASCADE,
  codigo_hash bytea NOT NULL,
  PRIMARY KEY (usuario_id, codigo_hash)
);

-- Aparelhos conectados.
ALTER TABLE sessoes_login ADD COLUMN id uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE sessoes_login ADD COLUMN aparelho text NOT NULL DEFAULT '';
ALTER TABLE sessoes_login ADD COLUMN usado_em timestamptz NOT NULL DEFAULT now();
UPDATE sessoes_login SET usado_em = criado_em;

-- Cada vez que uma página do site é publicada, o que foi ao ar fica guardado.
CREATE TABLE site_versoes (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pagina_id uuid NOT NULL REFERENCES site_paginas (id) ON DELETE CASCADE,
  conteudo  jsonb NOT NULL,
  autor_id  uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  em        timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX site_versoes_pagina_idx ON site_versoes (pagina_id, em DESC);
