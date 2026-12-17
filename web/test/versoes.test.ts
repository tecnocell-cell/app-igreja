import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { livros, type Capitulos } from "../src/biblia";
import { escreverLeitura, lerLeitura, PADRAO, trocarPrincipal } from "../src/versoes";

const ler = (nome: string): Capitulos => JSON.parse(readFileSync(new URL(`../public/${nome}`, import.meta.url), "utf8"));

test("Nova Bíblia Viva e Almeida atualizada têm todos os versículos da Bíblia Livre, sem nenhum vazio", () => {
  for (const { id } of livros) {
    const formato = ler(`biblia/${id}.json`).map((c) => c.length);
    for (const pasta of ["nbv", "jfaal"]) {
      const texto = ler(`estudo/${pasta}/${id}.json`);
      assert.deepEqual(texto.map((c) => c.length), formato, `${pasta} ${id}`);
      assert.ok(texto.flat().every((v) => v.trim()), `${pasta} ${id}`);
    }
  }
});

test("a Bíblia Livre não tem versículo vazio, palavra repetida por engano nem espaço errado", () => {
  for (const { id } of livros) {
    ler(`biblia/${id}.json`).forEach((c, i) => c.forEach((t, v) => {
      const onde = `${id} ${i + 1}:${v + 1} ${t}`;
      assert.ok(t.trim(), onde);
      assert.doesNotMatch(t, /\s{2}|\s[,.;:!?]|[.,;:!?]\p{L}|[{}]/u, onde);
      const repetida = /(?<![-\p{L}])(\p{L}+) \1(?![-\p{L}])/u.exec(t)?.[1];
      assert.ok(!repetida || ["se", "um"].includes(repetida), onde);
    }));
  }
  assert.match(ler("biblia/MAR.json")[4]![18]!, /^Porém Jesus não lhe permitiu/);
});

test("versículos com defeito na Almeida atualizada usam a Bíblia Livre, e os outros não", () => {
  const atualizada = ler("estudo/jfaal/JOH.json");
  const livre = ler("biblia/JOH.json");
  assert.equal(atualizada[5]![60], livre[5]![60]);
  assert.match(atualizada[0]![0]!, /^No princípio, era o Verbo/);
  assert.notEqual(atualizada[2]![15], livre[2]![15]);
});

test("a leitura escolhida volta como foi guardada, inclusive a do formato antigo", () => {
  for (const l of [PADRAO, { principal: "nbv", ao: "jfaal" }, { principal: "jfaal", ao: "original" }] as const) {
    assert.deepEqual(lerLeitura(escreverLeitura(l)), l);
  }
  assert.deepEqual(lerLeitura("pt-original"), { principal: "livre", ao: "original" });
  assert.deepEqual(lerLeitura("nbv+kjv"), { principal: "nbv", ao: "" });
  for (const ruim of [null, "", "pt", "toString", "nvi+livre", "almeida", "kjv+livre"]) assert.deepEqual(lerLeitura(ruim), PADRAO);
  assert.deepEqual(lerLeitura("nbv+nbv"), { principal: "nbv", ao: "" });
});

test("escolher o texto que já está ao lado troca os dois de lugar", () => {
  assert.deepEqual(trocarPrincipal({ principal: "livre", ao: "nbv" }, "nbv"), { principal: "nbv", ao: "livre" });
  assert.deepEqual(trocarPrincipal({ principal: "livre", ao: "original" }, "nbv"), { principal: "nbv", ao: "original" });
});
