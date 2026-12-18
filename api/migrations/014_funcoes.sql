-- Cargo e acesso passam a ser coisas separadas.
-- O cargo eclesiástico (Pastor, Presbítero, Diácono...) aparece na ficha e não abre nada sozinho.
-- As funções dizem o que a pessoa pode fazer e onde: na igreja toda, numa congregação ou num
-- departamento de uma congregação. Uma pessoa pode ter várias.
ALTER TABLE membros ADD COLUMN cargo text NOT NULL DEFAULT 'Membro';

CREATE TABLE funcoes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id       uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  usuario_id      uuid NOT NULL REFERENCES membros (usuario_id) ON DELETE CASCADE,
  funcao          text NOT NULL CHECK (funcao IN ('presidente', 'secretaria_geral', 'tesouraria_geral', 'dirigente',
                                                  'secretario', 'pregador', 'lider', 'tesoureiro')),
  congregacao_id  uuid REFERENCES congregacoes (id) ON DELETE CASCADE,
  departamento_id uuid REFERENCES departamentos (id) ON DELETE CASCADE,
  nomeado_por     uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  criado_em       timestamptz NOT NULL DEFAULT now(),
  -- O alcance de cada função: igreja toda, uma congregação ou um departamento numa congregação.
  CHECK (CASE
    WHEN funcao IN ('presidente', 'secretaria_geral', 'tesouraria_geral') THEN congregacao_id IS NULL AND departamento_id IS NULL
    WHEN funcao IN ('dirigente', 'secretario', 'pregador') THEN congregacao_id IS NOT NULL AND departamento_id IS NULL
    ELSE congregacao_id IS NOT NULL AND departamento_id IS NOT NULL
  END)
);
-- Um pastor presidente por igreja, um dirigente por congregação, um tesoureiro por caixa.
CREATE UNIQUE INDEX funcoes_um_presidente ON funcoes (igreja_id) WHERE funcao = 'presidente';
CREATE UNIQUE INDEX funcoes_um_dirigente ON funcoes (congregacao_id) WHERE funcao = 'dirigente';
CREATE UNIQUE INDEX funcoes_um_tesoureiro ON funcoes (congregacao_id, departamento_id) WHERE funcao = 'tesoureiro';
CREATE UNIQUE INDEX funcoes_sem_repetir ON funcoes (
  usuario_id, funcao,
  coalesce(congregacao_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(departamento_id, '00000000-0000-0000-0000-000000000000'::uuid)
);
CREATE INDEX funcoes_usuario_idx ON funcoes (usuario_id);
CREATE INDEX funcoes_igreja_idx ON funcoes (igreja_id);

-- Quem mudou o quê: nomeações, aprovações, transferências e fichas. Só o pastor presidente consulta.
CREATE TABLE auditoria (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  autor_id  uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  alvo_id   uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  acao      text NOT NULL,
  detalhes  jsonb NOT NULL DEFAULT '{}'::jsonb,
  em        timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX auditoria_igreja_idx ON auditoria (igreja_id, em DESC);

-- Os acessos de antes, no modelo novo.
-- Administração: a conta mais antiga de cada igreja vira o pastor presidente; outras, secretaria geral.
WITH admins AS (
  SELECT usuario_id, igreja_id, row_number() OVER (PARTITION BY igreja_id ORDER BY entrou_em, usuario_id) AS ordem
    FROM membros WHERE papel = 'admin'
)
INSERT INTO funcoes (igreja_id, usuario_id, funcao)
  SELECT igreja_id, usuario_id, CASE WHEN ordem = 1 THEN 'presidente' ELSE 'secretaria_geral' END FROM admins;
UPDATE membros m SET cargo = 'Pastor presidente'
  WHERE EXISTS (SELECT 1 FROM funcoes f WHERE f.usuario_id = m.usuario_id AND f.funcao = 'presidente');
-- Pastor: o mais antigo de cada congregação dirige; os outros ficam na secretaria dela.
WITH pastores AS (
  SELECT usuario_id, igreja_id, congregacao_id,
         row_number() OVER (PARTITION BY congregacao_id ORDER BY entrou_em, usuario_id) AS ordem
    FROM membros WHERE papel = 'pastor'
)
INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id)
  SELECT igreja_id, usuario_id, CASE WHEN ordem = 1 THEN 'dirigente' ELSE 'secretario' END, congregacao_id FROM pastores;
UPDATE membros SET cargo = 'Pastor' WHERE papel = 'pastor';
-- Quem preparava mensagens continua com as ferramentas de preparo.
INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id)
  SELECT igreja_id, usuario_id, 'pregador', congregacao_id FROM membros WHERE papel = 'pregador';
-- O líder de departamento passa a liderar na própria congregação.
INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id, departamento_id)
  SELECT m.igreja_id, m.usuario_id, 'lider', m.congregacao_id, md.departamento_id
    FROM membros_departamentos md JOIN membros m ON m.usuario_id = md.usuario_id WHERE md.lider;

ALTER TABLE membros DROP COLUMN papel;
ALTER TABLE membros_departamentos DROP COLUMN lider;
