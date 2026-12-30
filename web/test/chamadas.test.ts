import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { definirConta, ErroApi } from "../src/api.ts";
import { abrirLista, abrirNovaAula, abrirNovaReuniao, anotar, aplicar, enviarChamadas, esquecerFalha, estadoDasChamadas, lerAnotacoes, lerReunioes, novoId, prepararNomes, prepararTurmas } from "../src/chamadas.ts";
import { deveAnotar } from "../src/falhas.ts";
import { local } from "../src/local.ts";

type Pedido = { metodo: string; rota: string; corpo: any };
let pedidos: Pedido[] = [];
let responder: (p: Pedido) => { status: number; corpo?: unknown } | "sem rede" | Promise<{ status: number; corpo?: unknown }>;
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
globalThis.fetch = (async (url: string, opcoes: RequestInit) => {
  const pedido = { metodo: opcoes.method!, rota: url.replace("/api", ""), corpo: opcoes.body && JSON.parse(opcoes.body as string) };
  pedidos.push(pedido);
  const r = await responder(pedido);
  if (r === "sem rede") throw new TypeError("Failed to fetch");
  return new Response(r.status === 204 ? null : JSON.stringify(r.corpo ?? {}), { status: r.status });
}) as typeof fetch;
const mandados = () => pedidos.filter((p) => p.metodo !== "GET");

let n = 0;
beforeEach(async () => {
  responder = () => ({ status: 204 });
  await enviarChamadas();
  await local.limpar();
  // Uma conta por teste: a fila de uma não se mistura com a da outra.
  definirConta({ id: `conta${++n}`, email: "a@exemplo.com" } as never);
  esquecerFalha();
  pedidos = [];
});

const NOMES = [{ id: "p1", nome: "Ana" }, { id: "p2", nome: "Bia" }];
const culto = { congregacao_id: "c1", departamento_id: null, titulo: "Culto", data: "2026-12-27" };

test("uma reunião nasce sem internet, com as marcas, e chega inteira ao servidor", async () => {
  responder = () => ({ status: 200, corpo: NOMES });
  await prepararNomes("c1", null);

  responder = () => "sem rede";
  const id = await abrirNovaReuniao(culto, "Congregação");
  await anotar("reuniao", id, { pessoa: "p1", veio: true });
  await anotar("reuniao", id, { pessoa: "p2", veio: true });
  await anotar("reuniao", id, { pessoa: "p2", veio: false });
  await anotar("reuniao", id, { numeros: { visitantes: 2 } });
  await anotar("reuniao", id, { numeros: { outros: 5 } });
  const aberta = await abrirLista("reuniao", id);
  assert.deepEqual([aberta.pessoas.map((p) => p.presente), aberta.reuniao.visitantes, aberta.reuniao.outros], [[true, false], 2, 5]);
  assert.equal(estadoDasChamadas().semRede, true);
  assert.equal(estadoDasChamadas().faltam, 4);

  responder = (p) => (p.metodo === "POST" ? { status: 201, corpo: { id: p.corpo.id } } : { status: 204 });
  pedidos = [];
  await enviarChamadas();
  assert.deepEqual(mandados()[0], { metodo: "POST", rota: "/reunioes", corpo: { ...culto, id } });
  // De cada pessoa segue só o último toque.
  assert.deepEqual(mandados().slice(1).map((p) => `${p.metodo} ${p.rota} ${JSON.stringify(p.corpo ?? "")}`).sort(), [
    `DELETE /reunioes/${id}/presentes/p2 ""`,
    `PATCH /reunioes/${id} {"visitantes":2,"outros":5}`,
    `PUT /reunioes/${id}/presentes/p1 ""`,
  ]);
  assert.deepEqual([estadoDasChamadas().faltam, estadoDasChamadas().semRede, (await lerAnotacoes()).length], [0, false, 0]);
});

test("a lista de reuniões mostra as que nasceram aqui e ainda não chegaram", async () => {
  responder = (p) => ({ status: 200, corpo: p.rota === "/reunioes" ? { lugares: [], reunioes: [{ id: "r0", titulo: "Antiga", data: "2026-12-20", presentes: 3 }] } : NOMES });
  await lerReunioes();
  await prepararNomes("c1", null);
  responder = () => "sem rede";
  const id = await abrirNovaReuniao(culto, "Congregação");
  await anotar("reuniao", id, { pessoa: "p1", veio: true });
  await abrirLista("reuniao", id);
  assert.deepEqual((await lerReunioes()).reunioes.map((r) => [r.id, r.presentes]), [[id, 1], ["r0", 3]]);
});

test("um toque durante o envio não se perde", async () => {
  let soltar!: () => void;
  const presa = new Promise<void>((ok) => { soltar = ok; });
  responder = async () => { if (mandados().length === 1) await presa; return { status: 204 }; };
  await anotar("reuniao", "r1", { pessoa: "p1", veio: true });
  await new Promise((r) => setTimeout(r, 20));
  await anotar("reuniao", "r1", { pessoa: "p1", veio: false });
  soltar();
  await enviarChamadas();
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(mandados().map((p) => p.metodo), ["PUT", "DELETE"]);
  assert.equal((await lerAnotacoes()).length, 0);
});

test("a chamada que outro professor já abriu recebe as marcas feitas aqui", async () => {
  const turma = { turma: { id: "t1", nome: "Jovens", onde: "Sede" }, alunos: NOMES, aulas: [] };
  responder = () => ({ status: 200, corpo: turma });
  await prepararTurmas([{ id: "t1" }] as never);
  responder = () => "sem rede";
  const id = await abrirNovaAula("t1", "2026-12-27", "Lição 1");
  await anotar("aula", id, { pessoa: "p2", veio: true });
  // Pedir de novo a mesma chamada abre a que já nasceu aqui.
  assert.equal(await abrirNovaAula("t1", "2026-12-27", ""), id);

  responder = (p) => (p.metodo === "POST" ? { status: 201, corpo: { id: "outra" } } : { status: 204 });
  pedidos = [];
  await enviarChamadas();
  assert.deepEqual(mandados().map((p) => `${p.metodo} ${p.rota}`), ["POST /ebd/turmas/t1/aulas", "PUT /ebd/aulas/outra/presentes/p2"]);
  assert.equal(estadoDasChamadas().trocas[id], "outra");
  await anotar("aula", id, { pessoa: "p1", veio: true });
  await enviarChamadas();
  assert.equal(mandados().at(-1)!.rota, "/ebd/aulas/outra/presentes/p1");
});

test("o que o servidor recusa sai da fila com o motivo; sessão vencida espera", async () => {
  responder = () => ({ status: 401, corpo: { erro: "Entre" } });
  await anotar("reuniao", "r1", { pessoa: "p1", veio: true });
  await enviarChamadas();
  assert.equal((await lerAnotacoes()).length, 1);
  responder = () => ({ status: 404, corpo: { erro: "Reunião não encontrada." } });
  await enviarChamadas();
  assert.deepEqual([(await lerAnotacoes()).length, estadoDasChamadas().falha], [0, "Reunião não encontrada."]);
});

test("sair da conta apaga as listas com nomes, mas não o que falta enviar", async () => {
  responder = () => ({ status: 200, corpo: { reuniao: { ...culto, id: "r1" }, visitantes_cadastrados: 0, pessoas: NOMES } });
  await abrirLista("reuniao", "r1");
  responder = () => "sem rede";
  await anotar("reuniao", "r1", { pessoa: "p1", veio: true });
  await enviarChamadas();
  await local.limpar();
  assert.equal(await local.lerValor("lista:r1"), undefined);
  assert.equal((await lerAnotacoes()).length, 1);
  await assert.rejects(abrirLista("reuniao", "r1"), /ainda não foi aberta neste aparelho/);
  // Outra pessoa no mesmo aparelho não envia por ela.
  definirConta({ id: "outra-conta", email: "b@exemplo.com" } as never);
  responder = () => ({ status: 204 });
  pedidos = [];
  await enviarChamadas();
  assert.equal(pedidos.length, 0);
});

test("aplicar não muda quem não foi tocado", () => {
  const a = { reuniao: { visitantes: 1, outros: 0 }, visitantes_cadastrados: 0, pessoas: [{ id: "p1", nome: "Ana", presente: true }, { id: "p2", nome: "Bia", presente: false }] } as never;
  assert.deepEqual(aplicar(a as never, [{ acao: "marca", pessoa: "p2", campos: { veio: true } }]) as unknown, { ...(a as object), pessoas: [{ id: "p1", nome: "Ana", presente: true }, { id: "p2", nome: "Bia", presente: true }] });
  assert.match(novoId(), /^[0-9a-f-]{36}$/);
});

test("só defeito do app vira falha anotada", () => {
  assert.equal(deveAnotar(new TypeError("x is undefined")), true);
  for (const e of [new ErroApi(500, "x"), new TypeError("Failed to fetch"), new DOMException("The operation was aborted", "AbortError"), "texto", undefined, new Error("ResizeObserver loop")]) assert.equal(deveAnotar(e), false);
});
