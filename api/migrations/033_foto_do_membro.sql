-- A foto do cadastro, usada na carteirinha. Some junto com a conta.
CREATE TABLE fotos_membros (
  usuario_id    uuid PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
  tipo          text NOT NULL,
  dados         bytea NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
