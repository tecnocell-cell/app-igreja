import assert from "node:assert/strict";
import { test } from "node:test";
import { COMO_CONHECEU, SITUACOES_DO_VISITANTE, type Reuniao } from "../src/api";
import { edicaoVisitante, novoVisitante } from "../../api/src/esquemasConvivencia";
import { proximaVez } from "../src/Escalas";
import { mediaDas, totalDa } from "../src/Presenca";
import { dataEmTexto, diaDe, horaDe } from "../src/useDados";

test("usar a escala de novo cai no mesmo dia da semana, sempre no futuro", () => {
  const domingo = new Date(2026, 0, 4, 18, 30);
  const agora = new Date(2026, 11, 29, 10).getTime();
  const proxima = proximaVez(domingo, agora);
  assert.deepEqual([proxima.getDay(), horaDe(proxima), diaDe(proxima)], [0, "18:30", "2027-01-03"]);
  // Uma escala que ainda vem vai para a semana seguinte, não para o mesmo dia.
  assert.equal(diaDe(proximaVez(new Date(2027, 0, 3, 18, 30), agora)), "2027-01-10");
});

test("a data não muda de dia pelo fuso", () => assert.match(dataEmTexto("2026-12-29"), /^29 de dez/));

test("as contas da presença somam visitantes e quem não tem cadastro", () => {
  const r = (presentes: number, visitantes: number, outros: number) => ({ presentes, visitantes, outros }) as Reuniao;
  assert.equal(totalDa(r(10, 2, 3)), 15);
  assert.equal(mediaDas([r(10, 0, 0), r(10, 5, 0)]), 13);
  assert.equal(mediaDas([]), 0);
});

test("o servidor aceita todas as opções das telas", () => {
  const base = { nome: "Ana", congregacao_id: "0b0f2a3e-6f0e-4b7e-9f57-5a5f1a0c7a11", visita: "2026-01-01" };
  for (const como_conheceu of ["", ...Object.keys(COMO_CONHECEU)]) assert.ok(novoVisitante.parse({ ...base, como_conheceu }));
  for (const situacao of Object.keys(SITUACOES_DO_VISITANTE)) assert.ok(edicaoVisitante.parse({ situacao }));
});
