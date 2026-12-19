import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { criarContas } from "../src/contas.js";
import { cadastrar, preencherFicha } from "./cadastro.js";
import { abrirPglite, abrirPostgres, migrar, type Db } from "../src/db.js";

let db: Db;
let servidor: Server;
let base: string;
let cookieDaAna = "";

const ana = { email: "ana@exemplo.com", senha: "senha-da-ana" };

before(async () => {
  // TEST_DATABASE_URL permite rodar a mesma suíte num PostgreSQL de verdade (use um banco vazio).
  const url = process.env.TEST_DATABASE_URL;
  db = url ? await abrirPostgres(url) : await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  // Dados de antes de existir login, que a primeira conta deve assumir.
  await db.exec(`INSERT INTO mensagens (titulo) VALUES ('Antiga');
                 INSERT INTO marcacoes (livro, capitulo, versiculo, cor) VALUES ('GEN', 1, 1, 'rosa')`);
  cookieDaAna = (await chamar("POST", "/conta", ana)).cookie;
  await preencherFicha(base, cookieDaAna);
});

after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

async function chamar(metodo: string, rota: string, corpo?: unknown, cookie = cookieDaAna, extras = {}) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie, ...extras },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  const setCookie = r.headers.get("set-cookie") ?? "";
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, setCookie, cookie: setCookie.split(";")[0]! };
}

async function mensagemCom(...titulos: string[]) {
  const { corpo: mensagem } = await chamar("POST", "/mensagens", { titulo: "A graça que basta" });
  const ids: string[] = [];
  for (const titulo of titulos) {
    ids.push((await chamar("POST", `/mensagens/${mensagem.id}/topicos`, { titulo })).corpo.id);
  }
  return { id: mensagem.id as string, ids };
}

const ordemDe = async (id: string) =>
  (await chamar("GET", `/mensagens/${id}`)).corpo.topicos.map((t: { titulo: string; ordem: number }) => [t.titulo, t.ordem]);

test("migrar de novo não reaplica nada", async () => {
  assert.deepEqual(await migrar(db), []);
});

test("cria, lê, edita e exclui mensagem", async () => {
  const criada = await chamar("POST", "/mensagens", { titulo: "  O bom pastor ", texto_base: "João 10:11" });
  assert.equal(criada.status, 201);
  assert.equal(criada.corpo.titulo, "O bom pastor");
  assert.equal(criada.corpo.duracao_minutos, 40);

  const rota = `/mensagens/${criada.corpo.id}`;
  const editada = await chamar("PATCH", rota, { duracao_minutos: 25 });
  assert.equal(editada.corpo.duracao_minutos, 25);
  assert.equal(editada.corpo.texto_base, "João 10:11");

  assert.equal((await chamar("DELETE", rota)).status, 204);
  assert.equal((await chamar("GET", rota)).status, 404);
});

test("rejeita dados inválidos", async () => {
  assert.equal((await chamar("POST", "/mensagens", { titulo: "   " })).status, 400);
  assert.equal((await chamar("POST", "/mensagens", { titulo: "x", id: "y" })).status, 400);
  assert.equal((await chamar("GET", "/mensagens/abc")).status, 400);
  const { id } = await mensagemCom();
  assert.equal((await chamar("PATCH", `/mensagens/${id}`, {})).status, 400);
  assert.equal((await chamar("PATCH", `/mensagens/${id}`, { duracao_minutos: 0 })).status, 400);
});

test("busca por título ou texto base, tratando % como texto", async () => {
  await chamar("POST", "/mensagens", { titulo: "Fé 100% provada", texto_base: "Tiago 1:3" });
  const titulos = async (q: string) =>
    (await chamar("GET", `/mensagens?busca=${encodeURIComponent(q)}`)).corpo.map((m: { titulo: string }) => m.titulo);
  assert.deepEqual(await titulos("tiago"), ["Fé 100% provada"]);
  assert.deepEqual(await titulos("0% p"), ["Fé 100% provada"]);
  assert.deepEqual(await titulos("%%"), []);
});

test("guarda todos os campos do tópico", async () => {
  const { id } = await mensagemCom();
  const campos = {
    titulo: "Contexto",
    versiculo_base: "2 Coríntios 12:9",
    observacao: "a",
    aplicacao: "b",
    ilustracao: "c",
    frase_chave: "d",
    notas: "e ",
  };
  const { corpo: topico } = await chamar("POST", `/mensagens/${id}/topicos`, campos);
  for (const [campo, valor] of Object.entries(campos)) assert.equal(topico[campo], valor);
  const { corpo: editado } = await chamar("PATCH", `/topicos/${topico.id}`, { notas: "novo" });
  assert.equal(editado.notas, "novo");
  assert.equal(editado.observacao, "a");
});

test("reordena tópicos", async () => {
  const { id, ids } = await mensagemCom("A", "B", "C");
  const [a, b, c] = ids;
  const r = await chamar("PUT", `/mensagens/${id}/topicos/ordem`, { ids: [c, a, b] });
  assert.equal(r.status, 200);
  assert.deepEqual(await ordemDe(id), [["C", 1], ["A", 2], ["B", 3]]);
});

test("recusa ordem incompleta, repetida ou de outra mensagem", async () => {
  const { id, ids } = await mensagemCom("A", "B");
  const outra = await mensagemCom("X");
  const rota = `/mensagens/${id}/topicos/ordem`;
  for (const lista of [[ids[0]], [ids[0], ids[0]], [ids[0], outra.ids[0]]]) {
    assert.equal((await chamar("PUT", rota, { ids: lista })).status, 409);
  }
  assert.deepEqual(await ordemDe(id), [["A", 1], ["B", 2]]);
});

test("excluir um tópico fecha o buraco na ordem", async () => {
  const { id, ids } = await mensagemCom("A", "B", "C");
  assert.equal((await chamar("DELETE", `/topicos/${ids[1]}`)).status, 204);
  assert.deepEqual(await ordemDe(id), [["A", 1], ["C", 2]]);
});

test("tópicos criados ao mesmo tempo recebem ordens diferentes", async () => {
  const { id } = await mensagemCom();
  await Promise.all(Array.from({ length: 8 }, () => chamar("POST", `/mensagens/${id}/topicos`, {})));
  assert.deepEqual((await ordemDe(id)).map((t: [string, number]) => t[1]), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("excluir a mensagem leva os tópicos junto", async () => {
  const { id, ids } = await mensagemCom("A");
  await chamar("DELETE", `/mensagens/${id}`);
  assert.equal((await chamar("PATCH", `/topicos/${ids[0]}`, { titulo: "z" })).status, 404);
});

test("marca, troca a cor e desmarca versículos", async () => {
  const ler = async () => (await chamar("GET", "/marcacoes/JOH/3")).corpo;
  assert.deepEqual(await ler(), []);
  assert.equal((await chamar("PUT", "/marcacoes/JOH/3/16", { cor: "amarelo" })).status, 204);
  await chamar("PUT", "/marcacoes/JOH/3/16", { cor: "verde" });
  await chamar("PUT", "/marcacoes/JOH/4/1", { cor: "rosa" });
  assert.deepEqual(await ler(), [{ versiculo: 16, cor: "verde" }]);
  assert.equal((await chamar("DELETE", "/marcacoes/JOH/3/16")).status, 204);
  assert.deepEqual(await ler(), []);
  assert.equal((await chamar("PUT", "/marcacoes/JOH/3/16", { cor: "azul" })).status, 400);
  assert.equal((await chamar("PUT", "/marcacoes/joao/3/16", { cor: "rosa" })).status, 400);
  assert.equal((await chamar("PUT", "/marcacoes/JOH/3/999", { cor: "rosa" })).status, 400);
});

test("sem login, só a situação da conta responde", async () => {
  for (const [metodo, rota] of [
    ["GET", "/mensagens"],
    ["POST", "/mensagens"],
    ["GET", "/marcacoes/JOH/3"],
    ["PUT", "/conta/senha"],
    ["DELETE", "/topicos/00000000-0000-4000-8000-000000000000"],
  ] as const) {
    assert.equal((await chamar(metodo, rota, metodo === "GET" ? undefined : {}, "")).status, 401, rota);
  }
  assert.equal((await chamar("GET", "/mensagens", undefined, `pregador_sessao=${"x".repeat(43)}`)).status, 401);
  assert.deepEqual((await chamar("GET", "/conta", undefined, "")).corpo, {
    conta: null,
    primeira: false,
  });
  assert.equal((await chamar("GET", "/conta")).corpo.conta.email, ana.email);
});

test("a primeira conta assume os dados antigos; as outras começam vazias", async () => {
  assert.equal((await chamar("GET", "/mensagens?busca=Antiga")).corpo.length, 1);
  assert.deepEqual((await chamar("GET", "/marcacoes/GEN/1")).corpo, [{ versiculo: 1, cor: "rosa" }]);
  const { cookie } = await cadastrar(db, base, "vazia@exemplo.com");
  assert.deepEqual((await chamar("GET", "/mensagens", undefined, cookie)).corpo, []);
  assert.deepEqual((await chamar("GET", "/marcacoes/GEN/1", undefined, cookie)).corpo, []);
});

test("uma pessoa não lê nem altera o que é de outra", async () => {
  const { cookie: bia } = await cadastrar(db, base, "bia@exemplo.com", "senha-da-bia");
  const { id, ids } = await mensagemCom("A", "B");
  for (const [metodo, rota, corpo] of [
    ["GET", `/mensagens/${id}`, undefined],
    ["PATCH", `/mensagens/${id}`, { titulo: "x" }],
    ["DELETE", `/mensagens/${id}`, undefined],
    ["POST", `/mensagens/${id}/topicos`, {}],
    ["PUT", `/mensagens/${id}/topicos/ordem`, { ids: [ids[1], ids[0]] }],
    ["PATCH", `/topicos/${ids[0]}`, { titulo: "x" }],
    ["DELETE", `/topicos/${ids[0]}`, undefined],
  ] as const) {
    assert.equal((await chamar(metodo, rota, corpo, bia)).status, 404, `${metodo} ${rota}`);
  }
  assert.equal((await chamar("POST", "/mensagens", { titulo: "x", usuario_id: id }, bia)).status, 400);
  assert.deepEqual(await ordemDe(id), [["A", 1], ["B", 2]]);
  assert.equal("usuario_id" in (await chamar("GET", `/mensagens/${id}`)).corpo, false);

  // O mesmo versículo pode ter uma cor para cada pessoa.
  await chamar("PUT", "/marcacoes/PSA/23/1", { cor: "verde" });
  await chamar("PUT", "/marcacoes/PSA/23/1", { cor: "rosa" }, bia);
  await chamar("DELETE", "/marcacoes/PSA/23/1", undefined, bia);
  assert.deepEqual((await chamar("GET", "/marcacoes/PSA/23")).corpo, [{ versiculo: 1, cor: "verde" }]);
});

test("cadastro valida, normaliza o e-mail e não repete conta", async () => {
  assert.equal((await chamar("POST", "/conta", { email: "x", senha: "12345678" }, "")).status, 400);
  assert.equal((await chamar("POST", "/conta", { email: "c@exemplo.com", senha: "1234567" }, "")).status, 400);
  assert.equal((await chamar("POST", "/conta", { email: " ANA@Exemplo.com ", senha: "12345678" }, "")).status, 409);
});

test("entra e sai; o cookie não é legível pela página e o banco não guarda senha nem token", async () => {
  const entrou = await chamar("POST", "/conta/entrar", { ...ana, email: "Ana@exemplo.com" }, "");
  assert.equal(entrou.status, 200);
  assert.match(entrou.setCookie, /HttpOnly/);
  assert.match(entrou.setCookie, /SameSite=Lax/);
  assert.equal("senha_hash" in entrou.corpo, false);

  const [usuario] = await db.query<{ senha_hash: string }>("SELECT senha_hash FROM usuarios WHERE email = $1", [ana.email]);
  assert.match(usuario!.senha_hash, /^scrypt\$/);
  assert.equal(usuario!.senha_hash.includes(ana.senha), false);

  assert.equal((await chamar("POST", "/conta/sair", undefined, entrou.cookie)).status, 204);
  assert.equal((await chamar("GET", "/mensagens", undefined, entrou.cookie)).status, 401);
  assert.equal((await chamar("GET", "/mensagens")).status, 200);
});

test("senha errada e conta inexistente dão a mesma resposta", async () => {
  const errada = await chamar("POST", "/conta/entrar", { ...ana, senha: "errada" }, "");
  const ninguem = await chamar("POST", "/conta/entrar", { email: "ninguem@exemplo.com", senha: "errada" }, "");
  assert.equal(errada.status, 403);
  assert.deepEqual([errada.status, errada.corpo], [ninguem.status, ninguem.corpo]);
});

test("trava depois de muitas senhas erradas, mesmo ao mesmo tempo", async () => {
  const alvo = { email: "alvo@exemplo.com", senha: "senha-certa" };
  await cadastrar(db, base, alvo.email, alvo.senha);
  const tentativas = await Promise.all(
    Array.from({ length: 12 }, () => chamar("POST", "/conta/entrar", { ...alvo, senha: "errada" }, "")),
  );
  assert.equal(tentativas.filter((t) => t.status === 403).length, 10);
  assert.equal((await chamar("POST", "/conta/entrar", alvo, "")).status, 429);
  assert.equal((await chamar("POST", "/conta/entrar", ana, "")).status, 200);
});

test("trocar a senha exige a atual e desconecta os outros aparelhos", async () => {
  const davi = { email: "davi@exemplo.com", senha: "senha-antiga" };
  const celular = (await cadastrar(db, base, davi.email, davi.senha)).cookie;
  const tablet = (await chamar("POST", "/conta/entrar", davi, "")).cookie;
  const trocar = (atual: string) => chamar("PUT", "/conta/senha", { atual, nova: "senha-nova" }, tablet);
  assert.equal((await trocar("errada")).status, 403);
  assert.equal((await trocar(davi.senha)).status, 204);
  assert.equal((await chamar("GET", "/mensagens", undefined, tablet)).status, 200);
  assert.equal((await chamar("GET", "/mensagens", undefined, celular)).status, 401);
  assert.equal((await chamar("POST", "/conta/entrar", davi, "")).status, 403);
  assert.equal((await chamar("POST", "/conta/entrar", { ...davi, senha: "senha-nova" }, "")).status, 200);

  assert.equal(await criarContas(db).redefinirSenha(davi.email, "outra-senha"), true);
  assert.equal((await chamar("GET", "/mensagens", undefined, tablet)).status, 401);
  assert.equal(await criarContas(db).redefinirSenha("ninguem@exemplo.com", "outra-senha"), false);
});

test("sessão vencida não vale; sessão em uso é renovada", async () => {
  const { cookie, corpo } = await cadastrar(db, base, "eva@exemplo.com");
  const validade = (dias: number) =>
    db.query("UPDATE sessoes_login SET expira_em = now() + $2 * interval '1 day' WHERE usuario_id = $1", [corpo.id, dias]);
  assert.equal((await chamar("GET", "/mensagens", undefined, cookie)).setCookie, "");
  await validade(5);
  assert.equal((await chamar("GET", "/mensagens", undefined, cookie)).cookie, cookie);
  assert.equal((await chamar("GET", "/mensagens", undefined, cookie)).setCookie, "");
  await validade(-1);
  assert.equal((await chamar("GET", "/mensagens", undefined, cookie)).status, 401);
});

test("recusa alterações vindas de outro site", async () => {
  const deFora = { "Sec-Fetch-Site": "cross-site" };
  assert.equal((await chamar("POST", "/mensagens", { titulo: "x" }, cookieDaAna, deFora)).status, 403);
});

test("com código de instalação, a primeira conta só nasce para quem o informa", async () => {
  const outro = await abrirPglite();
  try {
    await migrar(outro);
    const contas = criarContas(outro, "ABCD2345");
    const pedido = { email: "a@exemplo.com", senha: "12345678", igreja: "Igreja Teste" };
    await assert.rejects(contas.criar(pedido), { status: 403 });
    await assert.rejects(contas.criar({ ...pedido, convite: "ABCD2346" }), { status: 403 });
    assert.deepEqual(await contas.situacao(), { primeira: true });
    const { conta } = await contas.criar({ ...pedido, convite: "abcd-2345" });
    assert.deepEqual(conta.vinculo?.funcoes.map((f) => f.funcao), ["presidente"]);
    // Depois da primeira, o código de instalação não vale mais nada.
    await assert.rejects(contas.criar({ ...pedido, email: "b@exemplo.com", convite: "ABCD2345" }), { status: 404 });
  } finally {
    await outro.close();
  }
});

test("sem código de convite, só a primeira conta pode ser criada, uma única vez", async () => {
  const outro = await abrirPglite();
  try {
    await migrar(outro);
    const contas = criarContas(outro);
    assert.deepEqual(await contas.situacao(), { primeira: true });
    const resultados = await Promise.allSettled(
      ["a", "b", "c"].map((n) => contas.criar({ email: `${n}@exemplo.com`, senha: "12345678", igreja: "Igreja Teste" })),
    );
    const criada = resultados.find((r) => r.status === "fulfilled");
    assert.equal(resultados.filter((r) => r.status === "fulfilled").length, 1);
    assert.deepEqual(criada?.value.conta.vinculo?.funcoes.map((f) => f.funcao), ["presidente"]);
    assert.equal(criada?.value.conta.vinculo?.igreja.nome, "Igreja Teste");
    assert.deepEqual(await contas.situacao(), { primeira: false });
  } finally {
    await outro.close();
  }
});

test("série: entra ao criar, muda, aparece na lista e na busca, e pode sair", async () => {
  const { corpo: nova } = await chamar("POST", "/mensagens", { titulo: "Justificados", serie: " Cartas de Paulo " });
  assert.equal(nova.serie, "Cartas de Paulo");
  const achadas = async (busca: string) =>
    (await chamar("GET", `/mensagens?busca=${encodeURIComponent(busca)}`)).corpo.filter((m: { id: string }) => m.id === nova.id);
  assert.equal((await achadas("cartas"))[0].serie, "Cartas de Paulo");
  assert.equal((await chamar("PATCH", `/mensagens/${nova.id}`, { serie: "" })).corpo.serie, "");
  assert.equal((await chamar("GET", `/mensagens/${nova.id}`)).corpo.serie, "");
  assert.equal((await achadas("cartas")).length, 0);
  assert.equal((await chamar("PATCH", `/mensagens/${nova.id}`, { serie: "x".repeat(101) })).status, 400);
  assert.equal((await chamar("POST", "/mensagens", { titulo: "Sem série" })).corpo.serie, "");
});
