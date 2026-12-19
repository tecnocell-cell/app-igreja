import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { cadastrar } from "./cadastro.js";
import { abrirPglite, abrirPostgres, migrar, type Db } from "../src/db.js";

let db: Db;
let servidor: Server;
let base: string;
let ana = "";
let beto = "";

before(async () => {
  const url = process.env.TEST_DATABASE_URL;
  db = url ? await abrirPostgres(url) : await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  ana = (await cadastrar(db, base, "ana.escola@exemplo.com")).cookie;
  beto = (await cadastrar(db, base, "beto.escola@exemplo.com")).cookie;
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

async function chamar(metodo: string, rota: string, corpo?: unknown, cookie = ana) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: (r.headers.get("set-cookie") ?? "").split(";")[0]! };
}

const licao = (titulo: string, extra = {}) => ({ titulo, texto: `Texto de ${titulo}`, ...extra });

test("importa a revista, junta lições depois e só manda o texto na lição", async () => {
  const { status, corpo: revista } = await chamar("POST", "/revistas", {
    titulo: "Cartas", turma: "Adultos", licoes: [licao("Um\0", { data: "2026-01-04" }), licao("Dois")],
  });
  assert.equal(status, 201);
  assert.deepEqual(revista.licoes.map((l: { titulo: string; data: string | null }) => [l.titulo, l.data]), [["Um", "2026-01-04"], ["Dois", null]]);
  assert.equal("texto" in revista.licoes[0], false);

  const { corpo: maior } = await chamar("POST", `/revistas/${revista.id}/licoes`, { licoes: [licao("Três")] });
  assert.deepEqual(maior.licoes.map((l: { ordem: number }) => l.ordem), [1, 2, 3]);

  const rota = `/licoes/${revista.licoes[0].id}`;
  assert.equal((await chamar("GET", rota)).corpo.texto, "Texto de Um\0".replace("\0", ""));
  const { corpo: editada } = await chamar("PATCH", rota, { notas: "Levar o mapa", dada: true });
  assert.deepEqual([editada.notas, editada.dada, editada.data], ["Levar o mapa", true, "2026-01-04"]);

  assert.equal((await chamar("DELETE", rota)).status, 204);
  assert.equal((await chamar("GET", rota)).status, 404);
  assert.equal((await chamar("PATCH", `/revistas/${revista.id}`, { turma: "Jovens" })).corpo.turma, "Jovens");
  assert.equal((await chamar("DELETE", `/revistas/${revista.id}`)).status, 204);
  assert.deepEqual((await chamar("GET", "/revistas")).corpo, []);
});

test("aceita uma revista grande e recusa dados inválidos", async () => {
  const grande = Array.from({ length: 13 }, (_, i) => ({ titulo: `Lição ${i + 1}`, texto: "palavra ".repeat(4000) }));
  const { status, corpo } = await chamar("POST", "/revistas", { titulo: "Grande", turma: "", licoes: grande });
  assert.equal(status, 201);
  await chamar("DELETE", `/revistas/${corpo.id}`);
  assert.equal((await chamar("POST", "/revistas", { titulo: "Vazia", turma: "", licoes: [] })).status, 400);
  assert.equal((await chamar("POST", "/revistas", { titulo: "x", turma: "", licoes: [licao("y", { data: "2026-02-30" })] })).status, 400);
});

test("guarda o que identifica a revista na biblioteca", async () => {
  const { corpo: simples } = await chamar("POST", "/revistas", { titulo: "Antiga", turma: "", licoes: [licao("Um")] });
  assert.deepEqual([simples.tema, simples.trimestre, simples.comentarista], ["", "", ""]);
  const dados = { tema: "As cartas", trimestre: "1º trimestre de 2026", comentarista: "José" };
  const { corpo: nova } = await chamar("POST", "/revistas", { titulo: "Nova", turma: "Jovens", ...dados, licoes: [licao("Um")] });
  assert.deepEqual([nova.tema, nova.trimestre, nova.comentarista], Object.values(dados));
  const { corpo: editada } = await chamar("PATCH", `/revistas/${nova.id}`, { comentarista: "Maria" });
  assert.deepEqual([editada.tema, editada.comentarista], ["As cartas", "Maria"]);
  assert.equal((await chamar("PATCH", `/revistas/${nova.id}`, { trimestre: "x".repeat(41) })).status, 400);
  for (const { id } of [simples, nova]) await chamar("DELETE", `/revistas/${id}`);
});

test("uma conta não vê nem altera a escola da outra", async () => {
  const { corpo: revista } = await chamar("POST", "/revistas", { titulo: "Da Ana", turma: "", licoes: [licao("Um")] });
  const id = revista.licoes[0].id;
  assert.deepEqual((await chamar("GET", "/revistas", undefined, beto)).corpo, []);
  for (const [metodo, rota, corpo] of [
    ["GET", `/licoes/${id}`], ["PATCH", `/licoes/${id}`, { titulo: "x" }], ["DELETE", `/licoes/${id}`],
    ["PATCH", `/revistas/${revista.id}`, { titulo: "x" }], ["DELETE", `/revistas/${revista.id}`],
    ["POST", `/revistas/${revista.id}/licoes`, { licoes: [licao("x")] }],
  ] as const) assert.equal((await chamar(metodo, rota, corpo, beto)).status, 404, `${metodo} ${rota}`);
  assert.equal((await chamar("GET", `/licoes/${id}`)).corpo.titulo, "Um");
});

test("guarda um plano de estudo por pessoa", async () => {
  assert.equal((await chamar("GET", "/plano-estudo")).corpo, null);
  const plano = { ordem: "biblia", dias: [1, 4], datas: { GEN: "2026-01-05" }, feitas: ["comeco"] };
  assert.equal((await chamar("PUT", "/plano-estudo", plano)).status, 204);
  assert.equal((await chamar("PUT", "/plano-estudo", { ...plano, feitas: ["comeco", "GEN"] })).status, 204);
  assert.deepEqual((await chamar("GET", "/plano-estudo")).corpo, { ...plano, feitas: ["comeco", "GEN"] });
  assert.equal((await chamar("GET", "/plano-estudo", undefined, beto)).corpo, null);
  assert.equal((await chamar("PUT", "/plano-estudo", { ...plano, dias: [9] })).status, 400);
});
