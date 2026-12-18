-- A ficha de cada pessoa. Sem ela completa e sem o termo aceito, a pessoa não usa o app.
-- Celular e CEP guardados só com os números.
CREATE TABLE fichas (
  usuario_id      uuid PRIMARY KEY REFERENCES membros (usuario_id) ON DELETE CASCADE,
  nome_completo   text NOT NULL,
  celular         text NOT NULL CHECK (celular ~ '^[0-9]{10,11}$'),
  cep             text NOT NULL CHECK (cep ~ '^[0-9]{8}$'),
  logradouro      text NOT NULL,
  numero          text NOT NULL,
  complemento     text NOT NULL DEFAULT '',
  bairro          text NOT NULL,
  cidade          text NOT NULL,
  uf              text NOT NULL CHECK (uf ~ '^[A-Z]{2}$'),
  nascimento      date,
  estado_civil    text CHECK (estado_civil IN ('solteiro', 'casado', 'uniao_estavel', 'divorciado', 'viuvo')),
  batismo         date,
  membresia       date,
  -- Como entrou para o rol de membros.
  forma_recepcao  text CHECK (forma_recepcao IN ('batismo', 'carta', 'aclamacao', 'outro')),
  conversao       date,
  igreja_batismo  text NOT NULL DEFAULT '',
  -- Quando a pessoa aceitou o termo de consentimento. Se a igreja muda o termo, todos aceitam de novo.
  termo_aceito_em timestamptz NOT NULL,
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);

-- O termo é da igreja: o pastor presidente pode trocar o texto padrão.
ALTER TABLE igrejas ADD COLUMN termo text;
ALTER TABLE igrejas ADD COLUMN termo_em timestamptz NOT NULL DEFAULT '2000-01-01';

-- Membresia encerrada: a ficha fica guardada, mas a pessoa não entra mais. O motivo vai para o rol.
ALTER TABLE membros DROP CONSTRAINT membros_situacao_check;
ALTER TABLE membros ADD CONSTRAINT membros_situacao_check CHECK (situacao IN ('pendente', 'ativo', 'bloqueado', 'desativado'));
ALTER TABLE membros ADD COLUMN saida_motivo text CHECK (saida_motivo IN ('transferido', 'desligado', 'falecido', 'a_pedido', 'outro'));
ALTER TABLE membros ADD COLUMN saida_em date;
ALTER TABLE membros ADD CONSTRAINT membros_saida_com_motivo CHECK ((situacao = 'desativado') = (saida_motivo IS NOT NULL));
