import assert from "node:assert/strict";
import { test } from "node:test";
import { diaDaSemana, montarDatas, proximoDomingo, somarDias } from "../src/cronograma";
import { separarLicoes } from "../src/revistas";

const corpo = (n: number) => `Parágrafo da lição ${n}. `.repeat(30).trim();

test("separa a revista, usa o sumário só para os títulos e ignora cabeçalhos repetidos", () => {
  const { abertura, licoes } = separarLicoes(
    [
      "Revista do professor",
      "Lição 1 – O chamado ........ 3", "Lição 2 – A promessa ........ 10",
      "Carta do editor",
      "LIÇÃO 1", "O CHAMADO", "4 de janeiro de 2026", "TEXTO ÁUREO", "“Sai-te da tua terra.”", "(Gênesis 12:1)", "VERDADE PRÁTICA", "Deus chama.",
      "LEITURA BÍBLICA EM CLASSE", "Gênesis 12:1-9", corpo(1), "Lição 1", "Continuação da primeira.",
      "LIÇÃO 2 - A PROMESSA", "DE DEUS", "Leitura Bíblica: Gênesis 15:1-6", corpo(2),
      "Lição 1 já mostrou isto.",
    ].join("\n"),
  );
  assert.deepEqual(licoes.map((l) => l.titulo), ["Lição 1: O CHAMADO", "Lição 2: A PROMESSA DE DEUS"]);
  assert.equal(licoes[0]!.texto_aureo, "“Sai-te da tua terra.” (Gênesis 12:1)");
  assert.deepEqual(licoes.map((l) => l.leitura), ["Gênesis 12:1-9", "Gênesis 15:1-6"]);
  assert.match(licoes[0]!.texto, /Continuação da primeira\.$/);
  assert.match(licoes[1]!.texto, /Lição 1 já mostrou isto\.$/);
  assert.equal(abertura, "Revista do professor\nCarta do editor");
});

test("aceita numeração romana, ordinal e título na linha de baixo", () => {
  const { licoes } = separarLicoes(`Lição I\nA fé\n${corpo(1)}\n2ª Lição: A esperança\n${corpo(2)}\nLição nº 3\nTexto áureo: Ame.\n${corpo(3)}`);
  assert.deepEqual(licoes.map((l) => l.titulo), ["Lição 1: A fé", "Lição 2: A esperança", "Lição 3"]);
  assert.match(licoes[2]!.texto_aureo, /^Ame\./);
});

test("texto sem lições numeradas não é separado, e frases que citam uma lição não viram título", () => {
  assert.deepEqual(separarLicoes("Um texto qualquer\nLição de casa").licoes, []);
  const frase = `Lição 2 falará sobre isso, e ${"muito mais ".repeat(12)}`;
  assert.equal(separarLicoes(`Lição 1: Um\n${corpo(1)}\n${frase}`).licoes.length, 1);
});

test("o cronograma usa só os dias escolhidos e pula o que já foi feito", () => {
  // 1º de janeiro de 2026 é quinta-feira.
  assert.equal(diaDaSemana("2026-01-01"), 4);
  assert.deepEqual(montarDatas(["a", "b", "c", "d"], ["b"], "2026-01-01", [1, 4]), { a: "2026-01-01", c: "2026-01-05", d: "2026-01-08" });
  assert.deepEqual(montarDatas(["a"], [], "2026-01-01", []), {});
  assert.equal(somarDias("2026-02-28", 1), "2026-03-01");
  assert.equal(proximoDomingo("2026-01-01"), "2026-01-04");
  assert.equal(proximoDomingo("2026-01-04"), "2026-01-04");
});
