import type { z } from "zod";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { inscricaoDoEvento } from "./esquemas.js";
import type { edicaoInscricao, inscricaoDeOutro, inscricaoDoSite, minhaInscricao } from "./esquemasSecretaria.js";
import type { Vinculo } from "./igrejas.js";
import { quando, type Aviso } from "./lembretes.js";
import { AINDA_VALE, visaoDoMural } from "./mural.js";

export type SituacaoDaInscricao = "confirmada" | "espera";
type Regras = z.output<typeof inscricaoDoEvento>;
interface Aberta { vagas: number | null; ate: Date | null; encerrada: boolean; inicio: Date }

/** Por que não dá mais para se inscrever; vazio quando dá. */
export function fechada(e: { ate: Date | string | null; encerrada: boolean; inicio: Date | string }, agora = Date.now()) {
  if (new Date(e.inicio).getTime() <= agora) return "Este evento já começou.";
  if (e.encerrada || (e.ate && new Date(e.ate).getTime() <= agora)) return "As inscrições deste evento já se encerraram.";
  return "";
}

/** Trava o evento: duas pessoas não ocupam a última vaga ao mesmo tempo. */
async function travar(tx: Executor, id: string) {
  const [e] = await tx.query<Aberta>(
    `SELECT e.vagas, e.ate, e.encerrada, p.inicio FROM eventos_inscricao e JOIN publicacoes p ON p.id = e.publicacao_id WHERE e.publicacao_id = $1 FOR UPDATE OF e`,
    [id],
  );
  if (!e) throw new ErroHttp(404, "Este evento não recebe inscrições.");
  return e;
}
async function ocupadas(tx: Executor, id: string) {
  const [n] = await tx.query<{ n: number }>("SELECT coalesce(sum(pessoas), 0)::int AS n FROM inscricoes WHERE publicacao_id = $1 AND situacao = 'confirmada'", [id]);
  return n!.n;
}
const cabe = async (tx: Executor, id: string, vagas: number | null, pessoas: number): Promise<SituacaoDaInscricao> =>
  vagas === null || (await ocupadas(tx, id)) + pessoas <= vagas ? "confirmada" : "espera";

/** Com vaga aberta, chama da espera quem couber, por ordem de chegada. O aviso sai com os lembretes. */
async function chamarDaEspera(tx: Executor, id: string, vagas: number | null) {
  let livres = vagas === null ? Infinity : vagas - (await ocupadas(tx, id));
  const fila = await tx.query<{ id: string; pessoas: number }>("SELECT id, pessoas FROM inscricoes WHERE publicacao_id = $1 AND situacao = 'espera' ORDER BY criado_em", [id]);
  for (const i of fila) {
    if (i.pessoas > livres) continue;
    livres -= i.pessoas;
    await tx.query("UPDATE inscricoes SET situacao = 'confirmada', avisar = usuario_id IS NOT NULL WHERE id = $1", [i.id]);
  }
}

export async function guardarRegras(tx: Executor, id: string, r: Regras) {
  await tx.query(
    `INSERT INTO eventos_inscricao (publicacao_id, vagas, ate, valor, no_site, encerrada) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (publicacao_id) DO UPDATE SET vagas = excluded.vagas, ate = excluded.ate, valor = excluded.valor, no_site = excluded.no_site, encerrada = excluded.encerrada`,
    [id, r.vagas, r.ate, r.valor, r.no_site, r.encerrada],
  );
  await chamarDaEspera(tx, id, r.vagas);
}

const LEMBRADO = "CASE WHEN (SELECT inicio FROM publicacoes WHERE id = $1) < now() + interval '1 day' THEN now() END";
const NOME = "CASE WHEN i.usuario_id IS NULL THEN i.nome ELSE coalesce(nullif(f.nome_completo, ''), nullif(u.nome, ''), 'Sem nome') END";

/** Inscrição nos eventos do mural. Vê quem vê o evento; a lista de inscritos é de quem pode publicar naquele lugar. */
export function criarEventos(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { visivel, parametros, podePublicar } = visaoDoMural(quem);

  async function eventos(id: string | null) {
    const linhas = await db.query<{ id: string; titulo: string; inicio: Date; publica: boolean; congregacao_id: string | null; departamento_id: string | null; com_inscricao: boolean; cn: string | null; dn: string | null }>(
      `SELECT p.id, p.titulo, p.texto, p.inicio, p.local, p.publica, p.congregacao_id, p.departamento_id, c.nome AS cn, d.nome AS dn,
              e.publicacao_id IS NOT NULL AS com_inscricao, e.vagas, e.ate, e.valor, coalesce(e.no_site, false) AS no_site, coalesce(e.encerrada, false) AS encerrada,
              (SELECT coalesce(sum(i.pessoas), 0)::int FROM inscricoes i WHERE i.publicacao_id = p.id AND i.situacao = 'confirmada') AS confirmados,
              (SELECT coalesce(sum(i.pessoas), 0)::int FROM inscricoes i WHERE i.publicacao_id = p.id AND i.situacao = 'espera') AS espera,
              (SELECT json_build_object('id', i.id, 'pessoas', i.pessoas, 'observacao', i.observacao, 'situacao', i.situacao, 'pago', i.pago)
                 FROM inscricoes i WHERE i.publicacao_id = p.id AND i.usuario_id = $5) AS minha
         FROM publicacoes p LEFT JOIN eventos_inscricao e ON e.publicacao_id = p.id
         LEFT JOIN congregacoes c ON c.id = p.congregacao_id LEFT JOIN departamentos d ON d.id = p.departamento_id
        WHERE p.tipo = 'evento' AND ($6::uuid IS NULL OR p.id = $6)
          AND ((${visivel}) OR EXISTS (SELECT 1 FROM inscricoes i WHERE i.publicacao_id = p.id AND i.usuario_id = $5))
          AND p.inicio > now() - interval '90 days' AND (p.serie IS NULL OR e.publicacao_id IS NOT NULL)
        ORDER BY p.inicio < now() - interval '1 day', abs(extract(epoch FROM p.inicio - now())) LIMIT 500`,
      [...parametros, quem.id, id],
    );
    linhas.sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
    return linhas.map(({ cn, dn, ...e }) => ({ ...e, onde: [dn, cn].filter(Boolean).join(" · ") || "Toda a igreja", cuido: podePublicar(e.congregacao_id, e.departamento_id) }));
  }
  async function exigirCuidado(id: string) {
    const [e] = await eventos(id);
    if (!e) throw new ErroHttp(404, "Evento não encontrado.");
    if (!e.cuido) throw new ErroHttp(403, "Só quem cuida deste evento pode fazer isto.");
    return e;
  }
  async function exigirInscricao(id: string) {
    const [i] = await db.query<{ publicacao_id: string; usuario_id: string | null }>("SELECT publicacao_id, usuario_id FROM inscricoes WHERE id = $1", [id]);
    const [e] = i ? await eventos(i.publicacao_id) : [];
    if (!i || !e || (!e.cuido && i.usuario_id !== quem.id)) throw new ErroHttp(404, "Inscrição não encontrada.");
    return { ...i, cuido: e.cuido };
  }

  return {
    async listar() {
      const [{ limite }] = (await db.query<{ limite: Date }>(`SELECT ${AINDA_VALE} AS limite`)) as [{ limite: Date }];
      // Os que já passaram ficam só para quem cuida conferir a lista.
      const todos = (await eventos(null)).filter((e) => e.inicio > limite || e.cuido);
      return {
        eventos: todos.filter((e) => e.com_inscricao).map(({ com_inscricao: _, ...e }) => ({ ...e, passou: e.inicio <= limite })),
        /** Já marcados, sem inscrição: quem cuida pode abrir. */
        sem_inscricao: todos.filter((e) => !e.com_inscricao && e.cuido && e.inicio.getTime() > Date.now()).map((e) => ({ id: e.id, titulo: e.titulo, inicio: e.inicio, onde: e.onde, publica: e.publica })),
      };
    },

    async abrir(id: string) {
      const [e] = await eventos(id);
      if (!e?.com_inscricao) throw new ErroHttp(404, "Evento não encontrado.");
      const { com_inscricao: _, ...evento } = e;
      const inscritos = e.cuido
        ? await db.query(
          `SELECT i.id, i.usuario_id, ${NOME} AS nome, CASE WHEN i.usuario_id IS NULL THEN i.celular ELSE coalesce(f.celular, '') END AS celular,
                  i.pessoas, i.observacao, i.situacao, i.pago, i.presente, i.do_site, i.criado_em
             FROM inscricoes i LEFT JOIN usuarios u ON u.id = i.usuario_id LEFT JOIN fichas f ON f.usuario_id = i.usuario_id
            WHERE i.publicacao_id = $1 ORDER BY i.situacao = 'espera', CASE WHEN i.situacao = 'espera' THEN i.criado_em END, lower(${NOME}), i.criado_em`,
          [id],
        )
        : null;
      return { evento: { ...evento, passou: e.inicio.getTime() <= Date.now() }, inscritos };
    },

    async configurar(id: string, r: Regras) {
      const e = await exigirCuidado(id);
      if (r.ate && new Date(r.ate) > e.inicio) throw new ErroHttp(400, "As inscrições precisam acabar antes de o evento começar.");
      await db.tx(async (tx) => {
        if (e.com_inscricao) await travar(tx, id);
        await guardarRegras(tx, id, r);
      });
    },

    async inscrever(id: string, i: z.output<typeof minhaInscricao>) {
      const [e] = await eventos(id);
      if (!e?.com_inscricao) throw new ErroHttp(404, "Evento não encontrado.");
      return db.tx(async (tx) => {
        const regras = await travar(tx, id);
        const motivo = fechada(regras);
        if (motivo) throw new ErroHttp(409, motivo);
        const [ja] = await tx.query("SELECT 1 FROM inscricoes WHERE publicacao_id = $1 AND usuario_id = $2", [id, quem.id]);
        if (ja) throw new ErroHttp(409, "Você já está inscrito neste evento.");
        const situacao = await cabe(tx, id, regras.vagas, i.pessoas);
        await tx.query(`INSERT INTO inscricoes (publicacao_id, usuario_id, pessoas, observacao, situacao, lembrado_em) VALUES ($1, $2, $3, $4, $5, ${LEMBRADO})`, [id, quem.id, i.pessoas, i.observacao, situacao]);
        return { situacao };
      });
    },

    /** Quem cuida inscreve alguém que pediu pessoalmente, mesmo depois do prazo. */
    async inscreverOutro(id: string, i: z.output<typeof inscricaoDeOutro>) {
      await exigirCuidado(id);
      return db.tx(async (tx) => {
        const { vagas } = await travar(tx, id);
        const situacao = await cabe(tx, id, vagas, i.pessoas);
        await tx.query("INSERT INTO inscricoes (publicacao_id, nome, celular, pessoas, observacao, situacao) VALUES ($1, $2, $3, $4, $5, $6)", [id, i.nome, i.celular, i.pessoas, i.observacao, situacao]);
        return { situacao };
      });
    },

    async mudar(id: string, m: z.output<typeof edicaoInscricao>) {
      const i = await exigirInscricao(id);
      if (!i.cuido) throw new ErroHttp(403, "Só quem cuida deste evento pode fazer isto.");
      await db.query(
        `UPDATE inscricoes SET pago = coalesce($2, pago), presente = coalesce($3, presente),
                avisar = avisar OR ($4::text IS NOT NULL AND situacao = 'espera' AND usuario_id IS NOT NULL), situacao = coalesce($4::text, situacao) WHERE id = $1`,
        [id, m.pago ?? null, m.presente ?? null, m.situacao ?? null],
      );
    },

    /** A própria pessoa desiste, ou quem cuida tira. A vaga passa para quem espera. */
    async cancelar(id: string) {
      const i = await exigirInscricao(id);
      await db.tx(async (tx) => {
        const { vagas, inicio } = await travar(tx, i.publicacao_id);
        if (!i.cuido && inicio.getTime() <= Date.now()) throw new ErroHttp(409, "Este evento já começou.");
        await tx.query("DELETE FROM inscricoes WHERE id = $1", [id]);
        await chamarDaEspera(tx, i.publicacao_id, vagas);
      });
    },
  };
}

/** Quem deixou a igreja, ou teve o acesso suspenso, libera as vagas dos próximos eventos. */
export async function tirarDosProximosEventos(tx: Executor, usuario: string) {
  const proximos = await tx.query<{ id: string }>(
    "SELECT i.publicacao_id AS id FROM inscricoes i JOIN publicacoes p ON p.id = i.publicacao_id WHERE i.usuario_id = $1 AND p.inicio > now() ORDER BY i.publicacao_id",
    [usuario],
  );
  for (const { id } of proximos) {
    const { vagas } = await travar(tx, id);
    await tx.query("DELETE FROM inscricoes WHERE publicacao_id = $1 AND usuario_id = $2", [id, usuario]);
    await chamarDaEspera(tx, id, vagas);
  }
}

/** Avisa quem saiu da espera e lembra os inscritos um dia antes. */
export async function avisarInscritos(db: Db, avisar: (usuario: string, aviso: Aviso) => Promise<unknown>) {
  type Linha = { usuario_id: string; id: string; titulo: string; inicio: Date; local: string; fuso: string };
  const campos = "i.usuario_id, p.id, p.titulo, p.inicio, p.local, p.fuso";
  const chamados = await db.query<Linha>(
    `UPDATE inscricoes i SET avisar = false, lembrado_em = CASE WHEN p.inicio < now() + interval '1 day' THEN now() ELSE i.lembrado_em END
       FROM publicacoes p WHERE p.id = i.publicacao_id AND i.avisar AND i.situacao = 'confirmada' AND p.inicio > now() RETURNING ${campos}`,
  );
  const lembrados = await db.query<Linha>(
    `UPDATE inscricoes i SET lembrado_em = now() FROM publicacoes p
      WHERE p.id = i.publicacao_id AND i.usuario_id IS NOT NULL AND i.situacao = 'confirmada' AND i.lembrado_em IS NULL
        AND p.inicio > now() AND p.inicio < now() + interval '1 day' RETURNING ${campos}`,
  );
  const corpo = (l: Linha) => [quando(l.inicio, l.fuso), l.local].filter(Boolean).join(" · ");
  for (const l of chamados) await avisar(l.usuario_id, { titulo: `Abriu uma vaga: ${l.titulo}`, corpo: `Sua inscrição está confirmada. ${corpo(l)}`, url: `/eventos/${l.id}` });
  for (const l of lembrados) await avisar(l.usuario_id, { titulo: `Lembrete: ${l.titulo}`, corpo: corpo(l), url: `/eventos/${l.id}` });
  return chamados.length + lembrados.length;
}

// ── Pelo site, sem conta ────────────────────────────────────────────────────

/** O evento como o visitante vê. Só os que estão no site e aceitam inscrição por lá. */
export async function eventoDoSite(db: Db, igreja: string, id: string) {
  const [e] = await db.query<{ id: string; titulo: string; texto: string; inicio: Date; local: string; onde: string; valor: number | null; ate: Date | null; encerrada: boolean; vagas: number | null; confirmados: number }>(
    `SELECT p.id, p.titulo, p.texto, p.inicio, p.local, coalesce(c.nome, '') AS onde, e.valor, e.ate, e.encerrada, e.vagas,
            (SELECT coalesce(sum(i.pessoas), 0)::int FROM inscricoes i WHERE i.publicacao_id = p.id AND i.situacao = 'confirmada') AS confirmados
       FROM publicacoes p JOIN eventos_inscricao e ON e.publicacao_id = p.id LEFT JOIN congregacoes c ON c.id = p.congregacao_id
      WHERE p.id = $1 AND p.igreja_id = $2 AND p.publica AND p.tipo = 'evento' AND e.no_site AND p.inicio > ${AINDA_VALE}`,
    [id, igreja],
  );
  if (!e) return undefined;
  const { vagas, confirmados, encerrada, ...publico } = e;
  return { ...publico, fechada: fechada({ ...e, encerrada }), lotado: vagas !== null && confirmados >= vagas };
}

/** Quanto o site aceita num dia, para ninguém encher o banco. */
const MAXIMO_POR_DIA = 300;
export async function inscreverPeloSite(db: Db, igreja: string, id: string, i: z.output<typeof inscricaoDoSite>): Promise<SituacaoDaInscricao> {
  if (!(await eventoDoSite(db, igreja, id))) throw new ErroHttp(404, "Evento não encontrado.");
  return db.tx(async (tx) => {
    const regras = await travar(tx, id);
    const motivo = fechada(regras);
    if (motivo) throw new ErroHttp(409, motivo);
    // A mesma pessoa que enviou duas vezes. Uma mãe pode inscrever os filhos com o mesmo celular, um de cada vez.
    const [ja] = await tx.query<{ situacao: SituacaoDaInscricao }>("SELECT situacao FROM inscricoes WHERE publicacao_id = $1 AND celular = $2 AND lower(nome) = lower($3)", [id, i.celular, i.nome]);
    if (ja) return ja.situacao;
    const [hoje] = await tx.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM inscricoes i JOIN publicacoes p ON p.id = i.publicacao_id WHERE p.igreja_id = $1 AND i.do_site AND i.criado_em > now() - interval '1 day'",
      [igreja],
    );
    if (hoje!.n >= MAXIMO_POR_DIA) throw new ErroHttp(429, "Recebemos muitas inscrições hoje. Tente de novo amanhã ou fale com a igreja.");
    const situacao = await cabe(tx, id, regras.vagas, i.pessoas);
    await tx.query("INSERT INTO inscricoes (publicacao_id, nome, celular, pessoas, observacao, situacao, do_site) VALUES ($1, $2, $3, $4, $5, $6, true)", [id, i.nome, i.celular, i.pessoas, i.observacao, situacao]);
    return situacao;
  });
}
