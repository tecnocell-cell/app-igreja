-- O que identifica a revista na biblioteca da Escola Bíblica. Tudo opcional.
ALTER TABLE revistas
  ADD COLUMN tema         text NOT NULL DEFAULT '',
  ADD COLUMN trimestre    text NOT NULL DEFAULT '',
  ADD COLUMN comentarista text NOT NULL DEFAULT '';
