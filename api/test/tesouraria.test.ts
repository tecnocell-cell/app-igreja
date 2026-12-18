// A tesouraria da igreja: dízimos, ofertas e despesas, banco e dinheiro, e as contas a pagar.
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { hoje, proximoVencimento } from "../src/financas.js";
import { FICHA, preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
type Quem = "presidente" | "tesGeral" | "dirVila" | "tesIgrejaVila" | "tesJovens" | "liderJovens" | "membroVila" | "dirSede";
const c = {} as Record<Quem, string>;
const id = {} as Record<Quem, string>;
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
const status = async (quem: Quem, metodo: string, rota: string, corpo?: unknown) => (await de(quem, metodo, rota, corpo)).status;

async function pessoa(quem: Quem, congregacao: string, funcoes: object[] = [], departamentos: string[] = []) {
  const r = await chamar("POST", "/conta", { email: `${quem.toLowerCase()}@exemplo.com`, senha: "12345678", convite: convite[congregacao], nome: quem }, "");
  assert.equal(r.status, 201, quem);
  c[quem] = r.cookie;
  id[quem] = r.corpo.id;
  await preencherFicha(base, r.cookie, { ...FICHA, nome_completo: `${quem} da Silva` });
  assert.equal(await status("presidente", "PATCH", `/pessoas/${id[quem]}`, { situacao: "ativo", departamentos }), 204, quem);
  for (const f of funcoes) assert.equal(await status("presidente", "POST", `/pessoas/${id[quem]}/funcoes`, f), 204, `${quem} ${JSON.stringify(f)}`);
}

const MES = hoje().slice(0, 7);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 7)]).toString("base64");
const entrada = (valor: number, extra: object = {}) =>
  ({ tipo: "entrada", data: hoje(), valor, categoria: "dizimos", forma: "dinheiro", descricao: "Dízimos do culto de domingo", ...extra });
const conta = (extra: object = {}) =>
  ({ descricao: "Energia do templo", favorecido: "Companhia de energia", valor: 30_000, vencimento: hoje(), categoria: "energia", ...extra });
const pagamento = (extra: object = {}) => ({ data: hoje(), forma: "pix", comprovante: PNG, ...extra });
const extrato = async (caixa = caixaVila, quem: Quem = "tesIgrejaVila") => (await de(quem, "GET", `/caixas/${caixa}?mes=${MES}`)).corpo;
const abertas = async () => (await extrato()).contas_a_pagar as { id: string; descricao: string; situacao: string; valor: number; vencimento: string; pode_decidir: boolean }[];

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

  await pessoa("tesGeral", sede, [{ funcao: "tesouraria_geral" }]);
  await pessoa("dirSede", sede, [{ funcao: "dirigente", congregacao_id: sede }]);
  // O dirigente da Vila também pode lançar na tesouraria: serve para provar que ninguém aprova a própria conta.
  await pessoa("dirVila", vila, [{ funcao: "dirigente", congregacao_id: vila }, { funcao: "tesoureiro_congregacao", congregacao_id: vila }]);
  await pessoa("tesIgrejaVila", vila, [{ funcao: "tesoureiro_congregacao", congregacao_id: vila }]);
  await pessoa("tesJovens", vila, [{ funcao: "tesoureiro", congregacao_id: vila, departamento_id: jovens }], [jovens]);
  await pessoa("liderJovens", vila, [{ funcao: "lider", congregacao_id: vila, departamento_id: jovens }], [jovens]);
  await pessoa("membroVila", vila, [], [jovens]);

  const todos = (await de("presidente", "GET", "/financas")).corpo as { id: string; congregacao_id: string; departamento_id: string | null }[];
  caixaVila = todos.find((x) => x.congregacao_id === vila && !x.departamento_id)!.id;
  caixaSede = todos.find((x) => x.congregacao_id === sede && !x.departamento_id)!.id;
  jovensVila = todos.find((x) => x.congregacao_id === vila && x.departamento_id === jovens)!.id;
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

test("o vencimento do mês seguinte respeita o dia combinado e os meses curtos", () => {
  assert.equal(proximoVencimento("2026-01-31", 31), "2026-02-28");
  assert.equal(proximoVencimento("2026-02-28", 31), "2026-03-31");
  assert.equal(proximoVencimento("2028-01-30", 30), "2028-02-29");
  assert.equal(proximoVencimento("2026-12-10", 10), "2027-01-10");
});

test("a tesouraria é do tesoureiro da congregação e de quem confere; os departamentos não a veem", async () => {
  const papel = async (quem: Quem, caixa: string) =>
    ((await de(quem, "GET", "/financas")).corpo as { id: string; papel: string }[]).find((x) => x.id === caixa)?.papel;
  assert.equal(await papel("tesIgrejaVila", caixaVila), "tesoureiro");
  assert.equal(await papel("presidente", caixaVila), "lideranca");
  assert.equal(await papel("tesGeral", caixaVila), "lideranca", "nas congregações, a tesouraria geral confere");
  assert.equal(await papel("tesGeral", caixaSede), "tesoureiro", "na sede, ela lança");
  assert.equal((await de("tesIgrejaVila", "GET", "/financas")).corpo.length, 1, "só a tesouraria, não os caixas dos departamentos");
  for (const quem of ["tesJovens", "liderJovens", "membroVila", "dirSede"] as const) {
    assert.equal(await papel(quem, caixaVila), undefined, quem);
    for (const rota of [`/caixas/${caixaVila}?mes=${MES}`, `/caixas/${caixaVila}/resumo`]) assert.equal(await status(quem, "GET", rota), 404, quem);
    assert.equal(await status(quem, "POST", `/caixas/${caixaVila}/lancamentos`, entrada(100)), 404, quem);
    assert.equal(await status(quem, "POST", `/caixas/${caixaVila}/contas-a-pagar`, conta()), 404, quem);
  }
  assert.equal(await status("tesGeral", "POST", `/caixas/${caixaVila}/lancamentos`, entrada(100)), 403);
  assert.equal(await status("tesGeral", "POST", `/caixas/${caixaSede}/lancamentos`, entrada(5_000)), 201);
  const daSede = (await de("presidente", "GET", "/financas")).corpo.find((x: { id: string }) => x.id === caixaSede);
  assert.equal(daSede.departamento, "Tesouraria");
  assert.equal(daSede.tesoureiro, "tesGeral");
});

test("cada tipo de caixa tem as suas categorias", async () => {
  assert.equal(await status("tesIgrejaVila", "POST", `/caixas/${caixaVila}/lancamentos`, entrada(80_000)), 201);
  assert.equal(await status("tesIgrejaVila", "POST", `/caixas/${caixaVila}/lancamentos`, entrada(100, { categoria: "vendas" })), 400);
  assert.equal(await status("tesIgrejaVila", "POST", `/caixas/${caixaVila}/lancamentos`, entrada(100, { categoria: "deposito" })), 400);
  assert.equal(await status("tesJovens", "POST", `/caixas/${jovensVila}/lancamentos`, entrada(100)), 400, "dízimo não entra no caixa do departamento");
  assert.equal(await status("tesJovens", "POST", `/caixas/${jovensVila}/depositos`, { sentido: "deposito", data: hoje(), valor: 100 }), 409);
  assert.equal(await status("tesJovens", "POST", `/caixas/${jovensVila}/contas-a-pagar`, conta()), 409);
  assert.equal(await status("tesIgrejaVila", "POST", `/caixas/${caixaVila}/contas-fixas`, { descricao: "Aluguel", valor: 100, dia: 5, categoria: "aluguel" }), 409);
});

test("banco e dinheiro: o depósito troca de lugar, sem virar entrada nem saída", async () => {
  const depositar = (sentido: string, valor: number, quem: Quem = "tesIgrejaVila") => status(quem, "POST", `/caixas/${caixaVila}/depositos`, { sentido, data: hoje(), valor });
  const saida = (forma: string, valor: number) =>
    status("tesIgrejaVila", "POST", `/caixas/${caixaVila}/lancamentos`, { ...entrada(valor), tipo: "saida", categoria: "limpeza", forma, descricao: "Material de limpeza", comprovante: PNG });
  assert.deepEqual((await extrato()).saldos, { dinheiro: 80_000, banco: 0 });
  assert.equal(await saida("pix", 1_000), 409, "ainda não há nada no banco");
  assert.equal(await depositar("saque", 1_000), 409);
  assert.equal(await depositar("deposito", 90_000), 409, "mais do que há em mãos");
  assert.equal(await depositar("deposito", 60_000, "presidente"), 403);
  assert.equal(await depositar("deposito", 60_000), 204);
  const e = await extrato();
  assert.deepEqual(e.saldos, { dinheiro: 20_000, banco: 60_000 });
  assert.deepEqual([e.entradas, e.saidas, e.saldo_final], [80_000, 0, 80_000]);
  assert.ok(!e.categorias.some((x: { categoria: string }) => x.categoria === "deposito"));
  assert.equal(await saida("dinheiro", 25_000), 409, "em mãos só há 20 mil centavos");
  assert.equal(await saida("pix", 1_000), 201);

  // Desfazer um depósito devolve os dois lados, e os totais continuam iguais.
  assert.equal(await depositar("saque", 5_000), 204);
  assert.deepEqual((await extrato()).saldos, { dinheiro: 25_000, banco: 54_000 });
  const saque = (await extrato()).lancamentos.find((l: { descricao: string }) => l.descricao === "Saque do banco");
  assert.equal(await status("tesIgrejaVila", "POST", `/lancamentos/${saque.id}/estorno`, { motivo: "O saque não foi feito" }), 204);
  const depois = await extrato();
  assert.deepEqual(depois.saldos, { dinheiro: 20_000, banco: 59_000 });
  assert.deepEqual([depois.entradas, depois.saidas, depois.saldo_final], [80_000, 1_000, 79_000]);
});

test("conta a pagar: só se paga depois que outra pessoa aprova, e aí ela entra no caixa", async () => {
  const nova = await de("tesIgrejaVila", "POST", `/caixas/${caixaVila}/contas-a-pagar`, conta());
  assert.equal(nova.status, 201);
  const rota = `/contas-a-pagar/${nova.corpo.id}`;
  assert.equal((await extrato()).saidas, 1_000, "em aberto, não mexe no caixa");
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento()), 409, "ainda não aprovada");
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/decisao`, { aprovada: true }), 403);
  assert.equal(await status("tesGeral", "POST", `${rota}/decisao`, { aprovada: true }), 403);
  for (const quem of ["dirSede", "liderJovens", "membroVila"] as const) {
    assert.equal(await status(quem, "POST", `${rota}/decisao`, { aprovada: true }), 404, quem);
    assert.equal(await status(quem, "POST", `${rota}/pagamento`, pagamento()), 404, quem);
    assert.equal(await status(quem, "DELETE", rota), 404, quem);
  }
  assert.equal(await status("dirVila", "POST", `${rota}/decisao`, { aprovada: false }), 400, "recusar pede o motivo");
  assert.equal(await status("dirVila", "POST", `${rota}/decisao`, { aprovada: false, motivo: "O valor está errado" }), 204);
  assert.equal((await abertas())[0]!.situacao, "recusada");

  // Corrigida, volta a esperar aprovação.
  assert.equal(await status("presidente", "PUT", rota, conta({ valor: 28_000 })), 403);
  assert.equal(await status("tesIgrejaVila", "PUT", rota, conta({ valor: 28_000 })), 204);
  assert.deepEqual((await abertas()).map((x) => [x.situacao, x.valor]), [["aguardando", 28_000]]);
  const naLista = (await de("dirVila", "GET", "/financas")).corpo.find((x: { id: string }) => x.id === caixaVila);
  assert.deepEqual([naLista.contas_aguardando, naLista.contas_a_decidir], [1, 1]);
  const doTesoureiro = (await de("tesIgrejaVila", "GET", "/financas")).corpo[0];
  assert.deepEqual([doTesoureiro.contas_aguardando, doTesoureiro.contas_a_decidir], [1, 0]);
  assert.equal(await status("dirVila", "POST", `${rota}/decisao`, { aprovada: true }), 204);
  assert.equal(await status("dirVila", "POST", `${rota}/decisao`, { aprovada: true }), 409, "já aprovada");
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento({ comprovante: null })), 400);
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento({ forma: "dinheiro" })), 409, "não há tanto em mãos");
  assert.equal(await status("presidente", "POST", `${rota}/pagamento`, pagamento()), 403);
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento()), 201);
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento()), 409, "pagar duas vezes");
  const e = await extrato();
  assert.equal(e.saidas, 29_000);
  assert.equal(e.contas_a_pagar.length, 0);
  assert.ok(e.lancamentos.some((l: { descricao: string }) => l.descricao === "Energia do templo (Companhia de energia)"));
});

test("ninguém aprova a conta que lançou, mesmo sendo o dirigente", async () => {
  const { corpo } = await de("dirVila", "POST", `/caixas/${caixaVila}/contas-a-pagar`, conta({ descricao: "Conserto do telhado", categoria: "obras" }));
  const rota = `/contas-a-pagar/${corpo.id}`;
  assert.equal((await extrato(caixaVila, "dirVila")).contas_a_pagar[0].pode_decidir, false);
  assert.equal(await status("dirVila", "POST", `${rota}/decisao`, { aprovada: true }), 409);
  assert.equal(await status("presidente", "POST", `${rota}/decisao`, { aprovada: true }), 204);
  assert.equal(await status("dirVila", "DELETE", rota), 204);
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento()), 409, "cancelada");
  assert.equal((await abertas()).length, 0);
});

test("a conta que repete cria a do mês seguinte uma vez só, e o estorno do pagamento a reabre", async () => {
  const { corpo } = await de("tesIgrejaVila", "POST", `/caixas/${caixaVila}/contas-a-pagar`, conta({ descricao: "Aluguel", favorecido: "", valor: 2_000, categoria: "aluguel", repete: true }));
  const rota = `/contas-a-pagar/${corpo.id}`;
  assert.equal(await status("dirVila", "POST", `${rota}/decisao`, { aprovada: true }), 204);
  const pago = await de("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento());
  assert.equal(pago.status, 201);
  const seguinte = proximoVencimento(hoje(), Number(hoje().slice(8)));
  assert.deepEqual((await abertas()).map((x) => [x.descricao, x.vencimento, x.situacao]), [["Aluguel", seguinte, "aguardando"]], "a próxima também passa pela aprovação");
  assert.equal(await status("tesIgrejaVila", "POST", `/lancamentos/${pago.corpo.id}/estorno`, { motivo: "O Pix voltou" }), 204);
  assert.deepEqual((await abertas()).map((x) => [x.vencimento, x.situacao]), [[hoje(), "aprovada"], [seguinte, "aguardando"]]);
  assert.equal(await status("tesIgrejaVila", "POST", `${rota}/pagamento`, pagamento()), 201);
  assert.equal((await abertas()).length, 1, "pagar de novo não cria outra");
});

test("conta vencida aparece na lista dos caixas", async () => {
  assert.equal(await status("tesIgrejaVila", "POST", `/caixas/${caixaVila}/contas-a-pagar`, conta({ descricao: "Água", categoria: "agua", vencimento: "2026-01-05" })), 201);
  const c1 = (await de("tesIgrejaVila", "GET", "/financas")).corpo[0];
  assert.deepEqual([c1.contas_vencidas, c1.contas_aguardando], [1, 2]);
});

test("o departamento manda dinheiro à tesouraria por repasse, e o consolidado soma tudo uma vez", async () => {
  assert.equal(await status("tesJovens", "POST", `/caixas/${jovensVila}/lancamentos`, entrada(10_000, { categoria: "ofertas" })), 201);
  const antigo = { ...entrada(1_000), tipo: "saida", categoria: "repasse_tesouraria", descricao: "Para a igreja", comprovante: PNG };
  assert.equal(await status("tesJovens", "POST", `/caixas/${jovensVila}/lancamentos`, antigo), 400, "contaria duas vezes");
  assert.equal(await status("tesJovens", "POST", `/caixas/${jovensVila}/repasses`, { destino: caixaVila, data: hoje(), valor: 4_000, forma: "pix", descricao: "Para a igreja" }), 204);
  const t = (await de("dirVila", "GET", `/financas/consolidado?mes=${MES}`)).corpo;
  const [tesouraria] = t.congregacoes[0].caixas;
  assert.equal(tesouraria.departamento, "Tesouraria", "vem primeiro");
  const e = await extrato();
  assert.equal(tesouraria.saldo_final, e.saldo_final);
  assert.equal(t.congregacoes[0].repasses, 4_000, "o depósito não conta como repasse");
  assert.equal(t.total.entradas, 90_000);
  assert.equal(t.total.saldo_final, e.saldo_final + 6_000);
  assert.equal(t.categorias.filter((k: { tipo: string }) => k.tipo === "saida").reduce((s: number, k: { total: number }) => s + k.total, 0), t.total.saidas);
});
