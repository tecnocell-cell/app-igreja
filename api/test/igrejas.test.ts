import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { criarIgreja } from "../src/igrejas.js";
import { preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
let admin = "";

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  admin = (await chamar("POST", "/conta", { email: "pastor@exemplo.com", senha: "12345678", igreja: "Igreja Esperança" }, "")).cookie;
  await preencherFicha(base, admin);
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

async function chamar(metodo: string, rota: string, corpo?: unknown, cookie = admin) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const igreja = async (cookie = admin) => (await chamar("GET", "/igreja", undefined, cookie)).corpo;
/** Cria a conta com o código e preenche a ficha, como a pessoa faz no app. */
async function pedir(email: string, convite: string) {
  const r = await chamar("POST", "/conta", { email, senha: "12345678", convite }, "");
  if (r.status === 201) await preencherFicha(base, r.cookie);
  return r;
}
const vinculo = async (cookie: string) => (await chamar("GET", "/conta", undefined, cookie)).corpo.conta.vinculo;

test("a primeira conta cria a igreja, com a sede e os departamentos", async () => {
  const v = await vinculo(admin);
  assert.deepEqual([v.igreja.nome, v.congregacao.nome, v.cargo, v.situacao], ["Igreja Esperança", "Sede", "Pastor presidente", "ativo"]);
  assert.deepEqual(v.funcoes.map((f: { funcao: string }) => f.funcao), ["presidente"]);
  const { congregacoes, departamentos } = await igreja();
  assert.match(congregacoes[0].convite, /^[A-Z2-9]{8}$/);
  assert.deepEqual(departamentos.map((d: { nome: string }) => d.nome).sort(), [
    "Adolescentes", "Círculo de Oração", "Escola Bíblica Dominical", "Infantil", "Jovens", "Missões",
  ]);
});

test("sem código não entra; com código, espera a aprovação sem ver nada", async () => {
  assert.equal((await chamar("POST", "/conta", { email: "x@exemplo.com", senha: "12345678" }, "")).status, 403);
  assert.equal((await pedir("x@exemplo.com", "ERRADO99")).status, 404);
  const { convite } = (await igreja()).congregacoes[0];
  // O código pode ser digitado em minúsculas e com espaços.
  const { status, cookie } = await pedir("joao@exemplo.com", ` ${convite.slice(0, 4).toLowerCase()} ${convite.slice(4)} `);
  assert.equal(status, 201);
  assert.equal((await vinculo(cookie)).situacao, "pendente");
  for (const rota of ["/igreja", "/marcacoes", "/mensagens"]) assert.equal((await chamar("GET", rota, undefined, cookie)).status, 403, rota);
  assert.equal((await chamar("PUT", "/conta/senha", { atual: "12345678", nova: "87654321" }, cookie)).status, 204, "a própria conta ele muda");
});

test("membro usa a Bíblia, mas não as ferramentas de pregação nem a lista de pessoas", async () => {
  const sede = (await igreja()).congregacoes[0];
  const { cookie, corpo } = await pedir("maria@exemplo.com", sede.convite);
  assert.equal((await chamar("PATCH", `/pessoas/${corpo.id}`, { situacao: "ativo" })).status, 204);
  const v = await vinculo(cookie);
  assert.deepEqual([v.cargo, v.funcoes], ["Membro", []]);
  assert.equal((await chamar("PUT", "/marcacoes/JOH/3/16", { cor: "verde" }, cookie)).status, 204);
  assert.equal((await chamar("GET", "/plano-estudo", undefined, cookie)).status, 200);
  for (const [metodo, rota] of [["GET", "/mensagens"], ["POST", "/mensagens"], ["GET", "/agenda"], ["GET", "/revistas"], ["GET", "/projecao"], ["POST", "/explicacoes/JOH/3/16"], ["GET", "/pessoas"]] as const) {
    assert.equal((await chamar(metodo, rota, metodo === "POST" ? { titulo: "x" } : undefined, cookie)).status, 403, `${metodo} ${rota}`);
  }
  const vista = await igreja(cookie);
  assert.equal("convite" in vista.congregacoes[0], false, "o código fica com quem cuida do cadastro");
  assert.equal((await chamar("POST", `/pessoas/${corpo.id}/funcoes`, { funcao: "pregador", congregacao_id: sede.id })).status, 204);
  assert.equal((await chamar("GET", "/mensagens", undefined, cookie)).status, 200);
  assert.equal((await chamar("PATCH", `/pessoas/${corpo.id}`, { cargo: "Diaconisa" })).status, 204);
  assert.equal((await vinculo(cookie)).cargo, "Diaconisa", "o cargo é só informação; não abre nada");
});

test("departamentos: o líder aparece no vínculo, nome repetido é recusado", async () => {
  const { departamentos, congregacoes } = await igreja();
  const sede = congregacoes[0];
  const jovens = departamentos.find((d: { nome: string }) => d.nome === "Jovens");
  assert.equal((await chamar("POST", "/igreja/departamentos", { nome: "Jovens" })).status, 409);
  const louvor = (await chamar("POST", "/igreja/departamentos", { nome: "Louvor" })).corpo;
  const { cookie, corpo } = await pedir("lucas@exemplo.com", sede.convite);
  const mudar = (d: unknown) => chamar("PATCH", `/pessoas/${corpo.id}`, { situacao: "ativo", departamentos: d });
  assert.equal((await mudar([jovens.id, louvor.id])).status, 204);
  assert.equal((await chamar("POST", `/pessoas/${corpo.id}/funcoes`, { funcao: "lider", congregacao_id: sede.id, departamento_id: jovens.id })).status, 204);
  assert.deepEqual((await vinculo(cookie)).departamentos, [
    { id: jovens.id, nome: "Jovens", lider: true },
    { id: louvor.id, nome: "Louvor", lider: false },
  ]);
  assert.equal((await mudar(["00000000-0000-4000-8000-000000000000"])).status, 404);
  assert.equal((await chamar("DELETE", `/departamentos/${louvor.id}`)).status, 204);
  assert.deepEqual((await vinculo(cookie)).departamentos.map((d: { nome: string }) => d.nome), ["Jovens"]);
});

test("recusar apaga o pedido; suspender corta o acesso na hora", async () => {
  const { convite } = (await igreja()).congregacoes[0];
  const pedido = await pedir("estranho@exemplo.com", convite);
  assert.equal((await chamar("DELETE", `/pessoas/${pedido.corpo.id}`)).status, 204);
  assert.equal((await chamar("GET", "/conta", undefined, pedido.cookie)).corpo.conta, null);

  const pessoa = await pedir("paulo@exemplo.com", convite);
  await chamar("PATCH", `/pessoas/${pessoa.corpo.id}`, { situacao: "ativo" });
  assert.equal((await chamar("DELETE", `/pessoas/${pessoa.corpo.id}`)).status, 409, "quem já é ativo não é apagado");
  assert.equal((await chamar("PATCH", `/pessoas/${pessoa.corpo.id}`, { situacao: "bloqueado" })).status, 204);
  const { status, corpo } = await chamar("GET", "/mural", undefined, pessoa.cookie);
  assert.equal(status, 403);
  assert.match(corpo.erro, /suspenso/);
});

test("outra igreja no mesmo servidor fica separada; o código da administração vale uma vez", async () => {
  await db.tx((tx) => criarIgreja(tx, "Igreja Vizinha", "VIZINHA2"));
  const outro = await pedir("pr.vizinha@exemplo.com", "vizinha2");
  assert.equal(outro.status, 201);
  const v = await vinculo(outro.cookie);
  assert.deepEqual([v.igreja.nome, v.funcoes.map((f: { funcao: string }) => f.funcao), v.situacao], ["Igreja Vizinha", ["presidente"], "ativo"]);
  assert.equal((await pedir("segundo@exemplo.com", "VIZINHA2")).status, 404);
  const emails = (await chamar("GET", "/pessoas", undefined, outro.cookie)).corpo.map((p: { email: string }) => p.email);
  assert.deepEqual(emails, ["pr.vizinha@exemplo.com"]);
  const daPrimeira = (await chamar("GET", "/pessoas")).corpo[0].id;
  assert.equal((await chamar("PATCH", `/pessoas/${daPrimeira}`, { situacao: "bloqueado" }, outro.cookie)).status, 404);
  const deptoDaPrimeira = (await igreja()).departamentos[0].id;
  assert.equal((await chamar("DELETE", `/departamentos/${deptoDaPrimeira}`, undefined, outro.cookie)).status, 404);
});

test("quem já usava o app vira a igreja: a conta mais antiga administra, as outras pregam", async () => {
  const antigo = await abrirPglite();
  try {
    // Aplica as migrações até antes das igrejas, como num servidor que já estava em uso.
    const pasta = new URL("../migrations/", import.meta.url);
    await antigo.exec("CREATE TABLE _migracoes (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())");
    for (const nome of (await readdir(pasta)).filter((n) => n.endsWith(".sql") && n < "010").sort()) {
      await antigo.exec(await readFile(new URL(nome, pasta), "utf8"));
      await antigo.query("INSERT INTO _migracoes (nome) VALUES ($1)", [nome]);
    }
    await antigo.exec(`INSERT INTO usuarios (email, senha_hash, criado_em) VALUES
      ('segundo@exemplo.com', 'x', now()), ('primeiro@exemplo.com', 'x', now() - interval '1 day')`);
    await migrar(antigo);
    const acessos = await antigo.query<{ email: string; cargo: string; situacao: string; funcoes: string }>(
      `SELECT u.email, m.cargo, m.situacao, (SELECT string_agg(f.funcao, ',') FROM funcoes f WHERE f.usuario_id = m.usuario_id) AS funcoes
         FROM membros m JOIN usuarios u ON u.id = m.usuario_id ORDER BY u.email`,
    );
    assert.deepEqual(acessos, [
      { email: "primeiro@exemplo.com", cargo: "Pastor presidente", situacao: "ativo", funcoes: "presidente" },
      { email: "segundo@exemplo.com", cargo: "Membro", situacao: "ativo", funcoes: "pregador" },
    ]);
    assert.equal((await antigo.query("SELECT 1 FROM departamentos")).length, 6);
  } finally {
    await antigo.close();
  }
});
