import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";

export interface Compromisso {
  id: string;
  mensagem_id: string | null;
  mensagem_titulo: string | null;
  titulo: string;
  local: string;
  inicio: Date;
  fuso: string;
  lembrete_minutos: number | null;
}
export type CamposCompromisso = Pick<
  Compromisso,
  "titulo" | "local" | "mensagem_id" | "fuso" | "lembrete_minutos"
> & { inicio: string };

const CONSULTA = `
  SELECT c.id, c.mensagem_id, m.titulo AS mensagem_titulo, c.titulo, c.local, c.inicio, c.fuso, c.lembrete_minutos
    FROM compromissos c LEFT JOIN mensagens m ON m.id = c.mensagem_id
   WHERE c.usuario_id = $1`;

export function criarAgenda(db: Db, usuarioId: string) {
  const obter = async (ex: Executor, id: string) =>
    (await ex.query<Compromisso>(`${CONSULTA} AND c.id = $2`, [usuarioId, id]))[0];

  async function conferirMensagem(ex: Executor, mensagemId: string | null | undefined) {
    if (!mensagemId) return;
    const [m] = await ex.query("SELECT id FROM mensagens WHERE id = $1 AND usuario_id = $2", [mensagemId, usuarioId]);
    if (!m) throw new ErroHttp(404, "Mensagem não encontrada");
  }

  /** Se a hora de lembrar já passou, dá o lembrete por enviado: avisar na hora em que a pessoa marca não ajuda. */
  const armarLembrete = (ex: Executor, id: string) =>
    ex.query(
      `UPDATE compromissos
          SET lembrete_enviado_em =
              CASE WHEN inicio - coalesce(lembrete_minutos, 0) * interval '1 minute' <= now() THEN now() END
        WHERE id = $1`,
      [id],
    );

  return {
    listar: () => db.query<Compromisso>(`${CONSULTA} ORDER BY c.inicio`, [usuarioId]),

    criar(c: CamposCompromisso) {
      return db.tx(async (tx) => {
        await conferirMensagem(tx, c.mensagem_id);
        const [novo] = await tx.query<{ id: string }>(
          `INSERT INTO compromissos (usuario_id, mensagem_id, titulo, local, inicio, fuso, lembrete_minutos)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [usuarioId, c.mensagem_id, c.titulo, c.local, c.inicio, c.fuso, c.lembrete_minutos],
        );
        await armarLembrete(tx, novo!.id);
        return (await obter(tx, novo!.id))!;
      });
    },

    editar(id: string, c: CamposCompromisso) {
      return db.tx(async (tx) => {
        await conferirMensagem(tx, c.mensagem_id);
        const antes = await obter(tx, id);
        if (!antes) throw new ErroHttp(404, "Compromisso não encontrado");
        await tx.query(
          `UPDATE compromissos SET mensagem_id = $2, titulo = $3, local = $4, inicio = $5, fuso = $6, lembrete_minutos = $7
            WHERE id = $1`,
          [id, c.mensagem_id, c.titulo, c.local, c.inicio, c.fuso, c.lembrete_minutos],
        );
        // Mudar só o título ou o local não manda o lembrete outra vez.
        if (antes.inicio.getTime() !== Date.parse(c.inicio) || antes.lembrete_minutos !== c.lembrete_minutos) {
          await armarLembrete(tx, id);
        }
        return (await obter(tx, id))!;
      });
    },

    async excluir(id: string) {
      const [linha] = await db.query("DELETE FROM compromissos WHERE id = $1 AND usuario_id = $2 RETURNING id", [id, usuarioId]);
      if (!linha) throw new ErroHttp(404, "Compromisso não encontrado");
    },
  };
}
