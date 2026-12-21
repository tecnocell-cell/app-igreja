import assert from "node:assert/strict";
import { test } from "node:test";
import { separarTrechos } from "../src/referenciasDoPanorama.ts";

const refs = (texto: string, livro?: string) => separarTrechos(texto, livro).filter((t) => t.referencia).map((t) => [t.texto, t.referencia]);

test("acha as referências do panorama e deixa o resto como texto", () => {
  assert.deepEqual(refs("conforme referências bíblicas (Lv 1:1; Ne 8:14; Mc 1:44)."), [
    ["Lv 1:1", "Levítico 1:1"], ["Ne 8:14", "Neemias 8:14"], ["Mc 1:44", "Marcos 1:44"],
  ]);
  assert.deepEqual(refs("Leis sobre os Sacrifícios (Levítico 1-7)"), [["Levítico 1-7", "Levítico 1-7"]]);
  assert.deepEqual(refs("A criação (cap. 1–2) e a queda (3:1–24)", "GEN"), [["cap. 1–2", "Gênesis 1-2"], ["3:1–24", "Gênesis 3:1-24"]]);
  assert.deepEqual(refs("Cristo é nossa paz (Ef 2:14). Pão da vida (Jo 6:35)."), [["Ef 2:14", "Efésios 2:14"], ["Jo 6:35", "João 6:35"]]);
  assert.deepEqual(refs("Os 12 apóstolos e Deus 3 vezes; Rei 2."), []);
  assert.deepEqual(refs("1 Samuel 17 e 2Co 5:21"), [["1 Samuel 17", "1 Samuel 17"], ["2Co 5:21", "2 Coríntios 5:21"]]);
  const texto = "Antes (Ester 4:14) depois";
  assert.equal(separarTrechos(texto).map((t) => t.texto).join(""), texto);
});
