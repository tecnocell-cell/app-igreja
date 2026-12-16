import assert from "node:assert/strict";
import { test } from "node:test";
import { decorrido, faseDe, formatarTempo, recuperar } from "../src/cronometro";

const min = 60_000;

test("muda de fase em 50%, 80% e 100%", () => {
  assert.equal(faseDe(20 * min - 1, 40), "normal");
  assert.equal(faseDe(20 * min, 40), "alerta");
  assert.equal(faseDe(32 * min - 1, 40), "alerta");
  assert.equal(faseDe(32 * min, 40), "critico");
  assert.equal(faseDe(40 * min - 1, 40), "critico");
  assert.equal(faseDe(40 * min, 40), "estouro");
});

test("mostra o que falta e depois o que passou", () => {
  assert.equal(formatarTempo(0, 40), "40:00");
  assert.equal(formatarTempo(1, 40), "40:00");
  assert.equal(formatarTempo(39 * min + 59_500, 40), "00:01");
  assert.equal(formatarTempo(40 * min, 40), "+00:00");
  assert.equal(formatarTempo(41 * min + 30_000, 40), "+01:30");
  assert.equal(formatarTempo(0, 120), "120:00");
});

test("soma o tempo de antes da pausa", () => {
  assert.equal(decorrido({ duracaoMin: 40, acumuladoMs: 5000, iniciadoEm: 1000 }, 4000), 8000);
  assert.equal(decorrido({ duracaoMin: 40, acumuladoMs: 5000, iniciadoEm: null }, 4000), 5000);
});

test("recupera o cronômetro recente e ignora o antigo ou estragado", () => {
  const agora = 100 * 60 * min;
  const salvo = (salvoEm: number) =>
    JSON.stringify({ duracaoMin: 45, acumuladoMs: 1000, iniciadoEm: salvoEm, base: 40, salvoEm });
  const novo = { duracaoMin: 40, acumuladoMs: 0, iniciadoEm: null };
  assert.deepEqual(recuperar(salvo(agora - min), 40, agora), { duracaoMin: 45, acumuladoMs: 1000, iniciadoEm: agora - min });
  assert.equal(recuperar(salvo(agora - min), 30, agora).duracaoMin, 30);
  assert.deepEqual(recuperar(salvo(agora - 7 * 60 * min), 40, agora), novo);
  assert.deepEqual(recuperar("{", 40, agora), novo);
  assert.deepEqual(recuperar(null, 40, agora), novo);
});
