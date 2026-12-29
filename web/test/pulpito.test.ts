import assert from "node:assert/strict";
import { test } from "node:test";
import { acessoDe } from "../src/acessos";
import type { Conta } from "../src/api";
import { menuDe, podeAbrir } from "../src/menu";
import { buscarEsbocos, datasEspeciais, diaDeFeito, mudarAnotacao, planilhaDoPlano, semanaAtual, volumesDaBusca, type ColecaoDeEsbocos, type Esboco, type SemanaDoPlano } from "../src/pulpito";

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

test("a planilha sai com o que a pessoa trocou e anotou", () => {
  const colecao = {
    volumes: [{ n: 1, nome: "Vida" }], esbocos: lista,
    plano: { semanas: [{ semana: 1, data: "2027-01-03", ocasiao: "Ano Novo", domingo: "0001", celula: "0002", ebd: "0003" }] },
  } as unknown as ColecaoDeEsbocos;
  const linha = planilhaDoPlano(colecao, { "s2027-01-03": { culto: "0316", culto_em: "2027-01-10", obs: '=1+1; "sede"' } }).split("\r\n")[1]!;
  assert.equal(linha, '"1";"03/01/2027";"Ano Novo";"0316";"Perdão";"1 João 3:1";"Vida";"10/01/2027";"0002";"Firmes na fé";"";"0003";"O amor do noivo";"";"\'=1+1; ""sede"""');
});

test("anotações, datas especiais e temas da busca", () => {
  assert.deepEqual(mudarAnotacao({ obs: "a", culto: "0001" }, { obs: null, ebd_em: "2027-01-03", celula: "" }), { culto: "0001", ebd_em: "2027-01-03" });
  const semana = (ocasiao: string) => ({ ocasiao, data: "2027-01-10" }) as SemanaDoPlano;
  assert.deepEqual(datasEspeciais(["Ano Novo", "Santa Ceia", "Fé que move a vida (1/3)", "Páscoa"].map(semana)).map((s) => s.ocasiao), ["Ano Novo", "Páscoa"]);
  assert.deepEqual([diaDeFeito(semana(""), "2027-01-12"), diaDeFeito(semana(""), "2027-01-09")], ["2027-01-10", "2027-01-09"]);
  const volumes = [{ n: 1, nome: "Culto no Lar", ocasiao: "Culto no lar, aniversário" }, { n: 2, nome: "Datas", ocasiao: "Páscoa, aniversário da igreja" }].map((v) => ({ ...v, subs: [] }));
  assert.deepEqual(volumesDaBusca(volumes, "aniversario").map((v) => v.n), [1, 2]);
  assert.deepEqual(volumesDaBusca(volumes, "João 3"), []);
});

test("o Púlpito Pronto só aparece na conta marcada pelo servidor", () => {
  const presidente = (pulpito?: string) =>
    acessoDe({ id: "eu", email: "", nome: "", pulpito, vinculo: { congregacao: { id: "v", nome: "Vila" }, departamentos: [], funcoes: [{ funcao: "presidente", congregacao: null, departamento: null }] } } as unknown as Conta);
  const tem = (a: ReturnType<typeof acessoDe>) => menuDe(a).some((g) => g.itens.some((i) => i.para === "/pulpito"));
  assert.ok(tem(presidente("abc")) && podeAbrir(presidente("abc"), "/pulpito/esboco/0001"));
  assert.ok(!tem(presidente()) && !podeAbrir(presidente(), "/pulpito") && !podeAbrir(presidente(), "/pulpito/plano"));
});
