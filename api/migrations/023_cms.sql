-- O site da igreja vira um CMS: páginas e notícias feitas de blocos, imagens e aparência (tema e cores).
ALTER TABLE igrejas ADD COLUMN aparencia jsonb NOT NULL DEFAULT '{}'::jsonb;

-- `rascunho` é o que está sendo escrito; `publicado`, o que os visitantes veem (nulo enquanto não foi ao ar).
CREATE TABLE site_paginas (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id     uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  tipo          text NOT NULL CHECK (tipo IN ('inicio', 'pagina', 'noticia')),
  slug          text NOT NULL,
  rascunho      jsonb NOT NULL,
  publicado     jsonb,
  no_menu       boolean NOT NULL DEFAULT false,
  ordem         integer NOT NULL DEFAULT 0,
  publicado_em  timestamptz,
  criado_em     timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (igreja_id, tipo, slug)
);
CREATE UNIQUE INDEX site_paginas_um_inicio ON site_paginas (igreja_id) WHERE tipo = 'inicio';

CREATE TABLE site_imagens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id  uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  nome       text NOT NULL,
  tipo       text NOT NULL,
  dados      bytea NOT NULL,
  tamanho    integer NOT NULL,
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_imagens_igreja_idx ON site_imagens (igreja_id, criado_em DESC);
