import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { cadastrar } from "./cadastro.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";

let db: Db;
let servidor: Server;
let base: string;
let ana: string;

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  ana = await novaConta("ana@exemplo.com");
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
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

const novaConta = async (email: string) => (await cadastrar(db, base, email)).cookie;

async function novaMensagem(cookie = ana) {
  const { corpo: m } = await chamar("POST", "/mensagens", { titulo: "Graça", texto_base: "2 Co 12:9" }, cookie);
  const topicos: string[] = [];
  for (const titulo of ["Um", "Dois"]) {
    const campos = { titulo, frase_chave: `Frase ${titulo}`, versiculo_base: "Jo 3:16", notas: "SEGREDO", observacao: "SEGREDO" };
    topicos.push((await chamar("POST", `/mensagens/${m.id}/topicos`, campos, cookie)).corpo.id);
  }
  return { id: m.id as string, topicos };
}

/** Abre um fluxo ao vivo e entrega os avisos um a um. */
async function ouvir(rota: string, cookie = ana) {
  const controle = new AbortController();
  const r = await fetch(base + rota, { headers: { Cookie: cookie }, signal: controle.signal });
  if (!r.ok) return { status: r.status, fechar() {}, proximo: () => Promise.reject(new Error("fechado")) };
  const leitor = r.body!.pipeThrough(new TextDecoderStream()).getReader();
  let resto = "";
  async function proximo(tipo?: string): Promise<{ evento: string; dados: any } | undefined> {
    for (;;) {
      const fim = resto.indexOf("\n\n");
      if (fim >= 0) {
        const [, evento, dados] = /^event: (.*)\ndata: (.*)$/.exec(resto.slice(0, fim))!;
        resto = resto.slice(fim + 2);
        if (tipo && evento !== tipo) continue;
        return { evento: evento!, dados: JSON.parse(dados!) };
      }
      const { value, done } = await leitor.read();
      if (done) return undefined;
      resto += value;
    }
  }
  return { status: r.status, proximo, fechar: () => controle.abort() };
}

const parear = async (codigo: string) => (await chamar("POST", "/telao/parear", { codigo })).corpo.id as string;
const mostrar = (conteudo: object, apagado = false, cookie = ana) => chamar("PUT", "/projecao", { apagado, conteudo }, cookie);

test("pareia pelo código e acompanha capa, tópico, versículo e tela preta", async () => {
  const { id, topicos } = await novaMensagem();
  const { corpo: inicio } = await chamar("POST", "/projecao", { mensagem_id: id });
  assert.match(inicio.codigo, /^\d{6}$/);
  assert.equal(inicio.telas, 0);

  const telaoId = await parear(inicio.codigo);
  const telao = await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-0001`);
  assert.deepEqual((await telao.proximo())!.dados.slide, { tipo: "capa", titulo: "Graça", texto_base: "2 Co 12:9" });

  await mostrar({ tipo: "topico", topico_id: topicos[1] });
  const aviso = (await telao.proximo())!;
  assert.deepEqual(aviso.dados.slide, { tipo: "topico", titulo: "Dois", versiculo_base: "Jo 3:16", frase_chave: "Frase Dois" });
  assert.equal(JSON.stringify(aviso).includes("SEGREDO"), false);

  const versiculo = { tipo: "versiculo", referencia: "João 3:16", versos: [{ numero: 16, texto: "Porque Deus…" }] };
  await mostrar(versiculo);
  assert.deepEqual((await telao.proximo())!.dados.slide, versiculo);

  const { corpo } = await mostrar(versiculo, true);
  assert.deepEqual((await telao.proximo())!.dados.slide, { tipo: "apagado" });
  assert.deepEqual([corpo.apagado, corpo.conteudo], [true, versiculo]);

  // Quem se reconecta recebe na hora o estado atual, com a mesma versão.
  telao.fechar();
  await mostrar({ tipo: "topico", topico_id: topicos[0] });
  const deVolta = await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-0001`);
  assert.equal((await deVolta.proximo())!.dados.slide.titulo, "Um");
  deVolta.fechar();
});

test("quem prega sabe quantas telas há, e a reconexão não conta em dobro", async () => {
  const { id } = await novaMensagem();
  const { corpo } = await chamar("POST", "/projecao", { mensagem_id: id });
  const telaoId = await parear(corpo.codigo);
  const controle = await ouvir("/projecao/eventos?aparelho=tablet-01", ana);
  assert.equal((await controle.proximo("controle"))!.dados.codigo, corpo.codigo);

  const antiga = await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-aaaa`);
  assert.equal((await controle.proximo("telas"))!.dados.telas, 1);
  const nova = await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-aaaa`);
  assert.equal((await controle.proximo("telas"))!.dados.telas, 0);
  assert.equal((await controle.proximo("telas"))!.dados.telas, 1);
  const outra = await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-bbbb`);
  assert.equal((await controle.proximo("telas"))!.dados.telas, 2);

  assert.equal((await chamar("POST", `/telao/${telaoId}/pulso?aparelho=telao-bbbb`, undefined)).status, 204);
  outra.fechar();
  assert.equal((await controle.proximo("telas"))!.dados.telas, 1);
  assert.equal((await chamar("POST", `/telao/${telaoId}/pulso?aparelho=telao-bbbb`, undefined)).status, 410);
  antiga.fechar();
  nova.fechar();
  controle.fechar();
});

test("trocar de mensagem mantém o telão pareado; repetir o início não muda nada", async () => {
  const uma = await novaMensagem();
  const outra = await novaMensagem();
  const { corpo: a } = await chamar("POST", "/projecao", { mensagem_id: uma.id });
  const telao = await ouvir(`/telao/${await parear(a.codigo)}/eventos?aparelho=telao-0001`);
  await telao.proximo();
  await mostrar({ tipo: "topico", topico_id: uma.topicos[0] });
  assert.equal((await telao.proximo())!.dados.slide.titulo, "Um");

  const { corpo: repetida } = await chamar("POST", "/projecao", { mensagem_id: uma.id });
  assert.deepEqual([repetida.codigo, repetida.conteudo.tipo], [a.codigo, "topico"]);
  assert.equal((await telao.proximo())!.dados.slide.titulo, "Um");

  const { corpo: b } = await chamar("POST", "/projecao", { mensagem_id: outra.id });
  assert.equal(b.codigo, a.codigo);
  assert.equal((await telao.proximo())!.dados.slide.tipo, "capa");
  assert.equal((await mostrar({ tipo: "topico", topico_id: uma.topicos[0] })).status, 409);
  telao.fechar();
});

test("encerrar, ou excluir a mensagem, avisa o telão e invalida o código", async () => {
  for (const encerrar of [
    () => chamar("DELETE", "/projecao"),
    (id: string) => chamar("DELETE", `/mensagens/${id}`),
  ]) {
    const { id } = await novaMensagem();
    const { corpo } = await chamar("POST", "/projecao", { mensagem_id: id });
    const telaoId = await parear(corpo.codigo);
    const telao = await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-0001`);
    await telao.proximo();
    assert.equal((await encerrar(id)).status, 204);
    assert.equal((await telao.proximo())!.evento, "fim");
    assert.equal(await telao.proximo(), undefined);
    assert.equal((await chamar("GET", `/telao/${telaoId}`, undefined)).status, 404);
    assert.equal((await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-0001`)).status, 404);
    assert.equal((await chamar("POST", "/telao/parear", { codigo: corpo.codigo })).status, 404);
    assert.equal((await chamar("GET", "/projecao")).corpo, null);
    assert.equal((await mostrar({ tipo: "capa" })).status, 404);
  }
});

test("projeção vencida deixa de valer e dá lugar a outra", async () => {
  const { id } = await novaMensagem();
  const { corpo } = await chamar("POST", "/projecao", { mensagem_id: id });
  await db.query("UPDATE sessoes_projecao SET expira_em = now() - interval '1 minute' WHERE ativa");
  assert.equal((await chamar("GET", "/projecao")).corpo, null);
  assert.equal((await chamar("POST", "/telao/parear", { codigo: corpo.codigo })).status, 404);
  const nova = await Promise.all([1, 2, 3].map(() => chamar("POST", "/projecao", { mensagem_id: id })));
  assert.equal(new Set(nova.map((n) => n.corpo.codigo)).size, 1);
});

test("uma pessoa não comanda nem projeta o que é de outra", async () => {
  const { id, topicos } = await novaMensagem();
  await chamar("POST", "/projecao", { mensagem_id: id });
  const bia = await novaConta("bia@exemplo.com");
  assert.equal((await chamar("POST", "/projecao", { mensagem_id: id }, bia)).status, 404);
  assert.equal((await chamar("GET", "/projecao", undefined, bia)).corpo, null);
  const dela = await novaMensagem(bia);
  await chamar("POST", "/projecao", { mensagem_id: dela.id }, bia);
  assert.equal((await mostrar({ tipo: "topico", topico_id: topicos[0] }, false, bia)).status, 409);
  await chamar("DELETE", "/projecao", undefined, bia);
  assert.equal((await chamar("GET", "/projecao")).corpo.mensagem_id, id);
  assert.equal((await chamar("GET", "/projecao", undefined, "")).status, 401);
  assert.equal((await ouvir("/projecao/eventos?aparelho=tablet-01", "")).status, 401);
});

test("o telão só abre para quem entrou e já foi aprovado; não precisa ser pregador", async () => {
  const { id } = await novaMensagem();
  const { corpo } = await chamar("POST", "/projecao", { mensagem_id: id });
  const telaoId = await parear(corpo.codigo);
  const tentar = async (cookie: string) => [
    (await chamar("POST", "/telao/parear", { codigo: corpo.codigo }, cookie)).status,
    (await chamar("GET", `/telao/${telaoId}`, undefined, cookie)).status,
    (await chamar("POST", `/telao/${telaoId}/pulso?aparelho=telao-cccc`, undefined, cookie)).status,
  ];
  assert.deepEqual(await tentar(""), [401, 401, 401]);
  assert.equal((await ouvir(`/telao/${telaoId}/eventos?aparelho=telao-cccc`, "")).status, 401);

  const caio = await novaConta("caio@exemplo.com");
  const situacao = (s: string) => db.query("UPDATE membros SET situacao = $1 WHERE usuario_id = (SELECT id FROM usuarios WHERE email = 'caio@exemplo.com')", [s]);
  await db.query("DELETE FROM funcoes WHERE usuario_id = (SELECT id FROM usuarios WHERE email = 'caio@exemplo.com')");
  assert.deepEqual(await tentar(caio), [200, 200, 410]);
  await situacao("bloqueado");
  assert.deepEqual(await tentar(caio), [403, 403, 403]);
});

test("recusa estados inválidos e trava quem fica chutando códigos", async () => {
  const { id } = await novaMensagem();
  await chamar("POST", "/projecao", { mensagem_id: id });
  assert.equal((await mostrar({ tipo: "html", html: "x" })).status, 400);
  assert.equal((await mostrar({ tipo: "versiculo", referencia: "x", versos: [] })).status, 400);
  assert.equal((await chamar("POST", "/telao/parear", { codigo: "12a456" })).status, 400);
  const respostas = await Promise.all(
    Array.from({ length: 31 }, () => chamar("POST", "/telao/parear", { codigo: "000000" })),
  );
  assert.ok(respostas.some((r) => r.status === 429));
});
