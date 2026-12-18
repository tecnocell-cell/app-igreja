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
  const cookie = r.headers.get("set-cookie")?.split(";")[0] ?? "";
  if (r.status === 201) {
    await preencherFicha(base, cookie);
    await db.query("UPDATE membros SET situacao = 'ativo' WHERE usuario_id = $1 AND situacao = 'pendente'", [corpo.id]);
    await db.query(
      "INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id) SELECT igreja_id, usuario_id, 'pregador', congregacao_id FROM membros WHERE usuario_id = $1",
      [corpo.id],
    );
  }
  return { status: r.status, corpo, cookie };
}

/** Uma ficha válida, para os testes que não são sobre a ficha. */
export const FICHA = {
  nome_completo: "Pessoa de Teste",
  celular: "(11) 98765-4321",
  cep: "01001-000",
  logradouro: "Praça da Sé",
  numero: "1",
  bairro: "Sé",
  cidade: "São Paulo",
  uf: "SP",
  termo: true,
};

/** Preenche a ficha da conta, como a pessoa faz logo depois de criar. */
export async function preencherFicha(base: string, cookie: string, ficha: object = FICHA) {
  const r = await fetch(`${base}/conta/ficha`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(ficha),
  });
  if (r.status !== 204) throw new Error(`Ficha recusada: ${r.status} ${await r.text()}`);
}
