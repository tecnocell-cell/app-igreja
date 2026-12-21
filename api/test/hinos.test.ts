import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { cadastrar } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base = "";
let midia = "";
let pregador = "";
let membro = "";
let secretario = "";
let outraIgreja = "";

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((ok) => (servidor = criarApp(db).listen(0, "127.0.0.1", () => ok())));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  await cadastrar(db, base, "presidente@exemplo.com");
  const md = await cadastrar(db, base, "midia@exemplo.com");
  midia = md.cookie;
  await db.query("UPDATE funcoes SET funcao = 'midia' WHERE usuario_id = $1", [md.corpo.id]);
  pregador = (await cadastrar(db, base, "pregador@exemplo.com")).cookie;
  const m = await cadastrar(db, base, "membro@exemplo.com");
  const s = await cadastrar(db, base, "secretario@exemplo.com");
  membro = m.cookie;
  secretario = s.cookie;
  await db.query("DELETE FROM funcoes WHERE usuario_id = ANY($1::uuid[])", [[m.corpo.id, s.corpo.id]]);
  await db.query("INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id) SELECT igreja_id, usuario_id, 'secretario', congregacao_id FROM membros WHERE usuario_id = $1", [s.corpo.id]);
  // Uma segunda igreja, com a própria administração.
  const [ig] = await db.query<{ id: string }>("INSERT INTO igrejas (nome) VALUES ('Outra') RETURNING id");
  const [c] = await db.query<{ id: string }>("INSERT INTO congregacoes (igreja_id, nome, sede, convite) VALUES ($1, 'Sede', true, 'OUTRA234') RETURNING id", [ig!.id]);
  const o = await cadastrar(db, base, "outra@exemplo.com");
  await db.query("UPDATE membros SET igreja_id = $1, congregacao_id = $2 WHERE usuario_id = $3", [ig!.id, c!.id, o.corpo.id]);
  await db.query("UPDATE funcoes SET igreja_id = $1, congregacao_id = $2, funcao = 'midia' WHERE usuario_id = $3", [ig!.id, c!.id, o.corpo.id]);
  outraIgreja = o.cookie;
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

async function chamar(metodo: string, rota: string, cookie: string, corpo?: unknown) {
  const r = await fetch(base + rota, { method: metodo, headers: { "Content-Type": "application/json", Cookie: cookie }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null };
}

let harpa = "";
let hino = "";

test("a mídia cadastra; quem prega, a secretaria e o membro só leem; a outra igreja não vê nada", async () => {
  assert.deepEqual((await chamar("GET", "/hinarios", membro)).corpo, { hinarios: [], pode_editar: false });
  assert.equal((await chamar("POST", "/hinarios", membro, { nome: "Harpa" })).status, 403);
  harpa = (await chamar("POST", "/hinarios", midia, { nome: "Harpa Cristã" })).corpo.id;
  assert.equal((await chamar("POST", "/hinarios", midia, { nome: "Harpa Cristã" })).status, 409);
  assert.equal((await chamar("POST", "/hinarios", secretario, { nome: "Corinhos" })).status, 403);
  assert.equal((await chamar("POST", "/hinarios", pregador, { nome: "Corinhos" })).status, 403);
  assert.equal((await chamar("GET", "/hinarios", pregador)).corpo.pode_editar, false);
  const criado = await chamar("POST", `/hinarios/${harpa}/hinos`, midia, { numero: 15, titulo: "Conversão", letra: "1\nLetra\0 um\n\nCoro\nRefrão" });
  assert.equal(criado.status, 201);
  hino = criado.corpo.id;
  assert.equal(criado.corpo.letra, "1\nLetra um\n\nCoro\nRefrão");
  assert.equal((await chamar("POST", `/hinarios/${harpa}/hinos`, midia, { numero: 15, titulo: "Outro", letra: "" })).status, 409);
  await chamar("POST", `/hinarios/${harpa}/hinos`, midia, { numero: null, titulo: "Corinho", letra: "Aleluia" });
  await chamar("POST", `/hinarios/${harpa}/hinos`, midia, { numero: 2, titulo: "Antes", letra: "" });

  const lista = (await chamar("GET", "/hinarios", membro)).corpo;
  assert.deepEqual(lista.hinarios.map((h: { nome: string; total: number }) => [h.nome, h.total]), [["Harpa Cristã", 3]]);
  const { corpo } = await chamar("GET", `/hinarios/${harpa}`, membro);
  assert.deepEqual(corpo.hinos.map((h: { numero: number | null }) => h.numero), [2, 15, null]);
  assert.equal((await chamar("PATCH", `/hinos/${hino}`, membro, { titulo: "X" })).status, 403);

  for (const rota of [`/hinarios/${harpa}`, `/hinos/${hino}`]) {
    assert.equal((await chamar("GET", "/hinarios", outraIgreja)).corpo.hinarios.length, 0);
    assert.equal((await chamar(rota.startsWith("/hinos") ? "PATCH" : "GET", rota, outraIgreja, rota.startsWith("/hinos") ? { titulo: "X" } : undefined)).status, 404, rota);
  }
  assert.equal((await chamar("POST", `/hinarios/${harpa}/hinos`, outraIgreja, { numero: 1, titulo: "X", letra: "" })).status, 404);
});

test("editar, renomear e excluir", async () => {
  const { corpo } = await chamar("PATCH", `/hinos/${hino}`, midia, { titulo: "A Conversão" });
  assert.deepEqual([corpo.numero, corpo.titulo], [15, "A Conversão"]);
  assert.equal((await chamar("PATCH", `/hinos/${hino}`, midia, { numero: 2 })).status, 409);
  assert.equal((await chamar("PATCH", `/hinarios/${harpa}`, secretario, { nome: "Harpa" })).status, 403);
  assert.equal((await chamar("PATCH", `/hinarios/${harpa}`, midia, { nome: "Harpa" })).status, 204);
  assert.equal((await chamar("DELETE", `/hinos/${hino}`, membro)).status, 403);
  assert.equal((await chamar("DELETE", `/hinos/${hino}`, midia)).status, 204);
  assert.equal((await chamar("GET", `/hinarios/${harpa}`, membro)).corpo.hinos.length, 2);
  assert.equal((await chamar("DELETE", `/hinarios/${harpa}`, midia)).status, 204);
  assert.equal((await db.query("SELECT 1 FROM hinos")).length, 0);
});

test("o hinário colado entra de uma vez; o que já existe só muda se pedir", async () => {
  const h = (await chamar("POST", "/hinarios", midia, { nome: "Harpa colada" })).corpo.id;
  await chamar("POST", `/hinarios/${h}/hinos`, midia, { numero: 2, titulo: "Já estava", letra: "antiga" });
  const lote = [1, 2, 3].map((numero) => ({ numero, titulo: `Hino ${numero}`, letra: `Letra ${numero}` }));
  assert.equal((await chamar("POST", `/hinarios/${h}/lote`, membro, { hinos: lote, substituir: false })).status, 403);
  assert.equal((await chamar("POST", `/hinarios/${h}/lote`, secretario, { hinos: lote, substituir: false })).status, 403);
  assert.deepEqual((await chamar("POST", `/hinarios/${h}/lote`, midia, { hinos: lote, substituir: false })).corpo, { novos: 2, substituidos: 0, mantidos: 1 });
  const titulos = async () => (await chamar("GET", `/hinarios/${h}`, membro)).corpo.hinos.map((x: { titulo: string }) => x.titulo);
  assert.deepEqual(await titulos(), ["Hino 1", "Já estava", "Hino 3"]);
  assert.deepEqual((await chamar("POST", `/hinarios/${h}/lote`, midia, { hinos: lote, substituir: true })).corpo, { novos: 0, substituidos: 3, mantidos: 0 });
  assert.deepEqual(await titulos(), ["Hino 1", "Hino 2", "Hino 3"]);
  const repetido = await chamar("POST", `/hinarios/${h}/lote`, midia, { hinos: [lote[0], { ...lote[0], titulo: "Outro" }, { numero: 9, titulo: "Nove", letra: "" }], substituir: true });
  assert.equal(repetido.status, 400);
  assert.equal((await titulos()).length, 3, "nada entra quando há erro");
  assert.equal((await chamar("POST", `/hinarios/${h}/lote`, outraIgreja, { hinos: lote, substituir: true })).status, 404);
});

test("o telão mostra o hino sem mensagem, e a pregação entra na mesma projeção", async () => {
  const membroNoTelao = await chamar("POST", "/projecao", membro, { mensagem_id: null });
  assert.equal(membroNoTelao.status, 403);
  const inicio = await chamar("POST", "/projecao", pregador, { mensagem_id: null });
  assert.equal(inicio.corpo.mensagem_id, null);
  const { id } = (await chamar("POST", "/telao/parear", membro, { codigo: inicio.corpo.codigo })).corpo;
  assert.deepEqual((await chamar("GET", `/telao/${id}`, membro)).corpo.slide, { tipo: "apagado" });
  const hino = { tipo: "hino", titulo: "Harpa 15 · Conversão", coro: true, texto: "Refrão" };
  assert.equal((await chamar("PUT", "/projecao", pregador, { apagado: false, conteudo: hino })).status, 200);
  assert.deepEqual((await chamar("GET", `/telao/${id}`, membro)).corpo.slide, hino);
  const pagina = { tipo: "imagem", imagem: "p44", legenda: "Levítico, página 44" };
  assert.equal((await chamar("PUT", "/projecao", pregador, { apagado: false, conteudo: pagina })).status, 200);
  assert.deepEqual((await chamar("GET", `/telao/${id}`, membro)).corpo.slide, pagina);
  assert.equal((await chamar("PUT", "/projecao", pregador, { apagado: false, conteudo: { ...pagina, imagem: "../segredo" } })).status, 400);
  assert.equal((await chamar("PUT", "/projecao", pregador, { apagado: false, conteudo: { tipo: "capa" } })).corpo.conteudo.tipo, "capa");
  assert.deepEqual((await chamar("GET", `/telao/${id}`, membro)).corpo.slide, { tipo: "apagado" });

  // Começar de novo sem mensagem não troca nada; com mensagem, a mesma projeção passa a ser dela.
  assert.equal((await chamar("POST", "/projecao", pregador, { mensagem_id: null })).corpo.codigo, inicio.corpo.codigo);
  const m = (await chamar("POST", "/mensagens", pregador, { titulo: "Graça", texto_base: "Ef 2:8" })).corpo;
  const comMensagem = (await chamar("POST", "/projecao", pregador, { mensagem_id: m.id })).corpo;
  assert.deepEqual([comMensagem.codigo, comMensagem.mensagem_id], [inicio.corpo.codigo, m.id]);
  assert.equal((await chamar("GET", `/telao/${id}`, membro)).corpo.slide.titulo, "Graça");
  assert.equal((await chamar("PUT", "/projecao", pregador, { apagado: false, conteudo: hino })).status, 200);
  assert.equal((await chamar("POST", "/projecao", pregador, { mensagem_id: null })).corpo.mensagem_id, m.id);
});

test("a mídia liga o telão para os hinos, sem abrir as pregações", async () => {
  assert.equal((await chamar("GET", "/mensagens", midia)).status, 403);
  const projecao = await chamar("POST", "/projecao", midia, { mensagem_id: null });
  assert.equal(projecao.status, 200);
  assert.equal((await chamar("PUT", "/projecao", midia, { apagado: false, conteudo: { tipo: "hino", titulo: "Hino", coro: false, texto: "Letra" } })).status, 200);
  assert.equal((await chamar("DELETE", "/projecao", midia)).status, 204);
  assert.equal((await chamar("POST", "/projecao", secretario, { mensagem_id: null })).status, 403);
  assert.equal((await chamar("POST", "/projecao", membro, { mensagem_id: null })).status, 403);
});
