import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { lembrarEscalas } from "../src/escalas.js";
import type { Aviso, Lembretes } from "../src/lembretes.js";
import { preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
type Quem = "admin" | "dirigentevila" | "secretario" | "recepcao" | "oracao" | "lider" | "jovem" | "adulto" | "davila";
const p = {} as Record<Quem, string>;
const ids = {} as Record<Quem, string>;
let sede = "";
let vila = "";
let jovens = "";
const avisos: { para: string; aviso: Aviso }[] = [];
const lembretes = { avisar: async (para: string, aviso: Aviso) => { avisos.push({ para, aviso }); return { enviados: 1, falharam: 0 }; } } as unknown as Lembretes;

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
/** Os avisos saem depois da resposta. */
async function avisados(titulo: string) {
  for (let i = 0; i < 50 && !avisos.some((a) => a.aviso.titulo.startsWith(titulo)); i++) await new Promise((r) => setTimeout(r, 10));
  await new Promise((r) => setTimeout(r, 20));
  const lista = avisos.splice(0).filter((a) => a.aviso.titulo.startsWith(titulo));
  return lista.map((a) => (Object.keys(ids) as Quem[]).find((q) => ids[q] === a.para)).sort();
}

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => { servidor = criarApp(db, { lembretes }).listen(0, "127.0.0.1", () => pronto()); });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  const adm = await chamar("POST", "/conta", { email: "adm@exemplo.com", senha: "12345678", nome: "Presidente" });
  p.admin = adm.cookie;
  ids.admin = adm.corpo.id;
  await preencherFicha(base, p.admin);
  vila = (await chamar("POST", "/igreja/congregacoes", { nome: "Vila" }, "admin")).corpo.id;
  const ig = (await chamar("GET", "/igreja", undefined, "admin")).corpo;
  const central = ig.congregacoes.find((c: { sede: boolean }) => c.sede);
  sede = central.id;
  jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
  async function pessoa(nome: Exclude<Quem, "admin">, mudanca: object = {}, funcao?: object) {
    const r = await chamar("POST", "/conta", { email: `${nome}@exemplo.com`, senha: "12345678", convite: central.convite, nome });
    assert.equal(r.status, 201);
    p[nome] = r.cookie;
    ids[nome] = r.corpo.id;
    await preencherFicha(base, r.cookie);
    assert.equal(await status("PATCH", `/pessoas/${r.corpo.id}`, { situacao: "ativo", ...mudanca }, "admin"), 204);
    if (funcao) assert.equal(await status("POST", `/pessoas/${r.corpo.id}/funcoes`, funcao, "admin"), 204);
  }
  await pessoa("dirigentevila", { congregacao_id: vila }, { funcao: "dirigente", congregacao_id: vila });
  await pessoa("secretario", {}, { funcao: "secretario", congregacao_id: sede });
  await pessoa("recepcao", {}, { funcao: "recepcao", congregacao_id: sede });
  await pessoa("oracao", {}, { funcao: "intercessao", congregacao_id: sede });
  await pessoa("lider", { departamentos: [jovens] }, { funcao: "lider", congregacao_id: sede, departamento_id: jovens });
  await pessoa("jovem", { departamentos: [jovens] });
  await pessoa("adulto");
  await pessoa("davila", { congregacao_id: vila });
  avisos.length = 0;
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

const HOJE = new Date().toISOString().slice(0, 10);
const doSite = (mais: object) => ({ nome: "Marta Lima", celular: "(11) 91234-5678", aceite: true, visita: HOJE, ...mais });

test("o visitante do site entra na congregação certa, sem repetir nem mudar o cadastro", async () => {
  assert.deepEqual((await chamar("GET", "/site/congregacoes")).corpo.map((c: { id: string }) => c.id), [sede, vila]);
  assert.equal(await status("POST", "/site/visitantes", doSite({ aceite: false })), 400, "sem autorização");
  assert.equal(await status("POST", "/site/visitantes", doSite({ celular: "123" })), 400);
  assert.equal(await status("POST", "/site/visitantes", doSite({ empresa: "Robô" })), 201);
  assert.equal(await status("POST", "/site/visitantes", doSite({ recado: "Gostei muito" })), 201);
  assert.deepEqual(await avisados("Novo visitante"), ["recepcao", "secretario"]);
  assert.equal(await status("POST", "/site/visitantes", doSite({ nome: "Outro nome", congregacao_id: sede })), 201, "a resposta não conta que já existia");
  const { visitantes } = (await chamar("GET", "/visitantes", undefined, "recepcao")).corpo;
  assert.equal(visitantes.length, 1, "o do robô não entrou, e o repetido virou anotação");
  assert.deepEqual([visitantes[0].nome, visitantes[0].visitas, visitantes[0].situacao, visitantes[0].do_site, visitantes[0].observacao], ["Marta Lima", 1, "novo", true, "Gostei muito"]);
  assert.match((await chamar("GET", `/visitantes/${visitantes[0].id}/contatos`, undefined, "recepcao")).corpo[0].texto, /Outro nome/);
  assert.equal(await status("POST", "/site/visitantes", doSite({ congregacao_id: jovens })), 404);
});

test("só quem recebe vê os visitantes, e cada um na sua congregação", async () => {
  for (const q of ["adulto", "lider", "oracao"] as const) assert.equal(await status("GET", "/visitantes", undefined, q), 403, q);
  assert.equal((await chamar("GET", "/visitantes", undefined, "dirigentevila")).corpo.visitantes.length, 0);
  const [v] = (await chamar("GET", "/visitantes", undefined, "admin")).corpo.visitantes;
  assert.equal(await status("PATCH", `/visitantes/${v.id}`, { situacao: "membro" }, "dirigentevila"), 404);
  const novo = { congregacao_id: vila, nome: "João", visita: "2026-01-04" };
  assert.equal(await status("POST", "/visitantes", novo, "recepcao"), 403);
  assert.equal(await status("POST", "/visitantes", { ...novo, visita: "2999-01-01" }, "dirigentevila"), 400);
  const { corpo } = await chamar("POST", "/visitantes", novo, "dirigentevila");
  assert.equal(await status("POST", "/visitantes", { ...novo, nome: "Marta", congregacao_id: sede, celular: "11912345678" }, "recepcao"), 409);
  assert.equal(await status("POST", `/visitantes/${corpo.id}/visitas`, { data: "2026-01-04" }, "dirigentevila"), 409, "a mesma visita não conta duas vezes");
  assert.equal(await status("POST", `/visitantes/${corpo.id}/visitas`, { data: "2026-01-11" }, "dirigentevila"), 204);
  const [j] = (await chamar("GET", "/visitantes", undefined, "dirigentevila")).corpo.visitantes;
  assert.deepEqual([j.visitas, j.primeira_visita, j.ultima_visita], [2, "2026-01-04", "2026-01-11"]);
});

test("acompanhar: quem cuida, conversa anotada e apagar", async () => {
  const [v] = (await chamar("GET", "/visitantes", undefined, "recepcao")).corpo.visitantes;
  assert.equal((await chamar("GET", "/pendencias", undefined, "recepcao")).corpo.visitantes, 1);
  assert.equal(await status("PATCH", `/visitantes/${v.id}`, { cuido: true, bairro: "Centro" }, "recepcao"), 204);
  assert.equal(await status("PATCH", `/visitantes/${v.id}`, { responsavel_id: ids.adulto }, "recepcao"), 400);
  assert.equal(await status("POST", `/visitantes/${v.id}/contatos`, { texto: "Liguei" }, "recepcao"), 204);
  const [d] = (await chamar("GET", "/visitantes", undefined, "secretario")).corpo.visitantes;
  assert.deepEqual([d.responsavel, d.bairro, d.situacao, !!d.ultimo_contato], ["recepcao", "Centro", "em_contato", true]);
  assert.equal((await chamar("GET", "/pendencias", undefined, "recepcao")).corpo.visitantes, 0);
  assert.equal(await status("DELETE", `/visitantes/${v.id}`, undefined, "recepcao"), 403);
  assert.equal(await status("DELETE", `/visitantes/${v.id}`, undefined, "secretario"), 204);
  const [a] = await db.query<{ detalhes: object }>("SELECT detalhes FROM auditoria WHERE acao = 'visitante_excluido'");
  assert.deepEqual(a!.detalhes, { congregacao: sede }, "o histórico não guarda quem era");
});

type Pedido = { id: string; texto: string; nome: string; celular: string; orando: number; eu_oro: boolean; situacao: string };
const pedidos = async (q: Quem) => (await chamar("GET", "/oracoes", undefined, q)).corpo as Pedido[];
const textos = async (q: Quem) => (await pedidos(q)).map((x) => x.texto).sort();

test("o pedido reservado só chega a quem pediu, a quem dirige e à equipe de oração", async () => {
  avisos.length = 0;
  assert.equal(await status("POST", "/oracoes", { texto: "Aberto", quem_ve: "congregacao" }, "adulto"), 201);
  assert.deepEqual(await avisados("Novo pedido"), ["oracao"]);
  assert.equal(await status("POST", "/oracoes", { texto: "Reservado", quem_ve: "equipe", anonimo: true }, "adulto"), 201);
  for (const a of avisos) assert.doesNotMatch(JSON.stringify(a), /Reservado|adulto/, "o aviso não conta o pedido");
  assert.equal(await status("POST", "/site/oracoes", { texto: "Do site", nome: "Rute", celular: "11912345678", aceite: true }), 201);
  assert.equal(await status("POST", "/site/oracoes", { texto: "Do site", aceite: false }), 400);
  assert.deepEqual(await textos("adulto"), ["Aberto", "Reservado"]);
  for (const q of ["jovem", "lider", "secretario", "recepcao"] as const) assert.deepEqual(await textos(q), ["Aberto"], q);
  for (const q of ["oracao", "admin"] as const) assert.deepEqual(await textos(q), ["Aberto", "Do site", "Reservado"], q);
  for (const q of ["davila", "dirigentevila"] as const) assert.deepEqual(await textos(q), [], q);
  // Nem a presidência vê o nome de quem pediu para não aparecer, em nenhum campo.
  const reservado = (await pedidos("admin")).find((x) => x.texto === "Reservado")!;
  assert.equal(reservado.nome, "");
  assert.ok(!JSON.stringify(reservado).includes(ids.adulto) && !JSON.stringify(reservado).includes("adulto"));
  assert.equal((await pedidos("oracao")).find((x) => x.texto === "Do site")!.celular, "11912345678");
});

test("orar, testemunhar e encerrar", async () => {
  const achar = async (q: Quem, texto: string) => (await pedidos(q)).find((x) => x.texto === texto)!;
  const { id } = await achar("jovem", "Aberto");
  const reservado = (await achar("admin", "Reservado")).id;
  assert.equal(await status("PUT", `/oracoes/${reservado}/orando`, undefined, "jovem"), 404);
  assert.equal((await chamar("GET", "/pendencias", undefined, "oracao")).corpo.oracoes, 2);
  for (const q of ["jovem", "jovem", "oracao"] as const) assert.equal(await status("PUT", `/oracoes/${id}/orando`, undefined, q), 204);
  await chamar("PUT", `/oracoes/${reservado}/orando`, undefined, "oracao");
  assert.equal((await chamar("GET", "/pendencias", undefined, "oracao")).corpo.oracoes, 1);
  assert.deepEqual([(await achar("jovem", "Aberto")).orando, (await achar("adulto", "Aberto")).eu_oro], [2, false]);
  await chamar("DELETE", `/oracoes/${id}/orando`, undefined, "jovem");
  assert.equal((await achar("jovem", "Aberto")).orando, 1);
  const respondeu = { situacao: "respondido", testemunho: "Deus fez" };
  assert.equal(await status("PATCH", `/oracoes/${id}`, respondeu, "jovem"), 403);
  assert.equal(await status("PATCH", `/oracoes/${id}`, respondeu, "oracao"), 403, "o testemunho é de quem pediu");
  assert.equal(await status("PATCH", `/oracoes/${id}`, respondeu, "adulto"), 204);
  assert.equal((await achar("jovem", "Aberto")).situacao, "respondido");
  assert.equal(await status("PATCH", `/oracoes/${reservado}`, { situacao: "encerrado" }, "oracao"), 204);
  assert.equal(await status("DELETE", `/oracoes/${id}`, undefined, "jovem"), 403);
  assert.equal(await status("DELETE", `/oracoes/${id}`, undefined, "adulto"), 204);
});

const em = (horas: number) => new Date(Date.now() + horas * 3_600_000).toISOString();
const escala = (mais: object = {}) => ({
  congregacao_id: sede, departamento_id: null, titulo: "Culto", inicio: em(72), fuso: "America/Sao_Paulo",
  pessoas: [{ usuario_id: ids.adulto, tarefa: "Portaria" }, { usuario_id: ids.jovem, tarefa: "Louvor" }, { usuario_id: null, nome: "Irmão convidado", tarefa: "Pregação" }], ...mais,
});
type Vista = { id: string; titulo: string; pode_editar: boolean; pessoas: { nome: string; resposta: string; motivo: string }[] };
const escalasDe = async (q: Quem) => (await chamar("GET", "/escalas", undefined, q)).corpo.escalas as Vista[];

test("quem monta escala, e onde", async () => {
  avisos.length = 0;
  assert.equal(await status("POST", "/escalas", escala(), "jovem"), 403);
  assert.equal(await status("POST", "/escalas", escala(), "lider"), 403);
  assert.equal(await status("POST", "/escalas", escala({ pessoas: [{ usuario_id: ids.davila, tarefa: "Som" }] }), "secretario"), 404, "de outra congregação");
  assert.equal(await status("POST", "/escalas", escala({ pessoas: [{ usuario_id: ids.jovem, tarefa: "Som" }, { usuario_id: ids.jovem, tarefa: "som" }] }), "secretario"), 400);
  assert.equal(await status("POST", "/escalas", escala(), "secretario"), 201);
  assert.deepEqual(await avisados("Você foi escalado"), ["adulto", "jovem"]);
  const { corpo } = await chamar("POST", "/escalas", escala({ titulo: "Ensaio", departamento_id: jovens, inicio: em(73), pessoas: [{ usuario_id: ids.jovem, tarefa: "Violão" }] }), "lider");
  assert.equal(corpo.repetidos.length, 1);
  assert.match(corpo.repetidos[0], /^jovem também está em “Culto”/);
  assert.deepEqual((await chamar("GET", `/escalas/pessoas?congregacao=${sede}&departamento=${jovens}`, undefined, "lider")).corpo.map((x: { nome: string }) => x.nome), ["jovem", "lider"]);
  assert.equal(await status("GET", `/escalas/pessoas?congregacao=${sede}`, undefined, "lider"), 403);
  assert.deepEqual((await escalasDe("adulto")).map((e) => [e.titulo, e.pode_editar]), [["Culto", false], ["Ensaio", false]]);
  assert.deepEqual((await escalasDe("lider")).map((e) => e.pode_editar), [false, true]);
  assert.deepEqual(await escalasDe("davila"), []);
});

test("confirmar, recusar e mudar a escala", async () => {
  avisos.length = 0;
  const { id } = (await escalasDe("adulto"))[0]!;
  assert.equal((await chamar("GET", "/pendencias", undefined, "jovem")).corpo.escalas, 2);
  assert.equal(await status("PUT", `/escalas/${id}/resposta`, { aceita: true }, "jovem"), 204);
  assert.equal(await status("PUT", `/escalas/${id}/resposta`, { aceita: false, motivo: "Vou viajar" }, "adulto"), 204);
  assert.deepEqual(await avisados("adulto não pode"), ["secretario"]);
  assert.equal(await status("PUT", `/escalas/${id}/resposta`, { aceita: true }, "lider"), 409);
  const ver = async (q: Quem) => (await escalasDe(q)).find((e) => e.id === id)!.pessoas.map((x) => [x.nome, x.resposta, x.motivo]);
  assert.deepEqual(await ver("jovem"), [["adulto", "recusada", ""], ["jovem", "aceita", ""], ["Irmão convidado", "pendente", ""]], "o motivo não é de todos");
  assert.equal((await ver("secretario"))[0]![2], "Vou viajar");
  const [e] = await db.query<{ inicio: Date }>("SELECT inicio FROM escalas WHERE id = $1", [id]);
  const mesma = escala({ inicio: e!.inicio.toISOString(), pessoas: [{ usuario_id: ids.jovem, tarefa: "Louvor" }, { usuario_id: ids.lider, tarefa: "Portaria" }] });
  assert.equal(await status("PUT", `/escalas/${id}`, mesma, "lider"), 403);
  assert.equal(await status("PUT", `/escalas/${id}`, mesma, "secretario"), 200);
  assert.deepEqual(await avisados("Você foi escalado"), ["lider"], "só quem é novo");
  assert.deepEqual((await ver("jovem")).map((x) => x[1]), ["aceita", "pendente"]);
  assert.equal(await status("PUT", `/escalas/${id}`, { ...mesma, inicio: em(96) }, "secretario"), 200);
  assert.deepEqual(await avisados("Você foi escalado"), ["jovem", "lider"], "outro horário: todos de novo");
  assert.deepEqual((await ver("jovem")).map((x) => x[1]), ["pendente", "pendente"]);
});

test("o lembrete sai um dia antes, uma vez, e não vai a quem recusou", async () => {
  const { corpo } = await chamar("POST", "/escalas", escala({ titulo: "Vigília", inicio: em(30), pessoas: [{ usuario_id: ids.adulto, tarefa: "Som" }, { usuario_id: ids.adulto, tarefa: "Portaria" }, { usuario_id: ids.jovem, tarefa: "Louvor" }] }), "admin");
  await chamar("PUT", `/escalas/${corpo.id}/resposta`, { aceita: false }, "jovem");
  const enviados: string[] = [];
  const avisar = async (u: string, a: Aviso) => { enviados.push(`${u} ${a.corpo.split(" · ")[0]}`); return { enviados: 1, falharam: 0 }; };
  assert.equal(await lembrarEscalas(db, avisar), 0);
  await db.query("UPDATE escalas SET inicio = now() + interval '20 hours' WHERE id = $1", [corpo.id]);
  await Promise.all([lembrarEscalas(db, avisar), lembrarEscalas(db, avisar)]);
  assert.equal(enviados.length, 1);
  assert.match(enviados[0]!, new RegExp(`^${ids.adulto} (Som, Portaria|Portaria, Som)$`));
  // Marcada para daqui a pouco: o aviso de agora já basta.
  await chamar("POST", "/escalas", escala({ inicio: em(2) }), "admin");
  assert.equal(await lembrarEscalas(db, avisar), 0);
  await db.query("DELETE FROM escalas WHERE inicio < now() + interval '21 hours'");
});

test("quem muda de congregação ou é suspenso sai das próximas escalas", async () => {
  await db.query("INSERT INTO escala_pessoas (escala_id, usuario_id, tarefa, ordem) SELECT id, $1, 'Som', 9 FROM escalas", [ids.adulto]);
  const quantas = async () => (await db.query("SELECT 1 FROM escala_pessoas WHERE usuario_id = $1", [ids.adulto])).length;
  assert.ok(await quantas());
  assert.equal(await status("PATCH", `/pessoas/${ids.adulto}`, { situacao: "bloqueado" }, "admin"), 204);
  assert.equal(await quantas(), 0);
  assert.equal(await status("PATCH", `/pessoas/${ids.adulto}`, { situacao: "ativo" }, "admin"), 204);
});

test("presença: marcar, contar e saber quem faltou", async () => {
  const reuniao = (mais: object = {}) => ({ congregacao_id: sede, departamento_id: null, titulo: "Culto", data: HOJE, ...mais });
  assert.equal(await status("GET", "/reunioes", undefined, "adulto"), 403);
  assert.equal(await status("POST", "/reunioes", reuniao(), "lider"), 403);
  assert.equal(await status("POST", "/reunioes", reuniao({ congregacao_id: vila }), "recepcao"), 403);
  assert.equal(await status("POST", "/reunioes", reuniao({ data: "2999-01-01" }), "recepcao"), 400);
  assert.equal(await status("POST", "/reunioes", reuniao({ departamento_id: jovens }), "lider"), 201);
  assert.equal((await chamar("GET", "/reunioes", undefined, "lider")).corpo.reunioes.length, 1);
  const abertas: string[] = [];
  for (let i = 0; i < 4; i++) abertas.push((await chamar("POST", "/reunioes", reuniao({ titulo: `Culto ${i}` }), "recepcao")).corpo.id);
  // Duas pessoas na porta, ao mesmo tempo, com um toque repetido.
  assert.deepEqual(await Promise.all([
    status("PUT", `/reunioes/${abertas[0]}/presentes/${ids.jovem}`, undefined, "recepcao"),
    status("PUT", `/reunioes/${abertas[0]}/presentes/${ids.lider}`, undefined, "secretario"),
    status("PUT", `/reunioes/${abertas[0]}/presentes/${ids.lider}`, undefined, "recepcao"),
  ]), [204, 204, 204]);
  assert.equal(await status("PUT", `/reunioes/${abertas[0]}/presentes/${ids.davila}`, undefined, "recepcao"), 404);
  assert.equal(await status("PATCH", `/reunioes/${abertas[0]}`, { visitantes: 3 }, "recepcao"), 204);
  assert.equal(await status("PATCH", `/reunioes/${abertas[0]}`, { visitantes: -1 }, "recepcao"), 400);
  const { reuniao: r, pessoas } = (await chamar("GET", `/reunioes/${abertas[0]}`, undefined, "recepcao")).corpo;
  assert.deepEqual([r.presentes, r.visitantes, r.data], [2, 3, HOJE]);
  assert.deepEqual(pessoas.filter((x: { presente: boolean }) => x.presente).map((x: { nome: string }) => x.nome), ["jovem", "lider"]);

  const ausentes = async (q: Quem) => (await chamar("GET", `/reunioes/ausentes?congregacao=${sede}`, undefined, q)).corpo;
  assert.deepEqual((await ausentes("secretario")).pessoas, [], "com uma reunião só, ainda não dá para saber");
  for (const id of abertas.slice(1)) await chamar("PUT", `/reunioes/${id}/presentes/${ids.lider}`, undefined, "recepcao");
  const faltaram = (await ausentes("secretario")).pessoas as { nome: string; celular: string }[];
  assert.ok(faltaram.some((x) => x.nome === "adulto" && x.celular === "11987654321"));
  assert.ok(!faltaram.some((x) => ["jovem", "lider", "davila"].includes(x.nome)));
  assert.ok((await ausentes("recepcao")).pessoas.every((x: { celular: null }) => x.celular === null), "a recepção não vê o celular dos membros");
  await db.query("UPDATE membros SET entrou_em = now() + interval '2 days' WHERE usuario_id = $1", [ids.adulto]);
  assert.ok(!(await ausentes("secretario")).pessoas.some((x: { nome: string }) => x.nome === "adulto"), "quem entrou depois não faltou");
  assert.equal(await status("DELETE", `/reunioes/${abertas[0]}/presentes/${ids.jovem}`, undefined, "recepcao"), 204);
  assert.equal(await status("DELETE", `/reunioes/${abertas[0]}`, undefined, "adulto"), 404);
  assert.equal(await status("DELETE", `/reunioes/${abertas[0]}`, undefined, "recepcao"), 204);
});

test("quem baixa os seus dados recebe também o que é desta parte", async () => {
  const dados = (await chamar("GET", "/conta/dados", undefined, "lider")).corpo;
  assert.equal(dados.presencas.length, 3);
  assert.ok(dados.escalas.length >= 1 && Array.isArray(dados.pedidos_de_oracao));
});

test("sem entrar, só os formulários do site", async () => {
  for (const r of ["/visitantes", "/oracoes", "/escalas", "/reunioes", "/pendencias"]) assert.equal(await status("GET", r, undefined), 401, r);
});

test("o site segura quem envia formulários sem parar", async () => {
  let ultimo = 0;
  for (let i = 0; i < 70 && ultimo !== 429; i++) ultimo = await status("POST", "/site/oracoes", { texto: "robô", aceite: true, empresa: "x" });
  assert.equal(ultimo, 429);
});
