// A ficha do membro: preenchida pela própria pessoa, vista só por quem precisa.
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { FICHA } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
type Quem = "presidente" | "dirVila" | "secVila" | "liderVila" | "membroVila" | "membroSede" | "tesGeral";
const c = {} as Record<Quem, string>;
const id = {} as Record<Quem, string>;
let sede = "";
let vila = "";
let jovens = "";
const convite: Record<string, string> = {};

async function chamar(metodo: string, rota: string, corpo: unknown, cookie: string) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  const tipo = r.headers.get("content-type") ?? "";
  return { status: r.status, corpo: texto && tipo.includes("json") ? JSON.parse(texto) : texto, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "", r };
}
const de = (quem: Quem) => (metodo: string, rota: string, corpo?: unknown) => chamar(metodo, rota, corpo, c[quem]);
const ficha = (nome: string, extra: object = {}) => ({ ...FICHA, nome_completo: nome, ...extra });

async function entrar(quem: Quem, congregacao: string, funcoes: object[] = [], deps: string[] = []) {
  const r = await chamar("POST", "/conta", { email: `${quem.toLowerCase()}@exemplo.com`, senha: "12345678", convite: convite[congregacao], nome: quem }, "");
  c[quem] = r.cookie;
  id[quem] = r.corpo.id;
  assert.equal((await de(quem)("PUT", "/conta/ficha", ficha(`${quem} Silva`))).status, 204);
  assert.equal((await de("presidente")("PATCH", `/pessoas/${id[quem]}`, { situacao: "ativo", departamentos: deps })).status, 204);
  for (const f of funcoes) assert.equal((await de("presidente")("POST", `/pessoas/${id[quem]}/funcoes`, f)).status, 204);
}

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  const r = await chamar("POST", "/conta", { email: "presidente@exemplo.com", senha: "12345678", igreja: "Igreja Central" }, "");
  c.presidente = r.cookie;
  id.presidente = r.corpo.id;
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

test("quem já é da igreja entra sem a ficha, e ela continua conferida ao salvar", async () => {
  const p = de("presidente");
  const v = (await p("GET", "/conta")).corpo.conta.vinculo;
  assert.equal(v.ficha_completa, false);
  assert.equal((await p("GET", "/igreja")).status, 200, "a ficha não tranca a porta de quem já foi aceito");
  const vazia = (await p("GET", "/conta/ficha")).corpo;
  assert.equal(vazia.ficha, null);
  assert.match(vazia.termo, /dado sensível/);

  assert.equal((await p("PUT", "/conta/ficha", { ...ficha("Antônio Presidente"), termo: false })).status, 400, "sem aceitar o termo");
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio"))).status, 400, "falta o sobrenome");
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", { celular: "1234" }))).status, 400);
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", { celular: "(11) 3333-4444" }))).status, 204, "fixo com DDD vale");
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", { celular: "(11) 8765-43210" }))).status, 400, "11 dígitos sem o 9");
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", { cep: "123" }))).status, 400);
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", { uf: "XX" }))).status, 400);
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", { nascimento: "2999-01-01" }))).status, 400);
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", { cpf: "1" }))).status, 400, "campo que não existe");
  assert.equal((await p("PUT", "/conta/ficha", ficha("Antônio Presidente", {
    celular: "+55 (11) 98765-4321", cep: "01001000", uf: "sp", nascimento: "1970-05-20", estado_civil: "casado", forma_recepcao: "batismo",
  }))).status, 204);
  const salva = (await p("GET", "/conta/ficha")).corpo.ficha;
  assert.deepEqual([salva.celular, salva.cep, salva.uf, salva.nascimento, salva.forma_recepcao], ["11987654321", "01001000", "SP", "1970-05-20", "batismo"]);
  assert.equal((await p("GET", "/conta")).corpo.conta.nome, "Antônio Presidente", "quem não tinha nome passa a ter o da ficha");
  assert.equal((await p("GET", "/igreja")).status, 200);

  const ig = (await p("GET", "/igreja")).corpo;
  for (const x of ig.congregacoes) convite[x.id] = x.convite;
  sede = ig.congregacoes.find((x: { sede: boolean }) => x.sede).id;
  vila = (await p("POST", "/igreja/congregacoes", { nome: "Vila" })).corpo.id;
  convite[vila] = (await p("GET", "/igreja")).corpo.congregacoes.find((x: { id: string }) => x.id === vila).convite;
  jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
});

test("o pedido só é aprovado depois que a pessoa preenche a ficha", async () => {
  const r = await chamar("POST", "/conta", { email: "novo@exemplo.com", senha: "12345678", convite: convite[sede] }, "");
  const aprovar = () => de("presidente")("PATCH", `/pessoas/${r.corpo.id}`, { situacao: "ativo" });
  assert.equal((await aprovar()).status, 409);
  assert.equal((await chamar("GET", "/igreja", undefined, r.cookie)).status, 403, "quem espera aprovação não entra");
  assert.equal((await chamar("PUT", "/conta/ficha", ficha("Novo Membro"), r.cookie)).status, 204, "pendente também preenche");
  assert.equal((await aprovar()).status, 204);
  assert.equal((await chamar("GET", "/mural", undefined, r.cookie)).status, 200);
});

test("contatos: secretaria e dirigente veem; o líder vê nome e celular; os outros, nada", async () => {
  await entrar("dirVila", vila, [{ funcao: "dirigente", congregacao_id: vila }]);
  await entrar("secVila", vila, [{ funcao: "secretario", congregacao_id: vila }]);
  await entrar("liderVila", vila, [{ funcao: "lider", congregacao_id: vila, departamento_id: jovens }], [jovens]);
  await entrar("membroVila", vila, [], [jovens]);
  await entrar("membroSede", sede, [], [jovens]);
  await entrar("tesGeral", sede, [{ funcao: "tesouraria_geral" }]);

  for (const quem of ["dirVila", "secVila"] as const) {
    const lista = (await de(quem)("GET", "/pessoas")).corpo as { id: string; ficha: { celular: string; logradouro: string } | null }[];
    const elisa = lista.find((p) => p.id === id.membroVila)!;
    assert.deepEqual([elisa.ficha?.celular, elisa.ficha?.logradouro], ["11987654321", "Praça da Sé"], quem);
    assert.equal(lista.some((p) => p.id === id.membroSede), false, `${quem} não vê a sede`);
  }
  for (const quem of ["liderVila", "membroVila", "tesGeral"] as const) assert.equal((await de(quem)("GET", "/pessoas")).status, 403, quem);

  const dep = (await de("liderVila")("GET", `/departamentos/${jovens}`)).corpo;
  assert.deepEqual(dep.pessoas.map((p: { nome: string }) => p.nome).sort(), ["liderVila", "membroVila"]);
  assert.ok(dep.pessoas.every((p: { celular: string }) => p.celular === "11987654321"));
  const texto = JSON.stringify(dep);
  assert.equal(texto.includes("@exemplo.com") || texto.includes("Praça"), false, "nem e-mail nem endereço");
  assert.equal((await de("membroVila")("GET", `/departamentos/${jovens}`)).corpo.pessoas, null);
});

test("a secretaria corrige a ficha da sua congregação, e o histórico guarda só o nome do campo", async () => {
  const corrigir = (quem: Quem, alvo: Quem, dados: object) => de(quem)("PUT", `/pessoas/${id[alvo]}/ficha`, dados);
  const nova = { ...ficha("membroVila Silva"), celular: "11912345678" };
  delete (nova as { termo?: boolean }).termo;
  assert.equal((await corrigir("secVila", "membroVila", nova)).status, 204);
  assert.equal((await corrigir("secVila", "membroVila", { ...nova, termo: true })).status, 400, "o termo é da pessoa");
  assert.equal((await corrigir("secVila", "membroSede", nova)).status, 404);
  assert.equal((await corrigir("liderVila", "membroVila", nova)).status, 404);
  assert.equal((await corrigir("secVila", "dirVila", nova)).status, 403, "a ficha de quem dirige só o presidente corrige");
  assert.equal((await corrigir("secVila", "secVila", nova)).status, 409, "a própria, na tela Conta");
  assert.equal((await de("membroVila")("GET", "/conta/ficha")).corpo.ficha.celular, "11912345678");
  const historico = (await de("presidente")("GET", "/igreja/auditoria")).corpo as { acao: string; detalhes: { campos?: string[] } }[];
  const registro = historico.find((h) => h.acao === "ficha")!;
  assert.deepEqual(registro.detalhes.campos, ["celular"]);
  assert.equal(JSON.stringify(historico).includes("11912345678"), false);
});

test("trocar o termo pede um novo aceite de todos", async () => {
  const texto = "Termo novo da igreja. ".repeat(5);
  assert.equal((await de("dirVila")("PUT", "/igreja/termo", { texto })).status, 403);
  assert.equal((await de("presidente")("PUT", "/igreja/termo", { texto })).status, 204);
  const completa = async () => (await de("membroVila")("GET", "/conta")).corpo.conta.vinculo.ficha_completa;
  assert.equal(await completa(), false);
  assert.equal((await de("membroVila")("GET", "/mural")).status, 200, "é um lembrete: ninguém fica trancado para fora");
  const atual = (await de("membroVila")("GET", "/conta/ficha")).corpo;
  assert.equal(atual.termo, texto.trim());
  const { termo_aceito_em: _, atualizado_em: __, ...dados } = atual.ficha;
  assert.equal((await de("membroVila")("PUT", "/conta/ficha", { ...dados, termo: true })).status, 204);
  assert.equal(await completa(), true);
  for (const quem of ["presidente", "dirVila", "secVila", "liderVila", "membroSede", "tesGeral"] as const) {
    assert.equal((await de(quem)("PUT", "/conta/ficha", ficha(`${quem} Silva`))).status, 204);
  }
});

test("desativar pede o motivo, tira as funções e guarda a ficha", async () => {
  const p = de("dirVila");
  assert.equal((await p("PATCH", `/pessoas/${id.liderVila}`, { situacao: "desativado" })).status, 400);
  assert.equal((await p("PATCH", `/pessoas/${id.liderVila}`, { situacao: "bloqueado", motivo_saida: "outro" })).status, 400);
  assert.equal((await de("secVila")("PATCH", `/pessoas/${id.liderVila}`, { situacao: "desativado", motivo_saida: "transferido" })).status, 403);
  assert.equal((await p("PATCH", `/pessoas/${id.liderVila}`, { situacao: "desativado", motivo_saida: "transferido" })).status, 204);
  const saiu = await de("liderVila")("GET", "/mural");
  assert.equal(saiu.status, 403);
  assert.match(saiu.corpo.erro, /encerrada/);
  const lider = ((await p("GET", "/pessoas")).corpo as { id: string; situacao: string; saida_motivo: string; saida_em: string; funcoes: unknown[]; ficha: unknown }[])
    .find((x) => x.id === id.liderVila)!;
  assert.deepEqual([lider.situacao, lider.saida_motivo, lider.funcoes, lider.ficha !== null], ["desativado", "transferido", [], true]);
  assert.match(lider.saida_em, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((await p("PATCH", `/pessoas/${id.liderVila}`, { situacao: "ativo" })).status, 204, "pode voltar");
  const volta = ((await p("GET", "/pessoas")).corpo as { id: string; saida_motivo: string | null }[]).find((x) => x.id === id.liderVila)!;
  assert.equal(volta.saida_motivo, null);
});

test("LGPD: a pessoa baixa os próprios dados e pode excluir a conta", async () => {
  const dados = await de("membroSede")("GET", "/conta/dados");
  assert.equal(dados.status, 200);
  assert.match(dados.r.headers.get("content-disposition") ?? "", /meus-dados\.json/);
  assert.equal(dados.corpo.ficha.nome_completo, "membroSede Silva");
  assert.equal(dados.corpo.conta.email, "membrosede@exemplo.com");

  assert.equal((await de("membroSede")("DELETE", "/conta", { senha: "errada" })).status, 403);
  assert.equal((await de("presidente")("DELETE", "/conta", { senha: "12345678" })).status, 409, "o presidente passa a presidência antes");
  assert.equal((await de("membroSede")("DELETE", "/conta", { senha: "12345678" })).status, 204);
  assert.equal((await chamar("GET", "/conta", undefined, c.membroSede)).corpo.conta, null);
  const [resto] = await db.query("SELECT 1 FROM fichas f JOIN usuarios u ON u.id = f.usuario_id WHERE u.email = 'membrosede@exemplo.com'");
  assert.equal(resto, undefined, "a ficha some junto");
  const historico = (await de("presidente")("GET", "/igreja/auditoria")).corpo as { acao: string }[];
  assert.ok(historico.some((h) => h.acao === "exclusao"));
});

test("o cadastro leva a conta e a ficha juntas; sem a ficha certa, a conta não nasce", async () => {
  const [sedeAgora] = await db.query<{ nome: string; convite: string }>("SELECT nome, convite FROM congregacoes WHERE sede");
  const lido = await chamar("POST", "/conta/convite", { codigo: sedeAgora!.convite.toLowerCase() }, "");
  assert.equal(lido.status, 200);
  assert.equal(lido.corpo.congregacao, sedeAgora!.nome);
  assert.ok(lido.corpo.termo.length > 50);
  assert.equal((await chamar("POST", "/conta/convite", { codigo: "ZZZZ9999" }, "")).status, 404);

  const pedido = { email: "nova@exemplo.com", senha: "12345678", convite: sedeAgora!.convite };
  const completa = ficha("Nova Pessoa", { nascimento: "1990-05-10", batismo: "2010-01-02", igreja_batismo: "Outra igreja" });
  assert.equal((await chamar("POST", "/conta", { ...pedido, ficha: { ...completa, celular: "123" } }, "")).status, 400);
  assert.equal((await chamar("POST", "/conta", { ...pedido, ficha: { ...completa, termo: false } }, "")).status, 400);
  assert.equal((await chamar("POST", "/conta", { ...pedido, convite: "ZZZZ9999", ficha: completa }, "")).status, 404);

  const r = await chamar("POST", "/conta", { ...pedido, ficha: completa }, "");
  assert.equal(r.status, 201);
  assert.equal(r.corpo.nome, "Nova Pessoa");
  assert.deepEqual([r.corpo.vinculo.situacao, r.corpo.vinculo.ficha_completa], ["pendente", true]);
  const minha = (await chamar("GET", "/conta/ficha", undefined, r.cookie)).corpo.ficha;
  assert.deepEqual([minha.nascimento, minha.batismo, minha.igreja_batismo], ["1990-05-10", "2010-01-02", "Outra igreja"]);
  assert.equal((await chamar("GET", "/mural", undefined, r.cookie)).status, 403);
});

test("a foto é vista só por quem cuida do cadastro e pela própria pessoa, e some com a conta", async () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("foto")]).toString("base64");
  const rota = `/pessoas/${id.membroVila}/foto`;
  assert.equal((await de("membroVila")("PUT", "/conta/foto", { dados: Buffer.from("<svg/>").toString("base64") })).status, 400, "só imagem de verdade");
  assert.equal((await de("membroVila")("GET", "/conta/ficha")).corpo.foto, null);
  const { foto } = (await de("membroVila")("PUT", "/conta/foto", { dados: png })).corpo;
  assert.ok(foto);
  assert.equal((await de("membroVila")("GET", "/conta/ficha")).corpo.foto, foto);
  assert.match((await de("membroVila")("GET", "/conta/dados")).corpo.foto, /^data:image\/png;base64,/);
  for (const [quem, status] of [["membroVila", 200], ["secVila", 200], ["presidente", 200], ["tesGeral", 404], ["liderVila", 404]] as const) {
    assert.equal((await de(quem)("GET", rota)).status, status, quem);
  }
  assert.equal((await chamar("GET", rota, undefined, "")).status, 401);
  assert.equal((await de("presidente")("GET", rota)).r.headers.get("cache-control"), "private, no-cache");
  assert.equal((await de("secVila")("GET", "/pessoas")).corpo.find((p: { id: string }) => p.id === id.membroVila).foto, foto);

  assert.equal((await de("tesGeral")("PUT", rota, { dados: null })).status, 404);
  assert.equal((await de("secVila")("PUT", `/pessoas/${id.dirVila}/foto`, { dados: png })).status, 403, "a de quem dirige, não");
  const nova = (await de("secVila")("PUT", rota, { dados: png })).corpo.foto;
  assert.notEqual(nova, foto, "o endereço muda");

  // A carteirinha usa a foto do cadastro.
  const emitida = await de("secVila")("POST", "/documentos", { congregacao_id: vila, tipo: "carteirinha", data: "2026-12-30", validade: null, cidade: "Cidade", assinaturas: [{ nome: "Pastor", cargo: "" }], itens: [{ usuario_id: id.membroVila, nome: "Membro", titulo: "Carteira de membro" }] });
  assert.equal((await de("secVila")("GET", `/documentos/folhas?ids=${emitida.corpo.ids}`)).corpo[0].foto, nova);

  assert.deepEqual((await de("secVila")("PUT", rota, { dados: null })).corpo, { foto: null });
  assert.equal((await de("secVila")("GET", rota)).status, 404);
  await de("membroVila")("PUT", "/conta/foto", { dados: png });
  assert.equal((await de("membroVila")("DELETE", "/conta", { senha: "12345678" })).status, 204);
  assert.equal((await db.query("SELECT 1 FROM fotos_membros")).length, 0);
});
