import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { get, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import { nomeDoAparelho } from "../src/aparelhos.js";
import { criarApp } from "../src/app.js";
import { criarContas } from "../src/contas.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { numeroDe, passoDe } from "../src/duasEtapas.js";
import { cadastrar } from "./cadastro.js";

let db: Db;
let servidor: Server;
let raiz: string;
let pasta: string;
const SENHA = "12345678";
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const contas: Record<string, { id: string; cookie: string }> = {};
const PROGRAMA = `console.log("${"a".repeat(5000)}")`;

async function chamar(cookie: string, metodo: string, rota: string, corpo?: unknown) {
  const r = await fetch(`${raiz}/api${rota}`, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie, "User-Agent": CHROME },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const t = await r.text();
  return { status: r.status, corpo: t.startsWith("{") || t.startsWith("[") ? JSON.parse(t) : t, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const entrar = (quem: string, codigo?: string) => chamar("", "POST", "/conta/entrar", { email: `${quem}@exemplo.com`, senha: SENHA, codigo });

/** Sem o fetch, que descompacta sozinho e esconde o cabeçalho. */
const pedir = (rota: string, headers: Record<string, string> = {}) =>
  new Promise<{ status: number; headers: Record<string, unknown>; corpo: Buffer }>((pronto, falhou) => {
    get(`${raiz}${rota}`, { headers }, (r) => {
      const partes: Buffer[] = [];
      r.on("data", (p: Buffer) => partes.push(p)).on("end", () => pronto({ status: r.statusCode!, headers: r.headers, corpo: Buffer.concat(partes) }));
    }).on("error", falhou);
  });

async function ligar(quem: string) {
  const { cookie } = contas[quem]!;
  const { corpo } = await chamar(cookie, "POST", "/conta/duas-etapas", { senha: SENHA });
  const r = await chamar(cookie, "POST", "/conta/duas-etapas/ligar", { codigo: numeroDe(corpo.segredo, passoDe(Date.now())) });
  assert.equal(r.status, 200);
  return { segredo: corpo.segredo as string, endereco: corpo.endereco as string, reservas: r.corpo.reservas as string[] };
}

before(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "seguranca-"));
  await mkdir(path.join(pasta, "assets"));
  await writeFile(path.join(pasta, "index.html"), "<html><head><title>Pregador</title></head><body>app</body></html>");
  await writeFile(path.join(pasta, "assets", "a.js"), PROGRAMA);
  await writeFile(path.join(pasta, "assets", "a.js.gz"), gzipSync(PROGRAMA));
  await writeFile(path.join(pasta, "assets", "b.js"), "1");
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db, { pastaWeb: pasta, proxies: "loopback", donoDoPulpito: "dono@exemplo.com" }).listen(0, "127.0.0.1", () => pronto());
  });
  raiz = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  for (const quem of ["presidente", "ana", "bia", "caio", "davi", "dono"]) {
    const c = await cadastrar(db, `${raiz}/api`, `${quem}@exemplo.com`);
    contas[quem] = { id: c.corpo.id, cookie: c.cookie };
  }
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
  await rm(pasta, { recursive: true });
});

test("o número é o mesmo dos aplicativos autenticadores (exemplos da RFC 6238)", () => {
  const segredo = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  for (const [segundos, numero] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]] as const) {
    assert.equal(numeroDe(segredo, passoDe(segundos * 1000)), numero);
  }
});

test("ligar pede a senha, e a entrada só muda depois do primeiro número certo", async () => {
  const { cookie } = contas.ana!;
  assert.equal((await chamar(cookie, "POST", "/conta/duas-etapas", { senha: "errada-1" })).status, 403);
  assert.equal((await chamar("", "POST", "/conta/duas-etapas", { senha: SENHA })).status, 401);
  assert.equal((await chamar(cookie, "POST", "/conta/duas-etapas", { senha: SENHA })).status, 200);
  assert.equal((await entrar("ana")).status, 200);
  assert.equal((await chamar(cookie, "POST", "/conta/duas-etapas/ligar", { codigo: "000000x" })).status, 400);

  const { segredo, endereco, reservas } = await ligar("ana");
  assert.match(endereco, /^otpauth:\/\/totp\/[^?]+\?secret=[A-Z2-7]{32}&issuer=/);
  assert.equal(new Set(reservas).size, 8);
  assert.deepEqual((await chamar(cookie, "GET", "/conta/seguranca")).corpo.duas_etapas, { ligada: true, reservas: 8 });
  assert.equal((await chamar(cookie, "POST", "/conta/duas-etapas", { senha: SENHA })).status, 409);

  const semCodigo = await entrar("ana");
  assert.deepEqual([semCodigo.status, semCodigo.cookie], [428, ""]);
  assert.equal((await chamar("", "POST", "/conta/entrar", { email: "ana@exemplo.com", senha: "errada-1", codigo: "123456" })).corpo.erro, "E-mail ou senha incorretos.");
  // O número usado para ligar não vale de novo; o seguinte vale uma vez.
  const passo = passoDe(Date.now());
  assert.equal((await entrar("ana", numeroDe(segredo, passo + 5))).status, 403);
  const seguinte = numeroDe(segredo, passo + 1);
  const juntos = await Promise.all([entrar("ana", seguinte), entrar("ana", seguinte)]);
  assert.deepEqual(juntos.map((r) => r.status).sort(), [200, 403]);
  // Cada código de reserva se gasta, e aceita ser digitado sem o traço.
  assert.equal((await entrar("ana", reservas[0]!.toLowerCase().replace("-", ""))).status, 200);
  assert.equal((await entrar("ana", reservas[0])).status, 403);
  assert.equal((await chamar(cookie, "GET", "/conta/seguranca")).corpo.duas_etapas.reservas, 7);
  const [guardado] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM codigos_reserva WHERE encode(codigo_hash, 'escape') = ANY($1)", [reservas]);
  assert.equal(guardado!.n, 0);

  assert.equal((await chamar(cookie, "POST", "/conta/duas-etapas/desligar", { senha: "errada-1" })).status, 403);
  assert.equal((await chamar(cookie, "POST", "/conta/duas-etapas/desligar", { senha: SENHA })).status, 204);
  assert.equal((await entrar("ana")).status, 200);
});

test("quem sabe a senha não consegue ir testando números, nem mudando de endereço", async () => {
  await ligar("bia");
  const tentar = async (n: number) => {
    const r = await fetch(`${raiz}/api/conta/entrar`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": `203.0.113.${n}` },
      body: JSON.stringify({ email: "bia@exemplo.com", senha: SENHA, codigo: "AAAAAAAAAA" }),
    });
    return r.status;
  };
  const respostas = [];
  for (let n = 1; n <= 11; n++) respostas.push(await tentar(n));
  assert.equal(respostas.at(-1), 429);
  assert.ok(respostas.slice(0, 9).every((s) => s === 403));
});

test("o link de senha nova não passa por cima das duas etapas", async () => {
  const { reservas } = await ligar("caio");
  const { corpo } = await chamar(contas.presidente!.cookie, "POST", `/pessoas/${contas.caio!.id}/link-de-senha`);
  const r = await chamar(contas.presidente!.cookie, "POST", "/conta/senha-pelo-link", { codigo: corpo.codigo, senha: SENHA });
  assert.deepEqual([r.status, r.cookie], [200, "pregador_sessao="]);
  assert.equal((await entrar("caio")).status, 428);
  assert.equal((await entrar("caio", reservas[1])).status, 200);
});

test("só o pastor presidente desliga as duas etapas de outra pessoa, e fica no histórico", async () => {
  await ligar("davi");
  await ligar("dono");
  const tirar = (quem: string, alvo: string) => chamar(contas[quem]!.cookie, "DELETE", `/pessoas/${contas[alvo]!.id}/duas-etapas`);
  assert.equal((await tirar("ana", "davi")).status, 403);
  assert.equal((await tirar("presidente", "presidente")).status, 409);
  assert.equal((await tirar("presidente", "dono")).status, 403);
  const vista = (await chamar(contas.presidente!.cookie, "GET", "/pessoas")).corpo as { id: string; duas_etapas: boolean }[];
  assert.equal(vista.find((p) => p.id === contas.davi!.id)!.duas_etapas, true);
  assert.equal((await tirar("presidente", "davi")).status, 204);
  assert.equal((await tirar("presidente", "davi")).status, 409);
  assert.equal((await entrar("davi")).status, 200);
  const acoes = ((await chamar(contas.presidente!.cookie, "GET", "/igreja/auditoria")).corpo as { acao: string }[]).map((a) => a.acao);
  for (const a of ["duas_etapas_ligadas", "duas_etapas_desligadas", "duas_etapas_tiradas"]) assert.ok(acoes.includes(a), a);
  // Quem cuida do servidor resolve o caso do próprio presidente.
  await ligar("presidente");
  await criarContas(db).redefinirSenha("presidente@exemplo.com", SENHA);
  const volta = await entrar("presidente");
  assert.equal(volta.status, 200);
  contas.presidente!.cookie = volta.cookie;
});

test("aparelhos conectados: cada um vê e desconecta só os seus", async () => {
  assert.equal(nomeDoAparelho(CHROME), "Chrome no Windows");
  assert.equal(nomeDoAparelho("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"), "Safari no iPhone");
  assert.equal(nomeDoAparelho("Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36"), "Chrome no Android");
  assert.equal(nomeDoAparelho("curl/8"), "");
  const [a, b, c] = [await entrar("davi"), await entrar("davi"), await entrar("davi")];
  type Item = { id: string; aparelho: string; atual: boolean };
  const lista = async (cookie: string) => (await chamar(cookie, "GET", "/conta/seguranca")).corpo.aparelhos as Item[];
  const daB = (await lista(b.cookie)).find((x) => x.atual)!;
  assert.equal(daB.aparelho, "Chrome no Windows");
  assert.equal((await lista(a.cookie)).filter((x) => x.atual).length, 1);
  await chamar(contas.ana!.cookie, "DELETE", `/conta/aparelhos/${daB.id}`);
  assert.equal((await chamar(b.cookie, "GET", "/conta/seguranca")).status, 200);
  assert.equal((await chamar(a.cookie, "DELETE", `/conta/aparelhos/${daB.id}`)).status, 204);
  assert.equal((await chamar(b.cookie, "GET", "/conta/seguranca")).status, 401);
  assert.equal((await chamar(c.cookie, "GET", "/conta/seguranca")).status, 200);
  await chamar(a.cookie, "DELETE", "/conta/aparelhos");
  assert.deepEqual((await lista(a.cookie)).map((x) => x.atual), [true]);
  assert.equal((await chamar(c.cookie, "GET", "/conta/seguranca")).status, 401);
});

test("proteções do navegador: só carrega o que é do servidor; HSTS só no endereço com cadeado", async () => {
  const comum = await pedir("/");
  const politica = String(comum.headers["content-security-policy"]);
  assert.match(politica, /default-src 'self'; script-src 'self' 'wasm-unsafe-eval';/);
  assert.match(politica, /frame-ancestors 'none'/);
  assert.equal(comum.headers["strict-transport-security"], undefined);
  assert.match(String((await pedir("/", { "X-Forwarded-Proto": "https" })).headers["strict-transport-security"]), /max-age=31536000/);
});

test("arquivos e respostas grandes vão compactados para quem aceita", async () => {
  const gz = { "Accept-Encoding": "gzip, deflate" };
  const com = await pedir("/assets/a.js", gz);
  assert.deepEqual([com.status, com.headers["content-encoding"], com.headers["content-type"], com.headers.vary], [200, "gzip", "text/javascript; charset=utf-8", "Accept-Encoding"]);
  assert.match(String(com.headers["cache-control"]), /immutable/);
  assert.equal(gunzipSync(com.corpo).toString(), PROGRAMA);
  for (const aceita of ["identity", "gzip;q=0"]) {
    const sem = await pedir("/assets/a.js", { "Accept-Encoding": aceita });
    assert.deepEqual([sem.headers["content-encoding"], sem.corpo.toString()], [undefined, PROGRAMA]);
  }
  assert.equal((await pedir("/assets/b.js", gz)).headers["content-encoding"], undefined);
  assert.equal((await pedir("/assets/a.js", { ...gz, "If-None-Match": String(com.headers.etag) })).status, 304);
  assert.notEqual((await pedir("/assets/..%2f..%2fpackage.js", gz)).status, 200);
  const cookie = contas.presidente!.cookie;
  const pessoas = await pedir("/api/pessoas", { ...gz, Cookie: cookie });
  assert.equal(pessoas.headers["content-encoding"], "gzip");
  assert.match(String(pessoas.headers["content-type"]), /application\/json/);
  assert.equal(JSON.parse(gunzipSync(pessoas.corpo).toString()).length, 6);
  assert.equal((await pedir("/api/saude", gz)).headers["content-encoding"], undefined);
});
