import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { avisarInscritos } from "../src/eventos.js";
import type { Aviso } from "../src/lembretes.js";
import { FICHA, preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;
type Quem = "admin" | "secretario" | "dirigentevila" | "lider" | "pai" | "mae" | "jovem" | "davila";
const p = {} as Record<Quem, string>;
const ids = {} as Record<Quem, string>;
let sede = "";
let vila = "";
let jovens = "";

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
const emDias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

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
  jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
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
  await pessoa("lider", { departamentos: [jovens] }, { funcao: "lider", congregacao_id: sede, departamento_id: jovens });
  await pessoa("pai");
  await pessoa("mae");
  await pessoa("jovem", { departamentos: [jovens] });
  await pessoa("davila", { congregacao_id: vila });
});
after(async () => {
  servidor.closeAllConnections();
  await new Promise((pronto) => servidor.close(pronto));
  await db.close();
});

const daPessoa = (usuario_id: string, parentesco: string) => ({ usuario_id, nome: "", nascimento: null, parentesco });
const crianca = (nome: string) => ({ usuario_id: null, nome, nascimento: "2020-05-10", parentesco: "filho" });

test("famílias: a secretaria monta, cada pessoa fica numa só, e os outros não veem", async () => {
  const f = { congregacao_id: sede, nome: "Família Silva", observacao: "", pessoas: [daPessoa(ids.pai, "responsavel"), daPessoa(ids.mae, "conjuge"), crianca("Bia")] };
  assert.equal(await status("POST", "/familias", f, "jovem"), 403);
  assert.equal(await status("POST", "/familias", f, "dirigentevila"), 403);
  assert.equal(await status("GET", "/familias", undefined, "lider"), 403);
  assert.equal(await status("POST", "/familias", { ...f, pessoas: [] }, "secretario"), 400);
  assert.equal(await status("POST", "/familias", { ...f, pessoas: [f.pessoas[0], f.pessoas[0]] }, "secretario"), 400);
  assert.equal(await status("POST", "/familias", { ...f, pessoas: [daPessoa(ids.davila, "outro")] }, "admin"), 404, "de outra congregação");
  const { status: s, corpo } = await chamar("POST", "/familias", f, "secretario");
  assert.equal(s, 201);
  const r = await chamar("POST", "/familias", { ...f, nome: "Outra", pessoas: [daPessoa(ids.mae, "responsavel")] }, "secretario");
  assert.deepEqual([r.status, r.corpo.erro], [409, "mae da Silva já está em outra família. Tire de lá antes."]);

  const lista = (await chamar("GET", "/familias", undefined, "secretario")).corpo;
  assert.deepEqual(lista.familias[0].pessoas.map((x: { nome: string; nascimento: string | null; celular: string }) => [x.nome, x.nascimento, x.celular]), [
    ["pai da Silva", null, "11987654321"], ["mae da Silva", null, "11987654321"], ["Bia", "2020-05-10", ""],
  ]);
  assert.deepEqual(lista.membros.filter((m: { familia_id: string | null }) => m.familia_id).map((m: { id: string }) => m.id).sort(), [ids.pai, ids.mae].sort());
  assert.equal((await chamar("GET", "/familias", undefined, "dirigentevila")).corpo.familias.length, 0);
  assert.equal(await status("PUT", `/familias/${corpo.id}`, { ...f, congregacao_id: vila }, "dirigentevila"), 404);
  assert.equal(await status("DELETE", `/familias/${corpo.id}`, undefined, "dirigentevila"), 404);
  assert.equal(await status("PUT", `/familias/${corpo.id}`, { ...f, nome: "Silva Souza" }, "secretario"), 200);
  const meus = (await chamar("GET", "/conta/dados", undefined, "pai")).corpo;
  assert.deepEqual(meus.familia, [{ nome: "Silva Souza", observacao: "", parentesco: "responsavel" }]);
});

test("família: muda de congregação com o último, e some com a conta do único cadastrado", async () => {
  assert.equal(await status("PATCH", `/pessoas/${ids.pai}`, { congregacao_id: vila }, "admin"), 204);
  let doSecretario = (await chamar("GET", "/familias", undefined, "secretario")).corpo.familias;
  assert.equal(doSecretario.length, 1);
  assert.equal(doSecretario[0].pessoas[0].celular, "", "o contato já é da outra congregação");
  assert.equal(await status("PUT", `/familias/${doSecretario[0].id}`, { congregacao_id: sede, nome: "Silva", observacao: "", pessoas: [daPessoa(ids.pai, "responsavel"), daPessoa(ids.mae, "conjuge"), crianca("Bia")] }, "secretario"), 200, "continua na família");
  assert.equal(await status("PATCH", `/pessoas/${ids.mae}`, { congregacao_id: vila }, "admin"), 204);
  doSecretario = (await chamar("GET", "/familias", undefined, "secretario")).corpo.familias;
  assert.equal(doSecretario.length, 0);
  assert.equal((await chamar("GET", "/familias", undefined, "dirigentevila")).corpo.familias.length, 1);

  assert.equal(await status("DELETE", "/conta", { senha: "12345678" }, "pai"), 204);
  assert.equal((await db.query("SELECT 1 FROM familias")).length, 1, "a mãe continua");
  assert.equal(await status("DELETE", "/conta", { senha: "12345678" }, "mae"), 204);
  assert.equal((await db.query("SELECT 1 FROM familias")).length, 0);
  assert.equal((await db.query("SELECT 1 FROM familia_pessoas")).length, 0, "o nome da criança não fica");
});

const HOJE = new Date().toISOString().slice(0, 10);
const carta = (usuario_id: string | null, nome: string) => ({
  congregacao_id: sede, tipo: "recomendacao", data: HOJE, validade: null, cidade: "Cidade Exemplo", assinaturas: [{ nome: "Pr. Exemplo", cargo: "Pastor presidente" }],
  itens: [{ usuario_id, nome, titulo: "Carta de recomendação", texto: "Texto de exemplo." }],
});

test("documentos: numerados, guardados como saíram e só da própria congregação", async () => {
  assert.equal(await status("POST", "/documentos", carta(ids.jovem, "Jovem"), "jovem"), 403);
  assert.equal(await status("POST", "/documentos", carta(ids.davila, "Da Vila"), "secretario"), 404);
  assert.equal(await status("POST", "/documentos", { ...carta(null, "Ana"), congregacao_id: vila }, "secretario"), 403);
  assert.equal(await status("POST", "/documentos", { ...carta(null, "Ana"), itens: [{ usuario_id: null, nome: "Ana", titulo: "Carta" }] }, "secretario"), 400, "carta sem texto");
  assert.equal(await status("POST", "/documentos", { ...carta(null, "Ana"), validade: "2020-01-01" }, "secretario"), 400);
  const um = await chamar("POST", "/documentos", carta(ids.jovem, "Jovem da Silva"), "secretario");
  assert.equal(um.status, 201);
  const cartoes = await chamar("POST", "/documentos", {
    ...carta(null, "x"), tipo: "carteirinha", validade: "2099-01-01",
    itens: ["lider", "jovem"].map((q) => ({ usuario_id: ids[q as Quem], nome: q, titulo: "Carteira de membro", campos: [{ rotulo: "Cargo", valor: "Membro" }] })),
  }, "secretario");
  assert.equal(cartoes.corpo.ids.length, 2);
  const { documentos, ultimo } = (await chamar("GET", "/documentos", undefined, "secretario")).corpo;
  assert.deepEqual(documentos.map((d: { numero: number; nome: string }) => [d.numero, d.nome]), [[3, "jovem"], [2, "lider"], [1, "Jovem da Silva"]]);
  assert.equal(ultimo.cidade, "Cidade Exemplo");
  assert.equal(documentos[0].conteudo, undefined, "a lista não leva o texto");

  const folhas = await chamar("GET", `/documentos/folhas?ids=${[...cartoes.corpo.ids, um.corpo.ids[0]]}`, undefined, "secretario");
  assert.deepEqual(folhas.corpo.map((d: { numero: number }) => d.numero), [1, 2, 3]);
  assert.equal(folhas.corpo[0].conteudo.assinaturas[0].nome, "Pr. Exemplo");
  assert.equal(await status("GET", `/documentos/folhas?ids=${um.corpo.ids[0]}`, undefined, "dirigentevila"), 404);
  assert.equal((await chamar("GET", "/documentos", undefined, "dirigentevila")).corpo.documentos.length, 0);

  const rota = `/documentos/${um.corpo.ids[0]}/cancelamento`;
  assert.equal(await status("POST", rota, { motivo: "Nome errado" }, "dirigentevila"), 404);
  assert.equal(await status("POST", rota, { motivo: "" }, "secretario"), 400);
  assert.equal(await status("POST", rota, { motivo: "Nome errado" }, "secretario"), 204);
  assert.equal(await status("POST", rota, { motivo: "De novo" }, "secretario"), 409);
  assert.deepEqual((await chamar("GET", "/igreja/auditoria", undefined, "admin")).corpo.find((a: { acao: string }) => a.acao === "documento_cancelado")?.detalhes, { numero: `1/${HOJE.slice(0, 4)}`, congregacao: sede });
  assert.equal((await chamar("GET", "/conta/dados", undefined, "jovem")).corpo.documentos.length, 2);
  // Um número já impresso não volta.
  await db.query("DELETE FROM documentos WHERE numero = 3");
  const outro = await chamar("POST", "/documentos", carta(null, "Ana"), "secretario");
  assert.equal((await chamar("GET", `/documentos/folhas?ids=${outro.corpo.ids}`, undefined, "secretario")).corpo[0].numero, 4);
});

const evento = (mais: object = {}) => ({
  tipo: "evento", titulo: "Retiro", texto: "", inicio: emDias(10), local: "Sítio", publica: true, congregacao_id: null, departamento_id: null,
  inscricao: { vagas: 3, ate: emDias(9), valor: 5000, no_site: true, encerrada: false }, ...mais,
});
const nomes = async (id: string, situacao: string) =>
  (await chamar("GET", `/eventos/${id}`, undefined, "admin")).corpo.inscritos.filter((i: { situacao: string }) => i.situacao === situacao).map((i: { nome: string }) => i.nome);

test("inscrição: ocupa as vagas, espera e entra quando alguém desiste", async () => {
  assert.equal(await status("POST", "/mural", { ...evento(), tipo: "aviso", inicio: null, publica: false }, "admin"), 400, "aviso não recebe inscrição");
  assert.equal(await status("POST", "/mural", evento({ inscricao: { ate: emDias(11) } }), "admin"), 400, "prazo depois do evento");
  const { id } = (await chamar("POST", "/mural", evento(), "admin")).corpo;
  assert.equal((await chamar("GET", "/mural", undefined, "jovem")).corpo.publicacoes[0].inscricao, true);
  const inscrever = async (quem: Quem, pessoas = 1) => (await chamar("POST", `/eventos/${id}/inscricoes`, { pessoas, observacao: "" }, quem));
  assert.equal((await inscrever("jovem", 2)).corpo.situacao, "confirmada");
  assert.equal((await inscrever("jovem")).status, 409, "duas vezes não");
  assert.equal((await inscrever("lider", 2)).corpo.situacao, "espera", "só há uma vaga");
  assert.equal((await inscrever("davila")).corpo.situacao, "confirmada");
  assert.equal((await inscrever("secretario", 11)).status, 400);

  // Só quem cuida vê a lista, com os contatos.
  const visto = (await chamar("GET", `/eventos/${id}`, undefined, "jovem")).corpo;
  assert.deepEqual([visto.inscritos, visto.evento.cuido, visto.evento.confirmados, visto.evento.espera, visto.evento.minha.pessoas], [null, false, 3, 2, 2]);
  const lista = (await chamar("GET", `/eventos/${id}`, undefined, "admin")).corpo.inscritos;
  const [davila, jovem] = ["davila da Silva", "jovem da Silva"].map((n) => lista.find((i: { nome: string }) => i.nome === n));
  assert.equal(await status("PATCH", `/inscricoes/${davila.id}`, { pago: true }, "davila"), 403);
  assert.equal(await status("PATCH", `/inscricoes/${davila.id}`, { pago: true }, "jovem"), 404);
  assert.equal(await status("DELETE", `/inscricoes/${davila.id}`, undefined, "jovem"), 404);
  assert.equal(await status("PATCH", `/inscricoes/${davila.id}`, { pago: true, presente: true }, "admin"), 204);
  assert.equal(await status("POST", `/eventos/${id}/inscritos`, { nome: "Ana", celular: "", pessoas: 1, observacao: "" }, "jovem"), 403);
  assert.equal(await status("PUT", `/eventos/${id}`, { vagas: 100 }, "jovem"), 403);

  assert.equal(await status("DELETE", `/inscricoes/${jovem.id}`, undefined, "jovem"), 204);
  assert.deepEqual(await nomes(id, "confirmada"), ["davila da Silva", "lider da Silva"]);
  const avisos: { para: string; aviso: Aviso }[] = [];
  const avisar = async (para: string, aviso: Aviso) => void avisos.push({ para, aviso });
  assert.equal(await avisarInscritos(db, avisar), 1);
  assert.deepEqual([avisos[0]!.para, avisos[0]!.aviso.titulo, avisos[0]!.aviso.url], [ids.lider, "Abriu uma vaga: Retiro", `/eventos/${id}`]);
  assert.equal(await avisarInscritos(db, avisar), 0, "uma vez só");

  // Cheio: quem cuida ainda pode confirmar alguém da espera.
  assert.equal((await chamar("POST", `/eventos/${id}/inscritos`, { nome: "Ana", celular: "", pessoas: 1, observacao: "" }, "admin")).corpo.situacao, "espera");
  const ana = (await chamar("GET", `/eventos/${id}`, undefined, "admin")).corpo.inscritos.at(-1);
  assert.equal(await status("PATCH", `/inscricoes/${ana.id}`, { situacao: "confirmada" }, "admin"), 204);
  assert.equal((await chamar("GET", `/eventos/${id}`, undefined, "admin")).corpo.evento.confirmados, 4);

  assert.equal(await status("PUT", `/eventos/${id}`, { vagas: 10, encerrada: true }, "admin"), 204);
  assert.equal((await inscrever("secretario")).status, 409, "encerrada");
  // Suspenso, libera a vaga.
  assert.equal(await status("PATCH", `/pessoas/${ids.lider}`, { situacao: "bloqueado" }, "admin"), 204);
  assert.deepEqual(await nomes(id, "confirmada"), ["Ana", "davila da Silva"]);
  assert.equal(await status("PATCH", `/pessoas/${ids.lider}`, { situacao: "ativo" }, "admin"), 204);
});

test("duas pessoas não ficam com a última vaga", async () => {
  const { id } = (await chamar("POST", "/mural", evento({ inscricao: { vagas: 1 } }), "admin")).corpo;
  const r = await Promise.all((["jovem", "lider", "davila", "secretario"] as Quem[]).map((q) => chamar("POST", `/eventos/${id}/inscricoes`, { pessoas: 1, observacao: "" }, q)));
  assert.deepEqual(r.map((x) => x.corpo.situacao).sort(), ["confirmada", "espera", "espera", "espera"]);
});

test("evento de departamento: só quem é de lá se inscreve, e o líder cuida", async () => {
  const { id } = (await chamar("POST", "/mural", evento({ congregacao_id: sede, departamento_id: jovens, publica: false, inscricao: null }), "lider")).corpo;
  assert.equal(await status("GET", `/eventos/${id}`, undefined, "lider"), 404, "ainda sem inscrição");
  assert.ok((await chamar("GET", "/eventos", undefined, "lider")).corpo.sem_inscricao.some((e: { id: string }) => e.id === id));
  assert.equal(await status("PUT", `/eventos/${id}`, { vagas: null }, "jovem"), 403);
  assert.equal(await status("PUT", `/eventos/${id}`, { vagas: null }, "lider"), 204);
  assert.equal(await status("POST", `/eventos/${id}/inscricoes`, { pessoas: 1, observacao: "" }, "davila"), 404);
  assert.equal(await status("POST", `/eventos/${id}/inscricoes`, { pessoas: 1, observacao: "" }, "jovem"), 201);
  assert.equal((await chamar("GET", `/eventos/${id}`, undefined, "lider")).corpo.inscritos.length, 1);
  assert.equal(await status("GET", `/site/eventos/${id}`, undefined), 404, "não está no site");
});

test("pelo site: só eventos abertos para fora, sem mostrar quem se inscreveu", async () => {
  const { id } = (await chamar("POST", "/mural", evento({ titulo: "Conferência", inscricao: { vagas: 1, no_site: true } }), "admin")).corpo;
  const publico = (await chamar("GET", `/site/eventos/${id}`)).corpo;
  assert.deepEqual([publico.titulo, publico.fechada, publico.lotado, publico.confirmados, publico.vagas], ["Conferência", "", false, undefined, undefined]);
  assert.equal((await chamar("GET", "/site")).corpo.eventos.find((e: { titulo: string }) => e.titulo === "Conferência").inscricao, id);
  const dados = { nome: "João Visitante", celular: "(11) 91234-5678", pessoas: 1, observacao: "", aceite: true };
  assert.equal(await status("POST", `/site/eventos/${id}/inscricoes`, { ...dados, celular: "" }), 400);
  assert.equal(await status("POST", `/site/eventos/${id}/inscricoes`, { ...dados, aceite: false }), 400);
  assert.equal((await chamar("POST", `/site/eventos/${id}/inscricoes`, { ...dados, empresa: "robô" })).status, 201);
  assert.equal((await chamar("POST", `/site/eventos/${id}/inscricoes`, dados)).corpo.situacao, "confirmada");
  assert.equal((await chamar("POST", `/site/eventos/${id}/inscricoes`, dados)).corpo.situacao, "confirmada", "enviar de novo não repete");
  assert.equal((await chamar("POST", `/site/eventos/${id}/inscricoes`, { ...dados, nome: "Filho" })).corpo.situacao, "espera");
  assert.deepEqual((await chamar("GET", `/eventos/${id}`, undefined, "admin")).corpo.inscritos.map((i: { nome: string; do_site: boolean }) => [i.nome, i.do_site]), [["João Visitante", true], ["Filho", true]]);
  assert.equal(await status("PUT", `/eventos/${id}`, { vagas: 5, no_site: false }, "admin"), 204);
  assert.equal(await status("POST", `/site/eventos/${id}/inscricoes`, dados), 404);
  assert.equal(await status("DELETE", `/mural/${id}`, undefined, "admin"), 204);
  assert.equal((await db.query("SELECT 1 FROM inscricoes WHERE nome = 'Filho'")).length, 0);
});

test("o lembrete sai um dia antes, uma vez, só para quem está confirmado", async () => {
  const { id } = (await chamar("POST", "/mural", evento({ titulo: "Encontro", inscricao: { vagas: 1 } }), "admin")).corpo;
  for (const q of ["jovem", "davila"] as Quem[]) await chamar("POST", `/eventos/${id}/inscricoes`, { pessoas: 1, observacao: "" }, q);
  const avisos: string[] = [];
  const avisar = async (para: string, a: Aviso) => void (a.titulo.includes("Encontro") && avisos.push(para));
  await avisarInscritos(db, avisar);
  assert.deepEqual(avisos, []);
  await db.query("UPDATE publicacoes SET inicio = now() + interval '20 hours' WHERE id = $1", [id]);
  await avisarInscritos(db, avisar);
  await avisarInscritos(db, avisar);
  assert.deepEqual(avisos, [ids.jovem]);
});
