import { mkdir, readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

export interface Executor {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Executa vários comandos de uma vez, sem parâmetros. */
  exec(sql: string): Promise<void>;
}

export interface Db extends Executor {
  tx<T>(fn: (tx: Executor) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

const raizApi = fileURLToPath(new URL("..", import.meta.url));

export async function abrirPostgres(url: string): Promise<Db> {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: url });
  // Sem este ouvinte, a queda de uma conexão ociosa derruba o processo.
  pool.on("error", (erro) => console.error("Conexão ociosa com o banco caiu:", erro.message));

  const executor = (alvo: Pick<typeof pool, "query">): Executor => ({
    query: async <T>(sql: string, params: unknown[] = []) => (await alvo.query(sql, params)).rows as T[],
    exec: async (sql) => void (await alvo.query(sql)),
  });

  return {
    ...executor(pool),
    async tx(fn) {
      const cliente = await pool.connect();
      try {
        await cliente.query("BEGIN");
        const resultado = await fn(executor(cliente));
        await cliente.query("COMMIT");
        return resultado;
      } catch (erro) {
        await cliente.query("ROLLBACK").catch(() => {});
        throw erro;
      } finally {
        cliente.release();
      }
    },
    close: () => pool.end(),
  };
}

/** Postgres embutido. Sem `pasta`, fica só em memória (testes). */
export async function abrirPglite(pasta?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (pasta) await mkdir(pasta, { recursive: true });
  const pglite = pasta ? await PGlite.create(pasta) : await PGlite.create();

  const executor = (alvo: Pick<typeof pglite, "query" | "exec">): Executor => ({
    query: async <T>(sql: string, params: unknown[] = []) => (await alvo.query<T>(sql, params)).rows,
    exec: async (sql) => void (await alvo.exec(sql)),
  });

  return {
    ...executor(pglite),
    tx: (fn) => pglite.transaction((tx) => fn(executor(tx))),
    close: () => pglite.close(),
  };
}

export function abrirBanco(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return abrirPostgres(url);
  if (process.env.NODE_ENV === "production") {
    throw new Error("Defina DATABASE_URL: o banco embutido é só para desenvolvimento.");
  }
  return abrirPglite(process.env.PASTA_DADOS ?? path.join(raizApi, ".dados"));
}

export async function migrar(db: Db): Promise<string[]> {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS _migracoes (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())",
  );
  const pasta = path.join(raizApi, "migrations");
  const arquivos = (await readdir(pasta)).filter((nome) => nome.endsWith(".sql")).sort();
  const feitas = new Set((await db.query<{ nome: string }>("SELECT nome FROM _migracoes")).map((m) => m.nome));

  const novas = arquivos.filter((nome) => !feitas.has(nome));
  for (const nome of novas) {
    const sql = await readFile(path.join(pasta, nome), "utf8");
    await db.tx(async (tx) => {
      await tx.exec(sql);
      await tx.query("INSERT INTO _migracoes (nome) VALUES ($1)", [nome]);
    });
  }
  return novas;
}
