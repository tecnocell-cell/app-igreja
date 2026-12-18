import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { notificacaoDe } from "../src/mural.js";
import { preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
let admin = "";
type Quem = "pastorvila" | "lider" | "jovem" | "adulto" | "jovemvila";
const p = {} as Record<Quem, string>;
let sede: { id: string; convite: string };
let vila: { id: string; convite: string };
let jovens: string;
let missoes: string;

async function chamar(metodo: string, rota: string, corpo?: unknown, cookie = admin) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

/** Entra com o convite e a administração ajusta o acesso. */
async function pessoa(nome: Quem, convite: string, mudanca: object, funcoes: object[] = []) {
  const r = await chamar("POST", "/conta", { email: `${nome}@exemplo.com`, senha: "12345678", convite, nome }, "");
  assert.equal(r.status, 201);
  await preencherFicha(base, r.cookie);
  assert.equal((await chamar("PATCH", `/pessoas/${r.corpo.id}`, { situacao: "ativo", ...mudanca })).status, 204);
  for (const f of funcoes) assert.equal((await chamar("POST", `/pessoas/${r.corpo.id}/funcoes`, f)).status, 204);
  p[nome] = r.cookie;
}

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  admin = (await chamar("POST", "/conta", { email: "adm@exemplo.com", senha: "12345678", nome: "Pr. Presidente" }, "")).cookie;
  await preencherFicha(base, admin);
  const novaId = (await chamar("POST", "/igreja/congregacoes", { nome: "Vila" })).corpo.id;
  const ig = (await chamar("GET", "/igreja")).corpo;
  sede = ig.congregacoes.find((c: { sede: boolean }) => c.sede);
  vila = ig.congregacoes.find((c: { id: string }) => c.id === novaId);
  jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
  missoes = ig.departamentos.find((d: { nome: string }) => d.nome === "Missões").id;
  await pessoa("pastorvila", sede.convite, { cargo: "Pastor", congregacao_id: vila.id }, [{ funcao: "dirigente", congregacao_id: vila.id }]);
  await pessoa("lider", sede.convite, { departamentos: [jovens] }, [{ funcao: "lider", congregacao_id: sede.id, departamento_id: jovens }]);
  await pessoa("jovem", sede.convite, { departamentos: [jovens] });
  await pessoa("adulto", sede.convite, {});
  await pessoa("jovemvila", sede.convite, { congregacao_id: vila.id, departamentos: [jovens] });
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

const aviso = (titulo: string, congregacao_id: string | null, departamento_id: string | null) =>
  ({ tipo: "aviso", titulo, texto: "Texto", congregacao_id, departamento_id });
const titulos = async (cookie: string, filtro = "") =>
  (await chamar("GET", `/mural${filtro}`, undefined, cookie)).corpo.publicacoes.map((x: { titulo: string }) => x.titulo).sort();

test("cada aviso chega só a quem é dele", async () => {
  assert.equal((await chamar("POST", "/mural", aviso("Geral", null, null))).status, 201);
  assert.equal((await chamar("POST", "/mural", aviso("Da Vila", vila.id, null), p.pastorvila)).status, 201);
  assert.equal((await chamar("POST", "/mural", aviso("Dos jovens da sede", sede.id, jovens), p.lider)).status, 201);
  assert.equal((await chamar("POST", "/mural", aviso("Jovens de todas", null, jovens))).status, 201);

  assert.deepEqual(await titulos(p.jovem), ["Dos jovens da sede", "Geral", "Jovens de todas"]);
  assert.deepEqual(await titulos(p.adulto), ["Geral"]);
  assert.deepEqual(await titulos(p.jovemvila), ["Da Vila", "Geral", "Jovens de todas"]);
  assert.deepEqual(await titulos(p.pastorvila), ["Da Vila", "Geral", "Jovens de todas"]);
  assert.deepEqual(await titulos(admin), ["Da Vila", "Dos jovens da sede", "Geral", "Jovens de todas"]);
  assert.deepEqual(await titulos(p.jovem, `?departamento=${jovens}`), ["Dos jovens da sede", "Jovens de todas"]);

  const visto = (await chamar("GET", "/mural", undefined, p.jovem)).corpo.publicacoes.find((x: { titulo: string }) => x.titulo === "Geral");
  assert.deepEqual([visto.onde, visto.autor, visto.pode_apagar], ["Toda a igreja", "Pr. Presidente", false]);
  assert.equal(JSON.stringify(visto).includes("adm@exemplo.com"), false, "o e-mail de quem publica não aparece");
});

test("cada um publica só onde pode", async () => {
  const negado = async (corpo: object, cookie: string) => assert.equal((await chamar("POST", "/mural", corpo, cookie)).status, 403);
  await negado(aviso("x", null, null), p.pastorvila);
  await negado(aviso("x", sede.id, null), p.pastorvila);
  await negado(aviso("x", sede.id, null), p.lider);
  await negado(aviso("x", sede.id, missoes), p.lider);
  await negado(aviso("x", vila.id, jovens), p.lider);
  await negado(aviso("x", sede.id, jovens), p.jovem);
  assert.deepEqual((await chamar("GET", "/mural", undefined, p.jovem)).corpo.escopos, []);
  assert.deepEqual((await chamar("GET", "/mural", undefined, p.lider)).corpo.escopos, [{ congregacao_id: sede.id, departamento_id: jovens, nome: "Jovens · Sede" }]);
  assert.equal((await chamar("GET", "/mural", undefined, p.pastorvila)).corpo.escopos[0].nome, "Vila");
  assert.equal((await chamar("POST", "/mural", { tipo: "evento", titulo: "Sem data", congregacao_id: null, departamento_id: null })).status, 400);
});

test("apaga quem publicou ou a liderança daquele lugar", async () => {
  const lista = (await chamar("GET", "/mural", undefined, admin)).corpo.publicacoes;
  const id = (t: string) => lista.find((x: { titulo: string }) => x.titulo === t).id;
  assert.equal((await chamar("DELETE", `/mural/${id("Geral")}`, undefined, p.jovem)).status, 403);
  assert.equal((await chamar("DELETE", `/mural/${id("Da Vila")}`, undefined, p.jovem)).status, 404, "nem vê");
  assert.equal((await chamar("DELETE", `/mural/${id("Dos jovens da sede")}`, undefined, p.lider)).status, 204);
  assert.equal((await chamar("DELETE", `/mural/${id("Da Vila")}`)).status, 204);
});

test("eventos: os passados somem, os próximos vêm em ordem de data", async () => {
  const dia = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
  for (const [titulo, inicio] of [["Passado", dia(-2)], ["Depois", dia(10)], ["Antes", dia(3)]]) {
    const r = await chamar("POST", "/mural", { tipo: "evento", titulo, inicio, local: "Templo", congregacao_id: sede.id, departamento_id: null });
    assert.equal(r.status, 201);
  }
  const eventos = (await chamar("GET", "/mural", undefined, p.adulto)).corpo.publicacoes.filter((x: { tipo: string }) => x.tipo === "evento");
  assert.deepEqual(eventos.map((e: { titulo: string }) => e.titulo), ["Antes", "Depois"]);
  assert.equal(eventos[0].local, "Templo");
});

test("página do departamento: a lista de pessoas é só da liderança", async () => {
  const doJovem = (await chamar("GET", `/departamentos/${jovens}`, undefined, p.jovem)).corpo;
  assert.deepEqual([doJovem.nome, doJovem.lider, doJovem.pessoas], ["Jovens", false, null]);
  const doLider = (await chamar("GET", `/departamentos/${jovens}`, undefined, p.lider)).corpo;
  assert.deepEqual(doLider.pessoas.map((x: { nome: string }) => x.nome), ["lider", "jovem"], "só a congregação dele");
  assert.equal((await chamar("GET", `/departamentos/${jovens}`)).corpo.pessoas.length, 3);
  assert.equal((await chamar("GET", `/departamentos/${jovens}`, undefined, p.adulto)).status, 404);
});

test("o nome aparece na lista de pessoas e pode ser trocado", async () => {
  assert.equal((await chamar("PUT", "/conta/nome", { nome: "  Adulto da Silva " }, p.adulto)).status, 204);
  assert.equal((await chamar("GET", "/conta", undefined, p.adulto)).corpo.conta.nome, "Adulto da Silva");
  assert.equal((await chamar("PUT", "/conta/nome", { nome: " " }, p.adulto)).status, 400);
  const nomes = (await chamar("GET", "/pessoas")).corpo.map((x: { nome: string }) => x.nome);
  assert.ok(nomes.includes("Adulto da Silva"));
});

test("a notificação vai para quem é do lugar, menos quem publicou", async () => {
  const emails = new Map<string, string>(
    (await chamar("GET", "/pessoas")).corpo.map((x: { id: string; email: string }) => [x.id, x.email.split("@")[0]]),
  );
  const quem = async (corpo: object, cookie = admin) => {
    const { corpo: nova } = await chamar("POST", "/mural", corpo, cookie);
    const n = (await notificacaoDe(db, nova.id))!;
    return { para: n.para.map((id) => emails.get(id)).sort(), aviso: n.aviso };
  };
  const geral = await quem(aviso("Para todos", null, null));
  assert.deepEqual(geral.para, ["adulto", "jovem", "jovemvila", "lider", "pastorvila"]);
  assert.deepEqual(geral.aviso, { titulo: "Para todos", corpo: "Texto", url: "/igreja" });
  const jov = await quem({ ...aviso("Ensaio", sede.id, jovens), tipo: "evento", inicio: "2030-03-02T22:30:00Z", local: "Salão",
    fuso: "America/Sao_Paulo" }, p.lider);
  assert.deepEqual(jov.para, ["jovem"]);
  assert.equal(jov.aviso.titulo, "Jovens: Ensaio");
  assert.match(jov.aviso.corpo, /19:30 · Salão$/);
  assert.equal(jov.aviso.url, `/departamentos/${jovens}`);
  assert.deepEqual((await quem(aviso("Só a Vila", vila.id, null), p.pastorvila)).para, ["jovemvila"]);
  assert.equal((await chamar("POST", "/mural", { ...aviso("x", null, null), fuso: "Lua/Base" })).status, 400);
});
