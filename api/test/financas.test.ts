// O caixa dos departamentos: quem vê, quem lança, e as travas que protegem o dinheiro da igreja.
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { hoje } from "../src/financas.js";
import { FICHA, preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let base: string;

type Quem =
  | "presidente" | "tesGeral" | "dirVila" | "secVila" | "liderVila" | "tesVila" | "membroVila" | "foraVila"
  | "dirSede" | "tesSede" | "membroMonte";
const c = {} as Record<Quem, string>;
const id = {} as Record<Quem, string>;
let sede = "";
let vila = "";
let jovens = "";
let missoes = "";
const convite: Record<string, string> = {};
/** Os caixas que importam aqui. */
let jovensVila = "";
let jovensSede = "";
let missoesSede = "";

async function chamar(metodo: string, rota: string, corpo: unknown, quem: Quem | "") {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: quem ? c[quem] : "" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const tipo = r.headers.get("content-type") ?? "";
  const corpoResposta = tipo.includes("json") ? await r.json() : r.status === 204 ? null : Buffer.from(await r.arrayBuffer());
  return { status: r.status, corpo: corpoResposta, headers: r.headers, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const ver = (rota: string, quem: Quem) => chamar("GET", rota, undefined, quem);
const status = async (metodo: string, rota: string, corpo: unknown, quem: Quem) => (await chamar(metodo, rota, corpo, quem)).status;

async function pessoa(quem: Quem, congregacao: string, funcoes: object[] = [], departamentos: string[] = []) {
  const r = await chamar("POST", "/conta", { email: `${quem.toLowerCase()}@exemplo.com`, senha: "12345678", convite: convite[congregacao], nome: quem }, "");
  assert.equal(r.status, 201, quem);
  c[quem] = r.cookie;
  id[quem] = r.corpo.id;
  await preencherFicha(base, r.cookie, { ...FICHA, nome_completo: `${quem} da Silva` });
  assert.equal(await status("PATCH", `/pessoas/${id[quem]}`, { situacao: "ativo", departamentos }, "presidente"), 204, quem);
  for (const f of funcoes) assert.equal(await status("POST", `/pessoas/${id[quem]}/funcoes`, f, "presidente"), 204, `${quem} ${JSON.stringify(f)}`);
}

/** O mês de n meses atrás, AAAA-MM. */
function mesAtras(n: number) {
  const [a, m] = hoje().slice(0, 7).split("-").map(Number) as [number, number];
  const total = a * 12 + (m - 1) - n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}
const MES = hoje().slice(0, 7);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 7)]).toString("base64");
const entrada = (valor: number, data = hoje(), extra: object = {}) =>
  ({ tipo: "entrada", data, valor, categoria: "ofertas", forma: "dinheiro", descricao: "Oferta do culto de jovens", ...extra });
const saida = (valor: number, data = hoje(), extra: object = {}) =>
  ({ tipo: "saida", data, valor, categoria: "lanches", forma: "pix", descricao: "Lanche do ensaio", comprovante: PNG, ...extra });
const lancar = (caixa: string, dados: object, quem: Quem = "tesVila") => chamar("POST", `/caixas/${caixa}/lancamentos`, dados, quem);
const extrato = async (caixa: string, quem: Quem = "tesVila", mes = MES) => (await ver(`/caixas/${caixa}?mes=${mes}`, quem)).corpo;

before(async () => {
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db).listen(0, "127.0.0.1", () => pronto());
  });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  const r = await chamar("POST", "/conta", { email: "presidente@exemplo.com", senha: "12345678", igreja: "Igreja Central", nome: "presidente" }, "");
  c.presidente = r.cookie;
  id.presidente = r.corpo.id;
  await preencherFicha(base, r.cookie);
  vila = (await chamar("POST", "/igreja/congregacoes", { nome: "Vila" }, "presidente")).corpo.id;
  const monte = (await chamar("POST", "/igreja/congregacoes", { nome: "Monte" }, "presidente")).corpo.id;
  const ig = (await ver("/igreja", "presidente")).corpo;
  for (const x of ig.congregacoes) convite[x.id] = x.convite;
  sede = ig.congregacoes.find((x: { sede: boolean }) => x.sede).id;
  jovens = ig.departamentos.find((d: { nome: string }) => d.nome === "Jovens").id;
  missoes = ig.departamentos.find((d: { nome: string }) => d.nome === "Missões").id;

  await pessoa("tesGeral", sede, [{ funcao: "tesouraria_geral" }]);
  await pessoa("dirVila", vila, [{ funcao: "dirigente", congregacao_id: vila }]);
  await pessoa("secVila", vila, [{ funcao: "secretario", congregacao_id: vila }]);
  await pessoa("liderVila", vila, [{ funcao: "lider", congregacao_id: vila, departamento_id: jovens }], [jovens]);
  await pessoa("tesVila", vila, [{ funcao: "tesoureiro", congregacao_id: vila, departamento_id: jovens }], [jovens]);
  await pessoa("membroVila", vila, [], [jovens]);
  await pessoa("foraVila", vila, [], [missoes]);
  // O dirigente da sede também é tesoureiro de Missões ali: não pode aprovar o próprio fechamento.
  await pessoa("dirSede", sede, [{ funcao: "dirigente", congregacao_id: sede }, { funcao: "tesoureiro", congregacao_id: sede, departamento_id: missoes }]);
  await pessoa("tesSede", sede, [{ funcao: "tesoureiro", congregacao_id: sede, departamento_id: jovens }]);
  await pessoa("membroMonte", monte, [], [jovens]);

  const todos = (await ver("/financas", "presidente")).corpo as { id: string; congregacao_id: string; departamento_id: string }[];
  const achar = (cg: string, d: string) => todos.find((x) => x.congregacao_id === cg && x.departamento_id === d)!.id;
  jovensVila = achar(vila, jovens);
  jovensSede = achar(sede, jovens);
  missoesSede = achar(sede, missoes);
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
});

test("lista de caixas: cada um vê só os seus, e o membro não vê saldo", async () => {
  const lista = async (quem: Quem) =>
    ((await ver("/financas", quem)).corpo as { id: string; papel: string; saldo: number | null }[]).map((x) => `${x.id === jovensVila ? "JV" : x.id}:${x.papel}`);
  const departamentos = (await ver("/igreja", "presidente")).corpo.departamentos.length;
  assert.equal((await ver("/financas", "presidente")).corpo.length, (departamentos + 1) * 3, "um por departamento e a tesouraria, em cada congregação");
  assert.equal((await ver("/financas", "tesGeral")).corpo.length, (departamentos + 1) * 3);
  assert.equal((await ver("/financas", "dirVila")).corpo.length, departamentos + 1, "o dirigente vê os caixas da congregação dele");
  assert.deepEqual(await lista("tesVila"), ["JV:tesoureiro"]);
  assert.deepEqual(await lista("liderVila"), ["JV:lideranca"]);
  assert.deepEqual(await lista("membroVila"), ["JV:membro"]);
  assert.equal((await ver("/financas", "membroVila")).corpo[0].saldo, null, "o membro não vê o saldo do dia");
  assert.equal((await ver("/financas", "secVila")).corpo.length, 0, "secretário não cuida de dinheiro");
  assert.equal((await ver("/financas", "foraVila")).corpo.length, 1, "vê só o caixa do departamento de que participa");
  assert.equal((await ver("/financas", "membroMonte")).corpo.length, 1, "o caixa dos Jovens do Monte, não o da Vila");
  assert.notEqual((await ver("/financas", "membroMonte")).corpo[0].id, jovensVila);
});

test("lançar: só o tesoureiro, saída com comprovante, sem data futura e sem deixar o caixa negativo", async () => {
  assert.equal((await lancar(jovensVila, entrada(50_000))).status, 201);
  for (const quem of ["dirVila", "liderVila", "presidente", "tesGeral"] as const) {
    assert.equal((await lancar(jovensVila, entrada(100), quem)).status, 403, quem);
  }
  for (const quem of ["tesSede", "secVila", "membroMonte"] as const) {
    assert.equal((await lancar(jovensVila, entrada(100), quem)).status, 404, `${quem} nem sabe que o caixa existe`);
  }
  assert.equal((await lancar(jovensVila, saida(1000, hoje(), { comprovante: null }))).status, 400, "saída sem comprovante");
  const texto = Buffer.from("isto não é uma imagem").toString("base64");
  assert.equal((await lancar(jovensVila, saida(1000, hoje(), { comprovante: texto }))).status, 400, "comprovante que não é foto nem PDF");
  assert.equal((await lancar(jovensVila, saida(1000, hoje(), { categoria: "salario" }))).status, 400, "categoria fora da lista");
  assert.equal((await lancar(jovensVila, saida(1000, hoje(), { categoria: "repasse" }))).status, 400, "repasse tem caminho próprio");
  assert.equal((await lancar(jovensVila, entrada(100, "2999-01-01"))).status, 400, "data no futuro");
  assert.equal((await lancar(jovensVila, entrada(-5))).status, 400, "valor negativo");
  assert.equal((await lancar(jovensVila, entrada(10.5))).status, 400, "centavos são inteiros");
  assert.equal((await lancar(jovensVila, saida(60_000))).status, 409, "saída maior que o saldo");
  assert.equal((await lancar(jovensVila, saida(12_345))).status, 201);

  const e = await extrato(jovensVila);
  assert.equal(e.entradas, 50_000);
  assert.equal(e.saidas, 12_345);
  assert.equal(e.saldo_final, 37_655);
  assert.equal(e.lancamentos.length, 2);
  assert.equal(e.lancamentos[0].lancado_por_nome, "tesVila");
});

test("extrato e comprovante: a liderança vê; o membro só o resumo; os outros, nada", async () => {
  for (const quem of ["liderVila", "dirVila", "tesGeral", "presidente"] as const) {
    assert.equal((await ver(`/caixas/${jovensVila}?mes=${MES}`, quem)).status, 200, quem);
  }
  assert.equal((await ver(`/caixas/${jovensVila}?mes=${MES}`, "membroVila")).status, 403, "membro não vê os lançamentos");
  for (const quem of ["secVila", "dirSede", "tesSede", "membroMonte", "foraVila"] as const) {
    assert.equal((await ver(`/caixas/${jovensVila}?mes=${MES}`, quem)).status, 404, quem);
  }
  const s = (await extrato(jovensVila)).lancamentos.find((l: { tipo: string }) => l.tipo === "saida");
  const foto = await ver(`/lancamentos/${s.id}/comprovante`, "liderVila");
  assert.equal(foto.status, 200);
  assert.equal(foto.headers.get("content-type"), "image/png");
  assert.equal(foto.headers.get("content-security-policy"), "sandbox", "aberto isolado do app");
  assert.equal((foto.corpo as Buffer).toString("base64"), PNG);
  assert.equal((await ver(`/lancamentos/${s.id}/comprovante`, "membroVila")).status, 404);
  assert.equal((await ver(`/lancamentos/${s.id}/comprovante`, "dirSede")).status, 404);
});

test("estorno: corrige sem apagar, uma vez só, e só pelo tesoureiro", async () => {
  const antes = await extrato(jovensVila);
  const s = antes.lancamentos.find((l: { tipo: string }) => l.tipo === "saida");
  assert.equal(await status("POST", `/lancamentos/${s.id}/estorno`, { motivo: "valor errado" }, "liderVila"), 403);
  assert.equal(await status("POST", `/lancamentos/${s.id}/estorno`, { motivo: "x" }, "tesVila"), 400, "precisa do motivo");
  assert.equal(await status("POST", `/lancamentos/${s.id}/estorno`, { motivo: "Valor digitado errado" }, "tesVila"), 204);
  assert.equal(await status("POST", `/lancamentos/${s.id}/estorno`, { motivo: "De novo, por engano" }, "tesVila"), 409, "estornar duas vezes");
  const depois = await extrato(jovensVila);
  assert.equal(depois.lancamentos.length, 3, "o original continua no extrato");
  assert.equal(depois.saldo_final, 50_000);
  assert.equal(depois.saidas, 0, "o estorno da saída diminui as saídas");
  assert.ok(depois.lancamentos.find((l: { id: string }) => l.id === s.id).estornado);
  assert.ok(!depois.categorias.some((x: { categoria: string }) => x.categoria === "lanches"), "categoria zerada sai do resumo");
  const estorno = depois.lancamentos.find((l: { estorno_de: string | null }) => l.estorno_de === s.id);
  assert.equal(await status("POST", `/lancamentos/${estorno.id}/estorno`, { motivo: "Desfazer o estorno" }, "tesVila"), 409);
  assert.equal(depois.historico[0].acao, "estorno");
});

test("repasse entre caixas: as duas pontas, e só quem enviou desfaz", async () => {
  const repasse = { destino: jovensSede, data: hoje(), valor: 20_000, forma: "pix", descricao: "Ajuda para o congresso" };
  assert.equal(await status("POST", `/caixas/${jovensVila}/repasses`, repasse, "liderVila"), 403);
  assert.equal(await status("POST", `/caixas/${jovensVila}/repasses`, { ...repasse, destino: jovensVila }, "tesVila"), 400);
  assert.equal(await status("POST", `/caixas/${jovensVila}/repasses`, { ...repasse, valor: 900_000 }, "tesVila"), 409, "sem saldo");
  assert.equal(await status("POST", `/caixas/${jovensVila}/repasses`, repasse, "tesVila"), 204);
  assert.equal((await extrato(jovensVila)).saldo_final, 30_000);
  const sede = await extrato(jovensSede, "tesSede");
  assert.equal(sede.saldo_final, 20_000);
  const chegou = sede.lancamentos[0];
  assert.equal(chegou.repasse_com, "Vila · Jovens");
  assert.equal(await status("POST", `/lancamentos/${chegou.id}/estorno`, { motivo: "Não era para nós" }, "tesSede"), 403, "quem recebeu não desfaz");
  assert.equal(await status("POST", `/lancamentos/${chegou.id}/estorno`, { motivo: "Repasse em duplicidade" }, "tesVila"), 204);
  assert.equal((await extrato(jovensVila)).saldo_final, 50_000);
  assert.equal((await extrato(jovensSede, "tesSede")).saldo_final, 0);
});

test("fechamento: em ordem, trava o mês, o dirigente aprova e reabrir pede justificativa", async () => {
  const [m2, m1] = [mesAtras(2), mesAtras(1)];
  assert.equal((await lancar(jovensVila, entrada(1_000, `${m2}-10`))).status, 201);
  assert.equal((await lancar(jovensVila, entrada(2_000, `${m1}-10`))).status, 201);
  const fechar = (mes: string, quem: Quem = "tesVila") => status("POST", `/caixas/${jovensVila}/fechamentos/${mes}`, undefined, quem);
  assert.equal(await fechar(m1), 409, "o mês anterior com lançamentos ainda está aberto");
  assert.equal(await fechar(m2, "dirVila"), 403, "quem fecha é o tesoureiro");
  assert.equal(await fechar(m2), 204);
  assert.equal(await fechar(m2), 409, "já fechado");
  assert.equal(await fechar(m1), 204);
  assert.equal((await lancar(jovensVila, entrada(500, `${m1}-20`))).status, 409, "mês fechado não recebe lançamento");
  assert.equal((await lancar(jovensVila, entrada(500, `${m2}-20`))).status, 409);

  const e1 = await extrato(jovensVila, "dirVila", m1);
  assert.equal(e1.saldo_anterior, 1_000);
  assert.equal(e1.saldo_final, 3_000);
  assert.equal(e1.fechamento.fechado_por, "tesVila");
  assert.ok(e1.pode.aprovar && !e1.pode.lancar);

  const aprovar = (mes: string, quem: Quem) => status("POST", `/caixas/${jovensVila}/fechamentos/${mes}/aprovacao`, undefined, quem);
  assert.equal(await aprovar(m1, "liderVila"), 403, "o líder confere, mas não aprova");
  assert.equal(await aprovar(m1, "tesVila"), 403);
  assert.equal(await aprovar(m1, "dirVila"), 204);
  assert.equal(await aprovar(m1, "dirVila"), 409, "já aprovado");
  assert.equal(await aprovar(MES, "dirVila"), 409, "mês não fechado");

  // O membro do departamento vê o resumo do mês aprovado, e só dele.
  const resumo = (await ver(`/caixas/${jovensVila}/resumo`, "membroVila")).corpo;
  assert.deepEqual(resumo.meses, [{ mes: m1, entradas: 2_000, saidas: 0, saldo_final: 3_000 }]);
  assert.equal((await ver(`/caixas/${jovensVila}/resumo`, "membroMonte")).status, 404);
  const naLista = (await ver("/financas", "membroVila")).corpo[0];
  assert.equal(naLista.saldo_aprovado, 3_000);

  const reabrir = (mes: string, justificativa: string, quem: Quem) =>
    status("POST", `/caixas/${jovensVila}/fechamentos/${mes}/reabertura`, { justificativa }, quem);
  assert.equal(await reabrir(m2, "Faltou lançar uma oferta", "dirVila"), 409, "reabre do último para trás");
  assert.equal(await reabrir(m1, "Faltou lançar uma oferta", "tesVila"), 403, "mês aprovado, só o dirigente reabre");
  assert.equal(await reabrir(m1, "curta", "dirVila"), 400);
  assert.equal(await reabrir(m1, "Faltou lançar uma oferta", "dirVila"), 204);
  assert.equal((await lancar(jovensVila, entrada(500, `${m1}-20`))).status, 201, "reaberto, aceita lançamento");
  assert.equal(await reabrir(m2, "O tesoureiro errou a data", "tesVila"), 204, "não aprovado: o tesoureiro reabre");
  const historico = (await extrato(jovensVila)).historico.map((h: { acao: string }) => h.acao);
  assert.deepEqual(historico.slice(0, 5), ["caixa_reaberto", "caixa_reaberto", "caixa_aprovado", "caixa_fechado", "caixa_fechado"]);
});

test("quem fecha não aprova o próprio fechamento", async () => {
  const m = mesAtras(1);
  const r = await chamar("POST", `/caixas/${missoesSede}/lancamentos`, { ...entrada(700, `${m}-05`), categoria: "doacoes" }, "dirSede");
  assert.equal(r.status, 201);
  assert.equal(await status("POST", `/caixas/${missoesSede}/fechamentos/${m}`, undefined, "dirSede"), 204);
  assert.equal(await status("POST", `/caixas/${missoesSede}/fechamentos/${m}/aprovacao`, undefined, "dirSede"), 409);
  assert.equal(await status("POST", `/caixas/${missoesSede}/fechamentos/${m}/aprovacao`, undefined, "presidente"), 204, "outra pessoa aprova");
});

test("contas fixas lembram o que falta pagar no mês", async () => {
  const conta = { descricao: "Aluguel do som", valor: 5_000, dia: 10, categoria: "manutencao" };
  assert.equal(await status("POST", `/caixas/${jovensVila}/contas-fixas`, conta, "liderVila"), 403);
  assert.equal(await status("POST", `/caixas/${jovensVila}/contas-fixas`, { ...conta, categoria: "ofertas" }, "tesVila"), 400);
  const nova = await chamar("POST", `/caixas/${jovensVila}/contas-fixas`, conta, "tesVila");
  assert.equal(nova.status, 201);
  assert.deepEqual((await extrato(jovensVila)).contas_fixas.map((x: { paga: boolean }) => x.paga), [false]);
  assert.equal((await lancar(jovensVila, saida(5_000, hoje(), { categoria: "manutencao", conta_fixa_id: nova.corpo.id }))).status, 201);
  assert.deepEqual((await extrato(jovensVila)).contas_fixas.map((x: { paga: boolean }) => x.paga), [true]);
  assert.equal(await status("DELETE", `/contas-fixas/${nova.corpo.id}`, undefined, "liderVila"), 403);
  assert.equal(await status("DELETE", `/contas-fixas/${nova.corpo.id}`, undefined, "tesVila"), 204);
  assert.equal((await extrato(jovensVila)).contas_fixas.length, 0);
});

test("consolidado: o dirigente vê o da congregação dele; a igreja toda, só a tesouraria geral e o presidente", async () => {
  const rota = (cg?: string) => `/financas/consolidado?mes=${MES}${cg ? `&congregacao=${cg}` : ""}`;
  for (const quem of ["presidente", "tesGeral"] as const) {
    const t = (await ver(rota(), quem)).corpo;
    assert.equal(t.congregacao, null, quem);
    assert.equal(t.congregacoes.length, 3);
    assert.equal((await ver(rota(vila), quem)).corpo.congregacoes.length, 1);
  }
  const doDirigente = (await ver(rota(), "dirVila")).corpo;
  assert.equal(doDirigente.congregacao.id, vila, "sem escolher, abre a dele");
  assert.deepEqual(doDirigente.opcoes.map((o: { id: string }) => o.id), [vila]);
  assert.equal(doDirigente.ve_igreja_toda, false);
  assert.equal((await ver(rota(sede), "dirVila")).status, 404, "a de outra congregação");
  assert.equal((await ver(rota(vila), "dirSede")).status, 404);
  for (const quem of ["secVila", "liderVila", "tesVila", "membroVila", "foraVila"] as const) {
    assert.equal((await ver(rota(), quem)).status, 403, quem);
    assert.equal((await ver(rota(vila), quem)).status, 403, quem);
  }
  assert.equal((await ver("/financas/consolidado?mes=2026-13", "presidente")).status, 400);
});

test("consolidado: as somas batem, e o repasse não conta duas vezes", async () => {
  interface Soma { repasses: number; saldo_anterior: number; entradas: number; saidas: number; saldo_final: number }
  type Cons = { total: Soma; congregacoes: (Soma & { id: string; caixas: (Soma & { id: string; situacao: string })[] })[]; categorias: { tipo: string; categoria: string; total: number }[] };
  const ler = async (cg?: string): Promise<Cons> => (await ver(`/financas/consolidado?mes=${MES}${cg ? `&congregacao=${cg}` : ""}`, "presidente")).corpo;
  const conferir = (x: Cons) => {
    const soma = (ls: Soma[], k: keyof Soma) => ls.reduce((t, l) => t + l[k], 0);
    for (const g of x.congregacoes) {
      assert.equal(g.entradas, soma(g.caixas, "entradas") - g.repasses);
      assert.equal(g.saidas, soma(g.caixas, "saidas") - g.repasses);
      assert.equal(g.saldo_final, soma(g.caixas, "saldo_final"));
    }
    assert.equal(x.total.saldo_final, soma(x.congregacoes, "saldo_final"));
    for (const [tipo, campo] of [["entrada", "entradas"], ["saida", "saidas"]] as const) {
      assert.equal(x.categorias.filter((k) => k.tipo === tipo).reduce((t, k) => t + k.total, 0), x.total[campo], `as categorias somam as ${campo}`);
    }
  };
  // O repasse estornado no mesmo mês já não aparece em lugar nenhum.
  const [antes, vilaAntes, sedeAntes] = [await ler(), await ler(vila), await ler(sede)];
  [antes, vilaAntes, sedeAntes].forEach(conferir);
  assert.equal(antes.total.repasses, 0);
  assert.ok(!antes.categorias.some((k) => k.categoria === "repasse"));

  // Um repasse entre congregações e outro entre dois caixas da sede.
  const r = { data: hoje(), forma: "pix", descricao: "Ajuda para o congresso" };
  assert.equal(await status("POST", `/caixas/${jovensVila}/repasses`, { ...r, destino: jovensSede, valor: 4_000 }, "tesVila"), 204);
  assert.equal(await status("POST", `/caixas/${jovensSede}/repasses`, { ...r, destino: missoesSede, valor: 1_500 }, "tesSede"), 204);
  const [depois, vilaDepois, sedeDepois] = [await ler(), await ler(vila), await ler(sede)];
  [depois, vilaDepois, sedeDepois].forEach(conferir);
  assert.deepEqual({ ...depois.total, repasses: 0 }, antes.total, "na igreja toda, nada entrou nem saiu");
  assert.equal(depois.total.repasses, 4_000, "entre congregações");
  assert.equal(vilaDepois.total.saidas, vilaAntes.total.saidas + 4_000, "para a Vila, saiu");
  assert.equal(sedeDepois.total.entradas, sedeAntes.total.entradas + 4_000, "para a sede, entrou; o repasse interno não soma");
  assert.equal(sedeDepois.congregacoes[0]!.repasses, 1_500);
  assert.equal(sedeDepois.categorias.find((k) => k.categoria === "repasse" && k.tipo === "entrada")?.total, 4_000);

  // Confere com o extrato do próprio caixa, e mostra em que pé está cada um.
  const e = await extrato(jovensVila);
  const naSoma = vilaDepois.congregacoes[0]!.caixas.find((x) => x.id === jovensVila)!;
  assert.deepEqual([naSoma.saldo_anterior, naSoma.entradas, naSoma.saidas, naSoma.saldo_final], [e.saldo_anterior, e.entradas, e.saidas, e.saldo_final]);
  assert.equal(naSoma.situacao, "aberto");
  const passado = (await ver(`/financas/consolidado?mes=${mesAtras(1)}&congregacao=${sede}`, "dirSede")).corpo as Cons;
  assert.equal(passado.congregacoes[0]!.caixas.find((x) => x.id === missoesSede)!.situacao, "aprovado");
  assert.equal(passado.congregacoes[0]!.caixas.find((x) => x.id === jovensSede)!.situacao, "sem_movimento");
});

test("o histórico financeiro não se apaga junto com o departamento", async () => {
  assert.equal(await status("DELETE", `/departamentos/${jovens}`, undefined, "presidente"), 409);
  assert.equal(await status("DELETE", `/congregacoes/${vila}`, undefined, "presidente"), 409);
});
