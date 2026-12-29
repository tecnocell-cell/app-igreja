import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar } from "../src/db.js";
import { mensagemDoEsboco, type Esboco } from "../src/pulpito.js";
import { cadastrar } from "./cadastro.js";

// Texto inventado para o teste: o da coleção não pode entrar no repositório.
const esboco: Esboco = {
  n: "0007", vol: 1, sub: "Tema", titulo: "Título de teste", ref: "João 3:16", tempo: "30–40 min", formato: "Estudo de célula",
  contexto: "Contexto.", introducao: "Introdução.",
  pontos: [1, 2, 3].map((i) => ({ titulo: `Ponto ${i}`, ref: `João 3:${i}`, texto: `Texto ${i}.` })),
  frase: "Frase.", aplicacao: ["Um.", "Dois."], perguntas: ["Qual?"], apelo: "Apelo.", oracao: "Oração. Amém.",
};

test("o esboço vira mensagem com todo o texto, sem perder nenhuma parte", () => {
  const { mensagem, slides } = mensagemDoEsboco(esboco);
  assert.equal(mensagem.duracao_minutos, 40);
  assert.deepEqual(mensagem.topicos.map((t) => t.titulo), ["Introdução", "Ponto 1", "Ponto 2", "Ponto 3", "Aplicação", "Perguntas para conversar", "Apelo"]);
  const tudo = JSON.stringify(mensagem);
  for (const parte of ["Contexto.", "Introdução.", "Texto 1.", "Texto 2.", "Texto 3.", "João 3:2", "Frase.", "Um.", "Dois.", "Qual?", "Apelo.", "Oração. Amém."]) {
    assert.ok(tudo.includes(parte), parte);
  }
  const ids = new Set(mensagem.topicos.map((t) => t.id));
  assert.deepEqual(slides.filter((s) => s.titulo === "Aplicação").map((s) => s.texto), ["Um.", "Dois."]);
  assert.ok(slides.every((s) => ids.has(s.topico_id!)));
});

test("a coleção abre só para o e-mail do dono, e não para o presidente", async () => {
  const pasta = mkdtempSync(path.join(tmpdir(), "pulpito-"));
  mkdirSync(path.join(pasta, "pulpito"));
  writeFileSync(path.join(pasta, "pulpito", "pulpito.json"), JSON.stringify({ esbocos: [esboco] }));
  const db = await abrirPglite();
  await migrar(db);
  const ligar = async (donoDoPulpito?: string) => {
    const servidor = criarApp(db, { pastaMaterial: pasta, donoDoPulpito }).listen(0, "127.0.0.1");
    await new Promise((pronto) => servidor.once("listening", pronto));
    return { servidor, base: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api` };
  };
  const [{ servidor, base }, sem] = [await ligar(" Dono@Exemplo.com "), await ligar()];
  const pedir = (rota: string, cookie = "", method = "GET", raiz = base) => fetch(raiz + rota, { method, headers: { Cookie: cookie } });
  const conta = async (cookie: string, raiz = base) => ((await (await pedir("/conta", cookie, "GET", raiz)).json()) as { conta: { pulpito?: string } }).conta;
  try {
    const presidente = await cadastrar(db, base, "presidente@exemplo.com");
    const dono = await cadastrar(db, base, "dono@exemplo.com");
    for (const [rota, metodo] of [["/pulpito", "GET"], ["/pulpito/usados", "GET"], ["/pulpito/0007/usar", "POST"], ["/pulpito/anotacoes", "GET"], ["/pulpito/anotacoes/e0007", "PATCH"], ["/PULPITO", "GET"], ["/pulpito/", "GET"]] as const) {
      assert.equal((await pedir(rota, "", metodo)).status, 401, rota);
      assert.equal((await pedir(rota, presidente.cookie, metodo)).status, 404, rota);
      assert.equal((await pedir(rota, dono.cookie, metodo, sem.base)).status, 404, `${rota} sem dono configurado`);
    }
    assert.equal((await conta(presidente.cookie)).pulpito, undefined);
    assert.equal((await conta(dono.cookie, sem.base)).pulpito, undefined);
    assert.match((await conta(dono.cookie)).pulpito!, /^\w{12}$/);

    const colecao = await pedir("/pulpito", dono.cookie);
    assert.equal(colecao.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await colecao.json(), { esbocos: [esboco] });

    const anotar = async (chave: string, campos: object) => {
      const r = await fetch(`${base}/pulpito/anotacoes/${chave}`, { method: "PATCH", headers: { Cookie: dono.cookie, "Content-Type": "application/json" }, body: JSON.stringify(campos) });
      return [r.status, await r.json()];
    };
    assert.deepEqual(await anotar("s2027-01-03", { culto_em: "2027-01-03", obs: "Na sede" }), [200, { culto_em: "2027-01-03", obs: "Na sede" }]);
    assert.deepEqual(await anotar("s2027-01-03", { culto: "0007", obs: null }), [200, { culto_em: "2027-01-03", culto: "0007" }], "muda só o que veio");
    assert.equal((await anotar("s2027-01-03", { culto: "9999" }))[0], 404);
    assert.equal((await anotar("s2027-01-03", { culto_em: "ontem" }))[0], 400);
    assert.equal((await anotar("outra", { obs: "x" }))[0], 400);
    assert.deepEqual(await (await pedir("/pulpito/anotacoes", dono.cookie)).json(), { "s2027-01-03": { culto_em: "2027-01-03", culto: "0007" } });

    // Sem função de pregador, lê a coleção, mas não cria mensagem.
    await db.query("DELETE FROM funcoes WHERE usuario_id = $1", [dono.corpo.id]);
    assert.equal((await pedir("/pulpito/0007/usar", dono.cookie, "POST")).status, 403);
    await db.query("INSERT INTO funcoes (usuario_id, igreja_id, congregacao_id, funcao) SELECT usuario_id, igreja_id, congregacao_id, 'pregador' FROM membros WHERE usuario_id = $1", [dono.corpo.id]);

    assert.equal((await pedir("/pulpito/9999/usar", dono.cookie, "POST")).status, 404);
    assert.equal((await pedir("/pulpito/abc/usar", dono.cookie, "POST")).status, 400);
    const criada = await pedir("/pulpito/0007/usar", dono.cookie, "POST");
    assert.equal(criada.status, 201);
    const m = (await criada.json()) as { id: string; titulo: string; topicos: unknown[]; slides: { titulo: string }[] };
    assert.deepEqual([m.titulo, m.topicos.length, m.slides[0]!.titulo], ["Título de teste", 7, "Título de teste"]);
    assert.deepEqual(await (await pedir("/pulpito/usados", dono.cookie)).json(), [{ esboco: "0007", id: m.id, titulo: "Título de teste" }]);
    assert.equal((await pedir(`/mensagens/${m.id}`, presidente.cookie)).status, 404);
  } finally {
    for (const s of [servidor, sem.servidor]) {
      s.closeAllConnections();
      s.close();
    }
    await db.close();
    rmSync(pasta, { recursive: true });
  }
});
