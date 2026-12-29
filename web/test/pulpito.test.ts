import assert from "node:assert/strict";
import { test } from "node:test";
import { acessoDe } from "../src/acessos";
import type { Conta } from "../src/api";
import { menuDe, podeAbrir } from "../src/menu";
import { buscarEsbocos, semanaAtual, type Esboco, type SemanaDoPlano } from "../src/pulpito";

const esboco = (n: string, titulo: string, ref: string, texto = "", sub = "") =>
  ({ n, vol: 1, sub, titulo, ref, contexto: "", introducao: texto, pontos: [{ titulo: "", ref: "Salmo 23:1", texto: "" }], frase: "", aplicacao: [], apelo: "", oracao: "" }) as unknown as Esboco;
const lista = [
  esboco("0001", "A graça que basta", "João 3:16"),
  esboco("0002", "Firmes na fé", "João 30:1", "Fala da graça."),
  esboco("0003", "O amor do noivo", "Cantares 2:4", "", "Casamento"),
  esboco("0316", "Perdão", "1 João 3:1"),
];
const achar = (busca: string) => buscarEsbocos(lista, busca).map((e) => e.n);

test("busca por número, passagem, título, tema e texto", () => {
  assert.deepEqual(achar("3"), ["0003"]);
  assert.deepEqual(achar("0316"), ["0316"]);
  assert.deepEqual(achar("graca"), ["0001", "0002"], "o título vem antes do texto");
  assert.deepEqual(achar("casamento"), ["0003"]);
  assert.deepEqual(achar("joão 3"), ["0001"], "não confunde com João 30 nem com 1 João");
  assert.deepEqual(achar("Jo 3.16"), ["0001"]);
  assert.deepEqual(achar("João 3:1"), []);
  assert.deepEqual(achar("1 joão 3"), ["0316"]);
  assert.deepEqual(achar("Cânticos 2:4"), ["0003"]);
  assert.deepEqual(achar("cantares"), ["0003"]);
  assert.equal(achar("salmo 23").length, 4);
  assert.deepEqual(achar("..."), []);
  assert.equal(achar(" ").length, 4);
});

test("o plano abre no próximo domingo", () => {
  const semanas = ["2027-01-03", "2027-01-10"].map((data) => ({ data }) as SemanaDoPlano);
  assert.equal(semanaAtual(semanas, "2026-12-29")?.data, "2027-01-03");
  assert.equal(semanaAtual(semanas, "2027-01-10")?.data, "2027-01-10");
  assert.equal(semanaAtual(semanas, "2027-01-11"), undefined);
});

test("o Púlpito Pronto só aparece na conta marcada pelo servidor", () => {
  const presidente = (pulpito?: string) =>
    acessoDe({ id: "eu", email: "", nome: "", pulpito, vinculo: { congregacao: { id: "v", nome: "Vila" }, departamentos: [], funcoes: [{ funcao: "presidente", congregacao: null, departamento: null }] } } as unknown as Conta);
  const tem = (a: ReturnType<typeof acessoDe>) => menuDe(a).some((g) => g.itens.some((i) => i.para === "/pulpito"));
  assert.ok(tem(presidente("abc")) && podeAbrir(presidente("abc"), "/pulpito/esboco/0001"));
  assert.ok(!tem(presidente()) && !podeAbrir(presidente(), "/pulpito") && !podeAbrir(presidente(), "/pulpito/plano"));
});
