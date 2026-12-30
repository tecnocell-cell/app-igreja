import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { preencherFicha } from "./cadastro.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";

let db: Db;
let servidor: Server;
let base: string;
let admin = "";
let membro = "";

async function chamar(metodo: string, rota: string, corpo?: unknown, cookie = admin) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const tipo = r.headers.get("content-type") ?? "";
  const corpoLido = tipo.startsWith("application/json") ? await r.json() : Buffer.from(await r.arrayBuffer());
  return { status: r.status, corpo: corpoLido, tipo, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  assert.equal((await chamar("GET", "/site", undefined, "")).status, 404);
  admin = (await chamar("POST", "/conta", { email: "adm@exemplo.com", senha: "12345678", igreja: "Igreja da Paz", nome: "Pr. Paulo" }, "")).cookie;
  await preencherFicha(base, admin);
  const convite = (await chamar("GET", "/igreja")).corpo.congregacoes[0].convite;
  const m = await chamar("POST", "/conta", { email: "m@exemplo.com", senha: "12345678", convite, nome: "Maria" }, "");
  await preencherFicha(base, m.cookie);
  await chamar("PATCH", `/pessoas/${m.corpo.id}`, { situacao: "ativo" });
  membro = m.cookie;
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

test("o visitante vê o site sem entrar; só a administração muda", async () => {
  const vazio = (await chamar("GET", "/site", undefined, "")).corpo;
  assert.equal(vazio.nome, "Igreja da Paz");
  assert.deepEqual([vazio.horarios, vazio.eventos, vazio.logo], [[], [], null]);

  const dados = {
    apresentacao: "Uma igreja que ama a Palavra.",
    horarios: [{ dia: "Domingo", hora: "19:00", nome: "Culto da família" }],
    endereco: "Rua das Flores, 10",
    whatsapp: "(11) 98888-7777",
    instagram: "@igrejadapaz",
    youtube: "https://youtube.com/@igrejadapaz",
    email: "contato@exemplo.com",
  };
  assert.equal((await chamar("PUT", "/igreja/site", dados, membro)).status, 403);
  assert.equal((await chamar("PUT", "/igreja/site", dados)).status, 204);
  const site = (await chamar("GET", "/site", undefined, "")).corpo;
  assert.equal(site.instagram, "https://www.instagram.com/igrejadapaz");
  assert.equal(site.facebook, "");
  assert.deepEqual(site.horarios, dados.horarios);

  for (const ruim of [{ youtube: "javascript:alert(1)" }, { youtube: "http://site.com" }, { horarios: [{ dia: "Sáb", hora: "25:00" }] }, { email: "x" }]) {
    assert.equal((await chamar("PUT", "/igreja/site", ruim)).status, 400, JSON.stringify(ruim));
  }
});

test("logotipo: só imagem de verdade, e some quando apagado", async () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
  assert.equal((await chamar("PUT", "/igreja/logo", { dados: Buffer.from("<svg onload=x>").toString("base64") })).status, 400);
  assert.equal((await chamar("PUT", "/igreja/logo", { dados: png.toString("base64") }, membro)).status, 403);
  assert.equal((await chamar("PUT", "/igreja/logo", { dados: png.toString("base64") })).status, 204);
  assert.ok((await chamar("GET", "/site", undefined, "")).corpo.logo);
  const l = await chamar("GET", "/site/logo", undefined, "");
  assert.equal(l.tipo, "image/png");
  assert.deepEqual(l.corpo, png);
  assert.equal((await chamar("PUT", "/igreja/logo", { dados: null })).status, 204);
  assert.equal((await chamar("GET", "/site/logo", undefined, "")).status, 404);
});

test("só os eventos marcados para o site aparecem para visitantes", async () => {
  const evento = (titulo: string, extra: object) =>
    chamar("POST", "/mural", { tipo: "evento", titulo, inicio: new Date(Date.now() + 86_400_000).toISOString(), local: "Templo",
      congregacao_id: null, departamento_id: null, ...extra });
  assert.equal((await evento("Conferência", { publica: true })).status, 201);
  assert.equal((await evento("Reunião interna", {})).status, 201);
  assert.equal((await chamar("POST", "/mural", { tipo: "aviso", titulo: "x", publica: true, congregacao_id: null, departamento_id: null })).status, 400);
  const site = (await chamar("GET", "/site", undefined, "")).corpo;
  assert.deepEqual(site.eventos.map((e: { titulo: string }) => e.titulo), ["Conferência"]);
  assert.equal(Object.keys(site.eventos[0]).sort().join(), "inicio,inscricao,local,onde,texto,titulo");
  assert.equal(site.eventos[0].inscricao, null, "sem inscrição pelo site, nem o id aparece");
  const doMembro = (await chamar("GET", "/mural", undefined, membro)).corpo.publicacoes;
  assert.deepEqual(doMembro.map((p: { titulo: string; publica: boolean }) => `${p.titulo}:${p.publica}`).sort(), ["Conferência:true", "Reunião interna:false"]);
});
