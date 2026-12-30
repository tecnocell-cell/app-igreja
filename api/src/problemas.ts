import { createHash } from "node:crypto";
import { z } from "zod";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";

const texto = (maximo: number) => z.string().trim().max(maximo, "O texto passou do limite");
export const relato = z.strictObject({ texto: texto(2_000).min(3, "Conte o que aconteceu"), tela: texto(300).default("") });
export const falha = z.strictObject({ texto: texto(500).min(1), tela: texto(300).default(""), detalhe: texto(4_000).default("") });
export const situacao = z.strictObject({ resolvido: z.boolean() });

/** As falhas automáticas somem depois deste tempo sem acontecer. */
const DIAS_GUARDADAS = 90;
/** Um defeito que muda de texto a cada vez não pode encher o banco. */
const MAXIMO_DE_FALHAS = 500;

/** Tira o que pode ser de alguém: e-mails, números longos e os códigos dos registros. */
export const semDadosPessoais = (t: string) =>
  t
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[e-mail]")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "[código]")
    .replace(/\d[\d\s().-]{6,}\d/g, "[número]");
/** Só o caminho: o que vem depois do "?" pode ser um nome buscado. */
export const soACaminho = (t: string) => semDadosPessoais(t.split(/[?#]/)[0]!);

interface Falha { origem: "tela" | "servidor"; igreja: string | null; texto: string; tela: string; aparelho: string; detalhe: string }

/** Nunca lança: anotar uma falha não pode causar outra. */
export async function anotarFalha(db: Db, f: Falha) {
  try {
    const limpo = { texto: semDadosPessoais(f.texto).slice(0, 500), tela: soACaminho(f.tela).slice(0, 300), detalhe: semDadosPessoais(f.detalhe).slice(0, 4_000) };
    const assinatura = createHash("sha256").update([f.origem, limpo.tela, limpo.texto].join("\n")).digest("hex");
    // Uma falha dada como resolvida que volta a acontecer reabre sozinha.
    await db.query(
      `INSERT INTO problemas (igreja_id, origem, texto, tela, aparelho, detalhe, assinatura)
       SELECT $1, $2, $3, $4, $5, $6, $7
        WHERE EXISTS (SELECT 1 FROM problemas WHERE assinatura = $7) OR (SELECT count(*) FROM problemas WHERE origem <> 'pessoa') < ${MAXIMO_DE_FALHAS}
       ON CONFLICT (assinatura) DO UPDATE SET vezes = problemas.vezes + 1, ultima_em = now(), aparelho = excluded.aparelho, detalhe = excluded.detalhe, resolvido_em = NULL`,
      [f.igreja, f.origem, limpo.texto, limpo.tela, f.aparelho, limpo.detalhe, assinatura],
    );
  } catch (erro) {
    console.error("Falha não anotada:", (erro as Error).message);
  }
}

export async function contarProblema(db: Db, quem: { id: string; igreja: string }, r: z.output<typeof relato>, aparelho: string) {
  await db.query("INSERT INTO problemas (igreja_id, usuario_id, origem, texto, tela, aparelho) VALUES ($1, $2, 'pessoa', $3, $4, $5)", [
    quem.igreja, quem.id, r.texto, soACaminho(r.tela), aparelho,
  ]);
}

/** `igreja` limita a uma igreja; quem cuida do sistema inteiro passa null. */
export function criarProblemas(db: Db, igreja: string | null) {
  const DAQUI = "($1::uuid IS NULL OR p.igreja_id = $1 OR p.igreja_id IS NULL)";
  return {
    async listar() {
      await db.query(`DELETE FROM problemas WHERE origem <> 'pessoa' AND ultima_em < now() - interval '${DIAS_GUARDADAS} days'`);
      return db.query(
        `SELECT p.id, p.origem, p.texto, p.tela, p.aparelho, p.detalhe, p.vezes, p.primeira_em, p.ultima_em, p.resolvido_em, nullif(u.nome, '') AS nome
           FROM problemas p LEFT JOIN usuarios u ON u.id = p.usuario_id WHERE ${DAQUI}
          ORDER BY p.resolvido_em IS NOT NULL, p.origem = 'pessoa' DESC, p.ultima_em DESC LIMIT 500`,
        [igreja],
      );
    },
    async abertos() {
      const [n] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM problemas p WHERE p.resolvido_em IS NULL AND ${DAQUI}`, [igreja]);
      return n!.n;
    },
    async resolver(id: string, resolvido: boolean) {
      const [p] = await db.query(`UPDATE problemas p SET resolvido_em = CASE WHEN $3 THEN now() END WHERE p.id = $2 AND ${DAQUI} RETURNING p.id`, [igreja, id, resolvido]);
      if (!p) throw new ErroHttp(404, "Problema não encontrado.");
    },
  };
}
