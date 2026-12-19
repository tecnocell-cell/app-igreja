import assert from "node:assert/strict";
import { test } from "node:test";
import { passagemDaParte, type MapaDoLivro } from "../src/mapas";
import { localDoTrecho } from "../src/panorama";

test("cada bloco do mapa abre no lugar certo da Bíblia", () => {
  const abre = (nome: string, capitulos: string, ref: string) => localDoTrecho(passagemDaParte(nome, { capitulos } as MapaDoLivro, ref));
  assert.deepEqual(abre("Gênesis", "50 capítulos", "12–25"), { livro: "GEN", capitulo: 12 });
  assert.deepEqual(abre("Salmos", "150 salmos", "1–41"), { livro: "PSA", capitulo: 1 });
  // Nos livros de um capítulo só, o material conta os versículos.
  assert.deepEqual(abre("Judas", "1 capítulo", "5–16"), { livro: "JUD", capitulo: 1, de: 5, ate: 16 });
  assert.deepEqual(abre("Ageu", "2 capítulos", "2.10–23"), { livro: "HAG", capitulo: 2, de: 10, ate: 23 });
});
