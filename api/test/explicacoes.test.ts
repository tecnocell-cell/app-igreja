import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { criarApp, type Opcoes } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { ErroHttp } from "../src/erros.js";
import type { MaterialDoVersiculo } from "../src/ia.js";

const pastaBiblia = fileURLToPath(new URL("../../web/public", import.meta.url));
const servidores: Server[] = [];
let db: Db;
let comIa: string;
let semIa: string;
let cookie: string;
let pedidos: MaterialDoVersiculo[] = [];
let falhar = false;

async function subir(opcoes: Opcoes) {
  const servidor = createServer(criarApp(db, { pastaBiblia, ...opcoes }));
  servidores.push(servidor);
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  return `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
}

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  semIa = await subir({});
  comIa = await subir({
    explicarComIa: async (material) => {
      pedidos.push(material);
      await new Promise((ok) => setTimeout(ok, 30));
      if (falhar) throw new ErroHttp(502, "Falhou");
      return { simples: `Sobre ${material.referencia}`, detalhes: "d", contexto: "c" };
    },
  });
  const resposta = await fetch(`${comIa}/conta`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "ana@exemplo.com", senha: "uma senha boa" }),
  });
  cookie = resposta.headers.get("set-cookie")!.split(";")[0]!;
});
after(async () => {
  servidores.forEach((s) => s.close());
  await db.close();
});

const chamar = async (base: string, metodo: string, versiculo: string, comConta = true) => {
  const r = await fetch(`${base}/explicacoes/${versiculo}`, { method: metodo, headers: comConta ? { Cookie: cookie } : {} });
  return { status: r.status, corpo: (await r.json()) as any };
};

test("a IA recebe o texto, a King James e o original do versículo, e só uma vez", async () => {
  assert.deepEqual((await chamar(comIa, "GET", "JOH/3/16")).corpo, { explicacao: null, pode_gerar: true });
  const juntas = await Promise.all([chamar(comIa, "POST", "JOH/3/16"), chamar(comIa, "POST", "JOH/3/16")]);
  for (const r of juntas) assert.equal(r.corpo.simples, "Sobre JOH 3:16");
  await chamar(comIa, "POST", "JOH/3/16");
  assert.equal(pedidos.length, 1);
  const [material] = pedidos;
  assert.match(material!.texto, /Deus amou o mundo/);
  assert.match(material!.king_james, /^For God so loved the world/);
  assert.ok(material!.original.some((p) => p.includes("agap") || p.includes("ēgapēsen | to love")));
  assert.equal(material!.trecho.length, 9);
  assert.match(material!.trecho[4]!, /^16 /);
});

test("a explicação guardada aparece mesmo sem IA; a nova avisa que falta configurar", async () => {
  const guardada = (await chamar(semIa, "GET", "JOH/3/16")).corpo;
  assert.equal(guardada.explicacao.simples, "Sobre JOH 3:16");
  assert.equal(guardada.pode_gerar, false);
  assert.equal((await chamar(semIa, "POST", "JOH/3/16")).status, 200);
  assert.equal((await chamar(semIa, "POST", "JOH/3/17")).status, 503);
});

test("uma falha não fica guardada", async () => {
  falhar = true;
  assert.equal((await chamar(comIa, "POST", "GEN/1/1")).status, 502);
  falhar = false;
  assert.equal((await chamar(comIa, "POST", "GEN/1/1")).corpo.simples, "Sobre GEN 1:1");
});

test("recusa versículo que não existe e quem não entrou", async () => {
  pedidos = [];
  for (const v of ["JOH/3/99", "XXX/1/1", "JOH/60/1", "ACT/28/29"]) assert.equal((await chamar(comIa, "POST", v)).status, 404, v);
  assert.equal((await chamar(comIa, "POST", "..%2F/1/1")).status, 400);
  assert.equal((await chamar(comIa, "POST", "JOH/3/18", false)).status, 401);
  assert.equal(pedidos.length, 0);
});
