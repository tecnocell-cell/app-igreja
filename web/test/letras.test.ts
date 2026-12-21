import assert from "node:assert/strict";
import { test } from "node:test";
import { buscarHinos, ordemDeCantar, partesDoHino } from "../src/letras";

test("estrofes numeradas e o coro, como se cola de um hinário", () => {
  const partes = partesDoHino(`1
Primeira linha
segunda linha

Coro:
Linha do coro
outra do coro

2. Outra estrofe
que continua

3 - Última estrofe`);
  assert.deepEqual(partes, [
    { coro: false, texto: "Primeira linha\nsegunda linha" },
    { coro: true, texto: "Linha do coro\noutra do coro" },
    { coro: false, texto: "Outra estrofe\nque continua" },
    { coro: false, texto: "Última estrofe" },
  ]);
  assert.deepEqual(ordemDeCantar(partes).map((p) => p.texto[0]), ["P", "L", "O", "L", "Ú", "L"]);
});

test("coro no meio da estrofe, na mesma linha, ou escrito de novo a cada vez", () => {
  assert.deepEqual(partesDoHino("Estrofe um\nCORO\nRefrão aqui\r\n\r\nRefrão: De novo\n\nCoro de anjos"), [
    { coro: false, texto: "Estrofe um" },
    { coro: true, texto: "Refrão aqui" },
    { coro: true, texto: "De novo" },
    { coro: false, texto: "Coro de anjos" },
  ]);
  const repetido = partesDoHino("A\n\nCoro\nX\n\nB\n\nCoro\nX");
  assert.equal(ordemDeCantar(repetido).length, 4);
  assert.deepEqual(ordemDeCantar(partesDoHino("Coro: X\n\nA\n\nB")).map((p) => p.texto), ["X", "A", "X", "B", "X"]);
  // Uma linha que começa com número no meio da estrofe fica como está.
  assert.equal(partesDoHino("Vem\n12 tribos")[0]!.texto, "Vem\n12 tribos");
  assert.deepEqual(partesDoHino("  \n\n "), []);
});

test("busca pelo número, pelo título ou por um trecho da letra, sem acento", () => {
  const hinos = [
    { numero: 15, titulo: "Conversão", letra: "Ó Jesus" },
    { numero: 151, titulo: "Outro", letra: "fala da conversão do pecador" },
    { numero: 5, titulo: "Grande é o Senhor", letra: "Cantai ao Senhor" },
    { numero: null, titulo: "Corinho", letra: "Aleluia" },
  ];
  assert.deepEqual(buscarHinos(hinos, "15").map((h) => h.numero), [15, 151]);
  assert.deepEqual(buscarHinos(hinos, "conversao").map((h) => h.numero), [15, 151]);
  assert.deepEqual(buscarHinos(hinos, "cantai senhor").map((h) => h.numero), [5]);
  assert.equal(buscarHinos(hinos, " ").length, 4);
});
