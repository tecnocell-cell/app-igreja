// Testes de isolamento: cada função tenta ver e mudar o que não é dela.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { criarIgreja } from "../src/igrejas.js";
import { FICHA as FICHA_BASE, preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;

type Quem =
  | "presidente" | "secGeral" | "tesGeral" | "dirSede" | "dirVila" | "secVila" | "liderVila" | "tesVila"
  | "membroVila" | "membroSede" | "membroMonte" | "pendVila" | "pendSede";
const c = {} as Record<Quem, string>;
const id = {} as Record<Quem, string>;
let sede = "";
let vila = "";
let monte = "";
let jovens = "";
let missoes = "";
const convite: Record<string, string> = {};

async function chamar(metodo: string, rota: string, corpo: unknown, quem: Quem | string) {
  const cookie = quem in c ? c[quem as Quem] : quem;
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const ver = (rota: string, quem: Quem) => chamar("GET", rota, undefined, quem);
const status = async (metodo: string, rota: string, corpo: unknown, quem: Quem) => (await chamar(metodo, rota, corpo, quem)).status;

/** Entra pelo convite da congregação; o pastor presidente aprova e dá as funções. */
async function pessoa(quem: Quem, congregacao: string, cargo: string, funcoes: object[] = [], aprovar = true) {
  const r = await chamar("POST", "/conta", { email: `${quem.toLowerCase()}@exemplo.com`, senha: "12345678", convite: convite[congregacao], nome: quem }, "");
  assert.equal(r.status, 201, quem);
  c[quem] = r.cookie;
  id[quem] = r.corpo.id;
  await preencherFicha(base, r.cookie, { ...FICHA_BASE, nome_completo: `${quem} da Silva` });
  if (!aprovar) return;
  assert.equal(await status("PATCH", `/pessoas/${id[quem]}`, { situacao: "ativo", cargo }, "presidente"), 204, quem);
  for (const f of funcoes) assert.equal(await status("POST", `/pessoas/${id[quem]}/funcoes`, f, "presidente"), 204, `${quem} ${JSON.stringify(f)}`);
}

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
  vila = (await chamar("POST", "/igreja/congregacoes", { nome: "Vila" }, "presidente")).corpo.id;
  monte = (await chamar("POST", "/igreja/congregacoes", { nome: "Monte" }, "presidente")).corpo.id;
  const ig = (await ver("/igreja", "presidente")).corpo;
  for (const x of ig.congregacoes) convite[x.id] = x.convite;
  sede = ig.congregacoes.find((x: { sede: boolean }) => x.sede).id;
  jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
  missoes = ig.departamentos.find((d: { nome: string }) => d.nome === "Missões").id;

  await pessoa("secGeral", sede, "Presbítero", [{ funcao: "secretaria_geral" }]);
  await pessoa("tesGeral", sede, "Diácono", [{ funcao: "tesouraria_geral" }]);
  await pessoa("dirSede", sede, "Pastor", [{ funcao: "dirigente", congregacao_id: sede }]);
  await pessoa("dirVila", vila, "Pastor", [{ funcao: "dirigente", congregacao_id: vila }]);
  await pessoa("secVila", vila, "Cooperador(a)", [{ funcao: "secretario", congregacao_id: vila }]);
  await pessoa("liderVila", vila, "Membro", [{ funcao: "lider", congregacao_id: vila, departamento_id: jovens }]);
  await pessoa("tesVila", vila, "Membro", [{ funcao: "tesoureiro", congregacao_id: vila, departamento_id: jovens }]);
  await pessoa("membroVila", vila, "Membro");
  await pessoa("membroSede", sede, "Membro");
  await pessoa("membroMonte", monte, "Congregado");
  await pessoa("pendVila", vila, "", [], false);
  await pessoa("pendSede", sede, "", [], false);
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

const nomesDaLista = async (quem: Quem) => {
  const r = await ver("/pessoas", quem);
  return r.status === 200 ? r.corpo.map((p: { nome: string }) => p.nome).sort() : r.status;
};

test("lista de pessoas: cada um vê só o cadastro que cuida", async () => {
  const todos = Object.keys(id).sort();
  assert.deepEqual(await nomesDaLista("presidente"), todos);
  assert.deepEqual(await nomesDaLista("secGeral"), todos);
  const daVila = ["dirVila", "liderVila", "membroVila", "pendVila", "secVila", "tesVila"];
  assert.deepEqual(await nomesDaLista("dirVila"), daVila);
  assert.deepEqual(await nomesDaLista("secVila"), daVila);
  assert.deepEqual(await nomesDaLista("dirSede"), ["dirSede", "membroSede", "pendSede", "presidente", "secGeral", "tesGeral"]);
  for (const quem of ["tesGeral", "liderVila", "tesVila", "membroVila", "membroMonte"] as const) {
    assert.equal(await nomesDaLista(quem), 403, quem);
  }
  assert.equal((await ver("/pessoas", "pendVila")).status, 403, "quem espera aprovação não vê nada");
});

test("convites: só quem cuida do cadastro da congregação vê e troca o código", async () => {
  const codigos = async (quem: Quem) =>
    (await ver("/igreja", quem)).corpo.congregacoes.filter((x: { convite?: string }) => x.convite).map((x: { id: string }) => x.id).sort();
  assert.deepEqual(await codigos("secGeral"), [sede, vila, monte].sort());
  assert.deepEqual(await codigos("dirVila"), [vila]);
  assert.deepEqual(await codigos("secVila"), [vila]);
  assert.deepEqual(await codigos("dirSede"), [sede]);
  for (const quem of ["tesGeral", "liderVila", "membroVila"] as const) assert.deepEqual(await codigos(quem), [], quem);
  assert.equal(await status("POST", `/congregacoes/${sede}/convite`, undefined, "dirVila"), 404);
  assert.equal(await status("POST", `/congregacoes/${vila}/convite`, undefined, "liderVila"), 404);
  const novo = (await chamar("POST", `/congregacoes/${vila}/convite`, undefined, "secVila")).corpo.convite;
  assert.match(novo, /^[A-Z2-9]{8}$/);
  convite[vila] = novo;
});

test("aprovar e recusar: o dirigente da congregação, nunca o de outra", async () => {
  assert.equal(await status("PATCH", `/pessoas/${id.pendSede}`, { situacao: "ativo" }, "dirVila"), 404, "a pessoa nem existe para ele");
  assert.equal(await status("DELETE", `/pessoas/${id.pendSede}`, undefined, "dirVila"), 404);
  assert.equal(await status("PATCH", `/pessoas/${id.pendVila}`, { situacao: "ativo" }, "secVila"), 403, "o secretário cadastra, mas não aprova");
  assert.equal(await status("PATCH", `/pessoas/${id.pendVila}`, { situacao: "ativo" }, "liderVila"), 404);
  assert.equal(await status("PATCH", `/pessoas/${id.pendVila}`, { situacao: "ativo" }, "dirVila"), 204);
  assert.equal(await status("PATCH", `/pessoas/${id.pendSede}`, { situacao: "ativo" }, "dirSede"), 204);
  assert.equal(await status("PATCH", `/pessoas/${id.membroMonte}`, { situacao: "bloqueado" }, "dirSede"), 404, "o templo sede não manda nas congregações");
});

test("cadastro: cargos e departamentos dentro do alcance; quem dirige só o presidente muda", async () => {
  assert.equal(await status("PATCH", `/pessoas/${id.membroVila}`, { cargo: "Diácono", departamentos: [jovens] }, "secVila"), 204);
  assert.equal(await status("PATCH", `/pessoas/${id.membroSede}`, { cargo: "Diácono" }, "secVila"), 404);
  assert.equal(await status("PATCH", `/pessoas/${id.dirVila}`, { cargo: "Membro" }, "secVila"), 403);
  assert.equal(await status("PATCH", `/pessoas/${id.dirVila}`, { situacao: "bloqueado" }, "secGeral"), 403, "a secretaria geral não suspende dirigentes");
  assert.equal(await status("PATCH", `/pessoas/${id.secGeral}`, { cargo: "Membro" }, "dirSede"), 403);
  assert.equal(await status("PATCH", `/pessoas/${id.membroVila}`, { cargo: "Pastor presidente" }, "dirVila"), 403);
  assert.equal(await status("PATCH", `/pessoas/${id.dirVila}`, { cargo: "Evangelista" }, "dirVila"), 403, "ninguém muda o próprio cadastro");
  assert.equal(await status("PATCH", `/pessoas/${id.membroVila}`, { departamentos: [missoes] }, "membroVila"), 204, "os próprios departamentos, sim");
});

test("funções: cada um nomeia só o que lhe cabe, só no seu lugar", async () => {
  const nomear = (alvo: Quem, f: object, quem: Quem) => status("POST", `/pessoas/${id[alvo]}/funcoes`, f, quem);
  assert.equal(await nomear("membroVila", { funcao: "pregador", congregacao_id: vila }, "dirVila"), 204);
  assert.equal(await nomear("membroVila", { funcao: "dirigente", congregacao_id: vila }, "dirVila"), 403);
  assert.equal(await nomear("membroVila", { funcao: "secretaria_geral" }, "dirVila"), 403);
  assert.equal(await nomear("membroVila", { funcao: "presidente" }, "presidente"), 400, "a presidência só passa por transferência");
  assert.equal(await nomear("membroSede", { funcao: "lider", congregacao_id: sede, departamento_id: jovens }, "dirVila"), 404);
  assert.equal(await nomear("membroVila", { funcao: "lider", congregacao_id: sede, departamento_id: jovens }, "dirVila"), 403);
  assert.equal(await nomear("membroVila", { funcao: "lider", congregacao_id: sede, departamento_id: jovens }, "presidente"), 409, "a pessoa é de outra congregação");
  assert.equal(await nomear("membroVila", { funcao: "lider", congregacao_id: vila }, "dirVila"), 400, "falta o departamento");
  assert.equal(await nomear("dirVila", { funcao: "pregador", congregacao_id: vila }, "dirVila"), 403, "ninguém se nomeia");
  assert.equal(await nomear("membroVila", { funcao: "secretario", congregacao_id: vila }, "secVila"), 403, "o secretário não nomeia");
  assert.equal(await nomear("membroVila", { funcao: "lider", congregacao_id: vila, departamento_id: missoes }, "liderVila"), 404);
  assert.equal(await nomear("membroSede", { funcao: "dirigente", congregacao_id: sede }, "secGeral"), 403);
  assert.equal(await nomear("membroVila", { funcao: "dirigente", congregacao_id: vila }, "presidente"), 409, "um dirigente por congregação");
  assert.equal(await nomear("membroVila", { funcao: "tesoureiro", congregacao_id: vila, departamento_id: jovens }, "dirVila"), 409, "um tesoureiro por caixa");
  assert.equal(await nomear("pendSede", { funcao: "pregador", congregacao_id: sede }, "dirSede"), 204);

  const v = (await ver("/conta", "membroVila")).corpo.conta.vinculo;
  assert.deepEqual(v.funcoes.map((f: { funcao: string }) => f.funcao), ["pregador"]);
  assert.equal((await ver("/mensagens", "membroVila")).status, 200, "a função abre as ferramentas de preparo");
});

test("tirar funções: o dirigente tira as da congregação dele; a presidência não se tira", async () => {
  const funcoesDe = async (alvo: Quem) =>
    (await ver("/pessoas", "presidente")).corpo.find((p: { id: string }) => p.id === id[alvo]).funcoes as { id: string; funcao: string }[];
  const [pregador] = await funcoesDe("membroVila");
  assert.equal(await status("DELETE", `/funcoes/${pregador!.id}`, undefined, "secVila"), 403);
  assert.equal(await status("DELETE", `/funcoes/${pregador!.id}`, undefined, "dirSede"), 404);
  assert.equal(await status("DELETE", `/funcoes/${pregador!.id}`, undefined, "dirVila"), 204);
  assert.equal((await ver("/mensagens", "membroVila")).status, 403, "sem a função, sem as ferramentas");
  const [dirige] = await funcoesDe("dirVila");
  assert.equal(await status("DELETE", `/funcoes/${dirige!.id}`, undefined, "dirVila"), 403);
  assert.equal(await status("DELETE", `/funcoes/${dirige!.id}`, undefined, "secGeral"), 403);
  const [presidencia] = await funcoesDe("presidente");
  assert.equal(await status("DELETE", `/funcoes/${presidencia!.id}`, undefined, "presidente"), 403);
});

test("administração da igreja: só o pastor presidente", async () => {
  for (const quem of ["secGeral", "tesGeral", "dirSede", "dirVila"] as const) {
    assert.equal(await status("PATCH", "/igreja", { nome: "Outra" }, quem), 403, quem);
    assert.equal(await status("POST", "/igreja/congregacoes", { nome: "Nova" }, quem), 403, quem);
    assert.equal(await status("DELETE", `/departamentos/${missoes}`, undefined, quem), 403, quem);
    assert.equal(await status("PUT", "/igreja/site", {}, quem), 403, quem);
    assert.equal(await status("GET", "/igreja/auditoria", undefined, quem), 403, quem);
    assert.equal(await status("POST", "/igreja/presidencia", { usuario_id: id[quem] }, quem), 403, quem);
  }
  const historico = (await ver("/igreja/auditoria", "presidente")).corpo as { acao: string; autor: string; alvo: string }[];
  assert.ok(historico.some((h) => h.acao === "nomeacao" && h.autor === "dirVila" && h.alvo === "membroVila"));
  assert.ok(historico.some((h) => h.acao === "retirada" && h.autor === "dirVila"));
  assert.ok(historico.some((h) => h.acao === "situacao" && h.autor === "dirSede" && h.alvo === "pendSede"));
});

test("mural: cada congregação vê o que é dela; o templo sede não vê as outras", async () => {
  const aviso = (titulo: string, congregacao_id: string | null, departamento_id: string | null = null) =>
    ({ tipo: "aviso", titulo, texto: "x", congregacao_id, departamento_id });
  assert.equal(await status("POST", "/mural", aviso("Geral", null), "presidente"), 201);
  assert.equal(await status("POST", "/mural", aviso("Da sede", sede), "dirSede"), 201);
  assert.equal(await status("POST", "/mural", aviso("Da vila", vila), "dirVila"), 201);
  assert.equal(await status("POST", "/mural", aviso("Jovens da vila", vila, jovens), "liderVila"), 201);
  assert.equal(await status("POST", "/mural", aviso("x", vila), "dirSede"), 403);
  assert.equal(await status("POST", "/mural", aviso("x", sede), "secGeral"), 403);
  assert.equal(await status("POST", "/mural", aviso("x", vila), "secVila"), 403);
  assert.equal(await status("POST", "/mural", aviso("x", vila, missoes), "liderVila"), 403);
  const titulos = async (quem: Quem) => (await ver("/mural", quem)).corpo.publicacoes.map((p: { titulo: string }) => p.titulo).sort();
  assert.deepEqual(await titulos("presidente"), ["Da sede", "Da vila", "Geral", "Jovens da vila"]);
  assert.deepEqual(await titulos("dirSede"), ["Da sede", "Geral"]);
  assert.deepEqual(await titulos("dirVila"), ["Da vila", "Geral", "Jovens da vila"]);
  assert.deepEqual(await titulos("secGeral"), ["Da sede", "Geral"], "a secretaria geral vê o cadastro, não os avisos das congregações");
  assert.deepEqual(await titulos("membroMonte"), ["Geral"]);
  assert.deepEqual(await titulos("tesVila"), ["Da vila", "Geral"], "sem participar do departamento, não vê os avisos dele");
  const dep = (await ver(`/departamentos/${jovens}`, "liderVila")).corpo;
  assert.ok(dep.pessoas.every((p: { congregacao: string }) => p.congregacao === "Vila"));
  assert.equal(JSON.stringify(dep).includes("@exemplo.com"), false, "o líder não vê e-mails");
  assert.equal((await ver(`/departamentos/${jovens}`, "membroSede")).status, 404);
});

test("transferir: só o cadastro geral; as funções da congregação antiga caem", async () => {
  assert.equal(await status("PATCH", `/pessoas/${id.liderVila}`, { congregacao_id: monte }, "dirVila"), 403);
  assert.equal(await status("PATCH", `/pessoas/${id.liderVila}`, { congregacao_id: monte }, "secGeral"), 204);
  const v = (await ver("/conta", "liderVila")).corpo.conta.vinculo;
  assert.deepEqual([v.congregacao.nome, v.funcoes], ["Monte", []]);
  assert.deepEqual(await nomesDaLista("dirVila"), ["dirVila", "membroVila", "pendVila", "secVila", "tesVila"]);
  const historico = (await ver("/igreja/auditoria", "presidente")).corpo as { acao: string; detalhes: { funcoes_retiradas?: string[] } }[];
  assert.deepEqual(historico.find((h) => h.acao === "transferencia")?.detalhes.funcoes_retiradas, ["lider"]);
});

test("outra igreja no mesmo servidor não alcança nada desta", async () => {
  await db.tx((tx) => criarIgreja(tx, "Igreja Vizinha", "VIZINHA3"));
  const outro = (await chamar("POST", "/conta", { email: "pr.vizinha3@exemplo.com", senha: "12345678", convite: "VIZINHA3" }, "")).cookie;
  await preencherFicha(base, outro);
  const funcaoDaqui = (await ver("/pessoas", "presidente")).corpo.find((p: { id: string }) => p.id === id.dirVila).funcoes[0].id;
  assert.equal((await chamar("DELETE", `/funcoes/${funcaoDaqui}`, undefined, outro)).status, 404);
  assert.equal((await chamar("POST", `/pessoas/${id.membroVila}/funcoes`, { funcao: "pregador", congregacao_id: vila }, outro)).status, 404);
  assert.equal((await chamar("POST", "/igreja/presidencia", { usuario_id: id.membroVila }, outro)).status, 404);
  assert.equal((await chamar("POST", `/congregacoes/${vila}/convite`, undefined, outro)).status, 404);
});

test("passar a presidência: o antigo perde a administração na hora", async () => {
  assert.equal(await status("POST", "/igreja/presidencia", { usuario_id: id.pendVila }, "presidente"), 204);
  assert.equal(await status("PATCH", "/igreja", { nome: "Outra" }, "presidente"), 403);
  assert.equal(await status("PATCH", "/igreja", { nome: "Igreja Central" }, "pendVila"), 204);
  const antigo = (await ver("/conta", "presidente")).corpo.conta.vinculo;
  assert.deepEqual([antigo.cargo, antigo.funcoes], ["Pastor", []]);
});

test("a migração leva os níveis antigos para as funções", async () => {
  const antigo = await abrirPglite();
  try {
    const pasta = new URL("../migrations/", import.meta.url);
    await antigo.exec("CREATE TABLE _migracoes (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())");
    for (const nome of (await readdir(pasta)).filter((n) => n.endsWith(".sql") && n < "014").sort()) {
      await antigo.exec(await readFile(new URL(nome, pasta), "utf8"));
      await antigo.query("INSERT INTO _migracoes (nome) VALUES ($1)", [nome]);
    }
    const [ig] = await antigo.query<{ id: string }>("INSERT INTO igrejas (nome) VALUES ('Antiga') RETURNING id");
    const [s] = await antigo.query<{ id: string }>("INSERT INTO congregacoes (igreja_id, nome, sede, convite) VALUES ($1, 'Sede', true, 'AAAA2222') RETURNING id", [ig!.id]);
    const [dep] = await antigo.query<{ id: string }>("INSERT INTO departamentos (igreja_id, nome) VALUES ($1, 'Jovens') RETURNING id", [ig!.id]);
    const gente = [["adm1", "admin", 1], ["adm2", "admin", 2], ["pr1", "pastor", 3], ["pr2", "pastor", 4], ["pre", "pregador", 5], ["lid", "membro", 6]] as const;
    for (const [email, papel, dia] of gente) {
      const [u] = await antigo.query<{ id: string }>("INSERT INTO usuarios (email, senha_hash) VALUES ($1, 'x') RETURNING id", [`${email}@x.com`]);
      await antigo.query(
        `INSERT INTO membros (usuario_id, igreja_id, congregacao_id, papel, situacao, entrou_em)
         VALUES ($1, $2, $3, $4, 'ativo', now() - make_interval(days => 10 - $5::int))`,
        [u!.id, ig!.id, s!.id, papel, dia],
      );
      if (email === "lid") await antigo.query("INSERT INTO membros_departamentos (usuario_id, departamento_id, lider) VALUES ($1, $2, true)", [u!.id, dep!.id]);
    }
    await migrar(antigo);
    const linhas = await antigo.query<{ email: string; cargo: string; funcoes: string | null }>(
      `SELECT u.email, m.cargo, (SELECT string_agg(f.funcao, ',' ORDER BY f.funcao) FROM funcoes f WHERE f.usuario_id = m.usuario_id) AS funcoes
         FROM membros m JOIN usuarios u ON u.id = m.usuario_id ORDER BY u.email`,
    );
    assert.deepEqual(linhas, [
      { email: "adm1@x.com", cargo: "Pastor presidente", funcoes: "presidente" },
      { email: "adm2@x.com", cargo: "Membro", funcoes: "secretaria_geral" },
      { email: "lid@x.com", cargo: "Membro", funcoes: "lider" },
      { email: "pr1@x.com", cargo: "Pastor", funcoes: "dirigente" },
      { email: "pr2@x.com", cargo: "Pastor", funcoes: "secretario" },
      { email: "pre@x.com", cargo: "Membro", funcoes: "pregador" },
    ]);
  } finally {
    await antigo.close();
  }
});
