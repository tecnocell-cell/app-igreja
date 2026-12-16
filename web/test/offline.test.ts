import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { listarMensagens, obterMensagem } from "../src/acervo.ts";
import { definirConta, ErroApi, type MensagemCompleta } from "../src/api.ts";
import { comPendencias, local } from "../src/local.ts";
import { enviarGuardados, Salvamento } from "../src/salvamento.ts";

const ana = { id: "ana", email: "ana@exemplo.com" };
const topico = { id: "t1", mensagem_id: "m1", ordem: 1, titulo: "Um", versiculo_base: "", observacao: "", aplicacao: "", ilustracao: "", frase_chave: "", notas: "" };
const mensagem = (mais: object = {}) =>
  ({ id: "m1", titulo: "Graça", texto_base: "2 Coríntios 12:9", duracao_minutos: 30, atualizado_em: "2026-01-01", topicos: [topico], slides: [], ...mais }) as MensagemCompleta;

type Pedido = { metodo: string; rota: string; corpo: any };
let pedidos: Pedido[] = [];
let responder: (p: Pedido) => { status: number; corpo?: unknown; html?: string } | "sem rede";

Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
globalThis.fetch = (async (url: string, opcoes: RequestInit) => {
  const pedido = { metodo: opcoes.method!, rota: url.replace("/api", ""), corpo: opcoes.body && JSON.parse(opcoes.body as string) };
  pedidos.push(pedido);
  const r = responder(pedido);
  if (r === "sem rede") throw new TypeError("Failed to fetch");
  return new Response(r.html ?? JSON.stringify(r.corpo ?? {}), { status: r.status });
}) as typeof fetch;

const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

beforeEach(async () => {
  for (const p of await local.lerPendentes("ana")) await local.resolverPendente(p.chave, p.campos);
  await local.limpar();
  definirConta(ana);
  pedidos = [];
  responder = () => ({ status: 200 });
});

test("edições pendentes ficam por cima do que veio do servidor", () => {
  const m = comPendencias(mensagem(), [
    { tipo: "m", id: "m1", campos: { titulo: "Novo" } },
    { tipo: "t", id: "t1", campos: { notas: "x" } },
    { tipo: "s", id: "sumiu", campos: { titulo: "y" } },
  ]);
  assert.deepEqual([m.titulo, m.topicos[0]!.notas, m.topicos[0]!.titulo, m.slides], ["Novo", "x", "Um", []]);
});

test("sem rede, abre a cópia do aparelho com o que foi digitado", async () => {
  responder = () => ({ status: 200, corpo: mensagem() });
  assert.equal((await obterMensagem("m1")).doAparelho, false);

  responder = () => "sem rede";
  const fila = new Salvamento("m1");
  fila.abrir();
  fila.topico("t1", { titulo: "Editado sem rede" });
  await fila.encerrar();
  assert.equal(fila.ler().tipo, "aparelho");
  assert.equal(fila.perderiaTexto(), false);

  const { dados, doAparelho } = await obterMensagem("m1");
  assert.equal(doAparelho, true);
  assert.equal(dados.topicos[0]!.titulo, "Editado sem rede");
});

test("ao voltar a rede, o que ficou no aparelho é enviado uma vez", async () => {
  await local.juntarPendente({ chave: "t:t1", conta: "ana", tipo: "t", mensagemId: "m1", id: "t1", campos: { titulo: "A" } });
  await local.juntarPendente({ chave: "t:t1", conta: "ana", tipo: "t", mensagemId: "m1", id: "t1", campos: { notas: "B" } });
  responder = () => "sem rede";
  await enviarGuardados();
  assert.equal((await local.lerPendentes("ana")).length, 1);

  responder = () => ({ status: 200 });
  pedidos = [];
  await enviarGuardados();
  await enviarGuardados();
  assert.deepEqual(pedidos, [{ metodo: "PATCH", rota: "/topicos/t1", corpo: { titulo: "A", notas: "B" } }]);
});

test("edições de uma conta nunca são enviadas por outra, e sobrevivem a sair", async () => {
  await local.juntarPendente({ chave: "t:t1", conta: "ana", tipo: "t", mensagemId: "m1", id: "t1", campos: { titulo: "A" } });
  await local.limpar();
  definirConta({ id: "bia", email: "bia@exemplo.com" });
  await enviarGuardados();
  assert.deepEqual(pedidos, []);
  definirConta(ana);
  await enviarGuardados();
  assert.equal(pedidos.length, 1);
});

test("o que o servidor recusa não fica tentando; login vencido, sim", async () => {
  const pendente = { chave: "t:t1", conta: "ana", tipo: "t", mensagemId: "m1", id: "t1", campos: { titulo: "A" } } as const;
  await local.juntarPendente(pendente);
  responder = () => ({ status: 401, corpo: { erro: "Entre" } });
  await enviarGuardados();
  assert.equal((await local.lerPendentes("ana")).length, 1);
  responder = () => ({ status: 404, corpo: { erro: "Não existe" } });
  await enviarGuardados();
  assert.equal((await local.lerPendentes("ana")).length, 0);
});

test("texto digitado durante o envio continua pendente", async () => {
  const campos = { titulo: "A", notas: "n" };
  await local.juntarPendente({ chave: "t:t1", conta: "ana", tipo: "t", mensagemId: "m1", id: "t1", campos });
  await local.juntarPendente({ chave: "t:t1", conta: "ana", tipo: "t", mensagemId: "m1", id: "t1", campos: { titulo: "AB" } });
  await local.resolverPendente("t:t1", campos);
  assert.deepEqual((await local.lerPendentes("ana"))[0]!.campos, { titulo: "AB" });
});

test("a lista sincroniza as mensagens que mudaram e apaga as excluídas", async () => {
  await local.guardarMensagem(mensagem({ id: "velha" }), "ana");
  await local.guardarMensagem(mensagem({ id: "igual" }), "ana");
  const { topicos: _, slides: __, ...resumo } = mensagem();
  responder = ({ rota }) => {
    if (rota.startsWith("/mensagens?")) return { status: 200, corpo: [{ ...resumo, total_topicos: 1 }, { ...resumo, id: "igual", total_topicos: 1 }] };
    if (rota === "/mensagens/m1") return { status: 200, corpo: mensagem() };
    if (rota === "/marcacoes") return { status: 200, corpo: [{ livro: "JOH", capitulo: 3, versiculo: 16, cor: "rosa" }] };
    return { status: 200, corpo: [] };
  };
  await listarMensagens("");
  await esperar(150);
  assert.deepEqual((await local.lerMensagens())!.map((m) => m.id).sort(), ["igual", "m1"]);
  assert.equal(pedidos.some((p) => p.rota === "/mensagens/igual"), false);
  assert.deepEqual(await local.lerValor("marcacoes"), { "JOH.3": [{ versiculo: 16, cor: "rosa" }] });

  // Sem rede, a busca funciona no aparelho e ignora acentos.
  responder = () => "sem rede";
  assert.equal((await listarMensagens("corintios")).dados.length, 2);
  assert.equal((await listarMensagens("romanos")).dados.length, 0);
});

test("página de um Wi-Fi público não passa por resposta do servidor; erro de verdade não vira cópia", async () => {
  await local.guardarMensagem(mensagem(), "ana");
  responder = () => ({ status: 200, html: "<html>Aceite os termos</html>" });
  assert.equal((await obterMensagem("m1")).doAparelho, true);
  responder = () => ({ status: 404, corpo: { erro: "Mensagem não encontrada" } });
  await assert.rejects(obterMensagem("m1"), (e) => e instanceof ErroApi && e.status === 404);
});
