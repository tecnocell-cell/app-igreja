import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import Anthropic from "@anthropic-ai/sdk";
import { criarApp } from "../src/app.js";
import { cadastrar } from "./cadastro.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { criarGeradorComIa } from "../src/ia.js";
import { criarLembretes, type Aviso, type Lembretes } from "../src/lembretes.js";

let db: Db;
let servidor: Server;
let iaFalsa: Server;
let base: string;
let ana: string;
let lembretes: Lembretes;

let pedidoDaIa: any;
let respostaDaIa: { status: number; corpo: unknown };
let avisos: { endpoint: string; aviso: Aviso }[] = [];
let resultadoDoPush: "enviado" | "sumiu" | "falhou" = "enviado";

const escutar = (s: Server) => new Promise<number>((ok) => s.listen(0, "127.0.0.1", () => ok((s.address() as AddressInfo).port)));

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  iaFalsa = createServer((req, res) => {
    let corpo = "";
    req.on("data", (p) => (corpo += p));
    req.on("end", () => {
      pedidoDaIa = JSON.parse(corpo);
      res.writeHead(respostaDaIa.status, { "Content-Type": "application/json" }).end(JSON.stringify(respostaDaIa.corpo));
    });
  });
  const portaIa = await escutar(iaFalsa);
  const cliente = new Anthropic({ apiKey: "teste", baseURL: `http://127.0.0.1:${portaIa}`, maxRetries: 0 });
  lembretes = await criarLembretes(db, "https://example.com", async ({ endpoint }, aviso) => {
    avisos.push({ endpoint, aviso });
    return resultadoDoPush;
  });
  servidor = (await import("node:http")).createServer(criarApp(db, { gerarComIa: criarGeradorComIa(undefined, cliente), lembretes }));
  base = `http://127.0.0.1:${await escutar(servidor)}/api`;
  ana = await novaConta("ana@exemplo.com");
});
after(async () => {
  for (const s of [servidor, iaFalsa]) {
    s.closeAllConnections();
    s.close();
  }
  await db.close();
});
beforeEach(() => {
  avisos = [];
  resultadoDoPush = "enviado";
});

async function chamar(metodo: string, rota: string, corpo?: unknown, cookie = ana) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const novaConta = async (email: string) => (await cadastrar(db, base, email)).cookie;

async function novaMensagem(titulos = ["Um", "Dois"], cookie = ana) {
  const { corpo: m } = await chamar("POST", "/mensagens", { titulo: "Graça", texto_base: "2 Co 12:9" }, cookie);
  const topicos: string[] = [];
  for (const titulo of titulos) {
    const campos = { titulo, versiculo_base: "Jo 3:16", frase_chave: `Frase ${titulo}`, observacao: "obs", notas: "SEGREDO" };
    topicos.push((await chamar("POST", `/mensagens/${m.id}/topicos`, campos, cookie)).corpo.id);
  }
  return { id: m.id as string, topicos };
}
const slidesDe = async (id: string) => (await chamar("GET", `/mensagens/${id}`)).corpo.slides;

const daIa = (slides: unknown, stop_reason = "end_turn") => ({
  status: 200,
  corpo: {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: slides === undefined ? [] : [{ type: "text", text: typeof slides === "string" ? slides : JSON.stringify({ slides }) }],
    stop_reason,
    usage: { input_tokens: 1, output_tokens: 1 },
  },
});
const rascunhar = (id: string, com_ia = true) => chamar("POST", `/mensagens/${id}/slides/rascunho`, { com_ia });

test("slides: cria, edita, reordena e exclui; excluir o tópico mantém o slide", async () => {
  const { id, topicos } = await novaMensagem();
  const rota = `/mensagens/${id}/slides`;
  const a = (await chamar("POST", rota, { titulo: "A", topico_id: topicos[0] })).corpo;
  const b = (await chamar("POST", rota, { titulo: "B", fundo: "noite" })).corpo;
  assert.deepEqual([a.ordem, a.fundo, b.ordem, b.fundo], [1, "mata", 2, "noite"]);
  assert.equal((await chamar("PUT", `${rota}/ordem`, { ids: [b.id, a.id] })).status, 200);
  assert.equal((await chamar("PATCH", `/slides/${a.id}`, { texto: "novo" })).corpo.texto, "novo");
  assert.equal((await chamar("PATCH", `/slides/${a.id}`, { fundo: "xadrez" })).status, 400);
  await chamar("DELETE", `/topicos/${topicos[0]}`);
  assert.deepEqual((await slidesDe(id)).map((s: any) => [s.titulo, s.topico_id]), [["B", null], ["A", null]]);
  await chamar("DELETE", `/slides/${b.id}`);
  assert.deepEqual((await slidesDe(id)).map((s: any) => s.ordem), [1]);
});

test("slides: não aceita tópico de outra mensagem nem acesso de outra pessoa", async () => {
  const { id } = await novaMensagem();
  const outra = await novaMensagem();
  const rota = `/mensagens/${id}/slides`;
  assert.equal((await chamar("POST", rota, { topico_id: outra.topicos[0] })).status, 404);
  const { corpo: slide } = await chamar("POST", rota, {});
  assert.equal((await chamar("PATCH", `/slides/${slide.id}`, { topico_id: outra.topicos[0] })).status, 404);
  assert.equal((await slidesDe(id))[0].topico_id, null);
  const bia = await novaConta("bia@exemplo.com");
  assert.equal((await chamar("POST", rota, {}, bia)).status, 404);
  assert.equal((await chamar("PATCH", `/slides/${slide.id}`, { titulo: "x" }, bia)).status, 404);
  assert.equal((await chamar("DELETE", `/slides/${slide.id}`, undefined, bia)).status, 404);
  assert.equal((await chamar("POST", `${rota}/rascunho`, { com_ia: true }, bia)).status, 404);
});

test("rascunho sem IA usa os tópicos", async () => {
  const { id, topicos } = await novaMensagem();
  const { corpo } = await rascunhar(id, false);
  assert.deepEqual(corpo.map((s: any) => [s.titulo, s.subtitulo, s.texto, s.topico_id]), [
    ["Graça", "2 Co 12:9", "", null],
    ["Um", "Jo 3:16", "Frase Um", topicos[0]],
    ["Dois", "Jo 3:16", "Frase Dois", topicos[1]],
  ]);
  assert.equal((await rascunhar((await novaMensagem([])).id, false)).status, 409);
});

test("rascunho com IA liga cada slide ao tópico e não envia as notas", async () => {
  const { id, topicos } = await novaMensagem();
  const s = (topico: number | null, titulo: string) => ({ topico, titulo, subtitulo: "", texto: "t", fundo: "mar" });
  respostaDaIa = daIa([s(null, "Abertura"), s(2, "Dois"), s(9, "Número errado")]);
  const { status, corpo } = await rascunhar(id);
  assert.equal(status, 200);
  assert.deepEqual(corpo.map((x: any) => [x.titulo, x.topico_id, x.fundo]), [
    ["Abertura", null, "mar"],
    ["Dois", topicos[1], "mar"],
    ["Número errado", null, "mar"],
  ]);
  const enviado = JSON.stringify(pedidoDaIa);
  assert.equal(enviado.includes("SEGREDO"), false);
  assert.equal(enviado.includes("ana@exemplo.com"), false);
  assert.equal(pedidoDaIa.model, "claude-opus-5-5");
  assert.equal(pedidoDaIa.output_config.format.type, "json_schema");
});

test("falha da IA vira aviso claro e mantém os slides que existiam", async () => {
  const { id } = await novaMensagem();
  await rascunhar(id, false);
  const erro = (status: number, type: string) => ({ status, corpo: { type: "error", error: { type, message: "x" } } });
  for (const [resposta, esperado] of [
    [daIa(undefined, "refusal"), 422],
    [daIa('{"slides":[{"ti', "max_tokens"), 502],
    [daIa("isto não é JSON"), 502],
    [daIa([{ topico: 1, titulo: "x", subtitulo: "", texto: "", fundo: "inventado" }]), 502],
    [daIa([]), 502],
    [erro(401, "authentication_error"), 503],
    [erro(429, "rate_limit_error"), 503],
    [erro(400, "invalid_request_error"), 503],
    [erro(529, "overloaded_error"), 503],
  ] as const) {
    respostaDaIa = resposta;
    const r = await rascunhar(id);
    assert.equal(r.status, esperado, JSON.stringify(r.corpo));
    assert.ok(r.corpo.erro.length > 10);
  }
  assert.equal((await slidesDe(id)).length, 3);
});

test("o telão mostra o slide e, se ele for excluído, passa ao tópico dele", async () => {
  const { id, topicos } = await novaMensagem();
  const outra = await novaMensagem();
  const { corpo: slide } = await chamar("POST", `/mensagens/${id}/slides`, { titulo: "S", texto: "t", topico_id: topicos[0] });
  const { corpo: alheio } = await chamar("POST", `/mensagens/${outra.id}/slides`, {});
  const { corpo: p } = await chamar("POST", "/projecao", { mensagem_id: id });
  const { corpo: t } = await chamar("POST", "/telao/parear", { codigo: p.codigo });
  const mostrar = (slide_id: string) => chamar("PUT", "/projecao", { apagado: false, conteudo: { tipo: "slide", slide_id } });
  assert.deepEqual((await mostrar(slide.id)).corpo.conteudo, { tipo: "slide", slide_id: slide.id });
  const noTelao = async () => (await chamar("GET", `/telao/${t.id}`, undefined)).corpo.slide;
  assert.deepEqual(await noTelao(), { tipo: "slide", titulo: "S", subtitulo: "", texto: "t", fundo: "mata" });
  assert.equal((await mostrar(alheio.id)).status, 409);
  await chamar("DELETE", `/slides/${slide.id}`);
  assert.equal((await noTelao()).titulo, "Um");
  await chamar("PUT", "/projecao", { apagado: false, conteudo: { tipo: "capa" } });
  assert.equal((await noTelao()).tipo, "capa");
});

test("imagem no slide: envia, aparece no telão sem senha e não passa de uma mensagem para outra", async () => {
  const { id } = await novaMensagem();
  const outra = await novaMensagem();
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const enviar = (dados: string, cookie = ana) => chamar("POST", `/mensagens/${id}/imagens`, { dados }, cookie);
  assert.equal((await enviar(Buffer.from("<svg onload=alert(1)>").toString("base64"))).status, 400);
  assert.equal((await enviar(png, await novaConta("carla@exemplo.com"))).status, 404);
  const { corpo: foto, status } = await enviar(png);
  assert.equal(status, 201);

  const { corpo: slide } = await chamar("POST", `/mensagens/${id}/slides`, { titulo: "S" });
  assert.deepEqual([slide.imagem, slide.imagem_modo], [null, "fundo"]);
  const { corpo: alheio } = await chamar("POST", `/mensagens/${outra.id}/slides`, {});
  assert.equal((await chamar("PATCH", `/slides/${alheio.id}`, { imagem: foto.id })).status, 404);
  assert.equal((await chamar("PATCH", `/slides/${slide.id}`, { imagem_modo: "torto" })).status, 400);
  assert.equal((await chamar("PATCH", `/slides/${slide.id}`, { imagem: foto.id, imagem_modo: "lado" })).corpo.imagem, foto.id);

  const { corpo: p } = await chamar("POST", "/projecao", { mensagem_id: id });
  const { corpo: t } = await chamar("POST", "/telao/parear", { codigo: p.codigo });
  await chamar("PUT", "/projecao", { apagado: false, conteudo: { tipo: "slide", slide_id: slide.id } });
  const { slide: visto } = (await chamar("GET", `/telao/${t.id}`)).corpo;
  assert.deepEqual([visto.imagem, visto.imagem_modo], [foto.id, "lado"]);
  const r = await fetch(`${base}/fotos/${foto.id}`);
  assert.deepEqual([r.status, r.headers.get("content-type"), Buffer.from(await r.arrayBuffer()).toString("base64")], [200, "image/png", png]);

  await chamar("DELETE", `/mensagens/${id}`);
  assert.equal((await fetch(`${base}/fotos/${foto.id}`)).status, 404);
});

const daqui = (minutos: number) => new Date(Date.now() + minutos * 60_000).toISOString();
const compromisso = (mais: object = {}) => ({
  titulo: "Culto de domingo",
  local: "Igreja Central",
  mensagem_id: null,
  inicio: daqui(180),
  fuso: "America/Sao_Paulo",
  lembrete_minutos: 60,
  ...mais,
});

test("agenda: cria, edita, lista em ordem e exclui; excluir a mensagem mantém o compromisso", async () => {
  const { id } = await novaMensagem();
  const depois = (await chamar("POST", "/agenda", compromisso({ inicio: daqui(5000), mensagem_id: id }))).corpo;
  const antes = (await chamar("POST", "/agenda", compromisso({ titulo: "Antes" }))).corpo;
  assert.equal(depois.mensagem_titulo, "Graça");
  assert.deepEqual((await chamar("GET", "/agenda")).corpo.map((c: any) => c.id), [antes.id, depois.id]);
  await chamar("DELETE", `/mensagens/${id}`);
  const [, restou] = (await chamar("GET", "/agenda")).corpo;
  assert.deepEqual([restou.titulo, restou.mensagem_id], ["Culto de domingo", null]);

  for (const ruim of [{ inicio: "amanhã" }, { fuso: "Lua/Base" }, { titulo: " " }, { lembrete_minutos: -1 }]) {
    assert.equal((await chamar("POST", "/agenda", compromisso(ruim))).status, 400);
  }
  const bia = await novaConta("bia2@exemplo.com");
  assert.equal((await chamar("PUT", `/agenda/${antes.id}`, compromisso(), bia)).status, 404);
  assert.equal((await chamar("DELETE", `/agenda/${antes.id}`, undefined, bia)).status, 404);
  const alheia = await novaMensagem([], bia);
  assert.equal((await chamar("POST", "/agenda", compromisso({ mensagem_id: alheia.id }))).status, 404);
  for (const c of [antes, depois]) assert.equal((await chamar("DELETE", `/agenda/${c.id}`)).status, 204);
});

const aparelho = (n: number, servico = "fcm.googleapis.com") => ({
  endpoint: `https://${servico}/fcm/send/${n}`,
  p256dh: "B".repeat(87),
  auth: "a".repeat(22),
});

test("lembrete sai uma vez, na hora certa e no fuso de quem marcou", async () => {
  await chamar("PUT", "/lembretes/aparelho", aparelho(1));
  const { corpo: c } = await chamar("POST", "/agenda", compromisso());
  assert.equal(await lembretes.enviarDevidos(), 0);

  // O relógio avança: faltam 59 minutos.
  const inicio = new Date(Date.now() + 59 * 60_000);
  await db.query("UPDATE compromissos SET inicio = $2 WHERE id = $1", [c.id, inicio]);
  assert.equal(await lembretes.enviarDevidos(), 1);
  assert.equal(await lembretes.enviarDevidos(), 0);
  assert.equal(avisos.length, 1);
  const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(inicio);
  assert.equal(avisos[0]!.aviso.titulo, "Culto de domingo");
  assert.ok(avisos[0]!.aviso.corpo.includes(hora) && avisos[0]!.aviso.corpo.endsWith("Igreja Central"), avisos[0]!.aviso.corpo);

  // Mudar o local não repete o lembrete; remarcar, sim.
  const mesmaHora = { inicio: inicio.toISOString() };
  await chamar("PUT", `/agenda/${c.id}`, compromisso({ ...mesmaHora, local: "Outro" }));
  assert.equal(await lembretes.enviarDevidos(), 0);
  await chamar("PUT", `/agenda/${c.id}`, compromisso({ inicio: daqui(300) }));
  await db.query("UPDATE compromissos SET inicio = now() + interval '30 minutes' WHERE id = $1", [c.id]);
  assert.equal(await lembretes.enviarDevidos(), 1);
  await chamar("DELETE", `/agenda/${c.id}`);
});

test("lembrete: não avisa do que já passou da hora ao marcar, repete se falhou e esquece aparelho que saiu", async () => {
  await chamar("POST", "/agenda", compromisso({ inicio: daqui(30) }));
  assert.equal(await lembretes.enviarDevidos(), 0);

  const { corpo: c } = await chamar("POST", "/agenda", compromisso());
  await db.query("UPDATE compromissos SET inicio = now() + interval '50 minutes' WHERE id = $1", [c.id]);
  resultadoDoPush = "falhou";
  assert.equal(await lembretes.enviarDevidos(), 1);
  resultadoDoPush = "sumiu";
  assert.equal(await lembretes.enviarDevidos(), 1);
  assert.equal(await lembretes.enviarDevidos(), 0);
  assert.deepEqual(await db.query("SELECT * FROM inscricoes_push"), []);
  assert.equal((await chamar("POST", "/lembretes/teste")).status, 502);
});

test("só aceita serviços de notificação conhecidos", async () => {
  assert.equal((await chamar("PUT", "/lembretes/aparelho", aparelho(2, "updates.push.services.mozilla.com"))).status, 204);
  assert.equal((await chamar("POST", "/lembretes/teste")).status, 204);
  for (const servico of ["localhost", "169.254.169.254", "fcm.googleapis.com.exemplo.com", "fcm.googleapis.com:8443", "x@interno"]) {
    assert.equal((await chamar("PUT", "/lembretes/aparelho", aparelho(3, servico))).status, 400, servico);
  }
  assert.equal((await chamar("PUT", "/lembretes/aparelho", { ...aparelho(3), endpoint: "http://fcm.googleapis.com/x" })).status, 400);
});

test("as chaves dos lembretes sobrevivem a reiniciar, e o servidor diz o que tem", async () => {
  const denovo = await criarLembretes(db, "https://example.com");
  assert.equal(denovo.chavePublica, lembretes.chavePublica);
  assert.deepEqual((await chamar("GET", "/recursos")).corpo, { ia: true, chave_push: lembretes.chavePublica });
  await chamar("PUT", "/marcacoes/JOH/3/16", { cor: "rosa" });
  assert.deepEqual((await chamar("GET", "/marcacoes")).corpo, [{ livro: "JOH", capitulo: 3, versiculo: 16, cor: "rosa" }]);
});
