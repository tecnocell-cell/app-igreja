import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import Anthropic from "@anthropic-ai/sdk";
import { criarApp, type Opcoes } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { criarApoiadorComIa, type MaterialDaLicao } from "../src/ia.js";
import { cadastrar } from "./cadastro.js";

const APOIO = { resumo: "Resumo\0", contexto: "Contexto", perguntas: [{ pergunta: "Por quê?", resposta: "Porque sim." }], aplicacoes: ["Orar"] };
const servidores: Server[] = [];
const pedidos: MaterialDaLicao[] = [];
let db: Db;
let base = "";
let semIa = "";
let professora = "";
let aluno = "";
let deFora = "";
let revista: any;

async function subir(opcoes: Opcoes = {}) {
  const servidor = createServer(criarApp(db, opcoes));
  servidores.push(servidor);
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  return `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
}
async function chamar(metodo: string, rota: string, cookie: string, corpo?: unknown, onde = base) {
  const r = await fetch(onde + rota, { method: metodo, headers: { "Content-Type": "application/json", Cookie: cookie }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null };
}

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  semIa = await subir();
  base = await subir({
    apoiarComIa: async (material) => {
      pedidos.push(material);
      await new Promise((ok) => setTimeout(ok, 50));
      return APOIO;
    },
  });
  await cadastrar(db, base, "presidente@exemplo.com");
  professora = (await cadastrar(db, base, "professora@exemplo.com")).cookie;
  const membro = await cadastrar(db, base, "aluno@exemplo.com");
  const outro = await cadastrar(db, base, "fora@exemplo.com");
  aluno = membro.cookie;
  deFora = outro.cookie;
  await db.query("DELETE FROM funcoes WHERE usuario_id = ANY($1::uuid[])", [[membro.corpo.id, outro.corpo.id]]);
  const [vila] = await db.query<{ id: string }>("INSERT INTO congregacoes (igreja_id, nome, convite) SELECT id, 'Vila', 'VILA2345' FROM igrejas RETURNING id");
  await db.query("UPDATE membros SET congregacao_id = $1 WHERE usuario_id = $2", [vila!.id, outro.corpo.id]);
  revista = (await chamar("POST", "/revistas", professora, {
    titulo: "Cartas", turma: "Adultos",
    licoes: [
      { titulo: "Dois", texto: "Segredo da editora", data: "2027-01-10", leitura: "João 3:1-16", texto_aureo: "João 3:16", notas: "Segredo da professora" },
      { titulo: "Um", texto: "t", data: "2027-01-03" },
      { titulo: "Sem data", texto: "t" },
    ],
  })).corpo;
});
after(async () => {
  servidores.forEach((s) => s.close());
  await db.close();
});

const daSemana = async (cookie: string) => (await chamar("GET", "/licoes-da-semana", cookie)).corpo;

test("a revista só aparece para os alunos quando a professora mostra, e sem o texto nem as notas", async () => {
  assert.equal(revista.compartilhada, false);
  assert.deepEqual(await daSemana(aluno), []);
  assert.equal((await chamar("PATCH", `/revistas/${revista.id}`, professora, { compartilhada: true })).corpo.compartilhada, true);
  const vista = await daSemana(aluno);
  assert.equal(vista.length, 1);
  assert.deepEqual(vista[0].licoes.map((l: { titulo: string }) => l.titulo), ["Um", "Dois"]);
  assert.deepEqual(Object.keys(vista[0].licoes[1]).sort(), ["data", "id", "leitura", "texto_aureo", "titulo"]);
  assert.doesNotMatch(JSON.stringify(vista), /Segredo|@/);
  // O aluno continua sem abrir a lição da professora.
  assert.equal((await chamar("GET", `/licoes/${revista.licoes[0].id}`, aluno)).status, 403);
  assert.equal((await chamar("GET", "/revistas", aluno)).status, 403);
});

test("outra congregação não vê, nem quem está sem acesso; a revista some com a saída da professora", async () => {
  assert.deepEqual(await daSemana(deFora), []);
  assert.equal((await fetch(`${base}/licoes-da-semana`)).status, 401);
  await db.query("UPDATE membros SET situacao = 'bloqueado' FROM usuarios u WHERE u.id = usuario_id AND u.email = 'professora@exemplo.com'");
  assert.deepEqual(await daSemana(aluno), []);
  await db.query("UPDATE membros SET situacao = 'ativo' FROM usuarios u WHERE u.id = usuario_id AND u.email = 'professora@exemplo.com'");
  assert.equal((await daSemana(aluno)).length, 1);
});

test("o material de apoio fica guardado, não leva as notas e não é pedido duas vezes ao mesmo tempo", async () => {
  const id = revista.licoes[0].id;
  assert.equal((await chamar("GET", `/licoes/${id}`, professora)).corpo.apoio, null);
  const juntas = await Promise.all([1, 2].map(() => chamar("POST", `/licoes/${id}/apoio`, professora)));
  assert.deepEqual(juntas.map((r) => r.status).sort(), [200, 409]);
  assert.equal(pedidos.length, 1);
  assert.deepEqual(Object.keys(pedidos[0]!).sort(), ["leitura", "texto", "texto_aureo", "titulo"]);
  const { corpo } = await chamar("GET", `/licoes/${id}`, professora);
  assert.deepEqual(corpo.apoio, { ...APOIO, resumo: "Resumo" });
  assert.equal(corpo.notas, "Segredo da professora");
  assert.doesNotMatch(JSON.stringify((await chamar("GET", "/revistas", professora)).corpo), /Contexto/);
  // Sem IA no servidor, o que já foi escrito continua aparecendo.
  assert.equal((await chamar("GET", `/licoes/${id}`, professora, undefined, semIa)).corpo.apoio.contexto, "Contexto");
  assert.equal((await chamar("POST", `/licoes/${id}/apoio`, professora, undefined, semIa)).status, 503);
});

test("ninguém pede o material da lição de outra pessoa", async () => {
  const outra = (await cadastrar(db, base, "outra@exemplo.com")).cookie;
  const id = revista.licoes[0].id;
  assert.equal((await chamar("POST", `/licoes/${id}/apoio`, outra)).status, 404);
  assert.equal((await chamar("POST", `/licoes/${id}/apoio`, aluno)).status, 403);
  assert.equal(pedidos.length, 1);
});

test("a resposta da IA é conferida antes de valer", async () => {
  const corpos: any[] = [];
  let resposta: object = { ...APOIO, resumo: "R" };
  const ia = createServer((req, res) => {
    let texto = "";
    req.on("data", (c) => (texto += c));
    req.on("end", () => {
      corpos.push(JSON.parse(texto));
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ id: "m", type: "message", role: "assistant", model: "x", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(resposta) }], usage: { input_tokens: 1, output_tokens: 1 } }));
    });
  });
  servidores.push(ia);
  await new Promise<void>((ok) => ia.listen(0, "127.0.0.1", ok));
  const cliente = new Anthropic({ apiKey: "teste", baseURL: `http://127.0.0.1:${(ia.address() as AddressInfo).port}`, maxRetries: 0 });
  const apoiar = criarApoiadorComIa(undefined, cliente);
  const material = { titulo: "A fé", leitura: "Hebreus 11:1-6", texto_aureo: "", texto: "Lição" };
  assert.equal((await apoiar(material)).resumo, "R");
  assert.equal(corpos[0].model, "claude-opus-5-5");
  assert.match(corpos[0].messages[0].content, /Hebreus 11:1-6/);
  resposta = { ...APOIO, perguntas: [] };
  await assert.rejects(apoiar(material), /incompleta/);
});
