import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { copiasQueSaem, nomeDaCopia, ultimaCopia } from "../src/copias.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { cadastrar } from "./cadastro.js";

let db: Db;
let servidor: Server;
let raiz: string;
let pasta: string;
const contas: Record<string, { id: string; cookie: string }> = {};

async function chamar(quem: string, metodo: string, rota: string, corpo?: unknown, extra: Record<string, string> = {}) {
  const r = await fetch(`${raiz}/api${rota}`, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: contas[quem]?.cookie ?? "", ...extra },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const t = await r.text();
  return { status: r.status, corpo: t.startsWith("{") || t.startsWith("[") ? JSON.parse(t) : t, cookie: r.headers.get("set-cookie") ?? "" };
}

before(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "copias-"));
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db, { pastaCopias: pasta, proxies: "loopback", donoDoPulpito: "dono@exemplo.com" }).listen(0, "127.0.0.1", () => pronto());
  });
  raiz = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  for (const quem of ["presidente", "dirigente", "secretario", "pregador", "membro", "outro", "dono"]) {
    const c = await cadastrar(db, `${raiz}/api`, `${quem}@exemplo.com`);
    contas[quem] = { id: c.corpo.id, cookie: c.cookie };
  }
  // O ajudante de testes faz de todos pregadores; aqui cada um tem a sua função.
  const [sede] = await db.query<{ id: string; igreja_id: string }>("SELECT id, igreja_id FROM congregacoes WHERE sede");
  await db.query("DELETE FROM funcoes WHERE funcao = 'pregador' AND usuario_id <> $1", [contas.pregador!.id]);
  for (const funcao of ["dirigente", "secretario"]) {
    await db.query("INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id) VALUES ($1, $2, $3, $4)", [sede!.igreja_id, contas[funcao]!.id, funcao, sede!.id]);
  }
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
  await rm(pasta, { recursive: true });
});

const link = (quem: string, alvo: string) => chamar(quem, "POST", `/pessoas/${contas[alvo]!.id}/link-de-senha`);

test("só gera o link quem poderia dar todas as funções da pessoa", async () => {
  const esperado: [string, string, number][] = [
    ["membro", "outro", 404], ["pregador", "membro", 404],
    ["secretario", "membro", 201], ["secretario", "pregador", 403], ["secretario", "dirigente", 403], ["secretario", "presidente", 403],
    ["dirigente", "pregador", 201], ["dirigente", "secretario", 201], ["dirigente", "presidente", 403], ["dirigente", "dirigente", 409],
    ["presidente", "dirigente", 201], ["presidente", "presidente", 409], ["presidente", "dono", 403],
  ];
  for (const [quem, alvo, status] of esperado) assert.equal((await link(quem, alvo)).status, status, `${quem} → ${alvo}`);
});

test("o link vale uma vez, troca a senha, derruba os aparelhos antigos e fica no histórico", async () => {
  const velho = (await link("secretario", "membro")).corpo.codigo as string;
  const { codigo } = (await link("secretario", "membro")).corpo as { codigo: string };
  assert.equal((await chamar("", "POST", "/conta/link-de-senha", { codigo: velho })).status, 404);
  assert.equal((await chamar("", "POST", "/conta/link-de-senha", { codigo })).corpo.email, "membro@exemplo.com");
  assert.equal((await chamar("", "POST", "/conta/senha-pelo-link", { codigo, senha: "curta" })).status, 400);
  const [guardado] = await db.query<{ tem: boolean }>("SELECT EXISTS (SELECT 1 FROM links_de_senha WHERE encode(codigo_hash, 'escape') = $1) AS tem", [codigo]);
  assert.equal(guardado!.tem, false);

  const novo = await chamar("", "POST", "/conta/senha-pelo-link", { codigo, senha: "senha-nova-1" });
  assert.equal(novo.status, 200);
  assert.match(novo.cookie, /pregador_sessao=/);
  assert.equal((await chamar("", "POST", "/conta/senha-pelo-link", { codigo, senha: "senha-nova-2" })).status, 404);
  assert.equal((await chamar("membro", "GET", "/igreja")).status, 401);
  const entrar = (senha: string) => chamar("", "POST", "/conta/entrar", { email: "membro@exemplo.com", senha });
  assert.deepEqual([(await entrar("12345678")).status, (await entrar("senha-nova-1")).status], [403, 200]);
  const acoes = ((await chamar("presidente", "GET", "/igreja/auditoria")).corpo as { acao: string }[]).map((a) => a.acao);
  assert.ok(acoes.includes("link_de_senha") && acoes.includes("senha_pelo_link"));
});

test("link vencido não abre, e trocar a senha na conta desfaz o link", async () => {
  const { codigo } = (await link("secretario", "outro")).corpo;
  await db.query("UPDATE links_de_senha SET expira_em = now() - interval '1 minute'");
  assert.equal((await chamar("", "POST", "/conta/senha-pelo-link", { codigo, senha: "senha-nova-1" })).status, 404);
  const outro = (await link("secretario", "outro")).corpo.codigo;
  assert.equal((await chamar("outro", "PUT", "/conta/senha", { atual: "12345678", nova: "senha-nova-3" })).status, 204);
  assert.equal((await chamar("", "POST", "/conta/link-de-senha", { codigo: outro })).status, 404);
});

test("com cadeado, o cookie só anda por HTTPS; na rede da igreja, o login continua funcionando", async () => {
  const entrar = (extra: Record<string, string>) => chamar("", "POST", "/conta/entrar", { email: "presidente@exemplo.com", senha: "12345678" }, extra);
  assert.match((await entrar({ "X-Forwarded-Proto": "https" })).cookie, /Secure/);
  assert.doesNotMatch((await entrar({})).cookie, /Secure/);
});

test("cópias: ficam 14 dias e uma por mês, e arquivo alheio nunca é apagado", () => {
  const dias = Array.from({ length: 500 }, (_, i) => nomeDaCopia(new Date(2026, 0, 1 + i, 3)));
  const saem = new Set(copiasQueSaem([...dias, "fotos.zip", "app-igreja-2020.dump", `${dias[0]}.parcial`]));
  const ficam = dias.filter((d) => !saem.has(d));
  assert.deepEqual(ficam.slice(-14), dias.slice(-14));
  assert.equal(ficam.length, 14 + 11);
  assert.ok([...saem].every((s) => dias.includes(s)));
  assert.deepEqual(copiasQueSaem(dias.slice(0, 10)), []);
});

test("só o presidente vê a data da última cópia", async () => {
  assert.equal((await chamar("secretario", "GET", "/igreja/copia")).status, 403);
  assert.deepEqual((await chamar("presidente", "GET", "/igreja/copia")).corpo, { automatica: true, ultima: null });
  await writeFile(path.join(pasta, nomeDaCopia(new Date())), "12345");
  await writeFile(path.join(pasta, "zzz.txt"), "1");
  assert.equal((await chamar("presidente", "GET", "/igreja/copia")).corpo.ultima.tamanho, 5);
  assert.equal(await ultimaCopia(path.join(pasta, "nao-existe")), null);
});
