import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import type { Aviso, Lembretes } from "../src/lembretes.js";
import { anotarFalha, semDadosPessoais, soACaminho } from "../src/problemas.js";
import { preencherFicha } from "./cadastro.js";

let db: Db;
const servidores: Server[] = [];
let semDono = "", comDono = "";
const cookies: Record<string, string> = {};
const ids: Record<string, string> = {};
let sede = "";
const avisos: { para: string; aviso: Aviso }[] = [];
const lembretes = { avisar: async (para: string, aviso: Aviso) => { avisos.push({ para, aviso }); return { enviados: 1, falharam: 0 }; } } as unknown as Lembretes;

async function chamar(base: string, quem: string, metodo: string, rota: string, corpo?: unknown) {
  const r = await fetch(base + rota, { method: metodo, headers: { "Content-Type": "application/json", Cookie: cookies[quem] ?? "" }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  const t = await r.text();
  return { status: r.status, corpo: t ? JSON.parse(t) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
async function abrir(opcoes: object) {
  const s = await new Promise<Server>((ok) => { const x = criarApp(db, { lembretes, ...opcoes }).listen(0, "127.0.0.1", () => ok(x)); });
  servidores.push(s);
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}/api`;
}

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  semDono = await abrir({});
  comDono = await abrir({ donoDoSistema: "Ana@Exemplo.com" });
  const pr = await chamar(semDono, "", "POST", "/conta", { email: "pr@exemplo.com", senha: "12345678", nome: "Presidente" });
  cookies.pr = pr.cookie; ids.pr = pr.corpo.id;
  await preencherFicha(semDono, pr.cookie);
  const ig = (await chamar(semDono, "pr", "GET", "/igreja")).corpo;
  const c = ig.congregacoes.find((x: { sede: boolean }) => x.sede);
  sede = c.id;
  for (const nome of ["ana", "bia"]) {
    const r = await chamar(semDono, "", "POST", "/conta", { email: `${nome}@exemplo.com`, senha: "12345678", convite: c.convite, nome });
    cookies[nome] = r.cookie; ids[nome] = r.corpo.id;
    await preencherFicha(semDono, r.cookie);
    assert.equal((await chamar(semDono, "pr", "PATCH", `/pessoas/${r.corpo.id}`, { situacao: "ativo" })).status, 204);
  }
});
after(async () => { for (const s of servidores) await new Promise((ok) => s.close(ok)); await db.close(); });

test("quem conta um problema avisa só quem cuida do sistema", async () => {
  assert.equal((await chamar(comDono, "bia", "POST", "/problemas", { texto: "a", tela: "/" })).status, 400);
  assert.equal((await chamar(comDono, "bia", "POST", "/problemas", { texto: "O botão não respondeu", tela: `/presenca/${randomUUID()}?nome=Maria` })).status, 201);
  for (let i = 0; i < 50 && !avisos.length; i++) await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(avisos.splice(0).map((a) => a.para), [ids.ana]);

  const lista = (await chamar(comDono, "ana", "GET", "/problemas")).corpo;
  assert.deepEqual([lista.length, lista[0].texto, lista[0].tela, lista[0].nome, lista[0].origem], [1, "O botão não respondeu", "/presenca/[código]", "bia", "pessoa"]);
  // Com um dono, nem o presidente vê. Sem dono, vê só o presidente.
  assert.deepEqual([(await chamar(comDono, "pr", "GET", "/problemas")).status, (await chamar(comDono, "bia", "GET", "/problemas")).status], [404, 404]);
  assert.deepEqual([(await chamar(semDono, "pr", "GET", "/problemas")).status, (await chamar(semDono, "ana", "GET", "/problemas")).status], [200, 404]);
  assert.equal((await chamar(comDono, "ana", "GET", "/conta")).corpo.conta.problemas, true);
  assert.equal((await chamar(comDono, "bia", "GET", "/conta")).corpo.conta.problemas, undefined);
  assert.deepEqual([(await chamar(comDono, "ana", "GET", "/pendencias")).corpo.problemas, (await chamar(comDono, "bia", "GET", "/pendencias")).corpo.problemas], [1, 0]);

  assert.equal((await chamar(comDono, "bia", "PATCH", `/problemas/${lista[0].id}`, { resolvido: true })).status, 404);
  assert.equal((await chamar(comDono, "ana", "PATCH", `/problemas/${lista[0].id}`, { resolvido: true })).status, 204);
  assert.equal((await chamar(comDono, "ana", "GET", "/pendencias")).corpo.problemas, 0);
  assert.equal((await chamar(comDono, "bia", "GET", "/conta/dados")).corpo.problemas_contados.length, 1);
});

test("a mesma falha soma numa linha, reabre se voltar e não guarda dados de ninguém", async () => {
  const falha = { texto: "Falhou com maria@exemplo.com e (11) 98888-7777", tela: "/pessoas?busca=Maria", detalhe: "linha 1" };
  for (let i = 0; i < 3; i++) assert.equal((await chamar(comDono, "bia", "POST", "/problemas/falhas", falha)).status, 204);
  const automatica = async () => (await chamar(comDono, "ana", "GET", "/problemas")).corpo.find((p: { origem: string }) => p.origem === "tela");
  const f = await automatica();
  assert.deepEqual([f.vezes, f.texto, f.tela, f.nome], [3, "Falhou com [e-mail] e ([número]", "/pessoas", null]);
  await chamar(comDono, "ana", "PATCH", `/problemas/${f.id}`, { resolvido: true });
  assert.ok((await automatica()).resolvido_em);
  await chamar(comDono, "bia", "POST", "/problemas/falhas", falha);
  assert.equal((await automatica()).resolvido_em, null);
  assert.equal(semDadosPessoais("Erro 500 na linha 1234"), "Erro 500 na linha 1234");
  assert.equal(soACaminho("GET /api/busca?q=Maria"), "GET /api/busca");
});

test("um erro do servidor fica anotado, e anotar nunca causa outro erro", async () => {
  const quebrado = { ...db, query: (sql: string, p?: unknown[]) => { if (sql.includes("FROM ebd_turmas")) throw new Error("quebrou de propósito"); return db.query(sql, p); } } as Db;
  const s = await new Promise<Server>((ok) => { const x = criarApp(quebrado, { donoDoSistema: "ana@exemplo.com" }).listen(0, "127.0.0.1", () => ok(x)); });
  servidores.push(s);
  const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}/api`;
  const original = console.error;
  console.error = () => {};
  try {
    const r = await chamar(base, "pr", "GET", "/ebd");
    assert.deepEqual([r.status, r.corpo.erro], [500, "Erro interno. Tente novamente."]);
    await new Promise((r2) => setTimeout(r2, 100));
    await anotarFalha({ query: async () => { throw new Error("sem banco"); } } as unknown as Db, { origem: "tela", igreja: null, texto: "x", tela: "", aparelho: "", detalhe: "" });
  } finally { console.error = original; }
  const [p] = await db.query<{ texto: string; tela: string }>("SELECT texto, tela FROM problemas WHERE origem = 'servidor'");
  assert.deepEqual(p, { texto: "quebrou de propósito", tela: "GET /api/ebd" });
});

test("a reunião e a aula criadas no aparelho não se repetem quando o pedido chega duas vezes", async () => {
  const id = randomUUID();
  const reuniao = { id, congregacao_id: sede, departamento_id: null, titulo: "Culto", data: "2026-12-27" };
  for (let i = 0; i < 2; i++) assert.deepEqual((await chamar(semDono, "pr", "POST", "/reunioes", reuniao)).corpo, { id });
  assert.equal((await chamar(semDono, "pr", "GET", "/reunioes")).corpo.reunioes.length, 1);
  assert.equal((await chamar(semDono, "pr", "GET", `/reunioes/pessoas?congregacao=${sede}`)).corpo.length, 3);
  assert.equal((await chamar(semDono, "bia", "GET", `/reunioes/pessoas?congregacao=${sede}`)).status, 403);
  assert.equal((await chamar(semDono, "bia", "POST", "/reunioes", reuniao)).status, 403);

  const turma = (await chamar(semDono, "pr", "POST", "/ebd/turmas", { nome: "Jovens", publico: "", ativa: true, congregacao_id: sede, professores: [] })).corpo.id;
  const [a, b] = [randomUUID(), randomUUID()];
  const aula = (x: string) => chamar(semDono, "pr", "POST", `/ebd/turmas/${turma}/aulas`, { id: x, data: "2026-12-27", licao: "" });
  assert.deepEqual([(await aula(a)).corpo.id, (await aula(a)).corpo.id], [a, a]);
  // Outro professor já tinha aberto a chamada daquele dia: vale a que existe.
  assert.equal((await aula(b)).corpo.id, a);
});

test("igreja cheia: cem avisos não escondem os eventos, e um lugar não some atrás do outro", async () => {
  const [{ igreja_id }] = (await db.query<{ igreja_id: string }>("SELECT igreja_id FROM membros WHERE usuario_id = $1", [ids.pr])) as [{ igreja_id: string }];
  await db.query("INSERT INTO publicacoes (igreja_id, congregacao_id, tipo, titulo) SELECT $1, $2, 'aviso', 'Aviso ' || g FROM generate_series(1, 250) g", [igreja_id, sede]);
  await db.query("INSERT INTO publicacoes (igreja_id, congregacao_id, tipo, titulo, inicio) VALUES ($1, $2, 'evento', 'Congresso', now() + interval '5 days')", [igreja_id, sede]);
  await db.query("INSERT INTO publicacoes (igreja_id, congregacao_id, tipo, titulo, inicio) SELECT $1, $2, 'evento', 'Passado', now() - interval '20 days' FROM generate_series(1, 600)", [igreja_id, sede]);
  const mural = (await chamar(semDono, "pr", "GET", "/mural")).corpo.publicacoes;
  assert.ok(mural.some((p: { titulo: string }) => p.titulo === "Congresso"));
  assert.ok((await chamar(semDono, "pr", "GET", "/eventos")).corpo.sem_inscricao.some((p: { titulo: string }) => p.titulo === "Congresso"));

  const [dep] = await db.query<{ id: string }>("SELECT id FROM departamentos LIMIT 1");
  await db.query("INSERT INTO reunioes (igreja_id, congregacao_id, titulo, data) SELECT $1, $2, 'Culto', date '2026-12-01' - g FROM generate_series(1, 500) g", [igreja_id, sede]);
  await db.query("INSERT INTO reunioes (igreja_id, congregacao_id, departamento_id, titulo, data) VALUES ($1, $2, $3, 'Encontro anual', '2020-01-01')", [igreja_id, sede, dep!.id]);
  const { reunioes } = (await chamar(semDono, "pr", "GET", "/reunioes")).corpo as { reunioes: { titulo: string }[] };
  assert.deepEqual([reunioes.length, reunioes.at(-1)!.titulo], [61, "Encontro anual"]);
  assert.equal((await chamar(semDono, "pr", "GET", `/reunioes/todas?congregacao=${sede}`)).corpo.length, 501);
  assert.equal((await chamar(semDono, "bia", "GET", `/reunioes/todas?congregacao=${sede}`)).status, 403);
});
