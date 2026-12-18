-- O site público da igreja: apresentação, horários, contatos e logotipo.
ALTER TABLE igrejas
  ADD COLUMN site jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN logo bytea,
  ADD COLUMN logo_tipo text,
  ADD COLUMN logo_em timestamptz;

-- Eventos que aparecem também para visitantes do site.
ALTER TABLE publicacoes ADD COLUMN publica boolean NOT NULL DEFAULT false;
ALTER TABLE publicacoes ADD CONSTRAINT publicacoes_publica_evento CHECK (NOT publica OR tipo = 'evento');
