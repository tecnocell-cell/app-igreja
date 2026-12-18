import { randomUUID } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import { acessoDe } from "./acessos.js";
import type { Vinculo } from "./igrejas.js";

/**
 * O caixa de cada departamento em cada congregação.
 *
 * Regras de tesouraria:
 * - só o tesoureiro do caixa lança; a liderança (líder, dirigente, tesouraria geral, presidente) confere;
 * - nada se apaga nem se edita: um erro se corrige com estorno, que aparece no extrato;
 * - saída só com comprovante (foto ou PDF);
 * - o tesoureiro fecha o mês e ele trava; o dirigente aprova, e não pode ser quem fechou;
 * - o membro do departamento vê só o resumo dos meses aprovados.
 * Os valores andam em centavos, e todo saldo é calculado aqui, nunca no aparelho.
 */

export const CATEGORIAS = {
  entrada: {
    ofertas: "Ofertas",
    contribuicoes: "Contribuições do departamento",
    vendas: "Vendas e cantina",
    eventos: "Eventos",
    doacoes: "Doações",
    saldo_inicial: "Saldo inicial",
    outras: "Outras entradas",
    repasse: "Repasse entre caixas",
  },
  saida: {
    materiais: "Materiais",
    lanches: "Lanches e alimentação",
    transporte: "Transporte",
    eventos: "Eventos",
    missoes: "Missões e ação social",
    manutencao: "Manutenção e equipamentos",
    repasse_tesouraria: "Repasse à tesouraria da igreja",
    outras: "Outras saídas",
    repasse: "Repasse entre caixas",
  },
} as const;
export type Tipo = keyof typeof CATEGORIAS;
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
const SINAL = "CASE l.tipo WHEN 'entrada' THEN l.valor ELSE -l.valor END";
const ENTRA = "CASE WHEN l.tipo = 'entrada' AND l.estorno_de IS NULL THEN l.valor WHEN l.tipo = 'saida' AND l.estorno_de IS NOT NULL THEN -l.valor ELSE 0 END";
const SAI = "CASE WHEN l.tipo = 'saida' AND l.estorno_de IS NULL THEN l.valor WHEN l.tipo = 'entrada' AND l.estorno_de IS NOT NULL THEN -l.valor ELSE 0 END";
const NO_MES = (col: string, mes: string) => `${col} >= ${mes}::date AND ${col} < (${mes}::date + interval '1 month')`;

export type Papel = "tesoureiro" | "lideranca" | "membro";
interface Caixa {
  id: string;
  congregacao_id: string;
  departamento_id: string;
  congregacao: string;
  departamento: string;
}

export interface NovoLancamento {
  tipo: Tipo;
  data: string;
  valor: number;
  categoria: string;
  forma: Forma;
  descricao: string;
  conta_fixa_id: string | null;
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

export function criarFinancas(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const igreja = quem.vinculo.igreja.id;
  const pode = acessoDe(quem.id, quem.vinculo);
  const participa = (c: string, d: string) => quem.vinculo.congregacao.id === c && quem.vinculo.departamentos.some((x) => x.id === d);
  const papelEm = (c: string, d: string): Papel | null =>
    pode.lanca(c, d) ? "tesoureiro" : pode.veCaixa(c, d) ? "lideranca" : participa(c, d) ? "membro" : null;

  const registrar = (ex: Executor, acao: string, caixa: string, detalhes: object) =>
    ex.query("INSERT INTO auditoria (igreja_id, autor_id, caixa_id, acao, detalhes) VALUES ($1, $2, $3, $4, $5::jsonb)", [
      igreja, quem.id, caixa, acao, JSON.stringify(detalhes),
    ]);
  const meuNome = async (ex: Executor) =>
    (await ex.query<{ nome: string }>("SELECT coalesce(nullif(nome, ''), email) AS nome FROM usuarios WHERE id = $1", [quem.id]))[0]!.nome;

  /** O caixa, se for desta igreja e a pessoa tiver algo a ver com ele. Senão, 404. */
  async function caixaDe(ex: Executor, id: string) {
    const [c] = await ex.query<Caixa>(
      `SELECT cx.id, cx.congregacao_id, cx.departamento_id, c.nome AS congregacao, d.nome AS departamento
         FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id JOIN departamentos d ON d.id = cx.departamento_id
        WHERE cx.id = $1::uuid AND cx.igreja_id = $2::uuid`,
      [id, igreja],
    );
    const papel = c && papelEm(c.congregacao_id, c.departamento_id);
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
  async function exigirSaldo(ex: Executor, caixa: string, valor: number) {
    if ((await saldo(ex, caixa)) < valor) throw new ErroHttp(409, "O caixa não tem saldo para esta saída. Confira o valor ou lance antes a entrada.");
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

  /** Cada departamento tem um caixa em cada congregação, mesmo antes do primeiro lançamento. */
  const garantirCaixas = () =>
    db.query(
      `INSERT INTO caixas (igreja_id, congregacao_id, departamento_id)
       SELECT c.igreja_id, c.id, d.id FROM congregacoes c JOIN departamentos d ON d.igreja_id = c.igreja_id
        WHERE c.igreja_id = $1::uuid ON CONFLICT DO NOTHING`,
      [igreja],
    );

  return {
    /** Os caixas que a pessoa vê, com o papel dela em cada um. */
    async listar() {
      await garantirCaixas();
      const caixas = await db.query<Caixa & {
        sede: boolean; saldo: number; lancamentos: number; ultimo_fechado: string | null; aguardando: string | null; tesoureiro: string | null;
        ultimo_aprovado: string | null; saldo_aprovado: number | null;
      }>(
        `SELECT cx.id, cx.congregacao_id, cx.departamento_id, c.nome AS congregacao, d.nome AS departamento, c.sede,
                coalesce((SELECT sum(${SINAL}) FROM lancamentos l WHERE l.caixa_id = cx.id), 0)::float8 AS saldo,
                (SELECT count(*)::int FROM lancamentos l WHERE l.caixa_id = cx.id) AS lancamentos,
                (SELECT to_char(max(mes), 'YYYY-MM') FROM fechamentos f WHERE f.caixa_id = cx.id) AS ultimo_fechado,
                (SELECT to_char(min(mes), 'YYYY-MM') FROM fechamentos f WHERE f.caixa_id = cx.id AND f.aprovado_em IS NULL) AS aguardando,
                (SELECT to_char(max(mes), 'YYYY-MM') FROM fechamentos f WHERE f.caixa_id = cx.id AND f.aprovado_em IS NOT NULL) AS ultimo_aprovado,
                (SELECT f.saldo_final::float8 FROM fechamentos f WHERE f.caixa_id = cx.id AND f.aprovado_em IS NOT NULL ORDER BY f.mes DESC LIMIT 1) AS saldo_aprovado,
                (SELECT string_agg(coalesce(nullif(u.nome, ''), u.email), ', ') FROM funcoes fn JOIN usuarios u ON u.id = fn.usuario_id
                  WHERE fn.funcao = 'tesoureiro' AND fn.congregacao_id = cx.congregacao_id AND fn.departamento_id = cx.departamento_id) AS tesoureiro
           FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id JOIN departamentos d ON d.id = cx.departamento_id
          WHERE cx.igreja_id = $1::uuid ORDER BY c.sede DESC, c.nome, d.nome`,
        [igreja],
      );
      type Item = Omit<(typeof caixas)[number], "sede" | "saldo" | "lancamentos"> & {
        papel: Papel; saldo: number | null; lancamentos: number | null; pode_aprovar: boolean;
      };
      return caixas.flatMap(({ sede: _, ...c }): Item[] => {
        const papel = papelEm(c.congregacao_id, c.departamento_id);
        if (!papel) return [];
        // O membro só sabe do que foi aprovado.
        if (papel === "membro") {
          return [{ ...c, papel, saldo: null, lancamentos: null, ultimo_fechado: null, aguardando: null, pode_aprovar: false }];
        }
        return [{ ...c, papel, pode_aprovar: !!c.aguardando && pode.aprovaCaixa(c.congregacao_id) }];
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
      const lancamentos = await db.query(
        `SELECT l.id, l.tipo, to_char(l.data, 'YYYY-MM-DD') AS data, l.valor::float8 AS valor, l.categoria, l.forma, l.descricao,
                l.estorno_de, l.conta_fixa_id, l.comprovante_tipo, l.lancado_por_nome, l.lancado_em,
                EXISTS (SELECT 1 FROM lancamentos e WHERE e.estorno_de = l.id) AS estornado,
                (SELECT c2.nome || ' · ' || d2.nome FROM lancamentos o JOIN caixas x ON x.id = o.caixa_id
                   JOIN congregacoes c2 ON c2.id = x.congregacao_id JOIN departamentos d2 ON d2.id = x.departamento_id
                  WHERE o.repasse_id = l.repasse_id AND o.caixa_id <> l.caixa_id LIMIT 1) AS repasse_com
           FROM lancamentos l WHERE l.caixa_id = $1 AND ${NO_MES("l.data", "$2")} ORDER BY l.data, l.lancado_em`,
        [id, inicio],
      );
      const categorias = await db.query<{ tipo: Tipo; categoria: string; total: number }>(
        `SELECT CASE WHEN l.estorno_de IS NULL THEN l.tipo WHEN l.tipo = 'entrada' THEN 'saida' ELSE 'entrada' END AS tipo,
                l.categoria, sum(CASE WHEN l.estorno_de IS NULL THEN l.valor ELSE -l.valor END)::float8 AS total
           FROM lancamentos l WHERE l.caixa_id = $1 AND ${NO_MES("l.data", "$2")}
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
            `SELECT cx.id, c.nome || ' · ' || d.nome AS nome FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id
               JOIN departamentos d ON d.id = cx.departamento_id WHERE cx.igreja_id = $1::uuid AND cx.id <> $2::uuid
              ORDER BY c.sede DESC, c.nome, d.nome`,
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
        `SELECT cx.id, cx.congregacao_id, d.nome AS departamento,
                coalesce(sum(${SINAL}) FILTER (WHERE l.data < $2::date), 0)::float8 AS saldo_anterior,
                coalesce(sum(${ENTRA}) FILTER (WHERE ${NO_MES("l.data", "$2")}), 0)::float8 AS entradas,
                coalesce(sum(${SAI}) FILTER (WHERE ${NO_MES("l.data", "$2")}), 0)::float8 AS saidas,
                (count(l.id) FILTER (WHERE ${NO_MES("l.data", "$2")}))::int AS movimentos,
                f.mes IS NOT NULL AS fechado, f.aprovado_em IS NOT NULL AS aprovado
           FROM caixas cx JOIN departamentos d ON d.id = cx.departamento_id
           LEFT JOIN lancamentos l ON l.caixa_id = cx.id
           LEFT JOIN fechamentos f ON f.caixa_id = cx.id AND f.mes = $2::date
          WHERE cx.igreja_id = $1::uuid AND ($3::uuid IS NULL OR cx.congregacao_id = $3::uuid)
          GROUP BY cx.id, d.nome, f.mes, f.aprovado_em ORDER BY d.nome`,
        [igreja, inicio, alvo],
      );
      // O estorno de um repasse desconta do mês em que foi feito, como nos outros totais.
      const repasses = await db.query<{ de: string; para: string; total: number }>(
        `SELECT cs.congregacao_id AS de, ce.congregacao_id AS para,
                sum(CASE WHEN s.estorno_de IS NULL THEN s.valor ELSE -s.valor END)::float8 AS total
           FROM lancamentos s JOIN caixas cs ON cs.id = s.caixa_id
           JOIN lancamentos e ON e.repasse_id = s.repasse_id AND e.tipo = 'entrada' JOIN caixas ce ON ce.id = e.caixa_id
          WHERE cs.igreja_id = $1::uuid AND s.tipo = 'saida' AND ${NO_MES("s.data", "$2")} GROUP BY 1, 2`,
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
      if (!(d.categoria in CATEGORIAS[d.tipo]) || d.categoria === "repasse") throw new ErroHttp(400, "Escolha uma categoria da lista.");
      if (d.tipo === "saida" && !comprovante) throw new ErroHttp(400, "Anexe o comprovante da saída: uma foto do recibo ou o PDF.");
      return db.tx(async (tx) => {
        await exigirTesoureiro(tx, id);
        await travar(tx, [id]);
        await exigirAberto(tx, id, d.data);
        if (d.conta_fixa_id) {
          if (d.tipo !== "saida") throw new ErroHttp(400, "Conta fixa é sempre uma saída.");
          const [cf] = await tx.query("SELECT 1 FROM contas_fixas WHERE id = $1::uuid AND caixa_id = $2::uuid AND ativa", [d.conta_fixa_id, id]);
          if (!cf) throw new ErroHttp(404, "Conta fixa não encontrada.");
        }
        if (d.tipo === "saida") await exigirSaldo(tx, id, d.valor);
        const [l] = await tx.query<{ id: string }>(
          `INSERT INTO lancamentos (caixa_id, tipo, data, valor, categoria, forma, descricao, conta_fixa_id, comprovante, comprovante_tipo,
                                    lancado_por, lancado_por_nome)
           VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8::uuid, $9, $10, $11, $12) RETURNING id`,
          [id, d.tipo, d.data, d.valor, d.categoria, d.forma, d.descricao, d.conta_fixa_id, comprovante?.dados ?? null, comprovante?.tipo ?? null,
            quem.id, await meuNome(tx)],
        );
        return l!;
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
          ? await tx.query<{ id: string; caixa_id: string; tipo: Tipo; valor: number; categoria: string; forma: Forma }>(
              "SELECT id, caixa_id, tipo, valor::float8 AS valor, categoria, forma FROM lancamentos WHERE repasse_id = $1 ORDER BY tipo DESC",
              [l.repasse_id],
            )
          : await tx.query<{ id: string; caixa_id: string; tipo: Tipo; valor: number; categoria: string; forma: Forma }>(
              "SELECT id, caixa_id, tipo, valor::float8 AS valor, categoria, forma FROM lancamentos WHERE id = $1",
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
            `INSERT INTO lancamentos (caixa_id, tipo, data, valor, categoria, forma, descricao, estorno_de, repasse_id, lancado_por, lancado_por_nome)
             VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9::uuid, $10, $11)`,
            [p.caixa_id, p.tipo === "entrada" ? "saida" : "entrada", data, p.valor, p.categoria, p.forma, `Estorno: ${motivo}`, p.id, repasse, quem.id, nome],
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
          `SELECT c.nome || ' · ' || d.nome AS nome FROM caixas cx JOIN congregacoes c ON c.id = cx.congregacao_id
             JOIN departamentos d ON d.id = cx.departamento_id WHERE cx.id = $1::uuid AND cx.igreja_id = $2::uuid`,
          [r.destino, igreja],
        );
        if (!destino) throw new ErroHttp(404, "Caixa de destino não encontrado.");
        await travar(tx, [id, r.destino]);
        await exigirAberto(tx, id, r.data);
        await exigirAberto(tx, r.destino, r.data).catch(() => {
          throw new ErroHttp(409, `O caixa ${destino.nome} está fechado nesse mês. Use uma data depois do último fechamento dele.`);
        });
        await exigirSaldo(tx, id, r.valor);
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
      const [l] = await db.query<{ caixa_id: string; comprovante: Uint8Array | null; comprovante_tipo: string | null }>(
        `SELECT l.caixa_id, l.comprovante, l.comprovante_tipo FROM lancamentos l JOIN caixas cx ON cx.id = l.caixa_id
          WHERE l.id = $1::uuid AND cx.igreja_id = $2::uuid`,
        [lancamentoId, igreja],
      );
      const cx = l && (await caixaDe(db, l.caixa_id).catch(() => null));
      if (!l || !cx || cx.papel === "membro" || !l.comprovante || !l.comprovante_tipo) throw new ErroHttp(404, "Comprovante não encontrado.");
      return { dados: Buffer.from(l.comprovante), tipo: l.comprovante_tipo };
    },

    async novaContaFixa(id: string, c: NovaContaFixa) {
      if (!(c.categoria in CATEGORIAS.saida) || c.categoria === "repasse") throw new ErroHttp(400, "Escolha uma categoria de saída da lista.");
      await exigirTesoureiro(db, id);
      const [n] = await db.query<{ id: string }>(
        "INSERT INTO contas_fixas (caixa_id, descricao, valor, dia, categoria) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [id, c.descricao, c.valor, c.dia, c.categoria],
      );
      return n!;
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
                     WHERE ($1::uuid IS NULL OR cx.congregacao_id = $1::uuid) AND ($2::uuid IS NULL OR cx.departamento_id = $2::uuid)) AS tem`,
    [onde.congregacao ?? null, onde.departamento ?? null],
  );
  return r!.tem;
}
