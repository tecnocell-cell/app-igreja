import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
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

const SO_NOME = { nome_completo: "Joana Pereira" };
type Pessoa = { id: string; nome: string; email: string | null; situacao: string };
const pessoas = async (quem: Quem): Promise<Pessoa[]> => {
  const r = (await chamar("GET", "/pessoas", undefined, quem)).corpo;
  return Array.isArray(r) ? r : r.pessoas;
};

test("cadastro sem conta: a secretaria registra, sem repetir, e a pessoa cria a conta pelo link", async () => {
  const c = { congregacao_id: sede, ficha: SO_NOME, autorizado: true };
  assert.equal(await status("POST", "/pessoas", c, "aluno"), 404);
  assert.equal(await status("POST", "/pessoas", c, "dirigentevila"), 404);
  assert.equal(await status("POST", "/pessoas", { ...c, autorizado: false }, "secretario"), 400);
  assert.equal(await status("POST", "/pessoas", { ...c, cargo: "Pastor presidente" }, "secretario"), 400);
  const nova = await chamar("POST", "/pessoas", c, "secretario");
  assert.equal(nova.status, 201);
  assert.equal(await status("POST", "/pessoas", { ...c, ficha: { nome_completo: "joana  PEREIRA" } }, "secretario"), 409);
  assert.equal((await pessoas("secretario")).find((x) => x.id === nova.corpo.id)?.email, null);
  // Sem conta não recebe a presidência nem entra no app.
  assert.equal(await status("POST", "/igreja/presidencia", { usuario_id: nova.corpo.id }, "admin"), 409);
  assert.equal(await status("POST", "/conta/entrar", { email: "", senha: "12345678" }), 400);

  const link = (await chamar("POST", `/pessoas/${nova.corpo.id}/link-de-senha`, undefined, "secretario")).corpo;
  const codigo = link.codigo as string;
  assert.ok(codigo);
  assert.equal(await status("POST", "/conta/senha-pelo-link", { codigo, senha: "nova-senha-1" }), 400);
  assert.equal(await status("POST", "/conta/senha-pelo-link", { codigo, senha: "nova-senha-1", email: "aluno@exemplo.com" }), 409);
  const criou = await chamar("POST", "/conta/senha-pelo-link", { codigo, senha: "nova-senha-1", email: "joana@exemplo.com" });
  assert.ok(criou.status < 300, JSON.stringify(criou.corpo));
  const entrou = await chamar("POST", "/conta/entrar", { email: "joana@exemplo.com", senha: "nova-senha-1" });
  assert.equal(entrou.status, 200);
  // O termo quem aceita é ela, no primeiro acesso.
  assert.equal(entrou.corpo.vinculo.ficha_completa, false);
  assert.equal(await status("DELETE", `/pessoas/${nova.corpo.id}/cadastro`, undefined, "secretario"), 409);
});

test("importação: entra quem é novo, pula quem já está, e um cadastro errado se apaga", async () => {
  const lista = { congregacao_id: sede, autorizado: true, pessoas: [{ ficha: { nome_completo: "Antônio Souza", celular: "(11) 91234-5678" } }, { ficha: { nome_completo: "ANTONIO SOUZA" } }, { cargo: "Diácono", ficha: { nome_completo: "Pedro Lima" } }] };
  assert.equal(await status("POST", "/pessoas/importar", lista, "tesoureiro"), 404);
  const r = await chamar("POST", "/pessoas/importar", lista, "secretario");
  assert.deepEqual(r.corpo, { novos: 2, pulados: ["ANTONIO SOUZA"] });
  assert.deepEqual((await chamar("POST", "/pessoas/importar", lista, "secretario")).corpo.novos, 0);
  const pedro = (await pessoas("secretario")).find((x) => x.nome === "Pedro Lima")!;
  assert.equal(await status("DELETE", `/pessoas/${pedro.id}/cadastro`, undefined, "dirigentevila"), 404);
  assert.equal(await status("DELETE", `/pessoas/${pedro.id}/cadastro`, undefined, "secretario"), 204);
  assert.ok(!(await pessoas("secretario")).some((x) => x.id === pedro.id));
});

test("Escola Bíblica: a superintendência monta, o professor só faz a chamada da turma dele, e o relatório confere", async () => {
  const t = { congregacao_id: sede, nome: "Adultos", publico: "", professores: [ids.professor] };
  assert.equal(await status("POST", "/ebd/turmas", t, "aluno"), 403);
  assert.equal(await status("GET", "/ebd", undefined, "aluno"), 403);
  assert.equal(await status("POST", "/ebd/turmas", { ...t, congregacao_id: vila }, "escola"), 403);
  assert.equal(await status("POST", "/ebd/turmas", { ...t, professores: [ids.dirigentevila] }, "escola"), 409);
  const turma = (await chamar("POST", "/ebd/turmas", t, "escola")).corpo.id;
  assert.equal(await status("POST", `/ebd/turmas/${turma}/alunos`, { alunos: [{ usuario_id: ids.aluno }, { usuario_id: null, nome: "Bia" }, { usuario_id: null, nome: "bia" }] }, "escola"), 204);
  assert.equal(await status("POST", `/ebd/turmas/${turma}/alunos`, { alunos: [{ usuario_id: null, nome: "Leo" }] }, "professor"), 404);

  // O professor vê a turma, sem poder montar.
  const dele = (await chamar("GET", "/ebd", undefined, "professor")).corpo;
  assert.deepEqual([dele.lugares.length, dele.turmas.length], [0, 1]);
  const aberta = (await chamar("GET", `/ebd/turmas/${turma}`, undefined, "professor")).corpo;
  assert.equal(aberta.turma.monta, false);
  assert.deepEqual(aberta.alunos.map((a: { nome: string }) => a.nome).sort(), ["Bia", "aluno"]);
  assert.equal(await status("GET", `/ebd/turmas/${turma}`, undefined, "dirigentevila"), 404);

  const aula = (await chamar("POST", `/ebd/turmas/${turma}/aulas`, { data: dia(0), licao: "Lição 1" }, "professor")).corpo.id;
  assert.equal((await chamar("POST", `/ebd/turmas/${turma}/aulas`, { data: dia(0) }, "professor")).corpo.id, aula);
  assert.equal(await status("POST", `/ebd/turmas/${turma}/aulas`, { data: dia(5) }, "professor"), 400);
  const alunos = (await chamar("GET", `/ebd/aulas/${aula}`, undefined, "professor")).corpo.alunos;
  const bia = alunos.find((a: { nome: string }) => a.nome === "Bia").id;
  assert.equal(await status("PUT", `/ebd/aulas/${aula}/presentes/${bia}`, undefined, "professor"), 204);
  assert.equal(await status("PUT", `/ebd/aulas/${aula}/presentes/${bia}`, undefined, "professor"), 204);
  assert.equal(await status("PUT", `/ebd/aulas/${aula}/presentes/${bia}`, undefined, "aluno"), 404);
  assert.equal(await status("PATCH", `/ebd/aulas/${aula}`, { visitantes: 3, oferta: 2550 }, "professor"), 204);

  const rota = `/ebd/relatorio?congregacao=${sede}&de=${dia(-30)}&ate=${dia(1)}`;
  assert.equal(await status("GET", rota, undefined, "professor"), 403);
  const [r] = (await chamar("GET", rota, undefined, "escola")).corpo;
  assert.deepEqual([r.aulas, r.presencas, r.esperados, r.visitantes, r.oferta, r.matriculados], [1, 1, 2, 3, 2550, 2]);
  // A chamada do domingo passado, feita com alunos matriculados hoje: quem não veio conta como falta.
  const antes = (await chamar("POST", `/ebd/turmas/${turma}/aulas`, { data: dia(-3) }, "professor")).corpo.id;
  const [c] = (await chamar("GET", rota, undefined, "escola")).corpo;
  assert.deepEqual([c.aulas, c.presencas, c.esperados], [2, 1, 4]);
  assert.equal(await status("DELETE", `/ebd/aulas/${antes}`, undefined, "professor"), 204);
  // Quem sai da turma continua no relatório das aulas em que esteve.
  assert.equal(await status("DELETE", `/ebd/alunos/${bia}`, undefined, "escola"), 204);
  const [d] = (await chamar("GET", rota, undefined, "escola")).corpo;
  assert.deepEqual([d.presencas, d.esperados, d.matriculados], [1, 2, 1]);
  assert.equal(await status("DELETE", `/ebd/turmas/${turma}`, undefined, "escola"), 409);
});

test("atas: rascunho, número sem repetir, fechada não muda, e só quem dirige reabre", async () => {
  const a = { congregacao_id: sede, titulo: "Assembleia", data: dia(0), texto: "" };
  assert.equal(await status("POST", "/atas", a, "tesoureiro"), 403);
  assert.equal(await status("GET", "/atas", undefined, "aluno"), 403);
  const id = (await chamar("POST", "/atas", a, "secretario")).corpo.id;
  assert.equal(await status("POST", `/atas/${id}/fechar`, { numero: 57 }, "secretario"), 409);
  assert.equal(await status("PUT", `/atas/${id}`, { ...a, texto: "Tratou-se do telhado." }, "secretario"), 204);
  assert.equal(await status("GET", `/atas/${id}`, undefined, "dirigentevila"), 404);
  assert.equal(await status("POST", `/atas/${id}/fechar`, { numero: 57 }, "secretario"), 204);
  assert.equal(await status("PUT", `/atas/${id}`, { ...a, texto: "Outro" }, "secretario"), 409);
  assert.equal(await status("DELETE", `/atas/${id}`, undefined, "admin"), 409);
  const outra = (await chamar("POST", "/atas", { ...a, texto: "Segunda" }, "secretario")).corpo.id;
  assert.equal((await chamar("GET", `/atas/${outra}`, undefined, "secretario")).corpo.proximo, 58);
  assert.equal(await status("POST", `/atas/${outra}/fechar`, { numero: 57 }, "secretario"), 409);
  assert.equal(await status("POST", `/atas/${id}/reabrir`, undefined, "secretario"), 403);
  assert.equal(await status("POST", `/atas/${id}/reabrir`, undefined, "admin"), 204);
  assert.equal((await chamar("GET", `/atas/${id}`, undefined, "admin")).corpo.numero, 57);
  assert.equal(await status("DELETE", `/atas/${outra}`, undefined, "secretario"), 204);
});

test("patrimônio: número em sequência, baixa com motivo, e cada um na sua congregação", async () => {
  const b = { congregacao_id: sede, nome: "Caixa de som", categoria: "Som e imagem", estado: "bom", origem: "doacao", valor: 150000 };
  assert.equal(await status("POST", "/patrimonio", b, "aluno"), 403);
  assert.equal(await status("POST", "/patrimonio", b, "dirigentevila"), 403);
  const um = (await chamar("POST", "/patrimonio", b, "tesoureiro")).corpo;
  const dois = (await chamar("POST", "/patrimonio", { ...b, congregacao_id: vila, valor: null }, "dirigentevila")).corpo;
  assert.deepEqual([um.numero, dois.numero], [1, 2]);
  assert.equal(await status("PUT", `/patrimonio/${um.id}`, { ...b, congregacao_id: vila }, "tesoureiro"), 403);
  assert.deepEqual((await chamar("GET", "/patrimonio", undefined, "dirigentevila")).corpo.bens.map((x: { numero: number }) => x.numero), [2]);
  assert.equal(await status("POST", `/patrimonio/${um.id}/baixa`, { motivo: "", data: dia(0) }, "tesoureiro"), 400);
  assert.equal(await status("POST", `/patrimonio/${um.id}/baixa`, { motivo: "Queimou", data: dia(0) }, "tesoureiro"), 204);
  assert.equal(await status("PUT", `/patrimonio/${um.id}`, b, "tesoureiro"), 409);
  assert.equal(await status("DELETE", `/patrimonio/${um.id}/baixa`, undefined, "tesoureiro"), 204);
  assert.equal(await status("PUT", `/patrimonio/${um.id}`, b, "tesoureiro"), 204);
});

test("pregações e editor do site: ele cuida do site e de nada mais; o visitante só vê o que está no ar", async () => {
  const g = { titulo: "A boa semente", pregador: "Fulano", data: dia(0), url: "https://www.youtube.com/watch?v=abcdefghijk" };
  assert.equal(await status("POST", "/igreja/pregacoes", g, "secretario"), 403);
  assert.equal(await status("POST", "/igreja/pregacoes", { ...g, url: "javascript:alert(1)" }, "editor"), 400);
  const id = (await chamar("POST", "/igreja/pregacoes", g, "editor")).corpo.id;
  assert.equal(await status("POST", "/igreja/pregacoes", { ...g, titulo: "Guardada", no_ar: false }, "editor"), 201);
  const publicas = await chamar("GET", "/site/pregacoes");
  assert.deepEqual(publicas.corpo.map((x: { titulo: string }) => x.titulo), ["A boa semente"]);
  assert.equal((await chamar("GET", "/igreja/pregacoes", undefined, "editor")).corpo.length, 2);
  for (const rota of ["/atas", "/patrimonio", "/ebd", "/igreja/copia"]) assert.equal(await status("GET", rota, undefined, "editor"), 403, rota);
  assert.equal(await status("POST", `/pessoas/${ids.aluno}/funcoes`, { funcao: "escola", congregacao_id: sede }, "editor") >= 400, true);
  assert.equal(await status("DELETE", `/igreja/pregacoes/${id}`, undefined, "aluno"), 403);
  assert.equal(await status("DELETE", `/igreja/pregacoes/${id}`, undefined, "editor"), 204);
});
