import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { livros, type Capitulos } from "../src/biblia";
import { escreverLeitura, lerLeitura, PADRAO, trocarPrincipal } from "../src/versoes";

const ler = (nome: string): Capitulos => JSON.parse(readFileSync(new URL(`../public/${nome}`, import.meta.url), "utf8"));

test("Nova Bíblia Viva e Almeida têm todos os versículos da Bíblia Livre, sem nenhum vazio", () => {
  for (const { id } of livros) {
    const formato = ler(`biblia/${id}.json`).map((c) => c.length);
    for (const pasta of ["nbv", "almeida"]) {
      const texto = ler(`estudo/${pasta}/${id}.json`);
      assert.deepEqual(texto.map((c) => c.length), formato, `${pasta} ${id}`);
      assert.ok(texto.flat().every((v) => v.trim()), `${pasta} ${id}`);
    }
  }
});

test("os trechos renumerados da Almeida ficam ao lado dos mesmos versículos", () => {
  const corintios = ler("estudo/almeida/2CO.json")[12]!;
  assert.equal(corintios.length, 14);
  assert.match(corintios[12]!, /^Todos os sanctos/);
  assert.match(corintios[13]!, /^A graça do Senhor/);
  const reis = ler("estudo/almeida/1KI.json")[21]!;
  assert.match(reis[43]!, /esteve em paz com o rei/);
  assert.match(reis[51]!, /^E fez o que era mau/);
  assert.match(reis[52]!, /^E serviu a Baal/);
});

test("a leitura escolhida volta como foi guardada, inclusive a do formato antigo", () => {
  for (const l of [PADRAO, { principal: "nbv", ao: "almeida" }, { principal: "almeida", ao: "original" }] as const) {
    assert.deepEqual(lerLeitura(escreverLeitura(l)), l);
  }
  assert.deepEqual(lerLeitura("pt-kjv"), { principal: "livre", ao: "kjv" });
  assert.deepEqual(lerLeitura("kjv"), { principal: "kjv", ao: "" });
  for (const ruim of [null, "", "pt", "toString", "nvi+livre"]) assert.deepEqual(lerLeitura(ruim), PADRAO);
  assert.deepEqual(lerLeitura("nbv+nbv"), { principal: "nbv", ao: "" });
});

test("escolher o texto que já está ao lado troca os dois de lugar", () => {
  assert.deepEqual(trocarPrincipal({ principal: "livre", ao: "nbv" }, "nbv"), { principal: "nbv", ao: "livre" });
  assert.deepEqual(trocarPrincipal({ principal: "livre", ao: "original" }, "nbv"), { principal: "nbv", ao: "original" });
});
