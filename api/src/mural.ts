import { randomUUID } from "node:crypto";
import type { z } from "zod";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import { acessoDe } from "./acessos.js";
import type { Vinculo } from "./igrejas.js";
import type { inscricaoDoEvento } from "./esquemas.js";
import { guardarRegras } from "./eventos.js";
import { quando, type Aviso } from "./lembretes.js";

export interface Publicacao {
  id: string;
  tipo: "aviso" | "evento";
  titulo: string;
  texto: string;
  inicio: string | null;
  local: string;
  fixado: boolean;
  publica: boolean;
  criado_em: string;
  congregacao_id: string | null;
  departamento_id: string | null;
  /** "Toda a igreja", "Sede" ou "Jovens · Sede". */
  onde: string;
  autor: string;
  pode_apagar: boolean;
  /** O evento recebe inscrições. */
  inscricao: boolean;
  /** Do evento que se repete, as datas que vêm depois desta. */
  outras_datas: { id: string; inicio: string }[];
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
  publica: boolean;
  fuso: string;
  congregacao_id: string | null;
  departamento_id: string | null;
  inscricao: z.output<typeof inscricaoDoEvento> | null;
  /** Avisar na véspera quem vê o evento. */
  lembrar: boolean;
  /** As outras datas do evento que se repete. */
  repetir: string[];
}

/** Um evento continua na lista até seis horas depois de começar. */
export const AINDA_VALE = "now() - interval '6 hours'";

/** De um evento que se repete, só a próxima data: a série inteira fica na agenda. `p` é a publicação. */
export const SO_A_PROXIMA = `(p.serie IS NULL OR NOT EXISTS (SELECT 1 FROM publicacoes antes WHERE antes.serie = p.serie AND antes.inicio < p.inicio AND antes.inicio > ${AINDA_VALE}))`;

/**
 * Quem vê: a igreja toda vê o que não tem congregação; a congregação, o que é dela; o departamento,
 * o que é dele. Quem dirige uma congregação vê tudo dela, e o pastor presidente, tudo da igreja.
 * Quem publica: o presidente em qualquer lugar; o dirigente na congregação dele e nos departamentos dela;
 * o líder no departamento dele, na congregação dele.
 */
export function visaoDoMural(quem: { id: string; vinculo: Vinculo }) {
  const { igreja, congregacao, departamentos } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  const meus = departamentos.map((d) => d.id);

  const podePublicar = (c: string | null, d: string | null) => {
    if (pode.presidente) return true;
    if (!c) return false;
    return d === null ? pode.dirige(c) : pode.lidera(c, d);
  };

  /**
   * Condição de quem vê, com os parâmetros $1 (igreja), $2 (congregação da pessoa), $3 (departamentos dela)
   * e $4 (congregações que ela dirige). Os quatro aparecem sempre, para o banco saber o tipo de cada um.
   */
  const visivel = "$2::uuid IS NOT NULL AND $3::uuid[] IS NOT NULL AND $4::uuid[] IS NOT NULL AND " + (pode.presidente
    ? "p.igreja_id = $1"
    : `p.igreja_id = $1 AND (p.congregacao_id IS NULL OR p.congregacao_id = $2 OR p.congregacao_id = ANY($4::uuid[]))
       AND (p.departamento_id IS NULL OR p.departamento_id = ANY($3::uuid[])
            OR (cardinality($4::uuid[]) > 0 AND (p.congregacao_id IS NULL OR p.congregacao_id = ANY($4::uuid[]))))`);
  return { visivel, parametros: [igreja.id, congregacao.id, meus, pode.dirigidas], podePublicar };
}

export function criarMural(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja, departamentos, funcoes } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  const meus = departamentos.map((d) => d.id);
  const { visivel, parametros, podePublicar } = visaoDoMural(quem);

  async function exigirDepartamento(id: string) {
    const [d] = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM departamentos WHERE id = $1 AND igreja_id = $2", [id, igreja.id]);
    if (!d || !(pode.presidente || pode.dirigidas.length || meus.includes(id))) throw new ErroHttp(404, "Departamento não encontrado.");
    return d;
  }

  return {
    async escopos(): Promise<Escopo[]> {
      const deps = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM departamentos WHERE igreja_id = $1 ORDER BY nome", [igreja.id]);
      if (pode.presidente) {
        const congs = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM congregacoes WHERE igreja_id = $1 ORDER BY sede DESC, nome", [igreja.id]);
        return [
          { congregacao_id: null, departamento_id: null, nome: "Toda a igreja" },
          ...congs.map((c) => ({ congregacao_id: c.id, departamento_id: null, nome: c.nome })),
          ...deps.map((d) => ({ congregacao_id: null, departamento_id: d.id, nome: `${d.nome} (toda a igreja)` })),
        ];
      }
      const lista: Escopo[] = [];
      const juntar = (c: { id: string; nome: string }, d: { id: string; nome: string } | null) => {
        if (lista.some((e) => e.congregacao_id === c.id && e.departamento_id === (d?.id ?? null))) return;
        lista.push({ congregacao_id: c.id, departamento_id: d?.id ?? null, nome: d ? `${d.nome} · ${c.nome}` : c.nome });
      };
      for (const f of funcoes) {
        if (f.funcao === "dirigente") {
          juntar(f.congregacao!, null);
          for (const d of deps) juntar(f.congregacao!, d);
        }
        if (f.funcao === "lider") juntar(f.congregacao!, f.departamento);
      }
      return lista;
    },

    async listar(departamentoId?: string): Promise<Publicacao[]> {
      if (departamentoId) await exigirDepartamento(departamentoId);
      const linhas = await db.query<Omit<Publicacao, "onde" | "autor" | "pode_apagar"> & { cn: string | null; dn: string | null; autor_id: string | null; autor: string | null }>(
        `SELECT p.id, p.tipo, p.titulo, p.texto, p.inicio, p.local, p.fixado, p.publica, p.criado_em, p.congregacao_id, p.departamento_id,
                c.nome AS cn, d.nome AS dn, p.autor_id, u.nome AS autor,
                EXISTS (SELECT 1 FROM eventos_inscricao e WHERE e.publicacao_id = p.id) AS inscricao,
                (SELECT coalesce(json_agg(json_build_object('id', x.id, 'inicio', x.inicio) ORDER BY x.inicio), '[]'::json) FROM publicacoes x WHERE x.serie = p.serie AND x.inicio > p.inicio) AS outras_datas
           FROM publicacoes p
           LEFT JOIN congregacoes c ON c.id = p.congregacao_id
           LEFT JOIN departamentos d ON d.id = p.departamento_id
           LEFT JOIN usuarios u ON u.id = p.autor_id
          WHERE ${visivel} AND (p.tipo = 'aviso' OR (p.inicio > ${AINDA_VALE} AND ${SO_A_PROXIMA}))
            AND ($5::uuid IS NULL OR p.departamento_id = $5)
          ORDER BY row_number() OVER (PARTITION BY p.tipo ORDER BY p.inicio, p.fixado DESC, p.criado_em DESC) LIMIT 200`,
        [...parametros, departamentoId ?? null],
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
      return db.tx(async (tx) => {
        const evento = nova.tipo === "evento";
        const serie = evento && nova.repetir.length ? randomUUID() : null;
        const ids: string[] = [];
        for (const inicio of evento ? [nova.inicio, ...nova.repetir] : [null]) {
          // Falta menos de um dia: o aviso de agora já serve de lembrete.
          const [p] = await tx.query<{ id: string }>(
            `INSERT INTO publicacoes (igreja_id, congregacao_id, departamento_id, autor_id, tipo, titulo, texto, inicio, local, fixado, fuso, publica, serie, lembrar, lembrado_em)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9, $10, $11, $12, $13, $14, CASE WHEN $8::timestamptz <= now() + interval '1 day' THEN now() END) RETURNING id`,
            [igreja.id, nova.congregacao_id, nova.departamento_id, quem.id, nova.tipo, nova.titulo, nova.texto,
              inicio, nova.local, nova.fixado, nova.fuso, evento && nova.publica, serie, evento && nova.lembrar],
          );
          ids.push(p!.id);
        }
        if (evento && nova.inscricao) await guardarRegras(tx, ids[0]!, nova.inscricao);
        return { id: ids[0]! };
      });
    },

    /** `asOutras`: também as datas seguintes do evento que se repete. */
    async apagar(id: string, asOutras = false) {
      const [p] = await db.query<{ congregacao_id: string | null; departamento_id: string | null; autor_id: string | null }>(
        `SELECT p.congregacao_id, p.departamento_id, p.autor_id FROM publicacoes p WHERE p.id = $5 AND ${visivel}`,
        [...parametros, id],
      );
      if (!p) throw new ErroHttp(404, "Publicação não encontrada.");
      if (p.autor_id !== quem.id && !podePublicar(p.congregacao_id, p.departamento_id)) throw new ErroHttp(403, "Só quem publicou ou a liderança apaga.");
      await db.query(
        `DELETE FROM publicacoes WHERE id = $1 OR ($2::boolean AND EXISTS (
           SELECT 1 FROM publicacoes x WHERE x.id = $1 AND x.serie = publicacoes.serie AND publicacoes.inicio >= x.inicio))`, [id, asOutras]);
    },

    /**
     * A página do departamento. A lista de quem participa é da liderança: o presidente vê todas as
     * congregações; o dirigente e o líder, só a deles. Nome e celular; e-mail e endereço ficam com a secretaria.
     */
    async departamento(id: string) {
      const d = await exigirDepartamento(id);
      const lider = departamentos.some((x) => x.id === id && x.lider);
      const congs = [...new Set([...pode.dirigidas, ...funcoes.filter((f) => f.funcao === "lider" && f.departamento?.id === id).map((f) => f.congregacao!.id)])];
      let pessoas: { nome: string; celular: string | null; lider: boolean; congregacao: string }[] | null = null;
      if (pode.presidente || congs.length) {
        pessoas = await db.query(
          `SELECT u.nome, c.nome AS congregacao, (SELECT f.celular FROM fichas f WHERE f.usuario_id = m.usuario_id) AS celular,
                  EXISTS (SELECT 1 FROM funcoes f WHERE f.usuario_id = m.usuario_id AND f.funcao = 'lider'
                            AND f.departamento_id = $1 AND f.congregacao_id = m.congregacao_id) AS lider
             FROM membros m
             JOIN usuarios u ON u.id = m.usuario_id
             JOIN congregacoes c ON c.id = m.congregacao_id
            WHERE m.situacao = 'ativo' AND ($2::boolean OR m.congregacao_id = ANY($3::uuid[]))
              AND (EXISTS (SELECT 1 FROM membros_departamentos md WHERE md.usuario_id = m.usuario_id AND md.departamento_id = $1)
                   OR EXISTS (SELECT 1 FROM funcoes f WHERE f.usuario_id = m.usuario_id AND f.funcao = 'lider'
                                AND f.departamento_id = $1 AND f.congregacao_id = m.congregacao_id))
            ORDER BY lider DESC, u.nome`,
          [id, pode.presidente, congs],
        );
      }
      return { ...d, lider, pessoas };
    },
  };
}

/**
 * Quem recebe a notificação de uma publicação nova: quem é daquele lugar, menos quem publicou.
 * Pastores e a administração só recebem o que é de um departamento quando participam dele, para não
 * serem avisados de tudo.
 */
export async function notificacaoDe(db: Db, id: string, comAutor = false): Promise<{ para: string[]; aviso: Aviso } | undefined> {
  const [p] = await db.query<{
    igreja_id: string; congregacao_id: string | null; departamento_id: string | null; autor_id: string | null;
    tipo: string; titulo: string; texto: string; inicio: Date | null; local: string; fuso: string; onde: string | null; inscricao: boolean; outras: number;
  }>(
    `SELECT p.igreja_id, p.congregacao_id, p.departamento_id, p.autor_id, p.tipo, p.titulo, p.texto, p.inicio, p.local, p.fuso,
            d.nome AS onde, EXISTS (SELECT 1 FROM eventos_inscricao e WHERE e.publicacao_id = p.id) AS inscricao,
            (SELECT count(*)::int FROM publicacoes x WHERE x.serie = p.serie AND x.inicio > p.inicio) AS outras
       FROM publicacoes p LEFT JOIN departamentos d ON d.id = p.departamento_id WHERE p.id = $1`,
    [id],
  );
  if (!p) return undefined;
  const para = await db.query<{ usuario_id: string }>(
    `SELECT m.usuario_id FROM membros m
      WHERE m.igreja_id = $1 AND m.situacao = 'ativo' AND m.usuario_id IS DISTINCT FROM $4::uuid
        AND ($2::uuid IS NULL OR m.congregacao_id = $2)
        AND ($3::uuid IS NULL OR EXISTS (
              SELECT 1 FROM membros_departamentos md WHERE md.usuario_id = m.usuario_id AND md.departamento_id = $3))`,
    [p.igreja_id, p.congregacao_id, p.departamento_id, comAutor ? null : p.autor_id],
  );
  const resumo = p.texto.replace(/\s+/g, " ").trim();
  const corpo = p.tipo === "evento"
    ? [quando(new Date(p.inicio!), p.fuso), p.local, p.inscricao && "Inscrições abertas", !comAutor && p.outras > 0 && (p.outras === 1 ? "e mais 1 data" : `e mais ${p.outras} datas`)].filter(Boolean).join(" · ")
    : resumo.length > 140 ? `${resumo.slice(0, 139)}…` : resumo;
  return {
    para: para.map((m) => m.usuario_id),
    aviso: {
      titulo: p.onde ? `${p.onde}: ${p.titulo}` : p.titulo,
      corpo: corpo || (p.tipo === "evento" ? "Novo evento" : "Novo aviso"),
      url: p.inscricao ? `/eventos/${id}` : p.departamento_id ? `/departamentos/${p.departamento_id}` : "/mural",
    },
  };
}

/** Na véspera, a quem vê o evento. Os que têm inscrição já lembram os inscritos (eventos.ts). */
export async function lembrarEventos(db: Db, avisar: (usuario: string, aviso: Aviso) => Promise<unknown>) {
  const devidos = await db.query<{ id: string }>(
    `UPDATE publicacoes p SET lembrado_em = now()
      WHERE p.tipo = 'evento' AND p.lembrar AND p.lembrado_em IS NULL AND p.inicio > now() AND p.inicio <= now() + interval '1 day'
        AND NOT EXISTS (SELECT 1 FROM eventos_inscricao e WHERE e.publicacao_id = p.id) RETURNING p.id`,
  );
  for (const { id } of devidos) {
    const n = await notificacaoDe(db, id, true);
    for (const pessoa of n?.para ?? []) await avisar(pessoa, { ...n!.aviso, titulo: `Lembrete: ${n!.aviso.titulo}` });
  }
  return devidos.length;
}
