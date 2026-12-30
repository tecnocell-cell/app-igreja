// Contribuições identificadas: quem pode saber o nome, e cada um vendo só as próprias.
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
type Quem = "presidente" | "tesGeral" | "dirVila" | "tesIgrejaVila" | "tesJovens" | "liderJovens" | "membroVila" | "secVila" | "maria" | "deFora";
const c = {} as Record<Quem, string>;
const id = {} as Record<Quem, string>;
const convite: Record<string, string> = {};
let sede = "";
let vila = "";
let caixaVila = "";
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
const PASSADO = String(Number(ANO) - 1);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 7)]).toString("base64");
before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  const r = await chamar("POST", "/conta", { email: "presidente@exemplo.com", senha: "12345678", igreja: "Igreja Central", nome: "presidente" }, "");
  c.presidente = r.cookie;
  id.presidente = r.corpo.id;
  await preencherFicha(base, r.cookie);
  vila = (await de("presidente", "POST", "/igreja/congregacoes", { nome: "Vila" })).corpo.id;
  const ig = (await de("presidente", "GET", "/igreja")).corpo;
  for (const x of ig.congregacoes) convite[x.id] = x.convite;
  sede = ig.congregacoes.find((x: { sede: boolean }) => x.sede).id;
  const jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
  const pessoa = async (quem: Quem, congregacao: string, funcao?: object, departamentos: string[] = []) => {
    const p = await chamar("POST", "/conta", { email: `${quem.toLowerCase()}@exemplo.com`, senha: "12345678", convite: convite[congregacao], nome: quem }, "");
    c[quem] = p.cookie;
    id[quem] = p.corpo.id;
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
  await pessoa("maria", vila);
  await pessoa("deFora", sede);
  const todos = (await de("presidente", "GET", "/financas")).corpo as { id: string; congregacao_id: string; departamento_id: string | null }[];
  caixaVila = todos.find((x) => x.congregacao_id === vila && !x.departamento_id)!.id;
  jovensVila = todos.find((x) => x.congregacao_id === vila && x.departamento_id === jovens)!.id;

});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

const status = async (...a: Parameters<typeof de>) => (await de(...a)).status;
const dizimo = (extra: object = {}) =>
  ({ tipo: "entrada", data: DIA, valor: 10_000, categoria: "dizimos", forma: "pix", descricao: "Dízimo do culto", contribuinte: id.maria, comprovante: PNG, ...extra });
const lancar = (corpo: object, quem: Quem = "tesIgrejaVila", caixa = caixaVila) => de(quem, "POST", `/caixas/${caixa}/lancamentos`, corpo);
const MARIA = "maria da Silva";
/** Sem o número de cada lançamento, que muda a cada execução; é ele que abre o recibo (cuidado.test.ts). */
const minhas = async (quem: Quem, ano = ANO) => {
  const { corpo } = await de(quem, "GET", `/financas/minhas-contribuicoes?ano=${ano}`);
  return { ...corpo, contribuicoes: corpo.contribuicoes.map(({ id: _, ...c }: { id: string }) => c) };
};

test("escolher a pessoa: só o tesoureiro, só da congregação, e só o nome", async () => {
  const lista = (await de("tesIgrejaVila", "GET", `/caixas/${caixaVila}/contribuintes`)).corpo as { id: string; nome: string }[];
  assert.ok(lista.some((p) => p.id === id.maria && p.nome === MARIA));
  assert.ok(!lista.some((p) => p.id === id.deFora));
  assert.deepEqual(Object.keys(lista[0]!).sort(), ["id", "nome"]);
  for (const [quem, esperado] of [["presidente", 403], ["tesGeral", 403], ["dirVila", 403], ["tesJovens", 404], ["liderJovens", 404], ["maria", 404], ["deFora", 404]] as const) {
    assert.equal(await status(quem, "GET", `/caixas/${caixaVila}/contribuintes`), esperado, quem);
  }
  assert.equal((await lancar(dizimo({ contribuinte: id.deFora }))).status, 404);
  assert.equal((await lancar(dizimo({ categoria: "eventos" }))).status, 400);
  assert.equal((await lancar(dizimo({ tipo: "saida", categoria: "energia" }))).status, 400);
});

test("o nome e o comprovante ficam com a tesouraria e o presidente; o dirigente confere só o valor", async () => {
  const l = (await lancar(dizimo())).corpo.id;
  assert.equal((await lancar(dizimo({ contribuinte: null, categoria: "ofertas", valor: 2_000 }))).status, 201);
  const periodo = `de=${ANO}-01-01&ate=${ANO}-12-31&lista=1`;
  const achar = (lista: { id: string }[]) => lista.find((x) => x.id === l) as Record<string, unknown>;
  for (const quem of ["tesIgrejaVila", "tesGeral", "presidente"] as const) {
    const x = achar((await de(quem, "GET", `/caixas/${caixaVila}?mes=${DIA.slice(0, 7)}`)).corpo.lancamentos);
    assert.deepEqual([x.contribuinte, x.identificado, x.comprovante_tipo], [MARIA, true, "image/png"], quem);
    const r = (await de(quem, "GET", `/financas/relatorio?${periodo}`)).corpo;
    assert.deepEqual(achar(r.lancamentos).contribuinte, { id: id.maria, nome: MARIA }, quem);
    assert.equal(r.onde.ve_nomes, true);
    assert.equal((await fetch(`${base}/lancamentos/${l}/comprovante`, { headers: { Cookie: c[quem] } })).status, 200, quem);
  }
  const e = await de("dirVila", "GET", `/caixas/${caixaVila}?mes=${DIA.slice(0, 7)}`);
  const r = await de("dirVila", "GET", `/financas/relatorio?${periodo}`);
  for (const resposta of [e, r]) {
    assert.equal(resposta.status, 200);
    const x = achar(resposta.corpo.lancamentos);
    assert.deepEqual([x.valor, x.identificado, x.contribuinte], [10_000, true, null]);
    assert.ok(!JSON.stringify(resposta.corpo).includes(id.maria) && !JSON.stringify(resposta.corpo).includes(MARIA));
  }
  assert.equal(achar(e.corpo.lancamentos).comprovante_tipo, null);
  assert.equal(r.corpo.onde.ve_nomes, false);
  assert.equal(await status("dirVila", "GET", `/lancamentos/${l}/comprovante`), 404, "o comprovante do Pix tem o nome");
});

test("cada um vê só as próprias contribuições", async () => {
  const dela = await minhas("maria");
  assert.equal(dela.total, 10_000);
  assert.deepEqual(dela.contribuicoes, [{ data: DIA, valor: 10_000, categoria: "dizimos", forma: "pix", caixa: "Tesouraria · Vila", estorno: false }]);
  for (const quem of ["presidente", "tesIgrejaVila", "membroVila"] as const) assert.deepEqual((await minhas(quem)).contribuicoes, [], quem);
  assert.equal((await de("maria", "GET", "/conta/dados")).corpo.contribuicoes.length, 1);
  assert.equal(await status("maria", "GET", "/financas/minhas-contribuicoes?ano=abc"), 400);
  // No caixa de departamento também.
  assert.equal((await lancar(dizimo({ categoria: "contribuicoes", valor: 500 }), "tesJovens", jovensVila)).status, 201);
  assert.equal((await minhas("maria")).total, 10_500);
  const doLider = (await de("liderJovens", "GET", `/caixas/${jovensVila}?mes=${DIA.slice(0, 7)}`)).corpo.lancamentos[0];
  assert.deepEqual([doLider.identificado, doLider.contribuinte], [true, null]);
});

test("o estorno tira do total da pessoa: no mesmo ano some, de outro ano desconta", async () => {
  const errado = (await lancar(dizimo({ valor: 7_000 }))).corpo.id;
  assert.equal((await minhas("maria")).total, 17_500);
  assert.equal(await status("tesIgrejaVila", "POST", `/lancamentos/${errado}/estorno`, { motivo: "Era de outra pessoa" }), 204);
  const depois = await minhas("maria");
  assert.deepEqual([depois.total, depois.contribuicoes.length], [10_500, 2]);
  const antigo = (await lancar(dizimo({ valor: 3_000, data: `${PASSADO}-12-30` }))).corpo.id;
  assert.equal(await status("tesIgrejaVila", "POST", `/lancamentos/${antigo}/estorno`, { motivo: "Lançado duas vezes" }), 204);
  assert.equal((await minhas("maria", PASSADO)).total, 3_000);
  assert.equal((await minhas("maria")).total, 7_500);
  assert.deepEqual((await minhas("maria")).anos, [ANO, PASSADO]);
});

test("quem exclui a conta leva o nome embora, e o valor continua no caixa", async () => {
  const ler = async () => (await de("tesIgrejaVila", "GET", `/caixas/${caixaVila}?mes=${DIA.slice(0, 7)}`)).corpo;
  const antes = await ler();
  assert.equal(await status("maria", "DELETE", "/conta", { senha: "12345678" }), 204);
  const depois = await ler();
  assert.equal(depois.saldo_final, antes.saldo_final);
  assert.ok(depois.lancamentos.every((l: { identificado: boolean; contribuinte: null }) => !l.identificado && l.contribuinte === null));
});
