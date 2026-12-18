import type { Db } from "../src/db.js";

/**
 * Cria uma conta como alguém que recebeu o código da sede e já foi aprovado como pregador.
 * A primeira conta do banco não usa código: ela cria a igreja e fica na administração.
 */
export async function cadastrar(db: Db, base: string, email: string, senha = "12345678") {
  const [sede] = await db.query<{ convite: string }>("SELECT convite FROM congregacoes WHERE sede ORDER BY criado_em LIMIT 1");
  const r = await fetch(`${base}/conta`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha, convite: sede?.convite }),
  });
  const corpo = await r.json();
  if (r.status === 201) {
    await db.query("UPDATE membros SET situacao = 'ativo' WHERE usuario_id = $1 AND situacao = 'pendente'", [corpo.id]);
    await db.query(
      "INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id) SELECT igreja_id, usuario_id, 'pregador', congregacao_id FROM membros WHERE usuario_id = $1",
      [corpo.id],
    );
  }
  return { status: r.status, corpo, cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
