import { randomUUID } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import { acessoDe } from "./acessos.js";
import type { Vinculo } from "./igrejas.js";

/**
 * Os caixas: um de cada departamento em cada congregação, e a tesouraria de cada congregação (dízimos, ofertas e
 * despesas), que é o caixa sem departamento.
 *
 * Regras de tesouraria:
 * - só o tesoureiro do caixa lança; a liderança (líder, dirigente, tesouraria geral, presidente) confere;
 * - nada se apaga nem se edita: um erro se corrige com estorno, que aparece no extrato;
 * - saída só com comprovante (foto ou PDF);
 * - o tesoureiro fecha o mês e ele trava; o dirigente aprova, e não pode ser quem fechou;
 * - o membro do departamento vê só o resumo dos meses aprovados.
 * - na tesouraria, o dinheiro em mãos e o do banco têm saldos separados, e a conta a pagar é aprovada por outra pessoa
 *   antes do pagamento.
 * Os valores andam em centavos, e todo saldo é calculado aqui, nunca no aparelho.
 */

export const CATEGORIAS = {
  entrada: {
    dizimos: "Dízimos",
    ofertas: "Ofertas",
    campanhas: "Campanhas e construção",
    contribuicoes: "Contribuições do departamento",
    vendas: "Vendas e cantina",
    eventos: "Eventos",
    doacoes: "Doações",
    saldo_inicial: "Saldo inicial",
    outras: "Outras entradas",
    repasse: "Repasse entre caixas",
    deposito: "Depósito ou saque",
  },
  saida: {
    sustento_pastoral: "Sustento pastoral",
    pessoal: "Funcionários e encargos",
    aluguel: "Aluguel",
    energia: "Energia elétrica",
    agua: "Água",
    internet: "Internet e telefone",
    limpeza: "Limpeza",
    obras: "Construção e reforma",
    culto: "Culto e Santa Ceia",
    ensino: "Ensino bíblico",
    administracao: "Escritório e contabilidade",
    tarifas: "Tarifas do banco",
    impostos: "Impostos e taxas",
    materiais: "Materiais",
    lanches: "Lanches e alimentação",
    transporte: "Transporte",
    eventos: "Eventos",
    missoes: "Missões e ação social",
    manutencao: "Manutenção e equipamentos",
    repasse_tesouraria: "Repasse à tesouraria da igreja",
    outras: "Outras saídas",
    repasse: "Repasse entre caixas",
    deposito: "Depósito ou saque",
  },
} as const;
export type Tipo = keyof typeof CATEGORIAS;
/** As que se escolhem em cada tipo de caixa. Repasse e depósito têm caminho próprio. */
const DO_DEPARTAMENTO: Record<Tipo, readonly string[]> = {
  entrada: ["ofertas", "contribuicoes", "vendas", "eventos", "doacoes", "saldo_inicial", "outras"],
  saida: ["materiais", "lanches", "transporte", "eventos", "missoes", "manutencao", "outras"],
};
const DA_TESOURARIA: Record<Tipo, readonly string[]> = {
  entrada: ["dizimos", "ofertas", "campanhas", "doacoes", "eventos", "saldo_inicial", "outras"],
  saida: [
    "sustento_pastoral", "pessoal", "aluguel", "energia", "agua", "internet", "limpeza", "manutencao", "obras", "culto", "ensino",
    "missoes", "eventos", "transporte", "materiais", "administracao", "tarifas", "impostos", "outras",
  ],
};
/** As entradas que podem levar o nome de quem contribuiu. As mesmas da migração 018. */
const IDENTIFICAVEIS: readonly string[] = ["dizimos", "ofertas", "campanhas", "doacoes", "contribuicoes"];
function exigirCategoria(cx: { departamento_id: string | null }, tipo: Tipo, categoria: string) {
  if ((cx.departamento_id ? DO_DEPARTAMENTO : DA_TESOURARIA)[tipo].includes(categoria)) return;
  throw new ErroHttp(400, categoria === "repasse_tesouraria"
    ? "Para mandar dinheiro à tesouraria, use Repassar a outro caixa."
    : `Escolha uma categoria de ${tipo === "entrada" ? "entrada" : "saída"} da lista.`);
}
export const FORMAS = ["dinheiro", "pix", "cartao", "transferencia"] as const;
export type Forma = (typeof FORMAS)[number];

const FUSO = "America/Sao_Paulo";
/** A data de hoje no Brasil, AAAA-MM-DD. */
export const hoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date());
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const nomeDoMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;

/** Uma foto do recibo tirada no celular, já reduzida no aparelho, ou um PDF pequeno. */
export const LIMITE_COMPROVANTE = 650_000;
/** Pelo conteúdo, não pelo que o navegador disse. */
function tipoDoComprovante(b: Buffer) {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return undefined;
}
function lerComprovante(base64: string | null) {
  if (base64 === null) return null;
  const dados = Buffer.from(base64, "base64");
  if (dados.length > LIMITE_COMPROVANTE) throw new ErroHttp(400, "O comprovante passou de 650 KB. Tire uma foto do recibo em vez de enviar o PDF.");
  const tipo = tipoDoComprovante(dados);
  if (!tipo) throw new ErroHttp(400, "O comprovante precisa ser uma foto (JPG, PNG ou WebP) ou um PDF.");
  return { dados, tipo };
}

// Somas: o estorno de uma entrada diminui as entradas (e não aumenta as saídas), e vice-versa.
// Depósito e saque só trocam o dinheiro de lugar dentro do caixa: não são entrada nem saída.
const SINAL = "CASE l.tipo WHEN 'entrada' THEN l.valor ELSE -l.valor END";
const ENTRA = "CASE WHEN l.categoria = 'deposito' THEN 0 WHEN l.tipo = 'entrada' AND l.estorno_de IS NULL THEN l.valor WHEN l.tipo = 'saida' AND l.estorno_de IS NOT NULL THEN -l.valor ELSE 0 END";
const SAI = "CASE WHEN l.categoria = 'deposito' THEN 0 WHEN l.tipo = 'saida' AND l.estorno_de IS NULL THEN l.valor WHEN l.tipo = 'entrada' AND l.estorno_de IS NOT NULL THEN -l.valor ELSE 0 END";
const NO_MES = (col: string, mes: string) => `${col} >= ${mes}::date AND ${col} < (${mes}::date + interval '1 month')`;

const NOME_DA_PESSOA = "coalesce(nullif(fi.nome_completo, ''), nullif(u.nome, ''), 'Pessoa sem nome')";
const CONTRIBUINTE = `(SELECT ${NOME_DA_PESSOA} FROM usuarios u LEFT JOIN fichas fi ON fi.usuario_id = u.id WHERE u.id = l.contribuinte)`;
const NOME_DO_CAIXA = "coalesce(d.nome, 'Tesouraria')";

export type Papel = "tesoureiro" | "lideranca" | "membro";
interface Caixa {
  id: string;
  congregacao_id: string;
  /** null na tesouraria da congregação. */
  departamento_id: string | null;
  congregacao: string;
  departamento: string;
  sede: boolean;
}

export interface NovoLancamento {
  tipo: Tipo;
  data: string;
  valor: number;
  categoria: string;
  forma: Forma;
  descricao: string;
  conta_fixa_id: string | null;
  contribuinte: string | null;
  comprovante: string | null;
}
export interface NovoRepasse {
  destino: string;
  data: string;
  valor: number;
  forma: Forma;
  descricao: string;
}
export interface NovaContaFixa {
  descricao: string;
  valor: number;
  dia: number;
  categoria: string;
}

export interface NovaConta {
  descricao: string;
  favorecido: string;
  valor: number;
  vencimento: string;
  categoria: string;
  repete: boolean;
}
export interface Pagamento {
  data: string;
  forma: Forma;
  comprovante: string | null;
}
export interface Deposito {
  sentido: "deposito" | "saque";
  data: string;
  valor: number;
}

export interface PedidoDeRelatorio {
  de: string;
  ate: string;
  /** "igreja", uma congregação ou um caixa. Sem escolher, o mais amplo que a pessoa vê. */
  onde?: string;
  lugar?: "dinheiro" | "banco";
  lista: boolean;
}

/** O mesmo dia no mês seguinte; se ele não existir, o último. */
export function proximoVencimento(vencimento: string, dia: number) {
  const ano = Number(vencimento.slice(0, 4));
  const mes = Number(vencimento.slice(5, 7)); // já é o seguinte, contando de zero
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ano, mes, Math.min(dia, ultimo))).toISOString().slice(0, 10);
}

export function criarFinancas(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const igreja = quem.vinculo.igreja.id;
  const pode = acessoDe(quem.id, quem.vinculo);
  const participa = (c: string, d: string) => quem.vinculo.congregacao.id === c && quem.vinculo.departamentos.some((x) => x.id === d);
  const papelEm = (cx: { congregacao_id: string; departamento_id: string | null; sede: boolean }): Papel | null => {
    const { congregacao_id: c, departamento_id: d } = cx;
    return pode.lanca(c, d, cx.sede) ? "tesoureiro" : pode.veCaixa(c, d) ? "lideranca" : d && participa(c, d) ? "membro" : null;
  };

  const registrar = (ex: Executor, acao: string, caixa: string, detalhes: object) =>
    ex.query("INSERT INTO auditoria (igreja_id, autor_id, caixa_id, acao, detalhes) VALUES ($1, $2, $3, $4, $5::jsonb)", [
      igreja, quem.id, caixa, acao, JSON.stringify(detalhes),
    ]);
  const meuNome = async (ex: Executor) =>
    (await ex.query<{ nome: string }>("SELECT coalesce(nullif(nome, ''), email) AS nome FROM usuarios WHERE id = $1", [quem.id]))[0]!.nome;

  /** O caixa, se for desta igreja e a pessoa tiver algo a ver com ele. Senão, 404. */
  async function caixaDe(ex: Executor, id: string) {
    const [c] = await ex.query<Caixa>(
      `SELECT cx.id, cx.congregacao_id, cx.departamento_id, c.nome AS congregacao, ${NOME_DO_CAIXA} AS departamento, c.sede
         FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id LEFT JOIN departamentos d ON d.id = cx.departamento_id
        WHERE cx.id = $1::uuid AND cx.igreja_id = $2::uuid`,
      [id, igreja],
    );
    const papel = c && papelEm(c);
    if (!c || !papel) throw new ErroHttp(404, "Caixa não encontrado.");
    return { ...c, papel };
  }
  /** Um lançamento e um fechamento ao mesmo tempo no mesmo caixa: um espera o outro. */
  const travar = (ex: Executor, ids: string[]) =>
    ex.query("SELECT id FROM caixas WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE", [ids]);
  async function exigirTesoureiro(ex: Executor, id: string) {
    const cx = await caixaDe(ex, id);
    if (cx.papel !== "tesoureiro") throw new ErroHttp(403, "Só o tesoureiro deste caixa faz lançamentos.");
    return cx;
  }
  const ultimoFechado = async (ex: Executor, caixa: string) =>
    (await ex.query<{ mes: string | null }>("SELECT to_char(max(mes), 'YYYY-MM') AS mes FROM fechamentos WHERE caixa_id = $1", [caixa]))[0]!.mes;
  async function exigirAberto(ex: Executor, caixa: string, data: string) {
    if (data > hoje()) throw new ErroHttp(400, "A data não pode ser no futuro.");
    const trava = await ultimoFechado(ex, caixa);
    if (trava && data.slice(0, 7) <= trava) {
      throw new ErroHttp(409, `O caixa está fechado até ${nomeDoMes(trava)}. Use uma data depois disso, ou peça para reabrir o mês.`);
    }
  }
  const saldo = async (ex: Executor, caixa: string) =>
    (await ex.query<{ saldo: number }>(`SELECT coalesce(sum(${SINAL}), 0)::float8 AS saldo FROM lancamentos l WHERE l.caixa_id = $1`, [caixa]))[0]!.saldo;
  /** O que há em mãos e no banco, até o fim do mês pedido (ou no total). */
  const saldosPorLugar = async (ex: Executor, caixa: string, mes: string | null) =>
    (await ex.query<{ dinheiro: number; banco: number }>(
      `SELECT coalesce(sum(${SINAL}) FILTER (WHERE l.forma = 'dinheiro'), 0)::float8 AS dinheiro,
              coalesce(sum(${SINAL}) FILTER (WHERE l.forma <> 'dinheiro'), 0)::float8 AS banco
         FROM lancamentos l WHERE l.caixa_id = $1 AND ($2::date IS NULL OR l.data < ($2::date + interval '1 month'))`,
      [caixa, mes && `${mes}-01`],
    ))[0]!;
  async function exigirSaldo(ex: Executor, cx: Caixa, valor: number, forma: Forma) {
    if (!cx.departamento_id) {
      const s = await saldosPorLugar(ex, cx.id, null);
      const lugar = forma === "dinheiro" ? "dinheiro" : "banco";
      if (s[lugar] >= valor) return;
      throw new ErroHttp(409, lugar === "dinheiro"
        ? "Não há dinheiro em mãos para esta saída. Confira a forma de pagamento, ou registre antes o saque."
        : "Não há saldo no banco para esta saída. Confira a forma de pagamento, ou registre antes o depósito.");
    }
    if ((await saldo(ex, cx.id)) < valor) throw new ErroHttp(409, "O caixa não tem saldo para esta saída. Confira o valor ou lance antes a entrada.");
  }
  async function fechamentoDe(ex: Executor, caixa: string, mes: string) {
    const [f] = await ex.query<{
      saldo_final: number; fechado_por: string | null; fechado_por_nome: string; fechado_em: string;
      aprovado_por_nome: string | null; aprovado_em: string | null;
    }>(
      `SELECT saldo_final::float8 AS saldo_final, fechado_por, fechado_por_nome, fechado_em, aprovado_por_nome, aprovado_em
         FROM fechamentos WHERE caixa_id = $1 AND mes = $2::date`,
      [caixa, `${mes}-01`],
    );
    return f;
  }

  async function inserir(tx: Executor, id: string, d: Omit<NovoLancamento, "comprovante">, comprovante: ReturnType<typeof lerComprovante>) {
    const [l] = await tx.query<{ id: string }>(
      `INSERT INTO lancamentos (caixa_id, tipo, data, valor, categoria, forma, descricao, conta_fixa_id, comprovante, comprovante_tipo,
                                lancado_por, lancado_por_nome, contribuinte)
       VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8::uuid, $9, $10, $11, $12, $13::uuid) RETURNING id`,
      [id, d.tipo, d.data, d.valor, d.categoria, d.forma, d.descricao, d.conta_fixa_id, comprovante?.dados ?? null, comprovante?.tipo ?? null,
        quem.id, await meuNome(tx), d.contribuinte],
    );
    return l!;
  }

  const minhas = (ano: string | null) =>
    db.query<{ id: string; data: string; valor: number; categoria: string; forma: Forma; caixa: string; estorno: boolean }>(
      `SELECT l.id, to_char(l.data, 'YYYY-MM-DD') AS data, (CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END)::float8 AS valor, l.categoria, l.forma,
              ${NOME_DO_CAIXA} || ' · ' || c.nome AS caixa, l.estorno_de IS NOT NULL AS estorno
         FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id JOIN congregacoes c ON c.id = cx.congregacao_id
         LEFT JOIN departamentos d ON d.id = cx.departamento_id
        WHERE l.contribuinte = $1::uuid AND cx.igreja_id = $2::uuid AND ($3::text IS NULL OR to_char(l.data, 'YYYY') = $3::text)
          AND NOT EXISTS (SELECT 1 FROM lancamentos o WHERE (o.estorno_de = l.id OR o.id = l.estorno_de) AND to_char(o.data, 'YYYY') = to_char(l.data, 'YYYY'))
        ORDER BY l.data, l.lancado_em`,
      [quem.id, igreja, ano],
    );

  // Contas a pagar. Paga é a que tem um lançamento que não foi estornado.
  const PAGA = "(p.lancamento_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM lancamentos e WHERE e.estorno_de = p.lancamento_id))";
  interface Conta {
    id: string; caixa_id: string; descricao: string; favorecido: string; valor: number; vencimento: string; categoria: string;
    repete_dia: number | null; decisao: "aprovada" | "recusada" | "cancelada" | null; criada_por: string | null; proxima_id: string | null; paga: boolean;
  }
  /** Uma conta em aberto e o caixa dela, já travado. Quem não vê o caixa recebe 404. */
  async function contaDe(tx: Executor, contaId: string) {
    const ler = async () =>
      (await tx.query<Conta>(
        `SELECT p.id, p.caixa_id, p.descricao, p.favorecido, p.valor::float8 AS valor, to_char(p.vencimento, 'YYYY-MM-DD') AS vencimento, p.categoria,
                p.repete_dia, p.decisao, p.criada_por, p.proxima_id, ${PAGA} AS paga
           FROM contas_a_pagar p JOIN caixas cx ON cx.id = p.caixa_id WHERE p.id = $1::uuid AND cx.igreja_id = $2::uuid`,
        [contaId, igreja],
      ))[0];
    const antes = await ler();
    const cx = antes && (await caixaDe(tx, antes.caixa_id).catch(() => null));
    if (!antes || !cx) throw new ErroHttp(404, "Conta não encontrada.");
    await travar(tx, [cx.id]);
    const conta = (await ler())!;
    if (conta.paga) throw new ErroHttp(409, "Esta conta já foi paga. Para desfazer, estorne o pagamento.");
    if (conta.decisao === "cancelada") throw new ErroHttp(409, "Esta conta foi cancelada.");
    return { conta, cx };
  }
  const soTesoureiro = (cx: { papel: Papel }) => {
    if (cx.papel !== "tesoureiro") throw new ErroHttp(403, "Só o tesoureiro deste caixa cuida das contas a pagar.");
  };
  async function criarConta(tx: Executor, caixa: string, c: Omit<NovaConta, "repete">, dia: number | null) {
    const [n] = await tx.query<{ id: string }>(
      `INSERT INTO contas_a_pagar (caixa_id, descricao, favorecido, valor, vencimento, categoria, repete_dia, criada_por, criada_por_nome)
       VALUES ($1, $2, $3, $4, $5::date, $6, $7, $8, $9) RETURNING id`,
      [caixa, c.descricao, c.favorecido, c.valor, c.vencimento, c.categoria, dia, quem.id, await meuNome(tx)],
    );
    return n!;
  }

  /** Cada departamento tem um caixa em cada congregação, e cada congregação, a tesouraria, mesmo antes do primeiro lançamento. */
  const garantirCaixas = () =>
    db.query(
      `INSERT INTO caixas (igreja_id, congregacao_id, departamento_id)
       SELECT c.igreja_id, c.id, d.id FROM congregacoes c JOIN departamentos d ON d.igreja_id = c.igreja_id
        WHERE c.igreja_id = $1::uuid
       UNION ALL SELECT igreja_id, id, NULL::uuid FROM congregacoes WHERE igreja_id = $1::uuid
       ON CONFLICT DO NOTHING`,
      [igreja],
    );

  return {
    /** Os caixas que a pessoa vê, com o papel dela em cada um. */
    async listar() {
      await garantirCaixas();
      const caixas = await db.query<Caixa & {
        contas_aguardando: number; contas_a_decidir: number; contas_vencidas: number; saldo: number; lancamentos: number; ultimo_fechado: string | null; aguardando: string | null; tesoureiro: string | null;
        ultimo_aprovado: string | null; saldo_aprovado: number | null;
      }>(
        `SELECT cx.id, cx.congregacao_id, cx.departamento_id, c.nome AS congregacao, ${NOME_DO_CAIXA} AS departamento, c.sede,
                (SELECT count(*)::int FROM contas_a_pagar p WHERE p.caixa_id = cx.id AND p.decisao IS NULL) AS contas_aguardando,
                (SELECT count(*)::int FROM contas_a_pagar p WHERE p.caixa_id = cx.id AND p.decisao IS NULL
                    AND p.criada_por IS DISTINCT FROM $3::uuid) AS contas_a_decidir,
                (SELECT count(*)::int FROM contas_a_pagar p WHERE p.caixa_id = cx.id AND p.vencimento < $2::date
                    AND coalesce(p.decisao, 'aprovada') = 'aprovada' AND NOT ${PAGA}) AS contas_vencidas,
                coalesce((SELECT sum(${SINAL}) FROM lancamentos l WHERE l.caixa_id = cx.id), 0)::float8 AS saldo,
                (SELECT count(*)::int FROM lancamentos l WHERE l.caixa_id = cx.id) AS lancamentos,
                (SELECT to_char(max(mes), 'YYYY-MM') FROM fechamentos f WHERE f.caixa_id = cx.id) AS ultimo_fechado,
                (SELECT to_char(min(mes), 'YYYY-MM') FROM fechamentos f WHERE f.caixa_id = cx.id AND f.aprovado_em IS NULL) AS aguardando,
                (SELECT to_char(max(mes), 'YYYY-MM') FROM fechamentos f WHERE f.caixa_id = cx.id AND f.aprovado_em IS NOT NULL) AS ultimo_aprovado,
                (SELECT f.saldo_final::float8 FROM fechamentos f WHERE f.caixa_id = cx.id AND f.aprovado_em IS NOT NULL ORDER BY f.mes DESC LIMIT 1) AS saldo_aprovado,
                (SELECT string_agg(coalesce(nullif(u.nome, ''), u.email), ', ') FROM funcoes fn JOIN usuarios u ON u.id = fn.usuario_id
                  WHERE CASE WHEN cx.departamento_id IS NOT NULL
                    THEN fn.funcao = 'tesoureiro' AND fn.congregacao_id = cx.congregacao_id AND fn.departamento_id = cx.departamento_id
                    ELSE (fn.funcao = 'tesoureiro_congregacao' AND fn.congregacao_id = cx.congregacao_id)
                      OR (c.sede AND fn.funcao = 'tesouraria_geral' AND fn.igreja_id = cx.igreja_id) END) AS tesoureiro
           FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id LEFT JOIN departamentos d ON d.id = cx.departamento_id
          WHERE cx.igreja_id = $1::uuid ORDER BY c.sede DESC, c.nome, d.nome NULLS FIRST`,
        [igreja, hoje(), quem.id],
      );
      type Item = Omit<(typeof caixas)[number], "sede" | "saldo" | "lancamentos"> & {
        papel: Papel; saldo: number | null; lancamentos: number | null; pode_aprovar: boolean;
      };
      return caixas.flatMap(({ sede, ...c }): Item[] => {
        const papel = papelEm({ ...c, sede });
        if (!papel) return [];
        // O membro só sabe do que foi aprovado.
        if (papel === "membro") {
          return [{ ...c, papel, saldo: null, lancamentos: null, ultimo_fechado: null, aguardando: null, pode_aprovar: false }];
        }
        const aprova = pode.aprovaCaixa(c.congregacao_id);
        return [{ ...c, papel, pode_aprovar: !!c.aguardando && aprova, contas_a_decidir: aprova ? c.contas_a_decidir : 0 }];
      });
    },

    /** O extrato do mês (AAAA-MM), para a liderança e o tesoureiro. */
    async mes(id: string, mes: string) {
      const cx = await caixaDe(db, id);
      if (cx.papel === "membro") throw new ErroHttp(403, "Os lançamentos ficam com a liderança. Você vê o resumo dos meses aprovados.");
      const inicio = `${mes}-01`;
      const [totais] = await db.query<{ anterior: number; entradas: number; saidas: number }>(
        `SELECT coalesce(sum(${SINAL}) FILTER (WHERE l.data < $2::date), 0)::float8 AS anterior,
                coalesce(sum(${ENTRA}) FILTER (WHERE ${NO_MES("l.data", "$2")}), 0)::float8 AS entradas,
                coalesce(sum(${SAI}) FILTER (WHERE ${NO_MES("l.data", "$2")}), 0)::float8 AS saidas
           FROM lancamentos l WHERE l.caixa_id = $1`,
        [id, inicio],
      );
      const veNomes = pode.veNomes(cx.congregacao_id, cx.departamento_id, cx.sede);
      const lidos = await db.query<{ id: string; comprovante_tipo: string | null; contribuinte: string | null; identificado: boolean }>(
        `SELECT l.id, l.tipo, to_char(l.data, 'YYYY-MM-DD') AS data, l.valor::float8 AS valor, l.categoria, l.forma, l.descricao,
                l.estorno_de, l.conta_fixa_id, l.comprovante_tipo, l.lancado_por_nome, l.lancado_em,
                EXISTS (SELECT 1 FROM lancamentos e WHERE e.estorno_de = l.id) AS estornado,
                (SELECT c2.nome || ' · ' || coalesce(d2.nome, 'Tesouraria') FROM lancamentos o JOIN caixas x ON x.id = o.caixa_id
                   JOIN congregacoes c2 ON c2.id = x.congregacao_id LEFT JOIN departamentos d2 ON d2.id = x.departamento_id
                  WHERE o.repasse_id = l.repasse_id AND o.caixa_id <> l.caixa_id LIMIT 1) AS repasse_com,
                l.contribuinte IS NOT NULL AS identificado, ${CONTRIBUINTE} AS contribuinte
           FROM lancamentos l WHERE l.caixa_id = $1 AND ${NO_MES("l.data", "$2")} ORDER BY l.data, l.lancado_em`,
        [id, inicio],
      );
      // O comprovante de uma contribuição traz o nome de quem pagou: fica com quem pode saber o nome.
      const lancamentos = lidos.map((l) => (l.identificado && !veNomes ? { ...l, contribuinte: null, comprovante_tipo: null } : l));
      const categorias = await db.query<{ tipo: Tipo; categoria: string; total: number }>(
        `SELECT CASE WHEN l.estorno_de IS NULL THEN l.tipo WHEN l.tipo = 'entrada' THEN 'saida' ELSE 'entrada' END AS tipo,
                l.categoria, sum(CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END)::float8 AS total
           FROM lancamentos l WHERE l.caixa_id = $1 AND ${NO_MES("l.data", "$2")} AND l.categoria <> 'deposito'
          GROUP BY 1, 2 HAVING sum(CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END) <> 0 ORDER BY 1, 3 DESC`,
        [id, inicio],
      );
      const contas_fixas = await db.query(
        `SELECT f.id, f.descricao, f.valor::float8 AS valor, f.dia, f.categoria,
                EXISTS (SELECT 1 FROM lancamentos l WHERE l.conta_fixa_id = f.id AND ${NO_MES("l.data", "$2")}
                           AND NOT EXISTS (SELECT 1 FROM lancamentos e WHERE e.estorno_de = l.id)) AS paga
           FROM contas_fixas f WHERE f.caixa_id = $1 AND f.ativa ORDER BY f.dia, f.descricao`,
        [id, inicio],
      );
      // Todas as que estão em aberto, de qualquer mês: uma conta vencida não some ao virar a página.
      const contas = cx.departamento_id ? [] : await db.query<{
        id: string; descricao: string; favorecido: string; valor: number; vencimento: string; categoria: string; repete: boolean; vencida: boolean;
        decisao: "aprovada" | "recusada" | null; motivo: string | null; criada_por: string | null; criada_por_nome: string; decidida_por_nome: string | null;
      }>(
        `SELECT p.id, p.descricao, p.favorecido, p.valor::float8 AS valor, to_char(p.vencimento, 'YYYY-MM-DD') AS vencimento, p.categoria,
                p.repete_dia IS NOT NULL AS repete, p.vencimento < $2::date AS vencida, p.decisao, p.motivo, p.criada_por, p.criada_por_nome, p.decidida_por_nome
           FROM contas_a_pagar p WHERE p.caixa_id = $1 AND p.decisao IS DISTINCT FROM 'cancelada' AND NOT ${PAGA}
          ORDER BY p.vencimento, p.descricao`,
        [id, hoje()],
      );
      const meses = await db.query<{ mes: string; fechado: boolean; aprovado: boolean }>(
        `SELECT m.mes, f.mes IS NOT NULL AS fechado, f.aprovado_em IS NOT NULL AS aprovado
           FROM (SELECT DISTINCT to_char(data, 'YYYY-MM') AS mes FROM lancamentos WHERE caixa_id = $1
                 UNION SELECT to_char(mes, 'YYYY-MM') FROM fechamentos WHERE caixa_id = $1
                 UNION SELECT $2::text) m
           LEFT JOIN fechamentos f ON f.caixa_id = $1 AND to_char(f.mes, 'YYYY-MM') = m.mes
          ORDER BY m.mes DESC`,
        [id, hoje().slice(0, 7)],
      );
      const historico = await db.query(
        `SELECT a.acao, a.detalhes, a.em, coalesce(nullif(u.nome, ''), u.email) AS autor
           FROM auditoria a LEFT JOIN usuarios u ON u.id = a.autor_id WHERE a.caixa_id = $1 ORDER BY a.em DESC LIMIT 50`,
        [id],
      );
      const f = await fechamentoDe(db, id, mes);
      const trava = await ultimoFechado(db, id);
      const t = totais!;
      const tesoureiro = cx.papel === "tesoureiro";
      // Para onde o tesoureiro pode repassar: só os nomes dos outros caixas, sem saldo.
      const destinos = tesoureiro
        ? await db.query<{ id: string; nome: string }>(
            `SELECT cx.id, c.nome || ' · ' || ${NOME_DO_CAIXA} AS nome FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id
               LEFT JOIN departamentos d ON d.id = cx.departamento_id WHERE cx.igreja_id = $1::uuid AND cx.id <> $2::uuid
              ORDER BY c.sede DESC, c.nome, d.nome NULLS FIRST`,
            [igreja, id],
          )
        : [];
      const aberto = !trava || mes > trava;
      return {
        caixa: { id, congregacao: cx.congregacao, departamento: cx.departamento, congregacao_id: cx.congregacao_id, departamento_id: cx.departamento_id },
        papel: cx.papel,
        mes,
        saldo_anterior: t.anterior,
        entradas: t.entradas,
        saidas: t.saidas,
        saldo_final: t.anterior + t.entradas - t.saidas,
        saldo_atual: await saldo(db, id),
        fechamento: f
          ? { fechado_por: f.fechado_por_nome, fechado_em: f.fechado_em, aprovado_por: f.aprovado_por_nome, aprovado_em: f.aprovado_em }
          : null,
        fechado_ate: trava,
        lancamentos,
        categorias,
        contas_fixas,
        /** Só na tesouraria: o que há em mãos e no banco no fim do mês, e as contas em aberto. */
        saldos: cx.departamento_id ? null : await saldosPorLugar(db, id, mes),
        contas_a_pagar: contas.map(({ decisao, criada_por, ...p }) => ({
          ...p,
          situacao: decisao ?? ("aguardando" as const),
          pode_decidir: !decisao && pode.aprovaCaixa(cx.congregacao_id) && criada_por !== quem.id,
        })),
        meses,
        historico,
        destinos,
        pode: {
          lancar: tesoureiro && aberto && mes <= hoje().slice(0, 7),
          fechar: tesoureiro && !f && aberto && mes <= hoje().slice(0, 7),
          aprovar: !!f && !f.aprovado_em && pode.aprovaCaixa(cx.congregacao_id) && f.fechado_por !== quem.id,
          reabrir: !!f && trava === mes && (f.aprovado_em ? pode.aprovaCaixa(cx.congregacao_id) : tesoureiro || pode.aprovaCaixa(cx.congregacao_id)),
        },
      };
    },

    /**
     * Um período (até um ano) de um caixa, de uma congregação ou da igreja toda.
     * O que entra num caixa e sai de outro dentro da mesma soma não conta; o mesmo vale para depósito e saque,
     * a não ser quando se olha só o banco ou só o dinheiro em mãos: aí eles são movimento de verdade.
     */
    async relatorio({ de, ate, onde, lugar, lista }: PedidoDeRelatorio) {
      await garantirCaixas();
      const caixas = (
        await db.query<Caixa>(
          `SELECT cx.id, cx.congregacao_id, cx.departamento_id, c.nome AS congregacao, ${NOME_DO_CAIXA} AS departamento, c.sede
             FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id LEFT JOIN departamentos d ON d.id = cx.departamento_id
            WHERE cx.igreja_id = $1::uuid ORDER BY c.sede DESC, c.nome, d.nome NULLS FIRST`,
          [igreja],
        )
      ).filter((c) => pode.veCaixa(c.congregacao_id, c.departamento_id));
      if (!caixas.length) throw new ErroHttp(403, "Os relatórios são do tesoureiro e da liderança.");
      const veNomes = (c: Caixa) => pode.veNomes(c.congregacao_id, c.departamento_id, c.sede);
      const congregacoes = [...new Map(caixas.filter((c) => pode.veConsolidado(c.congregacao_id)).map((c) => [c.congregacao_id, c.congregacao]))];
      const opcoes = [
        ...(pode.financasGerais ? [{ id: "igreja", tipo: "igreja" as const, nome: "Igreja toda", tesouraria: false, ve_nomes: true }] : []),
        ...congregacoes.map(([id, nome]) => ({
          id, tipo: "congregacao" as const, nome, tesouraria: false, ve_nomes: caixas.some((c) => c.congregacao_id === id && veNomes(c)),
        })),
        ...caixas.map((c) => ({ id: c.id, tipo: "caixa" as const, nome: `${c.departamento} · ${c.congregacao}`, tesouraria: !c.departamento_id, ve_nomes: veNomes(c) })),
      ];
      const alvo = onde ? opcoes.find((o) => o.id === onde) : opcoes[0]!;
      if (!alvo) throw new ErroHttp(404, "Caixa ou congregação não encontrados.");
      if (lugar && !alvo.tesouraria) throw new ErroHttp(400, "Só a tesouraria separa o dinheiro do banco.");

      const ids = caixas.filter((c) => alvo.tipo === "igreja" || (alvo.tipo === "congregacao" ? c.congregacao_id : c.id) === alvo.id).map((c) => c.id);
      const noLugar = (t: string) => `($2::text IS NULL OR (${t}.forma = 'dinheiro') = ($2::text = 'dinheiro'))`;
      const [antes] = await db.query<{ saldo: number }>(
        `SELECT coalesce(sum(${SINAL}), 0)::float8 AS saldo FROM lancamentos l WHERE l.caixa_id = ANY($1::uuid[]) AND ${noLugar("l")} AND l.data < $3::date`,
        [ids, lugar ?? null, de],
      );
      // `natureza` e `valor`: o estorno de uma entrada é uma entrada negativa, como nos outros totais.
      const linhas = await db.query<{
        id: string; caixa_id: string; data: string; natureza: Tipo; valor: number; categoria: string; forma: Forma; descricao: string;
        estorno: boolean; estornado: boolean; contribuinte_id: string | null; contribuinte: string | null;
      }>(
        `SELECT l.id, l.caixa_id, to_char(l.data, 'YYYY-MM-DD') AS data,
                CASE WHEN l.estorno_de IS NULL THEN l.tipo WHEN l.tipo = 'entrada' THEN 'saida' ELSE 'entrada' END AS natureza,
                (CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END)::float8 AS valor,
                l.categoria, l.forma, l.descricao, l.estorno_de IS NOT NULL AS estorno,
                EXISTS (SELECT 1 FROM lancamentos e WHERE e.estorno_de = l.id) AS estornado,
                l.contribuinte AS contribuinte_id, ${CONTRIBUINTE} AS contribuinte
           FROM lancamentos l
          WHERE l.caixa_id = ANY($1::uuid[]) AND ${noLugar("l")} AND l.data BETWEEN $3::date AND $4::date
            AND NOT EXISTS (SELECT 1 FROM lancamentos o WHERE o.repasse_id = l.repasse_id AND o.id <> l.id
                               AND o.caixa_id = ANY($1::uuid[]) AND ${noLugar("o")})
          ORDER BY l.data, l.lancado_em, l.id`,
        [ids, lugar ?? null, de, ate],
      );
      const [falta] = await db.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM (
           SELECT DISTINCT l.caixa_id, date_trunc('month', l.data)::date AS mes FROM lancamentos l
            WHERE l.caixa_id = ANY($1::uuid[]) AND l.data BETWEEN $2::date AND $3::date) m
          WHERE NOT EXISTS (SELECT 1 FROM fechamentos f WHERE f.caixa_id = m.caixa_id AND f.mes = m.mes AND f.aprovado_em IS NOT NULL)`,
        [ids, de, ate],
      );

      const meses = new Map<string, { mes: string; entradas: number; saidas: number }>();
      const categorias = new Map<string, { tipo: Tipo; categoria: string; total: number }>();
      let [entradas, saidas] = [0, 0];
      for (const l of linhas) {
        const mes = l.data.slice(0, 7);
        const m = meses.get(mes) ?? { mes, entradas: 0, saidas: 0 };
        meses.set(mes, m);
        if (l.natureza === "entrada") [m.entradas, entradas] = [m.entradas + l.valor, entradas + l.valor];
        else [m.saidas, saidas] = [m.saidas + l.valor, saidas + l.valor];
        const chave = `${l.natureza} ${l.categoria}`;
        const c = categorias.get(chave) ?? { tipo: l.natureza, categoria: l.categoria, total: 0 };
        categorias.set(chave, c);
        c.total += l.valor;
      }
      const comNomes = new Set(caixas.filter(veNomes).map((c) => c.id));
      const nomes = new Map(caixas.map((c) => [c.id, alvo.tipo === "congregacao" ? c.departamento : `${c.departamento} · ${c.congregacao}`]));
      return {
        igreja: quem.vinculo.igreja.nome,
        onde: alvo,
        /** O que a pessoa pode escolher ver. */
        opcoes,
        de,
        ate,
        lugar: lugar ?? null,
        saldo_anterior: antes!.saldo,
        entradas,
        saidas,
        saldo_final: antes!.saldo + entradas - saidas,
        /** Caixas com mês ainda sem aprovação no período: os valores podem mudar. */
        sem_aprovacao: falta!.n,
        meses: [...meses.values()],
        categorias: [...categorias.values()].filter((c) => c.total !== 0).sort((a, b) => a.tipo.localeCompare(b.tipo) || b.total - a.total),
        /** Só quando pedida. */
        lancamentos: lista ? linhas.map(({ caixa_id, contribuinte_id, contribuinte, ...l }) => ({
          ...l,
          caixa: nomes.get(caixa_id)!,
          /** Dízimo, oferta e parecidas: as que podem ter nome. */
          contribuicao: l.natureza === "entrada" && IDENTIFICAVEIS.includes(l.categoria),
          identificado: contribuinte_id !== null,
          contribuinte: contribuinte_id && comNomes.has(caixa_id) ? { id: contribuinte_id, nome: contribuinte! } : null,
        })) : [],
      };
    },

    /**
     * A soma dos caixas no mês: de uma congregação, ou da igreja toda (sem `pedida`, para quem tem as finanças gerais).
     * Um repasse entre dois caixas da mesma soma só muda o dinheiro de lugar: não conta como entrada nem como saída dela.
     */
    async consolidado(mes: string, pedida: string | null) {
      if (!pode.financasGerais && !pode.dirigidas.length) {
        throw new ErroHttp(403, "O consolidado é do dirigente da congregação, da tesouraria geral e do pastor presidente.");
      }
      const opcoes = (
        await db.query<{ id: string; nome: string }>("SELECT id, nome FROM congregacoes WHERE igreja_id = $1::uuid ORDER BY sede DESC, nome", [igreja])
      ).filter((c) => pode.veConsolidado(c.id));
      const alvo = pedida ?? (pode.financasGerais ? null : pode.dirigidas[0]!);
      const congregacao = alvo === null ? null : opcoes.find((c) => c.id === alvo);
      if (congregacao === undefined) throw new ErroHttp(404, "Congregação não encontrada.");

      await garantirCaixas();
      const inicio = `${mes}-01`;
      const caixas = await db.query<{
        id: string; congregacao_id: string; departamento: string; saldo_anterior: number; entradas: number; saidas: number;
        movimentos: number; fechado: boolean; aprovado: boolean;
      }>(
        `SELECT cx.id, cx.congregacao_id, ${NOME_DO_CAIXA} AS departamento,
                coalesce(sum(${SINAL}) FILTER (WHERE l.data < $2::date), 0)::float8 AS saldo_anterior,
                coalesce(sum(${ENTRA}) FILTER (WHERE ${NO_MES("l.data", "$2")}), 0)::float8 AS entradas,
                coalesce(sum(${SAI}) FILTER (WHERE ${NO_MES("l.data", "$2")}), 0)::float8 AS saidas,
                (count(l.id) FILTER (WHERE ${NO_MES("l.data", "$2")}))::int AS movimentos,
                f.mes IS NOT NULL AS fechado, f.aprovado_em IS NOT NULL AS aprovado
           FROM caixas cx LEFT JOIN departamentos d ON d.id = cx.departamento_id
           LEFT JOIN lancamentos l ON l.caixa_id = cx.id
           LEFT JOIN fechamentos f ON f.caixa_id = cx.id AND f.mes = $2::date
          WHERE cx.igreja_id = $1::uuid AND ($3::uuid IS NULL OR cx.congregacao_id = $3::uuid)
          GROUP BY cx.id, d.nome, f.mes, f.aprovado_em ORDER BY d.nome NULLS FIRST`,
        [igreja, inicio, alvo],
      );
      // O estorno de um repasse desconta do mês em que foi feito, como nos outros totais.
      const repasses = await db.query<{ de: string; para: string; total: number }>(
        `SELECT cs.congregacao_id AS de, ce.congregacao_id AS para,
                sum(CASE WHEN s.estorno_de IS NULL THEN s.valor ELSE -s.valor END)::float8 AS total
           FROM lancamentos s JOIN caixas cs ON cs.id = s.caixa_id
           JOIN lancamentos e ON e.repasse_id = s.repasse_id AND e.tipo = 'entrada' JOIN caixas ce ON ce.id = e.caixa_id
          WHERE cs.igreja_id = $1::uuid AND s.tipo = 'saida' AND s.categoria <> 'deposito' AND ${NO_MES("s.data", "$2")} GROUP BY 1, 2`,
        [igreja, inicio],
      );
      const categorias = await db.query<{ tipo: Tipo; categoria: string; total: number }>(
        `SELECT CASE WHEN l.estorno_de IS NULL THEN l.tipo WHEN l.tipo = 'entrada' THEN 'saida' ELSE 'entrada' END AS tipo,
                l.categoria, sum(CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END)::float8 AS total
           FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id
          WHERE cx.igreja_id = $1::uuid AND ($3::uuid IS NULL OR cx.congregacao_id = $3::uuid) AND ${NO_MES("l.data", "$2")}
            AND NOT EXISTS (SELECT 1 FROM lancamentos o JOIN caixas ox ON ox.id = o.caixa_id
                             WHERE o.repasse_id = l.repasse_id AND o.id <> l.id AND ($3::uuid IS NULL OR ox.congregacao_id = $3::uuid))
          GROUP BY 1, 2 HAVING sum(CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END) <> 0 ORDER BY 1, 3 DESC`,
        [igreja, inicio, alvo],
      );

      /** Soma as linhas e tira o que só passou de um caixa a outro dentro delas. */
      const somar = (linhas: { saldo_anterior: number; entradas: number; saidas: number }[], internos: number) => {
        const soma = (campo: "saldo_anterior" | "entradas" | "saidas") => linhas.reduce((t, l) => t + l[campo], 0);
        const [anterior, entradas, saidas] = [soma("saldo_anterior"), soma("entradas") - internos, soma("saidas") - internos];
        return { repasses: internos, saldo_anterior: anterior, entradas, saidas, saldo_final: anterior + entradas - saidas };
      };
      const congregacoes = opcoes
        .filter((c) => alvo === null || c.id === alvo)
        .map((c) => {
          const daqui = caixas
            .filter((x) => x.congregacao_id === c.id)
            .map(({ congregacao_id: _, movimentos, fechado, aprovado, ...x }) => ({
              ...x,
              saldo_final: x.saldo_anterior + x.entradas - x.saidas,
              situacao: aprovado ? ("aprovado" as const) : fechado ? ("fechado" as const) : movimentos ? ("aberto" as const) : ("sem_movimento" as const),
            }));
          const internos = repasses.filter((r) => r.de === c.id && r.para === c.id).reduce((t, r) => t + r.total, 0);
          return { id: c.id, nome: c.nome, caixas: daqui, ...somar(daqui, internos) };
        });
      const entreElas = alvo === null ? repasses.filter((r) => r.de !== r.para).reduce((t, r) => t + r.total, 0) : 0;
      return {
        igreja: quem.vinculo.igreja.nome,
        mes,
        congregacao: congregacao && { id: congregacao.id, nome: congregacao.nome },
        /** O que a pessoa pode escolher ver. */
        opcoes,
        ve_igreja_toda: pode.financasGerais,
        congregacoes,
        categorias,
        total: somar(congregacoes, entreElas),
      };
    },

    /** Os meses aprovados: entradas, saídas e saldo. É o que o membro do departamento vê. */
    async resumo(id: string) {
      const cx = await caixaDe(db, id);
      const meses = await db.query<{ mes: string; entradas: number; saidas: number; saldo_final: number }>(
        `SELECT to_char(f.mes, 'YYYY-MM') AS mes, f.saldo_final::float8 AS saldo_final,
                coalesce((SELECT sum(${ENTRA}) FROM lancamentos l WHERE l.caixa_id = f.caixa_id AND ${NO_MES("l.data", "f.mes")}), 0)::float8 AS entradas,
                coalesce((SELECT sum(${SAI}) FROM lancamentos l WHERE l.caixa_id = f.caixa_id AND ${NO_MES("l.data", "f.mes")}), 0)::float8 AS saidas
           FROM fechamentos f WHERE f.caixa_id = $1 AND f.aprovado_em IS NOT NULL ORDER BY f.mes DESC LIMIT 12`,
        [id],
      );
      return { caixa: { id, congregacao: cx.congregacao, departamento: cx.departamento }, papel: cx.papel, meses };
    },

    async lancar(id: string, d: NovoLancamento) {
      const comprovante = lerComprovante(d.comprovante);
      if (d.tipo === "saida" && !comprovante) throw new ErroHttp(400, "Anexe o comprovante da saída: uma foto do recibo ou o PDF.");
      return db.tx(async (tx) => {
        const cx = await exigirTesoureiro(tx, id);
        exigirCategoria(cx, d.tipo, d.categoria);
        await travar(tx, [id]);
        await exigirAberto(tx, id, d.data);
        if (d.conta_fixa_id) {
          if (d.tipo !== "saida") throw new ErroHttp(400, "Conta fixa é sempre uma saída.");
          const [cf] = await tx.query("SELECT 1 FROM contas_fixas WHERE id = $1::uuid AND caixa_id = $2::uuid AND ativa", [d.conta_fixa_id, id]);
          if (!cf) throw new ErroHttp(404, "Conta fixa não encontrada.");
        }
        if (d.contribuinte) {
          if (d.tipo !== "entrada" || !IDENTIFICAVEIS.includes(d.categoria)) throw new ErroHttp(400, "Só dízimos, ofertas e doações levam o nome da pessoa.");
          const [p] = await tx.query("SELECT 1 FROM membros WHERE usuario_id = $1::uuid AND igreja_id = $2::uuid AND congregacao_id = $3::uuid AND situacao = 'ativo'", [
            d.contribuinte, igreja, cx.congregacao_id,
          ]);
          if (!p) throw new ErroHttp(404, "Pessoa não encontrada nesta congregação.");
        }
        if (d.tipo === "saida") await exigirSaldo(tx, cx, d.valor, d.forma);
        return inserir(tx, id, d, comprovante);
      });
    },

    /** Os nomes que o tesoureiro pode escolher ao lançar: as pessoas ativas da congregação do caixa, e nada além do nome. */
    async contribuintes(id: string) {
      const cx = await exigirTesoureiro(db, id);
      return db.query<{ id: string; nome: string }>(
        `SELECT u.id, ${NOME_DA_PESSOA} AS nome FROM membros m JOIN usuarios u ON u.id = m.usuario_id LEFT JOIN fichas fi ON fi.usuario_id = u.id
          WHERE m.igreja_id = $1::uuid AND m.congregacao_id = $2::uuid AND m.situacao = 'ativo' ORDER BY 2, 1`,
        [igreja, cx.congregacao_id],
      );
    },

    /** O que a própria pessoa contribuiu no ano. Um engano desfeito no mesmo ano não aparece; o de outro ano, sim, descontando. */
    async minhasContribuicoes(ano: string) {
      const contribuicoes = await minhas(ano);
      const anos = await db.query<{ ano: string }>(
        `SELECT DISTINCT to_char(l.data, 'YYYY') AS ano FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id
          WHERE l.contribuinte = $1::uuid AND cx.igreja_id = $2::uuid ORDER BY 1 DESC`,
        [quem.id, igreja],
      );
      return { ano, anos: anos.map((a) => a.ano), total: contribuicoes.reduce((t, l) => t + l.valor, 0), contribuicoes };
    },
    /** O recibo de uma contribuição com nome: para a própria pessoa e para quem pode saber o nome. */
    async recibo(id: string) {
      const [l] = await db.query<Caixa & { caixa: string; contribuinte: string | null; nome: string; data: string; valor: number; categoria: string; forma: Forma; lancado_por_nome: string; vale: boolean }>(
        `SELECT cx.id, cx.congregacao_id, cx.departamento_id, c.nome AS congregacao, ${NOME_DO_CAIXA} AS departamento, c.sede, l.contribuinte, ${CONTRIBUINTE} AS nome,
                to_char(l.data, 'YYYY-MM-DD') AS data, l.valor::float8 AS valor, l.categoria, l.forma, l.lancado_por_nome,
                l.tipo = 'entrada' AND l.estorno_de IS NULL AND NOT EXISTS (SELECT 1 FROM lancamentos e WHERE e.estorno_de = l.id) AS vale
           FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id JOIN congregacoes c ON c.id = cx.congregacao_id LEFT JOIN departamentos d ON d.id = cx.departamento_id
          WHERE l.id = $1::uuid AND cx.igreja_id = $2::uuid AND l.contribuinte IS NOT NULL`,
        [id, igreja],
      );
      if (!l || (l.contribuinte !== quem.id && !pode.veNomes(l.congregacao_id, l.departamento_id, l.sede))) throw new ErroHttp(404, "Recibo não encontrado.");
      if (!l.vale) throw new ErroHttp(409, "Este lançamento foi estornado e não tem mais recibo.");
      return {
        igreja: quem.vinculo.igreja.nome, congregacao: l.congregacao, caixa: l.departamento, nome: l.nome, data: l.data, valor: l.valor,
        categoria: l.categoria, forma: l.forma, tesoureiro: l.lancado_por_nome,
      };
    },

    /**
     * O que o caixa planejou para o ano e o que aconteceu. Saldo inicial e depósito não entram: não são receita nem despesa.
     * O repasse a outro caixa entra no que aconteceu, porque o dinheiro saiu daqui.
     */
    async orcamento(id: string, ano: number) {
      await garantirCaixas();
      const cx = await caixaDe(db, id);
      if (cx.papel === "membro") throw new ErroHttp(403, "O orçamento é do tesoureiro e da liderança.");
      const planejado = await db.query<{ tipo: Tipo; categoria: string; valor: number }>(
        "SELECT tipo, categoria, valor::float8 AS valor FROM orcamentos WHERE caixa_id = $1::uuid AND ano = $2 ORDER BY tipo, categoria", [id, ano]);
      const realizado = await db.query<{ mes: string; tipo: Tipo; categoria: string; total: number }>(
        `SELECT to_char(l.data, 'YYYY-MM') AS mes, CASE WHEN l.estorno_de IS NULL THEN l.tipo WHEN l.tipo = 'entrada' THEN 'saida' ELSE 'entrada' END AS tipo,
                l.categoria, sum(CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END)::float8 AS total
           FROM lancamentos l WHERE l.caixa_id = $1::uuid AND l.data >= make_date($2::int - 1, 1, 1) AND l.data < make_date($2::int + 1, 1, 1) AND l.categoria NOT IN ('deposito', 'saldo_inicial')
          GROUP BY 1, 2, 3 ORDER BY 1`, [id, ano]);
      return {
        caixa: { id, congregacao: cx.congregacao, departamento: cx.departamento, tesouraria: !cx.departamento_id }, ano,
        pode_editar: cx.papel === "tesoureiro" || pode.aprovaCaixa(cx.congregacao_id),
        planejado, realizado: realizado.filter((r) => r.mes.startsWith(String(ano))), ano_anterior: realizado.filter((r) => !r.mes.startsWith(String(ano))),
      };
    },
    async salvarOrcamento(id: string, ano: number, itens: { tipo: Tipo; categoria: string; valor: number }[]) {
      await db.tx(async (tx) => {
        const cx = await caixaDe(tx, id);
        if (cx.papel !== "tesoureiro" && !(cx.papel === "lideranca" && pode.aprovaCaixa(cx.congregacao_id))) throw new ErroHttp(403, "Só o tesoureiro e o dirigente mudam o orçamento.");
        for (const i of itens) {
          if (i.categoria === "saldo_inicial") throw new ErroHttp(400, "O saldo inicial não entra no orçamento.");
          exigirCategoria(cx, i.tipo, i.categoria);
        }
        await travar(tx, [id]);
        await tx.query("DELETE FROM orcamentos WHERE caixa_id = $1::uuid AND ano = $2", [id, ano]);
        const valem = itens.filter((i) => i.valor > 0);
        for (const i of valem) await tx.query("INSERT INTO orcamentos (caixa_id, ano, tipo, categoria, valor) VALUES ($1::uuid, $2, $3, $4, $5)", [id, ano, i.tipo, i.categoria, i.valor]);
        const soma = (t: Tipo) => valem.filter((i) => i.tipo === t).reduce((n, i) => n + i.valor, 0);
        await registrar(tx, "orcamento", id, { ano, entradas: soma("entrada"), saidas: soma("saida") });
      });
    },
    /** Para a cópia dos dados da pessoa (LGPD). */
    todasAsMinhasContribuicoes: () => minhas(null),

    /** Leva o dinheiro em mãos ao banco, ou o contrário. O saldo do caixa não muda. */
    async depositar(id: string, d: Deposito) {
      return db.tx(async (tx) => {
        const cx = await exigirTesoureiro(tx, id);
        if (cx.departamento_id) throw new ErroHttp(409, "Só a tesouraria separa o dinheiro do banco.");
        await travar(tx, [id]);
        await exigirAberto(tx, id, d.data);
        const deposito = d.sentido === "deposito";
        const [sai, entra]: [Forma, Forma] = deposito ? ["dinheiro", "transferencia"] : ["transferencia", "dinheiro"];
        const s = await saldosPorLugar(tx, id, null);
        if ((deposito ? s.dinheiro : s.banco) < d.valor) {
          throw new ErroHttp(409, deposito ? "O depósito é maior que o dinheiro em mãos." : "O saque é maior que o saldo no banco.");
        }
        const par = randomUUID();
        const nome = await meuNome(tx);
        for (const [tipo, forma] of [["saida", sai], ["entrada", entra]] as const) {
          await tx.query(
            `INSERT INTO lancamentos (caixa_id, tipo, data, valor, categoria, forma, descricao, repasse_id, lancado_por, lancado_por_nome)
             VALUES ($1, $2, $3::date, $4, 'deposito', $5, $6, $7, $8, $9)`,
            [id, tipo, d.data, d.valor, forma, deposito ? "Depósito no banco" : "Saque do banco", par, quem.id, nome],
          );
        }
      });
    },

    /** Desfaz um lançamento com outro, de sinal contrário, com a data de hoje. O original continua no extrato. */
    async estornar(lancamentoId: string, motivo: string) {
      return db.tx(async (tx) => {
        const [l] = await tx.query<{ caixa_id: string; repasse_id: string | null; estorno_de: string | null; valor: number; descricao: string }>(
          `SELECT l.caixa_id, l.repasse_id, l.estorno_de, l.valor::float8 AS valor, l.descricao
             FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id WHERE l.id = $1::uuid AND cx.igreja_id = $2::uuid`,
          [lancamentoId, igreja],
        );
        if (!l) throw new ErroHttp(404, "Lançamento não encontrado.");
        const pontas = l.repasse_id
          ? await tx.query<{ id: string; caixa_id: string; tipo: Tipo; valor: number; categoria: string; forma: Forma; contribuinte?: string | null }>(
              "SELECT id, caixa_id, tipo, valor::float8 AS valor, categoria, forma FROM lancamentos WHERE repasse_id = $1 ORDER BY tipo DESC",
              [l.repasse_id],
            )
          : await tx.query<{ id: string; caixa_id: string; tipo: Tipo; valor: number; categoria: string; forma: Forma; contribuinte?: string | null }>(
              "SELECT id, caixa_id, tipo, valor::float8 AS valor, categoria, forma, contribuinte FROM lancamentos WHERE id = $1",
              [lancamentoId],
            );
        // No repasse, quem desfaz é o tesoureiro do caixa que enviou (a ponta de saída vem primeiro).
        const origem = pontas[0]!;
        const cx = await caixaDe(tx, origem.caixa_id).catch(() => null);
        // Quem não tem nada a ver com nenhuma das pontas nem fica sabendo que o lançamento existe.
        if (!cx) await caixaDe(tx, l.caixa_id);
        if (cx?.papel !== "tesoureiro") {
          throw new ErroHttp(403, l.repasse_id ? "Só o tesoureiro do caixa que enviou o repasse pode desfazê-lo." : "Só o tesoureiro deste caixa faz estornos.");
        }
        if (l.estorno_de) throw new ErroHttp(409, "Um estorno não pode ser estornado. Se precisar, faça um lançamento novo.");
        const [ja] = await tx.query("SELECT 1 FROM lancamentos WHERE estorno_de = ANY($1::uuid[])", [pontas.map((p) => p.id)]);
        if (ja) throw new ErroHttp(409, "Este lançamento já foi estornado.");
        await travar(tx, pontas.map((p) => p.caixa_id));
        const data = hoje();
        for (const p of pontas) await exigirAberto(tx, p.caixa_id, data);
        const repasse = l.repasse_id ? randomUUID() : null;
        const nome = await meuNome(tx);
        for (const p of pontas) {
          await tx.query(
            `INSERT INTO lancamentos (caixa_id, tipo, data, valor, categoria, forma, descricao, estorno_de, repasse_id, lancado_por, lancado_por_nome, contribuinte)
             VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9::uuid, $10, $11, $12::uuid)`,
            [p.caixa_id, p.tipo === "entrada" ? "saida" : "entrada", data, p.valor, p.categoria, p.forma, `Estorno: ${motivo}`, p.id, repasse, quem.id, nome, p.contribuinte ?? null],
          );
        }
        await registrar(tx, "estorno", origem.caixa_id, { valor: l.valor, descricao: l.descricao, motivo });
      });
    },

    /** Sai de um caixa e entra em outro da mesma igreja, num lançamento só, com as duas pontas registradas. */
    async repassar(id: string, r: NovoRepasse) {
      if (r.destino === id) throw new ErroHttp(400, "Escolha outro caixa para receber o repasse.");
      return db.tx(async (tx) => {
        const cx = await exigirTesoureiro(tx, id);
        const [destino] = await tx.query<{ nome: string }>(
          `SELECT c.nome || ' · ' || ${NOME_DO_CAIXA} AS nome FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id
             LEFT JOIN departamentos d ON d.id = cx.departamento_id WHERE cx.id = $1::uuid AND cx.igreja_id = $2::uuid`,
          [r.destino, igreja],
        );
        if (!destino) throw new ErroHttp(404, "Caixa de destino não encontrado.");
        await travar(tx, [id, r.destino]);
        await exigirAberto(tx, id, r.data);
        await exigirAberto(tx, r.destino, r.data).catch(() => {
          throw new ErroHttp(409, `O caixa ${destino.nome} está fechado nesse mês. Use uma data depois do último fechamento dele.`);
        });
        await exigirSaldo(tx, cx, r.valor, r.forma);
        const repasse = randomUUID();
        const nome = await meuNome(tx);
        for (const [caixa, tipo] of [[id, "saida"], [r.destino, "entrada"]] as const) {
          await tx.query(
            `INSERT INTO lancamentos (caixa_id, tipo, data, valor, categoria, forma, descricao, repasse_id, lancado_por, lancado_por_nome)
             VALUES ($1, $2, $3::date, $4, 'repasse', $5, $6, $7, $8, $9)`,
            [caixa, tipo, r.data, r.valor, r.forma, r.descricao, repasse, quem.id, nome],
          );
        }
        await registrar(tx, "repasse", id, { para: destino.nome, valor: r.valor, de: `${cx.congregacao} · ${cx.departamento}` });
      });
    },

    /** O tesoureiro fecha o mês: o saldo fica registrado e ninguém lança mais nele. */
    async fechar(id: string, mes: string) {
      if (mes > hoje().slice(0, 7)) throw new ErroHttp(400, "Este mês ainda não começou.");
      return db.tx(async (tx) => {
        await exigirTesoureiro(tx, id);
        await travar(tx, [id]);
        const trava = await ultimoFechado(tx, id);
        if (trava && mes <= trava) throw new ErroHttp(409, mes === trava ? "Este mês já está fechado." : `O caixa já está fechado até ${nomeDoMes(trava)}.`);
        const [antes] = await tx.query<{ mes: string | null }>(
          `SELECT to_char(min(data), 'YYYY-MM') AS mes FROM lancamentos
            WHERE caixa_id = $1 AND data < $2::date AND ($3::date IS NULL OR data >= $3::date + interval '1 month')`,
          [id, `${mes}-01`, trava ? `${trava}-01` : null],
        );
        if (antes!.mes) throw new ErroHttp(409, `Feche primeiro ${nomeDoMes(antes!.mes)}.`);
        const [s] = await tx.query<{ saldo: number }>(
          `SELECT coalesce(sum(${SINAL}), 0)::float8 AS saldo FROM lancamentos l WHERE l.caixa_id = $1 AND l.data < ($2::date + interval '1 month')`,
          [id, `${mes}-01`],
        );
        await tx.query(
          "INSERT INTO fechamentos (caixa_id, mes, saldo_final, fechado_por, fechado_por_nome) VALUES ($1, $2::date, $3, $4, $5)",
          [id, `${mes}-01`, s!.saldo, quem.id, await meuNome(tx)],
        );
        await registrar(tx, "caixa_fechado", id, { mes, saldo_final: s!.saldo });
      });
    },

    /** O dirigente confere e aprova. São duas pessoas: quem fechou não aprova. */
    async aprovar(id: string, mes: string) {
      return db.tx(async (tx) => {
        const cx = await caixaDe(tx, id);
        if (!pode.aprovaCaixa(cx.congregacao_id)) throw new ErroHttp(403, "Só o dirigente da congregação aprova o fechamento.");
        await travar(tx, [id]);
        const f = await fechamentoDe(tx, id, mes);
        if (!f) throw new ErroHttp(409, "Este mês ainda não foi fechado pelo tesoureiro.");
        if (f.aprovado_em) throw new ErroHttp(409, "Este mês já foi aprovado.");
        if (f.fechado_por === quem.id) throw new ErroHttp(409, "Quem fechou o mês não aprova o próprio fechamento.");
        await tx.query(
          "UPDATE fechamentos SET aprovado_por = $3, aprovado_por_nome = $4, aprovado_em = clock_timestamp() WHERE caixa_id = $1 AND mes = $2::date",
          [id, `${mes}-01`, quem.id, await meuNome(tx)],
        );
        await registrar(tx, "caixa_aprovado", id, { mes, saldo_final: f.saldo_final });
      });
    },

    /** Só o último mês fechado reabre, com justificativa. Aprovado, só o dirigente reabre. */
    async reabrir(id: string, mes: string, justificativa: string) {
      return db.tx(async (tx) => {
        const cx = await caixaDe(tx, id);
        await travar(tx, [id]);
        const f = await fechamentoDe(tx, id, mes);
        if (!f) throw new ErroHttp(409, "Este mês não está fechado.");
        const trava = await ultimoFechado(tx, id);
        if (trava !== mes) throw new ErroHttp(409, `Reabra primeiro ${nomeDoMes(trava!)}.`);
        const dirigente = pode.aprovaCaixa(cx.congregacao_id);
        if (f.aprovado_em ? !dirigente : !dirigente && cx.papel !== "tesoureiro") {
          throw new ErroHttp(403, f.aprovado_em ? "Um mês aprovado só o dirigente reabre." : "Só o tesoureiro ou o dirigente reabrem o mês.");
        }
        await tx.query("DELETE FROM fechamentos WHERE caixa_id = $1 AND mes = $2::date", [id, `${mes}-01`]);
        await registrar(tx, "caixa_reaberto", id, { mes, justificativa, estava_aprovado: !!f.aprovado_em });
      });
    },

    async comprovante(lancamentoId: string) {
      const [l] = await db.query<{ caixa_id: string; comprovante: Uint8Array | null; comprovante_tipo: string | null; identificado: boolean }>(
        `SELECT l.caixa_id, l.comprovante, l.comprovante_tipo, l.contribuinte IS NOT NULL AS identificado FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id
          WHERE l.id = $1::uuid AND cx.igreja_id = $2::uuid`,
        [lancamentoId, igreja],
      );
      const cx = l && (await caixaDe(db, l.caixa_id).catch(() => null));
      if (!l || !cx || cx.papel === "membro" || !l.comprovante || !l.comprovante_tipo) throw new ErroHttp(404, "Comprovante não encontrado.");
      if (l.identificado && !pode.veNomes(cx.congregacao_id, cx.departamento_id, cx.sede)) throw new ErroHttp(404, "Comprovante não encontrado.");
      return { dados: Buffer.from(l.comprovante), tipo: l.comprovante_tipo };
    },

    async novaContaFixa(id: string, c: NovaContaFixa) {
      const cx = await exigirTesoureiro(db, id);
      if (!cx.departamento_id) throw new ErroHttp(409, "Na tesouraria, use as contas a pagar.");
      exigirCategoria(cx, "saida", c.categoria);
      const [n] = await db.query<{ id: string }>(
        "INSERT INTO contas_fixas (caixa_id, descricao, valor, dia, categoria) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [id, c.descricao, c.valor, c.dia, c.categoria],
      );
      return n!;
    },
    async novaConta(id: string, c: NovaConta) {
      return db.tx(async (tx) => {
        const cx = await caixaDe(tx, id);
        soTesoureiro(cx);
        if (cx.departamento_id) throw new ErroHttp(409, "As contas a pagar ficam na tesouraria da congregação.");
        exigirCategoria(cx, "saida", c.categoria);
        return criarConta(tx, id, c, c.repete ? Number(c.vencimento.slice(8)) : null);
      });
    },
    /** Mudar uma conta em aberto (a luz deste mês veio outro valor) pede uma aprovação nova. */
    async editarConta(contaId: string, c: NovaConta) {
      await db.tx(async (tx) => {
        const { conta, cx } = await contaDe(tx, contaId);
        soTesoureiro(cx);
        exigirCategoria(cx, "saida", c.categoria);
        // Mudar só o valor não perde o dia combinado, que o mês curto pode ter adiantado.
        const dia = c.repete ? (c.vencimento === conta.vencimento && conta.repete_dia) || Number(c.vencimento.slice(8)) : null;
        await tx.query(
          `UPDATE contas_a_pagar SET descricao = $2, favorecido = $3, valor = $4, vencimento = $5::date, categoria = $6, repete_dia = $7,
                  criada_por = $8, criada_por_nome = $9, lancamento_id = NULL,
                  decisao = NULL, motivo = NULL, decidida_por = NULL, decidida_por_nome = NULL, decidida_em = NULL
            WHERE id = $1`,
          [contaId, c.descricao, c.favorecido, c.valor, c.vencimento, c.categoria, dia, quem.id, await meuNome(tx)],
        );
      });
    },
    /** O dirigente aprova ou recusa. Quem lançou a conta não decide. */
    async decidirConta(contaId: string, aprovada: boolean, motivo: string) {
      await db.tx(async (tx) => {
        const { conta, cx } = await contaDe(tx, contaId);
        if (!pode.aprovaCaixa(cx.congregacao_id)) throw new ErroHttp(403, "Só o dirigente da congregação aprova as contas.");
        if (conta.criada_por === quem.id) throw new ErroHttp(409, "Quem lançou a conta não aprova a própria conta.");
        if (conta.decisao) throw new ErroHttp(409, `Esta conta já foi ${conta.decisao}.`);
        await tx.query(
          "UPDATE contas_a_pagar SET decisao = $2, motivo = $3, decidida_por = $4, decidida_por_nome = $5, decidida_em = clock_timestamp() WHERE id = $1",
          [contaId, aprovada ? "aprovada" : "recusada", aprovada ? null : motivo, quem.id, await meuNome(tx)],
        );
        await registrar(tx, aprovada ? "conta_aprovada" : "conta_recusada", cx.id, { descricao: conta.descricao, valor: conta.valor, ...(!aprovada && { motivo }) });
      });
    },
    /** Desistir de uma conta em aberto. Se ela repete, as próximas também deixam de vir. */
    async cancelarConta(contaId: string) {
      await db.tx(async (tx) => {
        const { conta, cx } = await contaDe(tx, contaId);
        soTesoureiro(cx);
        await tx.query(
          `UPDATE contas_a_pagar SET decisao = 'cancelada', lancamento_id = NULL, decidida_por = $2, decidida_por_nome = $3,
                  decidida_em = clock_timestamp() WHERE id = $1`,
          [contaId, quem.id, await meuNome(tx)],
        );
        await registrar(tx, "conta_cancelada", cx.id, { descricao: conta.descricao, valor: conta.valor });
      });
    },
    /** Vira uma saída comum no caixa, com o comprovante. Se a conta repete, a do mês seguinte já fica à espera de aprovação. */
    async pagarConta(contaId: string, p: Pagamento) {
      const comprovante = lerComprovante(p.comprovante);
      if (!comprovante) throw new ErroHttp(400, "Anexe o comprovante do pagamento: uma foto do recibo ou o PDF.");
      return db.tx(async (tx) => {
        const { conta, cx } = await contaDe(tx, contaId);
        soTesoureiro(cx);
        if (conta.decisao !== "aprovada") throw new ErroHttp(409, "Esta conta ainda não foi aprovada.");
        await exigirAberto(tx, cx.id, p.data);
        await exigirSaldo(tx, cx, conta.valor, p.forma);
        const descricao = conta.favorecido ? `${conta.descricao} (${conta.favorecido})` : conta.descricao;
        const l = await inserir(
          tx, cx.id, { tipo: "saida", data: p.data, valor: conta.valor, categoria: conta.categoria, forma: p.forma, descricao, conta_fixa_id: null, contribuinte: null }, comprovante,
        );
        let proxima = conta.proxima_id;
        if (conta.repete_dia && !proxima) {
          const vencimento = proximoVencimento(conta.vencimento, conta.repete_dia);
          proxima = (await criarConta(tx, cx.id, { ...conta, vencimento }, conta.repete_dia)).id;
        }
        await tx.query("UPDATE contas_a_pagar SET lancamento_id = $2::uuid, proxima_id = $3::uuid WHERE id = $1", [contaId, l.id, proxima]);
        return l;
      });
    },
    async encerrarContaFixa(contaId: string) {
      const [c] = await db.query<{ caixa_id: string }>(
        "SELECT f.caixa_id FROM contas_fixas f JOIN caixas cx ON cx.id = f.caixa_id WHERE f.id = $1::uuid AND cx.igreja_id = $2::uuid AND f.ativa",
        [contaId, igreja],
      );
      if (!c) throw new ErroHttp(404, "Conta fixa não encontrada.");
      await exigirTesoureiro(db, c.caixa_id);
      await db.query("UPDATE contas_fixas SET ativa = false WHERE id = $1", [contaId]);
    },
  };
}

/** Antes de apagar uma congregação ou um departamento: o histórico financeiro não se perde. */
export async function temLancamentos(ex: Executor, onde: { congregacao?: string; departamento?: string }) {
  const [r] = await ex.query<{ tem: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id
                     WHERE ($1::uuid IS NULL OR cx.congregacao_id = $1::uuid) AND ($2::uuid IS NULL OR cx.departamento_id = $2::uuid))
         OR EXISTS (SELECT 1 FROM contas_a_pagar p JOIN caixas cx ON cx.id = p.caixa_id
                     WHERE ($1::uuid IS NULL OR cx.congregacao_id = $1::uuid) AND ($2::uuid IS NULL OR cx.departamento_id = $2::uuid)) AS tem`,
    [onde.congregacao ?? null, onde.departamento ?? null],
  );
  return r!.tem;
}
