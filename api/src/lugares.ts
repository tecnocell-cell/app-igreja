import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { Funcao } from "./acessos.js";

/* O que visitantes, oração, escalas e presença têm em comum: em que congregação e departamento a pessoa cuida do assunto. */

export interface Lugar {
  id: string;
  nome: string;
  /** Pode cuidar da congregação inteira, sem escolher departamento. */
  geral: boolean;
  departamentos: { id: string; nome: string }[];
}

/** As congregações, com a sede primeiro, e os departamentos em que a regra deixa. As que ficam sem nada não aparecem. */
export async function lugaresDe(db: Db, igreja: string, pode: (congregacao: string, departamento: string | null) => boolean): Promise<Lugar[]> {
  const congregacoes = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM congregacoes WHERE igreja_id = $1 ORDER BY sede DESC, nome", [igreja]);
  const departamentos = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM departamentos WHERE igreja_id = $1 ORDER BY nome", [igreja]);
  return congregacoes
    .map((c) => ({ ...c, geral: pode(c.id, null), departamentos: departamentos.filter((d) => pode(c.id, d.id)) }))
    .filter((c) => c.geral || c.departamentos.length);
}

/** O lugar precisa existir nesta igreja, além de a regra deixar. */
export async function exigirLugar(db: Db, igreja: string, congregacao: string, departamento: string | null) {
  const [c] = await db.query("SELECT 1 FROM congregacoes WHERE id = $1 AND igreja_id = $2", [congregacao, igreja]);
  if (!c) throw new ErroHttp(404, "Congregação não encontrada.");
  if (!departamento) return;
  const [d] = await db.query("SELECT 1 FROM departamentos WHERE id = $1 AND igreja_id = $2", [departamento, igreja]);
  if (!d) throw new ErroHttp(404, "Departamento não encontrado.");
}

/** Quem está ativo ali. Só o nome: contatos e ficha continuam com a secretaria. */
export const pessoasDoLugar = (db: Db, igreja: string, congregacao: string, departamento: string | null) =>
  db.query<{ id: string; nome: string }>(
    `SELECT u.id, coalesce(nullif(u.nome, ''), f.nome_completo, 'Sem nome') AS nome
       FROM membros m JOIN usuarios u ON u.id = m.usuario_id LEFT JOIN fichas f ON f.usuario_id = u.id
      WHERE m.igreja_id = $1 AND m.congregacao_id = $2 AND m.situacao = 'ativo'
        AND ($3::uuid IS NULL
             OR EXISTS (SELECT 1 FROM membros_departamentos md WHERE md.usuario_id = u.id AND md.departamento_id = $3)
             OR EXISTS (SELECT 1 FROM funcoes x WHERE x.usuario_id = u.id AND x.funcao = 'lider' AND x.departamento_id = $3 AND x.congregacao_id = $2))
      ORDER BY 2, 1`,
    [igreja, congregacao, departamento],
  );

/** Quem deve ficar sabendo: as pessoas com estas funções ali ou, se não houver ninguém, o pastor presidente. */
export async function equipeDe(db: Db, igreja: string, congregacao: string, funcoes: Funcao[], menos?: string) {
  const lista = await db.query<{ id: string; presidente: boolean }>(
    `SELECT DISTINCT f.usuario_id AS id, f.funcao = 'presidente' AS presidente
       FROM funcoes f JOIN membros m ON m.usuario_id = f.usuario_id AND m.situacao = 'ativo'
      WHERE f.igreja_id = $1 AND (f.funcao = 'presidente' OR (f.congregacao_id = $2 AND f.funcao = ANY($3::text[])))`,
    [igreja, congregacao, funcoes],
  );
  const locais = lista.filter((p) => !p.presidente);
  return [...new Set((locais.length ? locais : lista).map((p) => p.id))].filter((id) => id !== menos);
}
