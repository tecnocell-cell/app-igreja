-- A tesouraria da igreja: um caixa geral por congregação, sem departamento, para dízimos, ofertas e despesas.

ALTER TABLE caixas ALTER COLUMN departamento_id DROP NOT NULL;
CREATE UNIQUE INDEX caixas_uma_tesouraria ON caixas (congregacao_id) WHERE departamento_id IS NULL;

-- Quem lança na tesouraria de uma congregação.
ALTER TABLE funcoes DROP CONSTRAINT funcoes_funcao_check;
ALTER TABLE funcoes DROP CONSTRAINT funcoes_check;
ALTER TABLE funcoes ADD CONSTRAINT funcoes_funcao_check CHECK (funcao IN (
  'presidente', 'secretaria_geral', 'tesouraria_geral', 'dirigente', 'secretario', 'pregador', 'tesoureiro_congregacao', 'lider', 'tesoureiro'));
ALTER TABLE funcoes ADD CONSTRAINT funcoes_alcance_check CHECK (CASE
  WHEN funcao IN ('presidente', 'secretaria_geral', 'tesouraria_geral') THEN congregacao_id IS NULL AND departamento_id IS NULL
  WHEN funcao IN ('dirigente', 'secretario', 'pregador', 'tesoureiro_congregacao') THEN congregacao_id IS NOT NULL AND departamento_id IS NULL
  ELSE congregacao_id IS NOT NULL AND departamento_id IS NOT NULL
END);

-- O que a igreja tem para pagar. Só entra no caixa quando é pago, depois de aprovado por outra pessoa.
CREATE TABLE contas_a_pagar (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caixa_id          uuid NOT NULL REFERENCES caixas (id) ON DELETE CASCADE,
  descricao         text NOT NULL,
  favorecido        text NOT NULL DEFAULT '',
  valor             bigint NOT NULL CHECK (valor > 0),
  vencimento        date NOT NULL,
  categoria         text NOT NULL,
  -- Repete todo mês neste dia. Guardado à parte: o dia 31 vira 28 em fevereiro e volta a 31 em março.
  repete_dia        int CHECK (repete_dia BETWEEN 1 AND 31),
  criada_por        uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  criada_por_nome   text NOT NULL,
  criada_em         timestamptz NOT NULL DEFAULT clock_timestamp(),
  decisao           text CHECK (decisao IN ('aprovada', 'recusada', 'cancelada')),
  motivo            text,
  decidida_por      uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  decidida_por_nome text,
  decidida_em       timestamptz,
  -- O pagamento. Se ele for estornado, a conta volta a ficar em aberto.
  lancamento_id     uuid REFERENCES lancamentos (id),
  -- A conta do mês seguinte, criada no pagamento, uma vez só.
  proxima_id        uuid REFERENCES contas_a_pagar (id) ON DELETE SET NULL,
  CONSTRAINT contas_a_pagar_decisao_completa CHECK ((decisao IS NULL) = (decidida_em IS NULL)),
  CONSTRAINT contas_a_pagar_paga_aprovada CHECK (lancamento_id IS NULL OR decisao IS NOT DISTINCT FROM 'aprovada')
);
CREATE INDEX contas_a_pagar_caixa_idx ON contas_a_pagar (caixa_id, vencimento);
