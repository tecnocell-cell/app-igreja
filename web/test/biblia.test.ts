import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lerReferencia, livros } from "../src/biblia";

const casos: [string, unknown][] = [
  ["João 3:16", { livro: "JOH", capitulo: 3, de: 16, ate: 16 }],
  ["joao 3.16", { livro: "JOH", capitulo: 3, de: 16, ate: 16 }],
  ["Jo 3 16", { livro: "JOH", capitulo: 3, de: 16, ate: 16 }],
  ["Jó 3:16", { livro: "JOB", capitulo: 3, de: 16, ate: 16 }],
  ["1 João 4:8", { livro: "1JO", capitulo: 4, de: 8, ate: 8 }],
  ["2 Coríntios 12:7-10", { livro: "2CO", capitulo: 12, de: 7, ate: 10 }],
  ["2co12:7–10", { livro: "2CO", capitulo: 12, de: 7, ate: 10 }],
  ["II Coríntios 12:9", { livro: "2CO", capitulo: 12, de: 9, ate: 9 }],
  ["2ª Timóteo 3:16,17", { livro: "2TI", capitulo: 3, de: 16, ate: 17 }],
  ["Is 53:5", { livro: "ISA", capitulo: 53, de: 5, ate: 5 }],
  ["Isaías 53", { livro: "ISA", capitulo: 53 }],
  ["Sl 23", { livro: "PSA", capitulo: 23 }],
  ["Salmo 119:105", { livro: "PSA", capitulo: 119, de: 105, ate: 105 }],
  ["Rom 8:28; João 3:16", { livro: "ROM", capitulo: 8, de: 28, ate: 28 }],
  ["Rm 8:28a", { livro: "ROM", capitulo: 8, de: 28, ate: 28 }],
  ["1 Coríntios 12:31-13:4", { livro: "1CO", capitulo: 12, de: 31, ate: Infinity }],
  ["Judas 3", { livro: "JUD", capitulo: 1, de: 3, ate: 3 }],
  ["Jd 1:3", { livro: "JUD", capitulo: 1, de: 3, ate: 3 }],
  ["Filemom", { livro: "PHM", capitulo: 1 }],
  ["Hebreus", { livro: "HEB", capitulo: 1 }],
  ["", undefined],
  ["3:16", undefined],
  ["Parábola do semeador", undefined],
];

for (const [texto, esperado] of casos) {
  test(`lê "${texto}"`, () => assert.deepEqual(lerReferencia(texto), esperado));
}

test("todo nome de livro leva ao próprio livro", () => {
  for (const { id, nome } of livros) assert.equal(lerReferencia(`${nome} 1`)?.livro, id, nome);
});

test("os 66 livros têm texto, com as contagens conhecidas", () => {
  const ler = (id: string): string[][] =>
    JSON.parse(readFileSync(new URL(`../public/biblia/${id}.json`, import.meta.url), "utf8"));
  assert.equal(livros.length, 66);
  const capitulos = livros.reduce((soma, l) => soma + ler(l.id).length, 0);
  assert.equal(capitulos, 1189);
  assert.equal(ler("PSA")[118]!.length, 176);
  assert.match(ler("JOH")[2]![15]!, /Deus amou o mundo/);
});
