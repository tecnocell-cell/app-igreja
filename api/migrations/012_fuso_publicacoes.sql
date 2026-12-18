-- Fuso de quem publicou o evento, para a notificação dizer a hora certa.
ALTER TABLE publicacoes ADD COLUMN fuso text NOT NULL DEFAULT 'America/Sao_Paulo';
