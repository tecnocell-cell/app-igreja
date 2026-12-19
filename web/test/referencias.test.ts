import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lerReferencia, livros } from "../src/biblia";
import { capitulosDe, separarPassagens } from "../src/referencias";

const achadas = (texto: string) => {
  const pedacos = separarPassagens(texto);
  assert.equal(pedacos.map((p) => p.texto).join(""), texto, "o texto não muda");
  return pedacos.flatMap((p) => (p.referencia ? [p.referencia] : []));
};

test("acha as passagens como as revistas escrevem", () => {
  for (const [texto, esperado] of [
    ["o amor de Deus (Jo 3.16).", ["João 3:16"]],
    ["Leia João 3:16-18 e Rm 8.28,29.", ["João 3:16-18", "Romanos 8:28-29"]],
    ["(Gn 12.1-3; 15.6; At 7.2)", ["Gênesis 12:1-3", "Gênesis 15:6", "Atos 7:2"]],
    ["Êxodo 30:17-21 e 38:8", ["Êxodo 30:17-21", "Êxodo 38:8"]],
    ["1 Co 13.4-7, 1Co 15.3, II Timóteo 3.16 e 1ª Pedro 2.9", ["1 Coríntios 13:4-7", "1 Coríntios 15:3", "2 Timóteo 3:16", "1 Pedro 2:9"]],
    ["Jó 1.21; Jo 1.21", ["Jó 1:21", "João 1:21"]],
    ["O Salmo 23, o Sl 119.105 e Gênesis 1-11", ["Salmos 23", "Salmos 119:105", "Gênesis 1"]],
    ["Judas 3 e Apoc. 3.20", ["Judas 1:3", "Apocalipse 3:20"]],
    ["Mc 8.34-9.1 e Mt 5.3,7", ["Marcos 8:34-9:1", "Mateus 5:3"]],
    ["JOÃO 14.6", ["João 14:6"]],
    ["1 Mateus 5.3", ["Mateus 5:3"]],
  ] as const) {
    assert.deepEqual(achadas(texto), esperado, texto);
    for (const r of esperado) assert.ok(lerReferencia(r), r);
  }
});

test("não confunde palavras e números comuns com passagens", () => {
  for (const texto of [
    "Os 12 apóstolos e os 70", "Os 12.000 homens", "Os 5.000 foram alimentados", "Na 3ª aula", "Na 2 parte", "Em 2.5 casos", "Da 1.2 em diante",
    "Marcos 40", "Tito 2 anos depois", "João 3 vezes", "Lição 3: A fé", "às 19:30 de 2026", "Salmo 200", "João 3.0", "Lei 10.639", "Hino 15", "Covid19",
  ]) assert.deepEqual(achadas(texto), [], texto);
});

test("a contagem de capítulos é a da Bíblia do app", () => {
  for (const { id } of livros) {
    const capitulos = JSON.parse(readFileSync(new URL(`../public/biblia/${id}.json`, import.meta.url), "utf8")) as unknown[];
    assert.equal(capitulosDe(id), capitulos.length, id);
  }
});
