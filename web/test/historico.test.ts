import assert from "node:assert/strict";
import { test } from "node:test";
import type { Compromisso, MensagemResumo } from "../src/api";
import { jaPregadaEm, montarHistorico, ordenarSerie, pregacoesDe, semRepetir } from "../src/historico";

const agora = Date.parse("2026-06-15T12:00:00Z");
const c = (id: string, inicio: string, mais: Partial<Compromisso> = {}) =>
  ({ id, inicio: `${inicio}T12:00:00Z`, titulo: "Culto", local: "Igreja Central", mensagem_id: "m1", mensagem_titulo: "Graça", fuso: "UTC", lembrete_minutos: null, ...mais }) as Compromisso;
const agenda = [
  c("a", "2025-03-02"),
  c("b", "2026-05-10", { local: " igreja  central " }),
  c("d", "2026-05-17", { local: "São José" }),
  c("e", "2026-06-01", { mensagem_id: "m2", mensagem_titulo: "Fé" }),
  c("f", "2026-07-01"),
];

test("só conta como pregada depois da data", () => {
  assert.deepEqual(pregacoesDe(agenda, "m1", agora).map((x) => x.id), ["a", "b", "d"]);
  const hoje = [c("h", "2026-06-15")];
  assert.equal(pregacoesDe(hoje, "m1", agora + 60_000).length, 0);
});

test("avisa da última vez no mesmo lugar, sem ligar para acento, maiúscula ou espaço", () => {
  const antesDe = Date.parse("2026-08-01");
  const em = (local: string, mais = {}) => jaPregadaEm(agenda, { mensagemId: "m1", local, antesDe, ...mais }, agora)?.id;
  assert.equal(em("IGREJA CENTRAL"), "b");
  assert.equal(em("sao jose"), "d");
  assert.equal(em("Igreja"), undefined);
  assert.equal(em(""), undefined);
  assert.equal(em("Igreja Central", { mensagemId: "" }), undefined);
  // Ao editar, o próprio registro não conta, nem o que veio depois dele.
  assert.equal(em("Igreja Central", { exceto: "b" }), "a");
  assert.equal(em("Igreja Central", { antesDe: Date.parse("2025-01-01") }), undefined);
});

test("histórico separa por ano, busca e conta os lugares", () => {
  const tudo = montarHistorico(agenda, "", agora);
  assert.deepEqual(tudo.anos.map((a) => [a.ano, a.itens.map((x) => x.id)]), [[2026, ["e", "d", "b"]], [2025, ["a"]]]);
  assert.deepEqual([tudo.total, tudo.lugares], [4, 2]);
  assert.equal(montarHistorico(agenda, "sao", agora).total, 1);
  assert.equal(montarHistorico(agenda, "fé", agora).total, 1);
});

test("a série segue as datas, e o que não tem data vai para o fim", () => {
  const m = (id: string, criado_em: string) => ({ id, criado_em }) as MensagemResumo;
  const lista = [m("x", "2026-02"), m("m2", "2026-01"), m("y", "2026-01"), m("m1", "2026-03")];
  assert.deepEqual(ordenarSerie(lista, agenda).map((x) => x.id), ["m1", "m2", "y", "x"]);
  assert.deepEqual(semRepetir(["Romanos", "romanos ", "", "Atos"]), ["Atos", "Romanos"]);
});
