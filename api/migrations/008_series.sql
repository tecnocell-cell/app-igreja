-- Série de mensagens, como "Cartas de Paulo". É só um nome: a ordem vem das datas na agenda.
ALTER TABLE mensagens ADD COLUMN serie text NOT NULL DEFAULT '';
