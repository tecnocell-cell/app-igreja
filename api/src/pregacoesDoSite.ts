import type { z } from "zod";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { pregacaoDoSite } from "./esquemasRegistros.js";

export interface PregacaoPublica { id: string; titulo: string; pregador: string; data: string; referencia: string; resumo: string; url: string }
type Dados = z.output<typeof pregacaoDoSite>;
const CAMPOS = "id, titulo, pregador, to_char(data, 'YYYY-MM-DD') AS data, referencia, resumo, url";

export const lerPregacoes = (db: Db, igreja: string, limite = 300) =>
  db.query<PregacaoPublica>(`SELECT ${CAMPOS} FROM site_pregacoes p WHERE igreja_id = $1 AND no_ar ORDER BY p.data DESC, criado_em DESC LIMIT $2`, [igreja, limite]);

/** Quem chama já conferiu que a pessoa cuida do site. */
export function criarPregacoes(db: Db, igreja: string) {
  const valores = (p: Dados) => [p.titulo, p.pregador, p.data, p.referencia, p.resumo, p.url, p.no_ar];
  const achar = (linhas: unknown[]) => { if (!linhas.length) throw new ErroHttp(404, "Pregação não encontrada."); };
  return {
    listar: () => db.query(`SELECT ${CAMPOS}, no_ar FROM site_pregacoes p WHERE igreja_id = $1 ORDER BY p.data DESC, criado_em DESC LIMIT 1000`, [igreja]),
    async criar(p: Dados) {
      const [nova] = await db.query<{ id: string }>("INSERT INTO site_pregacoes (igreja_id, titulo, pregador, data, referencia, resumo, url, no_ar) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id", [igreja, ...valores(p)]);
      return nova!;
    },
    async editar(id: string, p: Dados) {
      achar(await db.query("UPDATE site_pregacoes SET titulo = $3, pregador = $4, data = $5, referencia = $6, resumo = $7, url = $8, no_ar = $9 WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja, ...valores(p)]));
    },
    async excluir(id: string) {
      achar(await db.query("DELETE FROM site_pregacoes WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja]));
    },
  };
}
