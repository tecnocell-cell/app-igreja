// Os relatórios por período: quem vê o quê, e se as somas batem.
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { hoje } from "../src/financas.js";
import { FICHA, preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
type Quem = "presidente" | "tesGeral" | "dirVila" | "tesIgrejaVila" | "tesJovens" | "liderJovens" | "membroVila" | "secVila";
const c = {} as Record<Quem, string>;
const convite: Record<string, string> = {};
let sede = "";
let vila = "";
let caixaVila = "";
let caixaSede = "";
let jovensVila = "";

async function chamar(metodo: string, rota: string, corpo: unknown, cookie: string) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const de = (quem: Quem, metodo: string, rota: string, corpo?: unknown) => chamar(metodo, rota, corpo, c[quem]);

const DIA = hoje();
const ANO = DIA.slice(0, 4);
const ANTES = `${Number(ANO) - 1}-11-10`;
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 7)]).toString("base64");
interface Relatorio {
  onde: { id: string; tipo: string; nome: string };
  opcoes: { id: string }[];
  saldo_anterior: number; entradas: number; saidas: number; saldo_final: number; sem_aprovacao: number;
  meses: { mes: string; entradas: number; saidas: number }[];
  categorias: { tipo: string; categoria: string; total: number }[];
  lancamentos: { descricao: string; natureza: string; valor: number; caixa: string }[];
}
const pedir = (quem: Quem, p: Record<string, string> = {}) =>
  de(quem, "GET", `/financas/relatorio?${new URLSearchParams({ de: `${ANO}-01-01`, ate: `${ANO}-12-31`, ...p })}`);
async function ver(quem: Quem, p: Record<string, string> = {}): Promise<Relatorio> {
  const r = await pedir(quem, p);
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  return r.corpo;
}
const nums = (r: Relatorio) => [r.saldo_anterior, r.entradas, r.saidas, r.saldo_final];

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  const r = await chamar("POST", "/conta", { email: "presidente@exemplo.com", senha: "12345678", igreja: "Igreja Central", nome: "presidente" }, "");
  c.presidente = r.cookie;
  await preencherFicha(base, r.cookie);
  vila = (await de("presidente", "POST", "/igreja/congregacoes", { nome: "Vila" })).corpo.id;
  const ig = (await de("presidente", "GET", "/igreja")).corpo;
  for (const x of ig.congregacoes) convite[x.id] = x.convite;
  sede = ig.congregacoes.find((x: { sede: boolean }) => x.sede).id;
  const jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
  const pessoa = async (quem: Quem, congregacao: string, funcao?: object, departamentos: string[] = []) => {
    const p = await chamar("POST", "/conta", { email: `${quem.toLowerCase()}@exemplo.com`, senha: "12345678", convite: convite[congregacao], nome: quem }, "");
    c[quem] = p.cookie;
    await preencherFicha(base, p.cookie, { ...FICHA, nome_completo: `${quem} da Silva` });
    assert.equal((await de("presidente", "PATCH", `/pessoas/${p.corpo.id}`, { situacao: "ativo", departamentos })).status, 204);
    if (funcao) assert.equal((await de("presidente", "POST", `/pessoas/${p.corpo.id}/funcoes`, funcao)).status, 204, quem);
  };
  await pessoa("tesGeral", sede, { funcao: "tesouraria_geral" });
  await pessoa("dirVila", vila, { funcao: "dirigente", congregacao_id: vila });
  await pessoa("tesIgrejaVila", vila, { funcao: "tesoureiro_congregacao", congregacao_id: vila });
  await pessoa("tesJovens", vila, { funcao: "tesoureiro", congregacao_id: vila, departamento_id: jovens });
  await pessoa("liderJovens", vila, { funcao: "lider", congregacao_id: vila, departamento_id: jovens });
  await pessoa("membroVila", vila, undefined, [jovens]);
  await pessoa("secVila", vila, { funcao: "secretario", congregacao_id: vila });
  const todos = (await de("presidente", "GET", "/financas")).corpo as { id: string; congregacao_id: string; departamento_id: string | null }[];
  caixaVila = todos.find((x) => x.congregacao_id === vila && !x.departamento_id)!.id;
  caixaSede = todos.find((x) => x.congregacao_id === sede && !x.departamento_id)!.id;
  jovensVila = todos.find((x) => x.congregacao_id === vila && x.departamento_id === jovens)!.id;

  const lancar = async (quem: Quem, caixa: string, extra: object) => {
    const l = { tipo: "entrada", data: DIA, valor: 1_000, categoria: "ofertas", forma: "dinheiro", descricao: "Oferta do culto", comprovante: PNG, ...extra };
    const resposta = await de(quem, "POST", `/caixas/${caixa}/lancamentos`, l);
    assert.equal(resposta.status, 201, JSON.stringify(resposta.corpo));
    return resposta.corpo.id as string;
  };
  const feito = async (quem: Quem, rota: string, corpo: object) => assert.equal((await de(quem, "POST", rota, corpo)).status, 204, rota);
  // Vila, tesouraria: 10.000 do ano passado; neste ano, dízimos de 50.000, luz de 8.000 e um dízimo de 3.000 lançado errado.
  await lancar("tesIgrejaVila", caixaVila, { data: ANTES, valor: 10_000 });
  await lancar("tesIgrejaVila", caixaVila, { valor: 50_000, categoria: "dizimos", descricao: "Dízimo de Maria" });
  const errado = await lancar("tesIgrejaVila", caixaVila, { valor: 3_000, categoria: "dizimos", descricao: "Dízimo repetido" });
  await feito("tesIgrejaVila", `/lancamentos/${errado}/estorno`, { motivo: "Lançado duas vezes" });
  await feito("tesIgrejaVila", `/caixas/${caixaVila}/depositos`, { sentido: "deposito", data: DIA, valor: 40_000 });
  await lancar("tesIgrejaVila", caixaVila, { tipo: "saida", valor: 8_000, categoria: "energia", forma: "pix", descricao: "Conta de luz" });
  // Jovens da Vila: 20.000, dos quais 5.000 vão à tesouraria da Vila. A Vila manda 6.000 à sede.
  await lancar("tesJovens", jovensVila, { valor: 20_000 });
  await feito("tesJovens", `/caixas/${jovensVila}/repasses`, { destino: caixaVila, data: DIA, valor: 5_000, forma: "dinheiro", descricao: "Para a igreja" });
  await feito("tesIgrejaVila", `/caixas/${caixaVila}/repasses`, { destino: caixaSede, data: DIA, valor: 6_000, forma: "pix", descricao: "Para a sede" });
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

test("cada um só tira relatório do que já pode conferir", async () => {
  assert.equal((await ver("presidente")).onde.tipo, "igreja");
  assert.equal((await ver("tesGeral")).onde.tipo, "igreja");
  const doDirigente = await ver("dirVila");
  assert.equal(doDirigente.onde.id, vila, "sem escolher, abre a congregação dele");
  assert.ok(!doDirigente.opcoes.some((o) => o.id === sede || o.id === caixaSede || o.id === "igreja"));
  assert.deepEqual((await ver("tesIgrejaVila")).opcoes.map((o) => o.id), [caixaVila]);
  assert.deepEqual((await ver("tesJovens")).opcoes.map((o) => o.id), [jovensVila]);
  assert.deepEqual((await ver("liderJovens")).opcoes.map((o) => o.id), [jovensVila]);
  for (const quem of ["membroVila", "secVila"] as const) {
    for (const p of [undefined, { onde: jovensVila }, { onde: caixaVila }, { onde: "igreja" }]) assert.equal((await pedir(quem, p)).status, 403, quem);
  }
  for (const [quem, onde] of [
    ["dirVila", "igreja"], ["dirVila", sede], ["dirVila", caixaSede],
    ["tesIgrejaVila", vila], ["tesIgrejaVila", jovensVila], ["tesIgrejaVila", "igreja"],
    ["tesJovens", caixaVila], ["tesJovens", vila], ["liderJovens", caixaVila],
  ] as const) assert.equal((await pedir(quem, { onde, lista: "1" })).status, 404, `${quem} ${onde}`);
});

test("um caixa: o estorno desconta, o depósito não conta, e os totais batem com o extrato", async () => {
  const r = await ver("tesIgrejaVila", { lista: "1" });
  assert.deepEqual(nums(r), [10_000, 55_000, 14_000, 51_000]);
  assert.deepEqual(r.categorias, [
    { tipo: "entrada", categoria: "dizimos", total: 50_000 }, { tipo: "entrada", categoria: "repasse", total: 5_000 },
    { tipo: "saida", categoria: "energia", total: 8_000 }, { tipo: "saida", categoria: "repasse", total: 6_000 },
  ]);
  assert.deepEqual(r.meses, [{ mes: DIA.slice(0, 7), entradas: 55_000, saidas: 14_000 }]);
  assert.equal(r.lancamentos.filter((l) => l.natureza === "entrada").reduce((t, l) => t + l.valor, 0), r.entradas);
  assert.ok(!r.lancamentos.some((l) => l.descricao.includes("Depósito")));
  const extrato = (await de("tesIgrejaVila", "GET", `/caixas/${caixaVila}?mes=${DIA.slice(0, 7)}`)).corpo;
  assert.deepEqual(nums(r), nums(extrato));
  assert.equal(r.sem_aprovacao, 1);
  assert.deepEqual((await ver("tesIgrejaVila")).lancamentos, [], "a lista só vem quando é pedida");
});

test("só o banco ou só o dinheiro: aí o depósito é movimento", async () => {
  const banco = await ver("tesIgrejaVila", { lugar: "banco" });
  const maos = await ver("tesIgrejaVila", { lugar: "dinheiro" });
  assert.deepEqual(nums(banco), [0, 40_000, 14_000, 26_000]);
  assert.deepEqual(nums(maos), [10_000, 55_000, 40_000, 25_000]);
  const { saldos } = (await de("tesIgrejaVila", "GET", `/caixas/${caixaVila}?mes=${DIA.slice(0, 7)}`)).corpo;
  assert.deepEqual(saldos, { dinheiro: maos.saldo_final, banco: banco.saldo_final });
  assert.equal((await pedir("tesJovens", { lugar: "banco" })).status, 400);
  assert.equal((await pedir("dirVila", { lugar: "banco" })).status, 400);
});

test("congregação e igreja toda: o repasse de dentro não conta, o de fora sim", async () => {
  assert.deepEqual(nums(await ver("dirVila")), [10_000, 70_000, 14_000, 66_000]);
  const igreja = await ver("presidente", { lista: "1" });
  assert.deepEqual(nums(igreja), [10_000, 70_000, 8_000, 72_000]);
  assert.ok(!igreja.categorias.some((x) => x.categoria === "repasse"));
  assert.ok(igreja.lancamentos.some((l) => l.caixa === "Tesouraria · Vila"));
  const mes = (await de("presidente", "GET", `/financas/consolidado?mes=${DIA.slice(0, 7)}`)).corpo.total;
  assert.deepEqual(nums(igreja), nums(mes), "igual ao consolidado");
  assert.deepEqual(nums(await ver("presidente", { de: ANTES, ate: ANTES })), [0, 10_000, 0, 10_000]);
});

test("o período precisa fazer sentido", async () => {
  assert.equal((await pedir("presidente", { de: DIA, ate: ANTES })).status, 400);
  assert.equal((await pedir("presidente", { de: "2023-01-01", ate: "2024-01-02" })).status, 400);
  assert.equal((await pedir("presidente", { de: "2024-01-01", ate: "2024-12-31" })).status, 200, "ano bissexto inteiro");
  assert.equal((await pedir("presidente", { de: "2026-02-30" })).status, 400);
  assert.equal((await pedir("presidente", { onde: "qualquer" })).status, 400);
});
