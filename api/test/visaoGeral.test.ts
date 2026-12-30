import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { comNomeDoApp, manifestoCom, nomeCurto } from "../src/site.js";
import { FICHA, preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
type Quem = "admin" | "secretario" | "dirigentevila" | "tesoureiro" | "escola" | "editor" | "professor" | "aluno";
const p = {} as Record<Quem, string>;
const ids = {} as Record<Quem, string>;
let sede = "";
let vila = "";

async function chamar(metodo: string, rota: string, corpo?: unknown, quem?: Quem) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...(quem && { Cookie: p[quem] }) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const status = async (metodo: string, rota: string, corpo: unknown, quem?: Quem) => (await chamar(metodo, rota, corpo, quem)).status;
const dia = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => { servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto()); });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  const adm = await chamar("POST", "/conta", { email: "adm@exemplo.com", senha: "12345678", nome: "Presidente" });
  p.admin = adm.cookie;
  ids.admin = adm.corpo.id;
  await preencherFicha(base, p.admin);
  vila = (await chamar("POST", "/igreja/congregacoes", { nome: "Vila" }, "admin")).corpo.id;
  const ig = (await chamar("GET", "/igreja", undefined, "admin")).corpo;
  const central = ig.congregacoes.find((c: { sede: boolean }) => c.sede);
  sede = central.id;
  async function pessoa(nome: Exclude<Quem, "admin">, mudanca: object = {}, funcao?: object) {
    const r = await chamar("POST", "/conta", { email: `${nome}@exemplo.com`, senha: "12345678", convite: central.convite, nome });
    p[nome] = r.cookie;
    ids[nome] = r.corpo.id;
    await preencherFicha(base, r.cookie, { ...FICHA, nome_completo: `${nome} da Silva` });
    assert.equal(await status("PATCH", `/pessoas/${r.corpo.id}`, { situacao: "ativo", ...mudanca }, "admin"), 204);
    if (funcao) assert.equal(await status("POST", `/pessoas/${r.corpo.id}/funcoes`, funcao, "admin"), 204);
  }
  await pessoa("secretario", {}, { funcao: "secretario", congregacao_id: sede });
  await pessoa("dirigentevila", { congregacao_id: vila }, { funcao: "dirigente", congregacao_id: vila });
  await pessoa("tesoureiro", {}, { funcao: "tesoureiro_congregacao", congregacao_id: sede });
  await pessoa("escola", {}, { funcao: "escola", congregacao_id: sede });
  await pessoa("editor", {}, { funcao: "editor_site" });
  await pessoa("professor");
  await pessoa("aluno");
});
after(async () => {
  servidor.closeAllConnections();
  await new Promise((pronto) => servidor.close(pronto));
  await db.close();
});

const agora = Date.now();
const iso = (dias: number) => new Date(agora + dias * 86_400_000).toISOString();
type Achado = { tipo: string; id: string; titulo: string; detalhe: string; extra: string };
const buscar = async (q: string, quem: Quem): Promise<Achado[]> => (await chamar("GET", `/busca?q=${encodeURIComponent(q)}`, undefined, quem)).corpo;

test("agenda única: junta eventos, a escala de quem olha e as pregações dele, sem mostrar o que é de outro", async () => {
  const fuso = "America/Sao_Paulo";
  const evento = (titulo: string, congregacao_id: string | null) => ({ tipo: "evento", titulo, texto: "", inicio: iso(3), local: "Templo", fixado: false, publica: false, inscricao: null, fuso, congregacao_id, departamento_id: null });
  assert.equal(await status("POST", "/mural", evento("Vigília geral", null), "admin"), 201);
  assert.equal(await status("POST", "/mural", evento("Culto da Vila", vila), "dirigentevila"), 201);
  const escala = { congregacao_id: sede, departamento_id: null, titulo: "Culto de domingo", inicio: iso(4), fuso, observacao: "", pessoas: [{ usuario_id: ids.aluno, nome: "", tarefa: "Recepção" }, { usuario_id: ids.professor, nome: "", tarefa: "Som" }] };
  const feita = await chamar("POST", "/escalas", escala, "secretario");
  assert.equal(feita.status, 201, JSON.stringify(feita.corpo));
  assert.equal(await status("POST", "/agenda", { titulo: "Pregar na Vila", local: "Vila", mensagem_id: null, inicio: iso(5), fuso, lembrete_minutos: null }, "dirigentevila"), 201);

  const rota = `/agenda-geral?de=${iso(-1)}&ate=${iso(20)}`;
  const de = async (quem: Quem) => (await chamar("GET", rota, undefined, quem)).corpo.itens.map((i: { tipo: string; titulo: string; detalhe: string }) => [i.tipo, i.titulo, i.detalhe]);
  assert.deepEqual(await de("aluno"), [["evento", "Vigília geral", ""], ["escala", "Culto de domingo", "Recepção"]]);
  assert.deepEqual((await de("dirigentevila")).map((x: string[]) => x[1]).sort(), ["Culto da Vila", "Pregar na Vila", "Vigília geral"]);
  // Quem recusou não vê mais a escala na agenda.
  assert.equal(await status("PUT", `/escalas/${feita.corpo.id}/resposta`, { aceita: false, motivo: "Viagem" }, "professor"), 204);
  assert.deepEqual((await de("professor")).map((x: string[]) => x[0]), ["evento"]);
  assert.equal(await status("GET", `/agenda-geral?de=${iso(0)}&ate=${iso(200)}`, undefined, "aluno"), 400);
  assert.equal(await status("GET", "/agenda-geral", undefined, "aluno"), 400);
});

test("busca: acha sem acento, e cada um só encontra o que já pode abrir", async () => {
  const c = { congregacao_id: sede, ficha: { nome_completo: "Antônia Conceição", celular: "(11) 91234-5678" }, autorizado: true };
  const antonia = (await chamar("POST", "/pessoas", c, "secretario")).corpo.id;
  assert.equal(await status("POST", "/patrimonio", { congregacao_id: sede, nome: "Violão da Antônia", categoria: "Instrumentos", quantidade: 1, estado: "bom", local: "", responsavel: "", origem: "compra", adquirido_em: null, valor: null, observacao: "" }, "secretario"), 201);
  assert.equal(await status("POST", "/atas", { congregacao_id: sede, titulo: "Reunião de obreiros", data: dia(-1), texto: "Compareceu a irmã Antônia." }, "secretario"), 201);

  assert.deepEqual((await buscar("antonia", "secretario")).map((a) => a.tipo), ["pessoa", "ata", "bem"]);
  assert.deepEqual((await buscar("91234", "secretario")).map((a) => a.id), [antonia]);
  assert.deepEqual((await buscar("antonia", "tesoureiro")).map((a) => a.tipo), ["bem"], "o tesoureiro cuida só do patrimônio");
  for (const q of ["aluno", "professor", "editor", "dirigentevila"] as const) assert.deepEqual(await buscar("antonia", q), [], q);
  assert.deepEqual((await buscar("vigilia", "aluno")).map((a) => a.tipo), ["evento"]);
  assert.deepEqual(await buscar("culto da vila", "aluno"), []);
  // Os sinais do banco são texto comum.
  for (const q of ["%%", "__", "' OR 1=1"]) assert.deepEqual(await buscar(q, "secretario"), [], q);
  assert.equal(await status("GET", "/busca?q=a", undefined, "aluno"), 400);
});

test("história da pessoa: presença, turma, escala e documentos, só para quem cuida do cadastro", async () => {
  // Uma reunião de antes de a pessoa entrar não conta como falta.
  for (const [quando, veio] of [[-20, false], [0, true], [0, false]] as const) {
    const r = (await chamar("POST", "/reunioes", { congregacao_id: sede, departamento_id: null, titulo: "Culto", data: dia(quando) }, "secretario")).corpo.id;
    if (veio) assert.equal(await status("PUT", `/reunioes/${r}/presentes/${ids.aluno}`, undefined, "secretario"), 204);
  }
  const turma = (await chamar("POST", "/ebd/turmas", { congregacao_id: sede, nome: "Adultos", publico: "", professores: [ids.professor] }, "escola")).corpo.id;
  assert.equal(await status("POST", `/ebd/turmas/${turma}/alunos`, { alunos: [{ usuario_id: ids.aluno, nome: "" }] }, "escola"), 204);
  const h = await chamar("GET", `/pessoas/${ids.aluno}/historia`, undefined, "secretario");
  assert.equal(h.status, 200, JSON.stringify(h.corpo));
  assert.deepEqual(h.corpo.presenca, { reunioes: 2, veio: 1 });
  assert.equal(h.corpo.ultimas.length, 1);
  assert.deepEqual(h.corpo.turmas.map((t: { nome: string; atual: boolean }) => [t.nome, t.atual]), [["Adultos", true]]);
  assert.deepEqual(h.corpo.escalas.map((e: { tarefa: string }) => e.tarefa), ["Recepção"]);
  assert.equal(await status("GET", `/pessoas/${ids.aluno}/historia`, undefined, "admin"), 200);
  for (const quem of ["aluno", "professor", "tesoureiro", "dirigentevila"] as const) assert.equal(await status("GET", `/pessoas/${ids.aluno}/historia`, undefined, quem), 404, quem);
});

test("resumo: o presidente vê a igreja toda, o dirigente só a congregação dele, e os outros não veem", async () => {
  const geral = await chamar("GET", "/resumo", undefined, "admin");
  assert.equal(geral.status, 200, JSON.stringify(geral.corpo));
  assert.deepEqual([geral.corpo.membros, geral.corpo.reunioes, geral.corpo.media, geral.corpo.caixa.saldo], [9, 3, 0, 0]);
  const daVila = (await chamar("GET", "/resumo", undefined, "dirigentevila")).corpo;
  assert.deepEqual([daVila.lugar, daVila.membros, daVila.reunioes, daVila.media], ["Vila", 1, 0, null]);
  for (const quem of ["secretario", "tesoureiro", "aluno"] as const) assert.equal(await status("GET", "/resumo", undefined, quem), 403, quem);
});

test("o app instalado leva o nome da igreja", () => {
  assert.equal(nomeCurto("Igreja Vida"), "Igreja Vida");
  assert.equal(nomeCurto("Assembleia de Deus Central"), "Assembleia de");
  assert.equal(nomeCurto("Assembleiadedeuscentral"), "Assembleiadede");
  assert.deepEqual(JSON.parse(manifestoCom('{"name":"App","short_name":"App","id":"/"}', "Igreja \"Vida\"")), { name: 'Igreja "Vida"', short_name: 'Igreja "Vida"', id: "/" });
  assert.equal(manifestoCom("{}", ""), "{}");
  const html = '<meta name="apple-mobile-web-app-title" content="App" /><title>App</title>';
  assert.equal(comNomeDoApp(html, "<b>$&"), '<meta name="apple-mobile-web-app-title" content="&#60;b&#62;$&#38;" /><title>&#60;b&#62;$&#38;</title>');
  assert.equal(comNomeDoApp(html, ""), html);
});
