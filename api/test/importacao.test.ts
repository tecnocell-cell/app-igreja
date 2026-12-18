import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { criarApp } from "../src/app.js";
import { montarRascunho, NOMES_DOS_LIVROS } from "../src/criacao.js";
import { cadastrar } from "./cadastro.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { criarCriadorComIa, criarImportadorComIa } from "../src/ia.js";
import { chamadas, dividir, montar, separarSemIa, type TopicoDoPlano } from "../src/importacao.js";

const PREGACAO = `O PODER NA FRAQUEZA
Texto: 2 Coríntios 12:7-10
Introdução
Todos nós escondemos alguma fraqueza.
1. O espinho que ficou
Paulo pediu três vezes, e o espinho não saiu (2 Co 12.8).
Ilustração: Um vaso rachado regava as flores do caminho.
Aplicação:
Conte a alguém a sua luta.
Ore por isso nesta semana.
2. A graça que basta
"A minha graça te basta."
Conclusão
Quando sou fraco, então é que sou forte.`;

const semIa = (texto: string) => {
  const trechos = dividir(texto);
  return montar(separarSemIa(trechos), trechos);
};

test("sem IA: separa título, texto base, tópicos, aplicação e ilustração", () => {
  const m = semIa(PREGACAO);
  assert.deepEqual([m.titulo, m.texto_base], ["O PODER NA FRAQUEZA", "2 Coríntios 12:7-10"]);
  assert.deepEqual(m.topicos.map((t) => t.titulo), ["Introdução", "O espinho que ficou", "A graça que basta", "Conclusão"]);
  const espinho = m.topicos[1]!;
  assert.equal(espinho.versiculo_base, "2 Co 12.8");
  assert.equal(espinho.observacao, "Paulo pediu três vezes, e o espinho não saiu (2 Co 12.8).");
  assert.equal(espinho.ilustracao, "Um vaso rachado regava as flores do caminho.");
  assert.equal(espinho.aplicacao, "Conte a alguém a sua luta.\n\nOre por isso nesta semana.");
  assert.equal(m.topicos[2]!.aplicacao, "");
});

test("sem IA: texto corrido vira um tópico e nenhuma palavra some", () => {
  const texto = "Irmãos, hoje quero falar de esperança. ".repeat(60) + "\nOs 12 discípulos eram 12. Deus co 5 pessoas.";
  const m = semIa(texto);
  assert.equal(m.topicos.length, 1);
  assert.equal(m.topicos[0]!.versiculo_base, "");
  const palavras = (s: string) => s.split(/\s+/).filter(Boolean);
  assert.deepEqual(palavras(m.topicos[0]!.observacao), palavras(texto));
});

test("sem IA: esboço de Word com subtítulo, leituras em caixa e várias referências no título", () => {
  const m = semIa(`TEMA: O ESPELHO
Subtítulo: O amor ao próximo
Introdução
Quebra de paradigma: medimos a fé pela frequência aos cultos.
Leitura Base — 1 João 4:20
"Quem não ama o seu irmão, a quem vê, não pode amar a Deus."
1. O teste da realidade (1 João 4:20)
A geometria da cruz (Mt 22:37): o amor a Deus e ao próximo formam a cruz.
1) Colhemos o que plantamos: quem semeia discórdia não colhe paz.
2) Colhemos depois de plantar.
2. O veneno da língua (Tiago 4:11-12 e Tiago 3:9-10)
A língua fere.`);
  assert.deepEqual([m.titulo, m.texto_base], ["O ESPELHO", "1 João 4:20"]);
  assert.deepEqual(m.topicos.map((t) => [t.titulo, t.versiculo_base]), [
    ["Introdução", "1 João 4:20"],
    ["O teste da realidade", "1 João 4:20"],
    ["O veneno da língua", "Tiago 4:11-12 e Tiago 3:9-10"],
  ]);
  assert.equal(m.topicos[0]!.notas, "Subtítulo: O amor ao próximo");
  assert.match(m.topicos[0]!.observacao, /cultos\.\n\nLeitura Base — 1 João 4:20\n"Quem/);
  assert.equal(m.topicos[1]!.notas, "", "o título não se repete nas notas");
  assert.deepEqual(chamadas(m.topicos[1]!.observacao), ["A geometria da cruz"]);
});

const topico = (campos: Partial<TopicoDoPlano>): TopicoDoPlano => ({
  titulo: "T", versiculo_base: "", frase_chave: "", observacao: [], aplicacao: [], ilustracao: [], ...campos,
});

test("o que ninguém classificou vai para as notas; repetidos e números inventados são ignorados", () => {
  const trechos = dividir("Título\nUm\nDois\nTrês\nQuatro");
  const m = montar(
    { titulo: "Título", texto_base: "João 3:16", topicos: [topico({ observacao: [1, 99, -1] }), topico({ observacao: [1, 3], versiculo_base: "Rm 8:1" })] },
    trechos,
  );
  assert.deepEqual(m.topicos.map((t) => [t.observacao, t.notas]), [["Um", "Dois"], ["Três", "Quatro"]]);
  assert.deepEqual([m.texto_base, m.topicos[1]!.versiculo_base], ["", ""], "referência que não está no texto não entra");
});

test("campo cheio continua em outro tópico, dentro dos limites", () => {
  const texto = Array.from({ length: 900 }, (_, i) => `Linha ${i} ${"palavra ".repeat(5)}fim.`).join("\n");
  const m = semIa(texto);
  assert.ok(m.topicos.length > 1);
  assert.ok(m.topicos.every((t) => t.observacao.length <= 20_000));
  assert.equal(m.topicos.map((t) => t.observacao).join("\n\n"), texto.replaceAll("\n", "\n\n"));
});

const pastaBiblia = fileURLToPath(new URL("../../web/public", import.meta.url));
let db: Db;
let servidores: Server[];
let base: string;
let cookie: string;
let pedidoDaIa: any;
let respostaDaIa: unknown;
let motivo = "end_turn";
const escutar = (s: Server) => new Promise<number>((ok) => s.listen(0, "127.0.0.1", () => ok((s.address() as AddressInfo).port)));

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  const ia = createServer((req, res) => {
    let corpo = "";
    req.on("data", (p) => (corpo += p));
    req.on("end", () => {
      pedidoDaIa = JSON.parse(corpo);
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({
        id: "m", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: motivo,
        content: [{ type: "text", text: JSON.stringify(respostaDaIa) }], usage: { input_tokens: 1, output_tokens: 1 },
      }));
    });
  });
  const cliente = new Anthropic({ apiKey: "teste", baseURL: `http://127.0.0.1:${await escutar(ia)}` });
  const comIa = createServer(criarApp(db, { importarComIa: criarImportadorComIa(undefined, cliente), criarComIa: criarCriadorComIa(pastaBiblia, undefined, cliente) }));
  const semIaNoServidor = createServer(criarApp(db));
  servidores = [ia, comIa, semIaNoServidor];
  base = `http://127.0.0.1:${await escutar(comIa)}/api`;
  semBase = `http://127.0.0.1:${await escutar(semIaNoServidor)}/api`;
  cookie = await novaConta("ana@exemplo.com");
});
let semBase: string;
after(async () => {
  for (const s of servidores) {
    s.closeAllConnections();
    s.close();
  }
  await db.close();
});
async function chamar(metodo: string, rota: string, corpo?: unknown, { quem = cookie, onde = base } = {}) {
  const r = await fetch(onde + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: quem },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: r.status, corpo: await r.json().catch(() => null), cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const novaConta = async (email: string) => (await cadastrar(db, base, email)).cookie;
const total = async () => (await chamar("GET", "/mensagens")).corpo.length;

test("rota: importa sem IA, com slides e texto original, só para quem importou", async () => {
  const { status, corpo: m } = await chamar("POST", "/mensagens/importar", { texto: PREGACAO, com_ia: false });
  assert.equal(status, 201);
  assert.equal(m.texto_original, PREGACAO);
  assert.deepEqual(m.topicos.map((t: any) => t.ordem), [1, 2, 3, 4]);
  assert.equal(m.slides.length, 5);
  assert.equal(m.slides[2].topico_id, m.topicos[1].id);
  assert.equal("texto_original" in (await chamar("GET", "/mensagens")).corpo[0], false, "a lista continua leve");
  const bia = await novaConta("bia@exemplo.com");
  assert.equal((await chamar("GET", `/mensagens/${m.id}`, undefined, { quem: bia })).status, 404);
});

test("rota: recusa texto vazio, grande demais, sem login e IA desligada", async () => {
  const enviar = (texto: string, com_ia = false, o = {}) => chamar("POST", "/mensagens/importar", { texto, com_ia }, o);
  assert.equal((await enviar(" 12 \n ")).status, 400);
  assert.equal((await enviar("a".repeat(80_001))).status, 400);
  assert.equal((await enviar("ã\n".repeat(40_000))).status, 201, "o maior texto permitido cabe no corpo do pedido");
  assert.equal((await enviar("oi", false, { quem: "" })).status, 401);
  assert.equal((await enviar("oi", true, { onde: semBase })).status, 503);
});

test("IA: os campos trazem o texto do pregador, e os slides seguem os tópicos", async () => {
  respostaDaIa = {
    titulo: "O poder na fraqueza",
    texto_base: "2 Coríntios 12:7-10",
    topicos: [
      { titulo: "O espinho", versiculo_base: "2 Coríntios 12:8", frase_chave: "O espinho ficou", observacao: [4, 6], aplicacao: [9], ilustracao: [7] },
      { titulo: "A graça", versiculo_base: "Romanos 8:99", frase_chave: "", observacao: [12], aplicacao: [], ilustracao: [] },
    ],
    slides: [{ topico: 2, titulo: "Graça", subtitulo: "", texto: "Basta", fundo: "mar" }],
  };
  const { status, corpo: m } = await chamar("POST", "/mensagens/importar", { texto: PREGACAO, com_ia: true });
  assert.equal(status, 201, JSON.stringify(m));
  assert.equal(m.topicos[0].ilustracao, "Um vaso rachado regava as flores do caminho.");
  assert.equal(m.topicos[0].aplicacao, "Conte a alguém a sua luta.");
  assert.match(m.topicos[0].notas, /Ore por isso nesta semana/);
  assert.equal(m.topicos[1].versiculo_base, "");
  assert.match(m.topicos[1].notas, /Quando sou fraco/);
  assert.equal(m.slides[0].topico_id, m.topicos[1].id);
  assert.match(pedidoDaIa.messages[0].content, /\[7\] Ilustração: Um vaso/);
  assert.equal(JSON.stringify(pedidoDaIa).includes("ana@exemplo.com"), false);
});

test("IA: resposta incompleta ou recusada não cria mensagem", async () => {
  const antes = await total();
  const boa = respostaDaIa as object;
  for (const [resposta, por, esperado] of [
    [{ ...boa, topicos: [] }, "end_turn", 502],
    [{ titulo: "x" }, "end_turn", 502],
    [boa, "max_tokens", 502],
    [boa, "refusal", 422],
  ] as const) {
    respostaDaIa = resposta;
    motivo = por;
    assert.equal((await chamar("POST", "/mensagens/importar", { texto: PREGACAO, com_ia: true })).status, esperado);
  }
  assert.equal(await total(), antes);
});

const PEDIDO = { tema: "Daniel na cova dos leões", texto: "", publico: "jovens", objetivo: "confiar em Deus", minutos: 30 };
const passagem = (livro: string, capitulo: number, de: number, ate = de) => ({ livro, capitulo, de, ate });

test("pelo tema: o texto bíblico vem do app, e passagem que não existe fica de fora", async () => {
  motivo = "end_turn";
  respostaDaIa = {
    titulo: "Fiel na cova",
    texto_base: passagem("Daniel", 6, 10, 23),
    topicos: [
      { titulo: "Introdução", passagem: null, frase_chave: "", explicacao: "Todos têm medo.", apoio: [], aplicacao: "", ilustracao: "" },
      { titulo: "Ele orava", passagem: passagem("Daniel", 6, 10), frase_chave: "Ore sempre", explicacao: "Era o costume dele.", apoio: [passagem("João", 11, 35), passagem("Judas", 2, 1)], aplicacao: "Ore hoje.", ilustracao: "Imagine uma janela." },
      { titulo: "Conclusão", passagem: passagem("Daniel", 6, 99), frase_chave: "", explicacao: "Confie.", apoio: [], aplicacao: "", ilustracao: "" },
    ],
    slides: [{ topico: 2, titulo: "Ore", subtitulo: "", texto: "", fundo: "noite" }],
  };
  const { status, corpo: m } = await chamar("POST", "/mensagens/criar-pelo-tema", PEDIDO);
  assert.equal(status, 201, JSON.stringify(m));
  assert.deepEqual([m.titulo, m.texto_base, m.duracao_minutos, m.texto_original], ["Fiel na cova", "Daniel 6:10-23", 30, ""]);
  const daniel = JSON.parse(await readFile(`${pastaBiblia}/biblia/DAN.json`, "utf8"));
  assert.equal(m.topicos[1].versiculo_base, "Daniel 6:10");
  assert.ok(m.topicos[1].observacao.startsWith(`“${daniel[5][9]}” (Daniel 6:10)\n\nEra o costume dele.`));
  assert.match(m.topicos[1].observacao, /\(João 11:35\)$/, "Judas 2 não existe");
  assert.equal(m.topicos[2].versiculo_base, "");
  assert.match(m.topicos[0].notas, /Rascunho feito com IA[^]*Público: jovens/);
  assert.equal(m.slides[0].topico_id, m.topicos[1].id);
  assert.equal(JSON.stringify(pedidoDaIa).includes("ana@exemplo.com"), false);
});

test("pelo tema: pedido vazio, sem login, IA desligada e resposta pela metade", async () => {
  const antes = await total();
  const enviar = (campos = {}, o = {}) => chamar("POST", "/mensagens/criar-pelo-tema", { ...PEDIDO, ...campos }, o);
  assert.equal((await enviar({ tema: " " })).status, 400);
  assert.equal((await enviar({ minutos: 500 })).status, 400);
  assert.equal((await enviar({}, { quem: "" })).status, 401);
  assert.equal((await enviar({}, { onde: semBase })).status, 503);
  motivo = "max_tokens";
  assert.equal((await enviar()).status, 502);
  assert.equal(await total(), antes);
});

test("todo nome de livro leva a um arquivo da Bíblia", async () => {
  const vazio = { titulo: "T", frase_chave: "", explicacao: "x", apoio: [], aplicacao: "", ilustracao: "" };
  const m = await montarRascunho(
    pastaBiblia,
    { titulo: "T", texto_base: { livro: "Judas", capitulo: 1, de: 1, ate: 1 }, topicos: NOMES_DOS_LIVROS.slice(0, 20).map((livro) => ({ ...vazio, passagem: { livro, capitulo: 1, de: 1, ate: 1 } })) },
    PEDIDO,
  );
  assert.equal(m.topicos.filter((t) => t.versiculo_base).length, 20);
  for (const livro of NOMES_DOS_LIVROS) {
    const { texto_base } = await montarRascunho(pastaBiblia, { titulo: "T", texto_base: { livro, capitulo: 1, de: 1, ate: 1 }, topicos: [] }, PEDIDO);
    assert.equal(texto_base, `${livro} 1:1`);
  }
  assert.equal(NOMES_DOS_LIVROS.length, 66);
});
