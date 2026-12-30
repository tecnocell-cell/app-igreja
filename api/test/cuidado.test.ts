import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { cobrarConfirmacoes } from "../src/escalas.js";
import type { Aviso } from "../src/lembretes.js";
import { lembrarEventos } from "../src/mural.js";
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

const fuso = "America/Sao_Paulo";
const iso = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString();
const evento = (titulo: string, mais: object = {}) => ({ tipo: "evento", titulo, texto: "", inicio: iso(3), local: "Templo", fixado: false, publica: false, inscricao: null, fuso, congregacao_id: null, departamento_id: null, lembrar: true, ...mais });
type Pub = { id: string; titulo: string; outras_datas: { id: string; inicio: string }[] };
const mural = async (quem: Quem): Promise<Pub[]> => (await chamar("GET", "/mural", undefined, quem)).corpo.publicacoes;
function carteiro() {
  const avisos: { para: string; aviso: Aviso }[] = [];
  return { avisos, avisar: async (para: string, aviso: Aviso) => { avisos.push({ para, aviso }); return { enviados: 1, falharam: 0 }; } };
}

test("evento que se repete: uma linha no mural, todas as datas na agenda, e apaga uma ou as seguintes", async () => {
  const datas = [iso(10), iso(17), iso(24)];
  const criado = await chamar("POST", "/mural", evento("Santa Ceia", { publica: true, repetir: datas }), "admin");
  assert.equal(criado.status, 201);
  const linhas = (await mural("aluno")).filter((x) => x.titulo === "Santa Ceia");
  assert.equal(linhas.length, 1);
  assert.deepEqual([linhas[0]!.id, linhas[0]!.outras_datas.length], [criado.corpo.id, 3]);
  const agenda = async () => (await chamar("GET", `/agenda-geral?de=${iso(0)}&ate=${iso(30)}`, undefined, "aluno")).corpo.itens.filter((i: { titulo: string }) => i.titulo === "Santa Ceia") as { id: string }[];
  assert.equal((await agenda()).length, 4);
  assert.equal((await chamar("GET", "/site")).corpo.eventos.filter((e: { titulo: string }) => e.titulo === "Santa Ceia").length, 1);

  // Sem a primeira, o mural mostra a seguinte.
  assert.equal(await status("DELETE", `/mural/${criado.corpo.id}`, undefined, "aluno"), 403);
  assert.equal(await status("DELETE", `/mural/${criado.corpo.id}`, undefined, "admin"), 204);
  const segunda = (await mural("aluno")).find((x) => x.titulo === "Santa Ceia")!;
  assert.equal(segunda.outras_datas.length, 2);
  const itens = await agenda();
  assert.equal(await status("DELETE", `/mural/${itens[1]!.id}?serie=1`, undefined, "admin"), 204);
  assert.deepEqual((await agenda()).map((i) => i.id), [segunda.id]);

  assert.equal(await status("POST", "/mural", evento("Errado", { repetir: [iso(1)] }), "admin"), 400, "data antes da primeira");
  assert.equal(await status("POST", "/mural", evento("Errado", { tipo: "aviso", inicio: null, repetir: [iso(9)] }), "admin"), 400);
  assert.equal(await status("POST", "/mural", evento("Errado", { repetir: Array.from({ length: 61 }, (_, i) => iso(4 + i)) }), "admin"), 400);
});

test("lembrete na véspera: uma vez só, para quem vê o evento, e só quando foi pedido", async () => {
  const { id } = (await chamar("POST", "/mural", evento("Culto da Vila", { congregacao_id: vila }), "dirigentevila")).corpo;
  await chamar("POST", "/mural", evento("Sem lembrete", { lembrar: false }), "admin");
  await chamar("POST", "/mural", evento("Hoje mesmo", { inicio: iso(0.2) }), "admin");
  const c = carteiro();
  assert.equal(await lembrarEventos(db, c.avisar), 0, "faltam três dias");
  await db.query("UPDATE publicacoes SET inicio = now() + interval '20 hours' WHERE titulo IN ('Culto da Vila', 'Sem lembrete')");
  assert.equal(await lembrarEventos(db, c.avisar), 1);
  assert.ok(c.avisos.some((a) => a.para === ids.dirigentevila), "quem publicou também é lembrado");
  assert.ok(c.avisos.every((a) => a.para !== ids.aluno && a.aviso.titulo === "Lembrete: Culto da Vila" && a.aviso.url.length > 1));
  assert.equal(await lembrarEventos(db, c.avisar), 0);
  assert.ok(id);
});

test("escala: os dias em que a pessoa não pode e o aviso a quem montou sobre quem não confirmou", async () => {
  const quando = new Date(Date.now() + 5 * 86_400_000);
  const local = quando.toLocaleDateString("en-CA", { timeZone: fuso });
  assert.equal(await status("POST", "/escalas/meus-dias", { de: local, ate: local }, "aluno"), 204);
  assert.equal(await status("POST", "/escalas/meus-dias", { de: dia(9), ate: dia(8) }, "aluno"), 400);
  const [meu] = (await chamar("GET", "/escalas/meus-dias", undefined, "aluno")).corpo;
  assert.deepEqual([meu.de, meu.ate], [local, local]);
  assert.equal(await status("DELETE", `/escalas/meus-dias/${meu.id}`, undefined, "professor"), 404, "o de outra pessoa não se apaga");
  const pessoas = (await chamar("GET", `/escalas/pessoas?congregacao=${sede}`, undefined, "admin")).corpo as { id: string; fora: { de: string }[] }[];
  assert.deepEqual(pessoas.find((x) => x.id === ids.aluno)!.fora, [{ de: local, ate: local }]);
  assert.deepEqual(pessoas.find((x) => x.id === ids.professor)!.fora, []);

  const escala = { titulo: "Portaria", inicio: quando.toISOString(), fuso, observacao: "", congregacao_id: sede, departamento_id: null,
    pessoas: [{ usuario_id: ids.aluno, nome: "", tarefa: "Porta" }, { usuario_id: ids.professor, nome: "", tarefa: "Som" }] };
  const { corpo } = await chamar("POST", "/escalas", escala, "admin");
  assert.deepEqual(corpo.repetidos, ["aluno avisou que não pode neste dia."]);

  const c = carteiro();
  await db.query("UPDATE escalas SET inicio = now() + interval '40 hours' WHERE id = $1", [corpo.id]);
  assert.equal(await cobrarConfirmacoes(db, c.avisar), 0, "foi montada agora há pouco");
  await db.query("UPDATE escalas SET criado_em = now() - interval '2 days' WHERE id = $1", [corpo.id]);
  assert.equal(await status("PUT", `/escalas/${corpo.id}/resposta`, { aceita: true, motivo: "" }, "professor"), 204);
  assert.equal(await cobrarConfirmacoes(db, c.avisar), 1);
  assert.equal(c.avisos[0]!.para, ids.admin);
  assert.equal(c.avisos[0]!.aviso.titulo, "Falta confirmar: Portaria");
  assert.match(c.avisos[0]!.aviso.corpo, /^aluno · /);
  assert.equal(await cobrarConfirmacoes(db, c.avisar), 0);
});

test("visitas pastorais: só o pastor presidente e quem dirige aquela congregação", async () => {
  const visita = { congregacao_id: sede, usuario_id: ids.aluno, nome: "", celular: "", endereco: "", motivo: "enfermidade", prevista: dia(-1), feita_em: null, visitou: "", anotacao: "" };
  for (const quem of ["secretario", "dirigentevila", "professor"] as const) assert.equal(await status("POST", "/visitas-pastorais", visita, quem), 403, quem);
  for (const quem of ["secretario", "professor"] as const) assert.equal(await status("GET", "/visitas-pastorais", undefined, quem), 403, quem);
  assert.equal(await status("POST", "/visitas-pastorais", { ...visita, usuario_id: null }, "admin"), 400, "sem pessoa nem nome");
  assert.equal(await status("POST", "/visitas-pastorais", { ...visita, usuario_id: ids.dirigentevila }, "admin"), 404, "de outra congregação");
  const { id } = (await chamar("POST", "/visitas-pastorais", visita, "admin")).corpo;
  assert.equal((await chamar("GET", "/pendencias", undefined, "admin")).corpo.visitas, 1);
  assert.deepEqual((await chamar("GET", "/visitas-pastorais", undefined, "dirigentevila")).corpo.visitas, []);
  assert.equal(await status("DELETE", `/visitas-pastorais/${id}`, undefined, "dirigentevila"), 404);

  const { congregacao_id: _, ...feita } = { ...visita, feita_em: dia(-1), visitou: "Pr. Presidente", anotacao: "Pediu oração", voltar_em: dia(7) };
  assert.equal(await status("PUT", `/visitas-pastorais/${id}`, feita, "admin"), 204);
  const { visitas } = (await chamar("GET", "/visitas-pastorais", undefined, "admin")).corpo;
  assert.deepEqual(visitas.map((v: { feita_em: string | null; prevista: string; nome: string }) => [v.nome, v.feita_em, v.prevista]), [["aluno da Silva", null, dia(7)], ["aluno da Silva", dia(-1), dia(-1)]]);
  assert.ok(visitas[0].celular && visitas[0].endereco, "o contato vem da ficha");
  assert.equal(visitas[0].anotacao, "");
  assert.equal((await chamar("GET", "/pendencias", undefined, "admin")).corpo.visitas, 0, "a próxima ainda não chegou");

  const copia = await chamar("GET", "/conta/dados", undefined, "aluno");
  assert.ok(JSON.stringify(copia.corpo).includes("Pediu oração"), "a pessoa pode ver o que está guardado sobre ela");
  assert.equal(await status("POST", "/visitas-pastorais", { ...visita, usuario_id: null, nome: "Dona Rute" }, "admin"), 201);
});

test("novo convertido: a secretaria cadastra, o responsável acompanha só os dele, e o caminho fica anotado", async () => {
  const { id: visitante } = (await chamar("POST", "/visitantes", { congregacao_id: sede, nome: "Marta Nova", celular: "", bairro: "", como_conheceu: "", convidado_por: "", observacao: "", visita: dia(-3) }, "secretario")).corpo;
  const novo = { congregacao_id: sede, visitante_id: visitante, nome: "Marta Nova", celular: "", decidiu_em: dia(-3), responsavel_id: null, observacao: "" };
  assert.equal(await status("POST", "/convertidos", novo, "professor"), 403);
  assert.equal(await status("POST", "/convertidos", { ...novo, responsavel_id: ids.dirigentevila }, "secretario"), 404, "responsável de outra congregação");
  const { id } = (await chamar("POST", "/convertidos", novo, "secretario")).corpo;
  assert.equal(await status("POST", "/convertidos", novo, "secretario"), 409, "já está no acompanhamento");
  assert.equal((await chamar("GET", "/visitantes", undefined, "secretario")).corpo.visitantes[0].situacao, "em_contato");
  assert.equal((await chamar("GET", "/pendencias", undefined, "secretario")).corpo.convertidos, 1, "ninguém acompanha ainda");

  assert.deepEqual((await chamar("GET", "/convertidos", undefined, "professor")).corpo, { convertidos: [], congregacoes: [] });
  assert.equal(await status("PATCH", `/convertidos/${id}`, { etapa: "discipulado" }, "professor"), 404);
  assert.equal(await status("PATCH", `/convertidos/${id}`, { responsavel_id: ids.professor }, "secretario"), 204);
  assert.equal((await chamar("GET", "/conta", undefined, "professor")).corpo.conta.vinculo.acompanha, true);
  assert.equal((await chamar("GET", "/pendencias", undefined, "professor")).corpo.convertidos, 0);
  assert.equal(await status("PATCH", `/convertidos/${id}`, { nome: "Outro" }, "professor"), 403);
  assert.equal(await status("DELETE", `/convertidos/${id}`, undefined, "professor"), 403);
  assert.equal(await status("POST", `/convertidos/${id}/passos`, { texto: "Primeira lição" }, "professor"), 204);
  assert.equal(await status("PATCH", `/convertidos/${id}`, { etapa: "discipulado" }, "professor"), 204);
  assert.deepEqual((await chamar("GET", `/convertidos/${id}/passos`, undefined, "professor")).corpo.map((x: { texto: string }) => x.texto), ["Etapa: Em discipulado.", "Primeira lição"]);

  await db.query("UPDATE convertido_passos SET em = now() - interval '15 days'");
  assert.equal((await chamar("GET", "/pendencias", undefined, "professor")).corpo.convertidos, 1, "quinze dias sem notícia");
  assert.equal((await chamar("GET", "/convertidos", undefined, "professor")).corpo.convertidos[0].parado_ha, 15);
  assert.equal(await status("PATCH", `/convertidos/${id}`, { etapa: "membro", batizado_em: dia(0), usuario_id: ids.aluno }, "secretario"), 204);
  assert.equal((await chamar("GET", "/visitantes", undefined, "secretario")).corpo.visitantes[0].situacao, "membro");
  assert.ok(JSON.stringify((await chamar("GET", "/conta/dados", undefined, "aluno")).corpo).includes("Primeira lição"));

  // Quem muda de congregação deixa de acompanhar.
  assert.equal(await status("PATCH", `/pessoas/${ids.professor}`, { congregacao_id: vila }, "admin"), 204);
  assert.equal((await chamar("GET", "/convertidos", undefined, "secretario")).corpo.convertidos[0].responsavel, null);
});

test("orçamento do ano e recibo da contribuição", async () => {
  const ano = dia(0).slice(0, 4);
  const caixas = (await chamar("GET", "/financas", undefined, "tesoureiro")).corpo as { id: string; congregacao_id: string; departamento_id: string | null }[];
  const caixa = caixas.find((c) => c.congregacao_id === sede && !c.departamento_id)!.id;
  const lancar = (mais: object) => chamar("POST", `/caixas/${caixa}/lancamentos`, { tipo: "entrada", data: dia(0), valor: 15_050, categoria: "dizimos", forma: "pix", descricao: "Dízimo", comprovante: null, contribuinte: ids.aluno, ...mais }, "tesoureiro");
  const contribuicao = await lancar({});
  assert.equal(contribuicao.status, 201, JSON.stringify(contribuicao.corpo));
  const errada = (await lancar({ valor: 900 })).corpo.id;
  assert.equal(await status("POST", `/lancamentos/${errada}/estorno`, { motivo: "Valor errado" }, "tesoureiro"), 204);

  const rota = `/caixas/${caixa}/orcamento?ano=${ano}`;
  assert.equal(await status("GET", rota, undefined, "aluno"), 404);
  assert.equal(await status("PUT", rota, { itens: [{ tipo: "entrada", categoria: "inventada", valor: 1 }] }, "tesoureiro"), 400);
  assert.equal(await status("PUT", rota, { itens: [{ tipo: "entrada", categoria: "saldo_inicial", valor: 1 }] }, "tesoureiro"), 400);
  assert.equal(await status("PUT", rota, { itens: [{ tipo: "entrada", categoria: "dizimos", valor: 1_200_000 }, { tipo: "saida", categoria: "agua", valor: 0 }] }, "tesoureiro"), 204);
  const o = (await chamar("GET", rota, undefined, "tesoureiro")).corpo;
  assert.deepEqual(o.planejado, [{ tipo: "entrada", categoria: "dizimos", valor: 1_200_000 }], "o que é zero não fica guardado");
  assert.deepEqual(o.realizado, [{ mes: dia(0).slice(0, 7), tipo: "entrada", categoria: "dizimos", total: 15_050 }], "o estorno desconta");
  assert.equal(o.pode_editar, true);

  const minhas = (await chamar("GET", `/financas/minhas-contribuicoes?ano=${ano}`, undefined, "aluno")).corpo;
  assert.ok(minhas.contribuicoes.some((c: { id: string }) => c.id === contribuicao.corpo.id));
  const recibo = await chamar("GET", `/lancamentos/${contribuicao.corpo.id}/recibo`, undefined, "aluno");
  assert.deepEqual([recibo.corpo.nome, recibo.corpo.valor, recibo.corpo.categoria], ["aluno da Silva", 15_050, "dizimos"]);
  assert.equal(await status("GET", `/lancamentos/${contribuicao.corpo.id}/recibo`, undefined, "tesoureiro"), 200);
  assert.equal(await status("GET", `/lancamentos/${contribuicao.corpo.id}/recibo`, undefined, "professor"), 404);
  assert.equal(await status("GET", `/lancamentos/${errada}/recibo`, undefined, "aluno"), 409);
});
