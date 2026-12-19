import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";

export interface CamposLicao {
  titulo: string;
  data: string | null;
  texto_aureo: string;
  leitura: string;
  texto: string;
  notas: string;
  dada: boolean;
}
export type NovaLicao = Pick<CamposLicao, "titulo" | "texto"> & Partial<CamposLicao>;
export type Licao = CamposLicao & { id: string; revista_id: string; ordem: number; atualizado_em: Date };
/** O texto fica de fora: uma revista inteira passa de 200 mil letras. */
export type LicaoResumo = Omit<Licao, "texto" | "notas">;
export interface CamposRevista {
  titulo: string;
  turma: string;
  tema: string;
  trimestre: string;
  comentarista: string;
}
export type NovaRevista = Pick<CamposRevista, "titulo" | "turma"> & Partial<CamposRevista>;
export type Revista = CamposRevista & { id: string; licoes: LicaoResumo[] };

// A data vai como texto: virar Date no servidor poderia mudar o dia por causa do fuso.
const RESUMO = "l.id, l.revista_id, l.ordem, l.titulo, l.data::text AS data, l.texto_aureo, l.leitura, l.dada, l.atualizado_em";
const COMPLETA = `${RESUMO}, l.texto, l.notas`;
const MAXIMO_POR_REVISTA = 200;

const revistaNaoEncontrada = () => new ErroHttp(404, "Revista não encontrada");
const licaoNaoEncontrada = () => new ErroHttp(404, "Lição não encontrada");
/** O PostgreSQL não guarda o caractere nulo, que alguns PDFs trazem. */
const limpar = (valor: unknown) => (typeof valor === "string" ? valor.replace(/\0/g, "") : valor);

/** Os nomes das colunas vêm dos esquemas estritos (esquemas.ts), nunca direto do corpo da requisição. */
function atribuicoes(campos: object, primeiro: number) {
  const entradas = Object.entries(campos).filter(([, valor]) => valor !== undefined);
  return { sql: entradas.map(([coluna], i) => `${coluna} = $${i + primeiro}`).join(", "), valores: entradas.map(([, v]) => limpar(v)) };
}

export function criarEscola(db: Db, usuarioId: string) {
  async function ler(ex: Executor, id?: string): Promise<Revista[]> {
    const filtro = id ? " AND r.id = $2" : "";
    const valores = id ? [usuarioId, id] : [usuarioId];
    const revistas = await ex.query<Omit<Revista, "licoes">>(
      `SELECT r.id, r.titulo, r.turma, r.tema, r.trimestre, r.comentarista FROM revistas r WHERE r.usuario_id = $1${filtro} ORDER BY r.criado_em DESC, r.id`,
      valores,
    );
    const licoes = await ex.query<LicaoResumo>(
      `SELECT ${RESUMO} FROM licoes l JOIN revistas r ON r.id = l.revista_id WHERE r.usuario_id = $1${filtro} ORDER BY l.ordem`,
      valores,
    );
    return revistas.map((r) => ({ ...r, licoes: licoes.filter((l) => l.revista_id === r.id) }));
  }

  async function obter(ex: Executor, id: string) {
    const [licao] = await ex.query<Licao>(
      `SELECT ${COMPLETA} FROM licoes l JOIN revistas r ON r.id = l.revista_id WHERE r.usuario_id = $1 AND l.id = $2`,
      [usuarioId, id],
    );
    if (!licao) throw licaoNaoEncontrada();
    return licao;
  }

  async function acrescentar(tx: Executor, revistaId: string, licoes: NovaLicao[]) {
    const [{ ultima, total }] = (await tx.query<{ ultima: number; total: number }>(
      "SELECT coalesce(max(ordem), 0)::int AS ultima, count(*)::int AS total FROM licoes WHERE revista_id = $1",
      [revistaId],
    )) as [{ ultima: number; total: number }];
    if (total + licoes.length > MAXIMO_POR_REVISTA) throw new ErroHttp(409, `Uma revista guarda até ${MAXIMO_POR_REVISTA} lições.`);
    for (const [i, l] of licoes.entries()) {
      await tx.query(
        `INSERT INTO licoes (revista_id, ordem, titulo, data, texto_aureo, leitura, texto, notas, dada)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [revistaId, ultima + i + 1, l.titulo, l.data ?? null, l.texto_aureo ?? "", l.leitura ?? "", l.texto, l.notas ?? "", l.dada ?? false].map(limpar),
      );
    }
  }

  return {
    listar: () => ler(db),
    obter: (id: string) => obter(db, id),

    criar(campos: NovaRevista, licoes: NovaLicao[]) {
      return db.tx(async (tx) => {
        const [nova] = await tx.query<{ id: string }>(
          "INSERT INTO revistas (usuario_id, titulo, turma, tema, trimestre, comentarista) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
          [usuarioId, campos.titulo, campos.turma, campos.tema ?? "", campos.trimestre ?? "", campos.comentarista ?? ""].map(limpar),
        );
        await acrescentar(tx, nova!.id, licoes);
        return (await ler(tx, nova!.id))[0]!;
      });
    },

    juntar(id: string, licoes: NovaLicao[]) {
      return db.tx(async (tx) => {
        // Trava a revista: duas importações ao mesmo tempo não podem repetir a ordem.
        const [revista] = await tx.query("SELECT id FROM revistas WHERE id = $1 AND usuario_id = $2 FOR UPDATE", [id, usuarioId]);
        if (!revista) throw revistaNaoEncontrada();
        await acrescentar(tx, id, licoes);
        return (await ler(tx, id))[0]!;
      });
    },

    async editar(id: string, campos: Partial<CamposRevista>) {
      const { sql, valores } = atribuicoes(campos, 3);
      const [linha] = await db.query(`UPDATE revistas SET ${sql} WHERE id = $1 AND usuario_id = $2 RETURNING id`, [id, usuarioId, ...valores]);
      if (!linha) throw revistaNaoEncontrada();
      return (await ler(db, id))[0]!;
    },

    async excluir(id: string) {
      const [linha] = await db.query("DELETE FROM revistas WHERE id = $1 AND usuario_id = $2 RETURNING id", [id, usuarioId]);
      if (!linha) throw revistaNaoEncontrada();
    },

    async editarLicao(id: string, campos: Partial<CamposLicao>) {
      const { sql, valores } = atribuicoes(campos, 3);
      const [linha] = await db.query(
        `UPDATE licoes SET ${sql}, atualizado_em = now()
          WHERE id = $1 AND revista_id IN (SELECT id FROM revistas WHERE usuario_id = $2) RETURNING id`,
        [id, usuarioId, ...valores],
      );
      if (!linha) throw licaoNaoEncontrada();
      return obter(db, id);
    },

    async excluirLicao(id: string) {
      const [linha] = await db.query(
        "DELETE FROM licoes WHERE id = $1 AND revista_id IN (SELECT id FROM revistas WHERE usuario_id = $2) RETURNING id",
        [id, usuarioId],
      );
      if (!linha) throw licaoNaoEncontrada();
    },

    plano: async () => (await db.query<{ plano: unknown }>("SELECT plano FROM planos_estudo WHERE usuario_id = $1", [usuarioId]))[0]?.plano ?? null,
    guardarPlano: (plano: object) =>
      db.query(
        "INSERT INTO planos_estudo (usuario_id, plano) VALUES ($1, $2::jsonb) ON CONFLICT (usuario_id) DO UPDATE SET plano = excluded.plano",
        [usuarioId, JSON.stringify(plano)],
      ),
  };
}
