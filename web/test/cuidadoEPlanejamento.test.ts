import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { acessoDe } from "../src/acessos";
import type { Conta } from "../src/api";
import { linhasDoOrcamento, mesesDoOrcamento, mesesQueContam, situacaoDaLinha } from "../src/contasDoOrcamento";
import { porExtenso } from "../src/extenso";
import { menuDe } from "../src/menu";
import { datasQueRepetem, opcoesDeRepeticao } from "../src/repeticao";
import { ajudaDe, roteirosDe, todasAsAjudas, todosOsRoteiros } from "../src/textosDeAjuda";

const dia = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}h`;

test("evento que se repete: o primeiro domingo, o último, o dia do mês e a semana", () => {
  const ceia = new Date(2027, 0, 3, 19);
  assert.deepEqual(opcoesDeRepeticao(ceia).map((o) => o.nome), ["Toda semana, no domingo", "De quinze em quinze dias, no domingo", "Todo primeiro domingo do mês", "Todo dia 3 do mês"]);
  assert.deepEqual(datasQueRepetem(ceia, "mes_semana", "2027-05-31").map(dia), ["2027-2-7 19h", "2027-3-7 19h", "2027-4-4 19h", "2027-5-2 19h"]);
  const ultima = new Date(2027, 0, 26, 20);
  assert.deepEqual(opcoesDeRepeticao(ultima).map((o) => o.nome).slice(2), ["Toda quarta terça-feira do mês", "Toda última terça-feira do mês", "Todo dia 26 do mês"]);
  assert.deepEqual(datasQueRepetem(ultima, "mes_ultima", "2027-04-30").map(dia), ["2027-2-23 20h", "2027-3-30 20h", "2027-4-27 20h"]);
  // O mês sem dia 31 é pulado, e não vira dia 1.
  assert.deepEqual(datasQueRepetem(new Date(2027, 0, 31, 9), "mes_dia", "2027-06-01").map(dia), ["2027-3-31 9h", "2027-5-31 9h"]);
  assert.deepEqual(datasQueRepetem(ceia, "quinzena", "2027-01-31").map(dia), ["2027-1-17 19h", "2027-1-31 19h"]);
  assert.deepEqual(datasQueRepetem(ceia, "semana", "2027-01-09"), []);
  assert.equal(datasQueRepetem(ceia, "semana", "2040-01-01").length, 61, "passa do limite por um, para a tela avisar");
});

test("valor por extenso, para o recibo", () => {
  const casos: [number, string][] = [
    [100, "um real"], [1, "um centavo"], [15050, "cento e cinquenta reais e cinquenta centavos"], [10000, "cem reais"], [10100, "cento e um reais"],
    [100000, "mil reais"], [110000, "mil e cem reais"], [123456, "mil duzentos e trinta e quatro reais e cinquenta e seis centavos"], [200500, "dois mil e cinco reais"],
    [1614700, "dezesseis mil cento e quarenta e sete reais"], [100000000, "um milhão de reais"], [250000000, "dois milhões e quinhentos mil reais"], [100000100, "um milhão e um reais"], [0, "zero real"],
  ];
  for (const [centavos, texto] of casos) assert.equal(porExtenso(centavos), texto);
});

test("orçamento: compara o que aconteceu com a parte do ano que já passou", () => {
  const o = {
    ano: 2027,
    planejado: [{ tipo: "entrada" as const, categoria: "dizimos", valor: 1_200_000 }, { tipo: "saida" as const, categoria: "energia", valor: 120_000 }],
    realizado: [
      { mes: "2027-01", tipo: "entrada" as const, categoria: "dizimos", total: 100_000 }, { mes: "2027-02", tipo: "entrada" as const, categoria: "dizimos", total: 60_000 },
      { mes: "2027-02", tipo: "saida" as const, categoria: "energia", total: 30_000 }, { mes: "2027-02", tipo: "saida" as const, categoria: "obras", total: 5_000 },
    ],
  };
  assert.deepEqual([mesesQueContam(2026, "2027-02-10"), mesesQueContam(2027, "2027-02-10"), mesesQueContam(2028, "2027-02-10")], [12, 2, 0]);
  const [dizimos] = linhasDoOrcamento(o, "entrada", "2027-02-10");
  assert.deepEqual(dizimos, { categoria: "dizimos", planejado: 1_200_000, ate_agora: 200_000, realizado: 160_000 });
  assert.deepEqual(situacaoDaLinha(dizimos!, "entrada", 2), { texto: "Abaixo do previsto", atencao: true });
  const [energia, obras] = linhasDoOrcamento(o, "saida", "2027-02-10");
  assert.deepEqual(situacaoDaLinha(energia!, "saida", 2), { texto: "Acima do previsto", atencao: true });
  assert.equal(situacaoDaLinha(obras!, "saida", 2).texto, "Sem previsão");
  assert.equal(situacaoDaLinha({ ...energia!, realizado: 20_500 }, "saida", 2).texto, "No previsto");
  assert.deepEqual(mesesDoOrcamento(o)[1], { mes: "2027-02", entradas: 60_000, saidas: 35_000 });
});

test("ajuda: todo botão citado existe no app, e os passos só mostram o que a pessoa pode abrir", () => {
  const pasta = new URL("../src/", import.meta.url);
  const telas = readdirSync(pasta).filter((f) => /\.tsx?$/.test(f) && f !== "textosDeAjuda.ts").map((f) => readFileSync(new URL(f, pasta), "utf8")).join("\n");
  const textos = [...todasAsAjudas().flatMap((a) => [...a.passos, a.nota ?? ""]), ...todosOsRoteiros().flatMap((r) => r.passos.map((p) => p.texto))];
  const sumidos = textos.flatMap((t) => [...t.matchAll(/“([^”]+)”/g)].map((m) => m[1]!)).filter((b) => !telas.includes(b));
  assert.deepEqual([...new Set(sumidos)], []);
  assert.equal(ajudaDe("/pessoas/pedidos")?.titulo, "Pedidos e convites");
  assert.equal(ajudaDe("/financas/123")?.titulo, "Caixas");
  assert.equal(ajudaDe("/"), undefined);

  const conta = (funcoes: object[]) => acessoDe({ id: "eu", email: "", nome: "", vinculo: { congregacao: { id: "v", nome: "Vila" }, departamentos: [], funcoes } } as unknown as Conta);
  assert.deepEqual(roteirosDe(conta([])).map((r) => r.id), ["todos"]);
  const tesoureiro = roteirosDe(conta([{ funcao: "tesoureiro_congregacao", congregacao: { id: "v", nome: "Vila" }, departamento: null }]));
  assert.deepEqual(tesoureiro.map((r) => r.id), ["todos", "tesouraria"]);
  // Cada link dos passos leva a uma página que existe no menu de quem pode tudo.
  const tudo = new Set([...menuDe(conta([{ funcao: "presidente", congregacao: null, departamento: null }])).flatMap((g) => g.itens.map((i) => i.para)), "/conta/seguranca"]);
  for (const r of todosOsRoteiros()) for (const p of r.passos) assert.ok(!p.para || tudo.has(p.para), p.para);
});
