import type { Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import { tipoDaImagem } from "./site.js";

/** Muda quando a foto muda; entra no endereço da imagem. Usar com "LEFT JOIN fotos_membros foto". */
export const VERSAO_DA_FOTO = "(extract(epoch FROM foto.atualizado_em) * 1000)::bigint::text";

/** Guarda ou tira (null) a foto. Devolve a versão nova. */
export async function salvarFoto(ex: Executor, usuarioId: string, base64: string | null): Promise<{ foto: string | null }> {
  if (base64 === null) {
    await ex.query("DELETE FROM fotos_membros WHERE usuario_id = $1", [usuarioId]);
    return { foto: null };
  }
  const dados = Buffer.from(base64, "base64");
  const tipo = tipoDaImagem(dados);
  if (!tipo) throw new ErroHttp(400, "Use uma foto PNG, JPG ou WebP.");
  const [f] = await ex.query<{ foto: string }>(
    `INSERT INTO fotos_membros AS foto (usuario_id, tipo, dados) VALUES ($1, $2, $3)
     ON CONFLICT (usuario_id) DO UPDATE SET tipo = excluded.tipo, dados = excluded.dados, atualizado_em = clock_timestamp()
     RETURNING ${VERSAO_DA_FOTO} AS foto`,
    [usuarioId, tipo, dados],
  );
  return f!;
}
export async function versaoDaFoto(ex: Executor, usuarioId: string) {
  const [f] = await ex.query<{ foto: string }>(`SELECT ${VERSAO_DA_FOTO} AS foto FROM fotos_membros foto WHERE usuario_id = $1`, [usuarioId]);
  return f?.foto ?? null;
}
export async function lerFoto(ex: Executor, usuarioId: string) {
  const [f] = await ex.query<{ tipo: string; dados: Uint8Array }>("SELECT tipo, dados FROM fotos_membros WHERE usuario_id = $1", [usuarioId]);
  return f && { tipo: f.tipo, dados: Buffer.from(f.dados) };
}
