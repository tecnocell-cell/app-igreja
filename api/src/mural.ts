import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { Vinculo } from "./igrejas.js";

export interface Publicacao {
  id: string;
  tipo: "aviso" | "evento";
  titulo: string;
  texto: string;
  inicio: string | null;
  local: string;
  fixado: boolean;
  criado_em: string;
  congregacao_id: string | null;
  departamento_id: string | null;
  /** "Toda a igreja", "Sede" ou "Jovens · Sede". */
  onde: string;
  autor: string;
  pode_apagar: boolean;
}
export interface Escopo {
  congregacao_id: string | null;
  departamento_id: string | null;
  nome: string;
}
export interface NovaPublicacao {
  tipo: "aviso" | "evento";
  titulo: string;
  texto: string;
  inicio: string | null;
  local: string;
  fixado: boolean;
  congregacao_id: string | null;
  departamento_id: string | null;
}

/** Um evento continua na lista até seis horas depois de começar. */
const AINDA_VALE = "now() - interval '6 hours'";

/**
 * Quem vê: a igreja toda vê o que não tem congregação; a congregação, o que é dela; o departamento,
 * o que é dele. O pastor vê tudo da congregação dele, e a administração, tudo da igreja.
 * Quem publica: a administração em qualquer lugar; o pastor na congregação dele; o líder no departamento dele.
 */
export function criarMural(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja, congregacao, papel, departamentos } = quem.vinculo;
  const admin = papel === "admin";
  const pastor = papel === "pastor";
  const meus = departamentos.map((d) => d.id);

  const podePublicar = (c: string | null, d: string | null) => {
    if (admin) return true;
    if (c !== congregacao.id) return false;
    if (d === null) return pastor;
    return pastor || departamentos.some((x) => x.id === d && x.lider);
  };

  /** Condição de quem vê, com os parâmetros $1 (igreja), $2 (congregação) e $3 (departamentos). */
  // Os três parâmetros aparecem sempre, para o banco saber o tipo de cada um.
  const visivel = "$2::uuid IS NOT NULL AND $3::uuid[] IS NOT NULL AND " + (admin
    ? "p.igreja_id = $1"
    : pastor
      ? "p.igreja_id = $1 AND (p.congregacao_id IS NULL OR p.congregacao_id = $2)"
      : `p.igreja_id = $1 AND (p.congregacao_id IS NULL OR p.congregacao_id = $2)
         AND (p.departamento_id IS NULL OR p.departamento_id = ANY($3::uuid[]))`);

  async function exigirDepartamento(id: string) {
    const [d] = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM departamentos WHERE id = $1 AND igreja_id = $2", [id, igreja.id]);
    if (!d || !(admin || pastor || meus.includes(id))) throw new ErroHttp(404, "Departamento não encontrado.");
    return d;
  }

  return {
    async escopos(): Promise<Escopo[]> {
      const congs = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM congregacoes WHERE igreja_id = $1 ORDER BY sede DESC, nome", [igreja.id]);
      const deps = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM departamentos WHERE igreja_id = $1 ORDER BY nome", [igreja.id]);
      if (admin) {
        return [
          { congregacao_id: null, departamento_id: null, nome: "Toda a igreja" },
          ...congs.map((c) => ({ congregacao_id: c.id, departamento_id: null, nome: c.nome })),
          ...deps.map((d) => ({ congregacao_id: null, departamento_id: d.id, nome: `${d.nome} (toda a igreja)` })),
        ];
      }
      const daqui = (d: { id: string; nome: string }) => ({ congregacao_id: congregacao.id, departamento_id: d.id, nome: `${d.nome} · ${congregacao.nome}` });
      if (pastor) return [{ congregacao_id: congregacao.id, departamento_id: null, nome: congregacao.nome }, ...deps.map(daqui)];
      return departamentos.filter((d) => d.lider).map(daqui);
    },

    async listar(departamentoId?: string): Promise<Publicacao[]> {
      if (departamentoId) await exigirDepartamento(departamentoId);
      const linhas = await db.query<Omit<Publicacao, "onde" | "autor" | "pode_apagar"> & { cn: string | null; dn: string | null; autor_id: string | null; autor: string | null }>(
        `SELECT p.id, p.tipo, p.titulo, p.texto, p.inicio, p.local, p.fixado, p.criado_em, p.congregacao_id, p.departamento_id,
                c.nome AS cn, d.nome AS dn, p.autor_id, u.nome AS autor
           FROM publicacoes p
           LEFT JOIN congregacoes c ON c.id = p.congregacao_id
           LEFT JOIN departamentos d ON d.id = p.departamento_id
           LEFT JOIN usuarios u ON u.id = p.autor_id
          WHERE ${visivel} AND (p.tipo = 'aviso' OR p.inicio > ${AINDA_VALE})
            AND ($4::uuid IS NULL OR p.departamento_id = $4)
          ORDER BY p.tipo = 'evento', p.inicio, p.fixado DESC, p.criado_em DESC
          LIMIT 100`,
        [igreja.id, congregacao.id, meus, departamentoId ?? null],
      );
      return linhas.map(({ cn, dn, autor_id, autor, ...p }) => ({
        ...p,
        onde: [dn, cn].filter(Boolean).join(" · ") || "Toda a igreja",
        autor: autor ?? "",
        pode_apagar: autor_id === quem.id || podePublicar(p.congregacao_id, p.departamento_id),
      }));
    },

    async publicar(nova: NovaPublicacao) {
      if (!podePublicar(nova.congregacao_id, nova.departamento_id)) {
        throw new ErroHttp(403, "Você não pode publicar neste lugar.");
      }
      if (nova.congregacao_id) {
        const [c] = await db.query("SELECT 1 FROM congregacoes WHERE id = $1 AND igreja_id = $2", [nova.congregacao_id, igreja.id]);
        if (!c) throw new ErroHttp(404, "Congregação não encontrada.");
      }
      if (nova.departamento_id) {
        const [d] = await db.query("SELECT 1 FROM departamentos WHERE id = $1 AND igreja_id = $2", [nova.departamento_id, igreja.id]);
        if (!d) throw new ErroHttp(404, "Departamento não encontrado.");
      }
      const [p] = await db.query<{ id: string }>(
        `INSERT INTO publicacoes (igreja_id, congregacao_id, departamento_id, autor_id, tipo, titulo, texto, inicio, local, fixado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
        [igreja.id, nova.congregacao_id, nova.departamento_id, quem.id, nova.tipo, nova.titulo, nova.texto,
          nova.tipo === "evento" ? nova.inicio : null, nova.local, nova.fixado],
      );
      return p!;
    },

    async apagar(id: string) {
      const [p] = await db.query<{ congregacao_id: string | null; departamento_id: string | null; autor_id: string | null }>(
        `SELECT p.congregacao_id, p.departamento_id, p.autor_id FROM publicacoes p WHERE p.id = $4 AND ${visivel}`,
        [igreja.id, congregacao.id, meus, id],
      );
      if (!p) throw new ErroHttp(404, "Publicação não encontrada.");
      if (p.autor_id !== quem.id && !podePublicar(p.congregacao_id, p.departamento_id)) throw new ErroHttp(403, "Só quem publicou ou a liderança apaga.");
      await db.query("DELETE FROM publicacoes WHERE id = $1", [id]);
    },

    /** A página do departamento. A lista de pessoas é só para a liderança. */
    async departamento(id: string) {
      const d = await exigirDepartamento(id);
      const lider = departamentos.some((x) => x.id === id && x.lider);
      let pessoas: { nome: string; email: string; lider: boolean; congregacao: string }[] | null = null;
      if (admin || pastor || lider) {
        pessoas = await db.query(
          `SELECT u.nome, u.email, md.lider, c.nome AS congregacao
             FROM membros_departamentos md
             JOIN membros m ON m.usuario_id = md.usuario_id
             JOIN usuarios u ON u.id = md.usuario_id
             JOIN congregacoes c ON c.id = m.congregacao_id
            WHERE md.departamento_id = $1 AND m.situacao = 'ativo' AND ($2::uuid IS NULL OR m.congregacao_id = $2)
            ORDER BY md.lider DESC, coalesce(nullif(u.nome, ''), u.email)`,
          [id, admin ? null : congregacao.id],
        );
      }
      return { ...d, lider, pessoas };
    },
  };
}
