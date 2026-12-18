-- Finanças dos departamentos: um caixa por departamento em cada congregação.
-- Nada se apaga: um erro se corrige com um estorno. O mês fechado trava.
-- Valores em centavos, sempre positivos; o tipo diz se entra ou sai.

CREATE TABLE caixas (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  igreja_id       uuid NOT NULL REFERENCES igrejas (id) ON DELETE CASCADE,
  -- Apagar uma congregação ou um departamento com lançamentos é barrado no código, antes de chegar aqui.
  congregacao_id  uuid NOT NULL REFERENCES congregacoes (id) ON DELETE CASCADE,
  departamento_id uuid NOT NULL REFERENCES departamentos (id) ON DELETE CASCADE,
  UNIQUE (congregacao_id, departamento_id)
);
CREATE INDEX caixas_igreja_idx ON caixas (igreja_id);

-- Contas que se repetem todo mês (aluguel de um espaço, uma assinatura): lembram o tesoureiro do que falta pagar.
CREATE TABLE contas_fixas (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caixa_id  uuid NOT NULL REFERENCES caixas (id) ON DELETE CASCADE,
  descricao text NOT NULL,
  valor     bigint NOT NULL CHECK (valor > 0),
  dia       int NOT NULL CHECK (dia BETWEEN 1 AND 31),
  categoria text NOT NULL,
  ativa     boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contas_fixas_caixa_idx ON contas_fixas (caixa_id);

CREATE TABLE lancamentos (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caixa_id         uuid NOT NULL REFERENCES caixas (id) ON DELETE CASCADE,
  tipo             text NOT NULL CHECK (tipo IN ('entrada', 'saida')),
  data             date NOT NULL,
  valor            bigint NOT NULL CHECK (valor > 0),
  categoria        text NOT NULL,
  forma            text NOT NULL CHECK (forma IN ('dinheiro', 'pix', 'cartao', 'transferencia')),
  descricao        text NOT NULL,
  -- O estorno aponta para o lançamento que desfaz; cada lançamento só é estornado uma vez.
  estorno_de       uuid UNIQUE REFERENCES lancamentos (id),
  -- As duas pontas de um repasse entre caixas têm o mesmo número.
  repasse_id       uuid,
  conta_fixa_id    uuid REFERENCES contas_fixas (id) ON DELETE SET NULL,
  comprovante      bytea,
  comprovante_tipo text CHECK (comprovante_tipo IN ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
  lancado_por      uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  -- O nome fica guardado: a prestação de contas continua dizendo quem lançou, mesmo se a conta for excluída.
  lancado_por_nome text NOT NULL,
  lancado_em       timestamptz NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT lancamentos_comprovante_completo CHECK ((comprovante IS NULL) = (comprovante_tipo IS NULL)),
  -- Saída precisa de comprovante, menos o estorno e o repasse (que tem as duas pontas registradas).
  CONSTRAINT lancamentos_saida_com_comprovante CHECK (
    tipo = 'entrada' OR comprovante IS NOT NULL OR estorno_de IS NOT NULL OR repasse_id IS NOT NULL
  )
);
CREATE INDEX lancamentos_caixa_data_idx ON lancamentos (caixa_id, data);
CREATE INDEX lancamentos_repasse_idx ON lancamentos (repasse_id) WHERE repasse_id IS NOT NULL;

-- O tesoureiro fecha o mês e ele trava; o dirigente confere e aprova. Reabrir fica no histórico.
CREATE TABLE fechamentos (
  caixa_id          uuid NOT NULL REFERENCES caixas (id) ON DELETE CASCADE,
  mes               date NOT NULL CHECK (extract(day FROM mes) = 1),
  saldo_final       bigint NOT NULL,
  fechado_por       uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  fechado_por_nome  text NOT NULL,
  fechado_em        timestamptz NOT NULL DEFAULT clock_timestamp(),
  aprovado_por      uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  aprovado_por_nome text,
  aprovado_em       timestamptz,
  PRIMARY KEY (caixa_id, mes),
  CONSTRAINT fechamentos_aprovacao_completa CHECK ((aprovado_em IS NULL) = (aprovado_por_nome IS NULL))
);

-- O histórico da igreja também registra o que acontece nos caixas, sem pessoa como alvo.
ALTER TABLE auditoria ADD COLUMN caixa_id uuid REFERENCES caixas (id) ON DELETE CASCADE;
