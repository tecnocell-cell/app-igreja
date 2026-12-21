import assert from "node:assert/strict";
import { test } from "node:test";
import { buscarHinos, conferirHinario, faixas, ordemDeCantar, partesDoHino, separarHinario } from "../src/letras";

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
  assert.deepEqual(buscarHinos([...hinos, { numero: 7, titulo: "Sete", letra: "a cruz foi na estrada" }, { numero: 8, titulo: "Oito", letra: "FOI NA CRUZ, foi" }], "foi na cruz").map((h) => h.numero), [8, 7]);
  assert.equal(buscarHinos(hinos, " ").length, 4);
});

test("separa o hinário colado, mesmo com estrofes numeradas como cabeçalhos", () => {
  const texto = `Harpa de teste

001 - PRIMEIRO HINO DE TESTE
1. Deus é bom, primeira linha
segunda linha

Coro
Coro do primeiro

2. Segunda estrofe do primeiro
fim

2 - Segundo Hino
1
Estrofe um do segundo
2
Estrofe dois do segundo

12

Hino 3 – O terceiro.
1. Só uma estrofe,
2 - Linha que parece cabeçalho,
terminada aqui

5. QUINTO DO TESTE
1. Letra do quinto`;
  const hinos = separarHinario(texto);
  assert.deepEqual(hinos.map((h) => [h.numero, h.titulo]), [[1, "Primeiro Hino de Teste"], [2, "Segundo Hino"], [3, "O terceiro"], [5, "Quinto do Teste"]]);
  assert.equal(partesDoHino(hinos[0]!.letra).length, 3);
  assert.match(hinos[0]!.letra, /^1\. Deus é bom/);
  assert.match(hinos[2]!.letra, /Linha que parece cabeçalho/);
  assert.deepEqual(conferirHinario(hinos), { faltando: [4], semLetra: [], compridos: [], corrigidos: [] });
  assert.equal(faixas([3, 7, 8, 9, 12]), "3, 7 a 9, 12");
});

test("número escrito errado no meio da sequência, coro em maiúsculas e iniciais do autor", () => {
  const hinos = separarHinario("1. UM\n\n1 Primeira do um\n\nCORO EM MAIÚSCULAS\n\n2 Segunda do um F.G.\n\n12. DOIS\n\n1 Letra do dois A.B.C.\n\n3. TRÊS\n\n1 Letra do três");
  assert.deepEqual(hinos.map((h) => [h.numero, h.escrito]), [[1, undefined], [2, 12], [3, undefined]]);
  assert.deepEqual(conferirHinario(hinos).corrigidos, ["2 (no texto, 12)"]);
  assert.equal(hinos[1]!.letra, "1 Letra do dois");
  assert.deepEqual(partesDoHino(hinos[0]!.letra).map((p) => [p.coro, p.texto]), [[false, "Primeira do um"], [true, "CORO EM MAIÚSCULAS"], [false, "Segunda do um"]]);
  assert.equal(partesDoHino("4 0h! Grande amor")[0]!.texto, "0h! Grande amor");
  assert.equal(partesDoHino("4Se duras\nSão")[0]!.texto, "Se duras\nSão");
  assert.equal(separarHinario("1. UM\n1 Até voltar. H.M.W")[0]!.letra, "1 Até voltar.");
});
