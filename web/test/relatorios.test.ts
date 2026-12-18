import assert from "node:assert/strict";
import { test } from "node:test";
import { compararCategorias, mesesComSaldo, numeroDePlanilha, periodos, porcento, porPessoa, semDescricao } from "../src/relatorios";

test("período que já acabou compara com o anterior inteiro; o que está em curso, até o mesmo dia", () => {
  assert.deepEqual(periodos("2026-03", "2026-12-18"), {
    atual: { de: "2026-03-01", ate: "2026-03-31" }, anterior: { de: "2026-02-01", ate: "2026-02-28" }, parcial: false,
  });
  assert.deepEqual(periodos("2026-12", "2026-12-18"), {
    atual: { de: "2026-12-01", ate: "2026-12-18" }, anterior: { de: "2026-11-01", ate: "2026-11-18" }, parcial: true,
  });
  assert.deepEqual(periodos("2026-03", "2026-03-30").anterior, { de: "2026-02-01", ate: "2026-02-28" });
  assert.deepEqual(periodos("2026-01", "2026-12-18").anterior, { de: "2025-12-01", ate: "2025-12-31" });
  assert.deepEqual(periodos("2025", "2026-12-18"), {
    atual: { de: "2025-01-01", ate: "2025-12-31" }, anterior: { de: "2024-01-01", ate: "2024-12-31" }, parcial: false,
  });
  assert.deepEqual(periodos("2028", "2028-02-29").anterior, { de: "2027-01-01", ate: "2027-02-28" });
  assert.equal(periodos("2026-12", "2026-12-31").parcial, false, "no último dia, o mês está completo");
});

test("meses sem movimento aparecem e mantêm o saldo, também na virada do ano", () => {
  const meses = mesesComSaldo({ de: "2025-11-10", ate: "2026-02-03", saldo_anterior: 100, meses: [{ mes: "2025-11", entradas: 50, saidas: 20 }, { mes: "2026-01", entradas: 0, saidas: 30 }] });
  assert.deepEqual(meses.map((m) => [m.mes, m.saldo]), [["2025-11", 130], ["2025-12", 130], ["2026-01", 100], ["2026-02", 100]]);
});

test("a comparação junta as categorias dos dois períodos", () => {
  const atual = [{ tipo: "entrada" as const, categoria: "dizimos", total: 10 }, { tipo: "saida" as const, categoria: "agua", total: 3 }];
  const anterior = [{ tipo: "entrada" as const, categoria: "ofertas", total: 4 }];
  assert.deepEqual(compararCategorias("entrada", atual, anterior), [{ categoria: "dizimos", atual: 10, anterior: 0 }, { categoria: "ofertas", atual: 0, anterior: 4 }]);
});

test("sem nomes, as entradas do dia são somadas, e o que foi estornado some", () => {
  const l = (descricao: string, valor: number, extra = {}) =>
    ({ id: descricao, data: "2026-12-06", natureza: "entrada" as const, valor, categoria: "dizimos", forma: "pix" as const, descricao, estorno: false, estornado: false, caixa: "Tesouraria", contribuicao: true, identificado: false, contribuinte: null, ...extra });
  const r = semDescricao([l("Dízimo de Maria", 100), l("Dízimo de José", 50), l("Errado", 30, { forma: "dinheiro" }), l("Estorno", -30, { forma: "dinheiro" })]);
  assert.deepEqual(r, [{ data: "2026-12-06", caixa: "Tesouraria", categoria: "dizimos", forma: "pix", valor: 150 }]);
  assert.ok(!JSON.stringify(r).includes("Maria"));
});

test("por pessoa: soma, separa xarás, e deixa o que não tem nome no fim", () => {
  const l = (valor: number, pessoa: string | null, extra = {}) => ({
    id: String(valor), data: "2026-12-06", natureza: "entrada" as const, valor, categoria: "dizimos", forma: "pix" as const, descricao: "", estorno: false,
    estornado: false, caixa: "Tesouraria", contribuicao: true, identificado: pessoa !== null, contribuinte: pessoa ? { id: pessoa, nome: "Maria" } : null, ...extra,
  });
  const r = porPessoa([l(5, null), l(100, "a"), l(50, "a", { categoria: "ofertas" }), l(70, "b"), l(30, "b", { estornado: true }), l(-30, "b", { estorno: true }),
    l(9, "c", { contribuinte: null }), l(500, null, { contribuicao: false, categoria: "eventos" })]);
  assert.deepEqual(r.map((g) => [g.nome, g.vezes, g.total]), [["Maria", 2, 150], ["Maria", 1, 70], ["Nome reservado", 1, 9], ["Sem nome", 1, 5]]);
  assert.equal(r[0]!.categorias.get("ofertas"), 50);
});

test("números para a planilha", () => {
  assert.equal(numeroDePlanilha(123456), "1234,56");
  assert.equal(numeroDePlanilha(-5), "-0,05");
  assert.equal(porcento(1, 3), "33,3%");
  assert.equal(porcento(1, 0), "");
});
