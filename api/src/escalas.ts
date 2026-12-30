import type { z } from "zod";
import type { Db, Executor } from "./db.js";
import { acessoDe } from "./acessos.js";
import { ErroHttp } from "./erros.js";
import type { indisponivel } from "./esquemasCuidado.js";
import type { escala as esquemaDaEscala } from "./esquemasConvivencia.js";
import type { Vinculo } from "./igrejas.js";
import { quando, type Aviso } from "./lembretes.js";
import { exigirLugar, lugaresDe, pessoasDoLugar } from "./lugares.js";

export interface PessoaEscalada {
  usuario_id: string | null;
  nome: string;
  tarefa: string;
  resposta: "pendente" | "aceita" | "recusada";
  /** Só para quem cuida da escala e para a própria pessoa. */
  motivo: string;
}
export interface Escala {
  id: string;
  titulo: string;
  inicio: string;
  observacao: string;
  congregacao_id: string;
  departamento_id: string | null;
  onde: string;
  pode_editar: boolean;
  pessoas: PessoaEscalada[];
}
type DadosEscala = z.infer<typeof esquemaDaEscala>;

/** Uma escala continua na lista até seis horas depois de começar. */
const AINDA_VALE = "now() - interval '6 hours'";
const UM_DIA = "interval '24 hours'";

/**
 * A escala da congregação é de quem dirige e da secretaria; a do departamento, de quem lidera.
 * Todos da congregação veem, como na folha pregada na parede da igreja.
 */
export function criarEscalas(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja, congregacao } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);

  async function exigir(id: string) {
    const [e] = await db.query<{ congregacao_id: string; departamento_id: string | null; inicio: Date }>(
      "SELECT congregacao_id, departamento_id, inicio FROM escalas WHERE id = $1 AND igreja_id = $2",
      [id, igreja.id],
    );
    if (!e || !(pode.presidente || e.congregacao_id === congregacao.id || pode.escala(e.congregacao_id, e.departamento_id))) throw new ErroHttp(404, "Escala não encontrada.");
    return e;
  }
  async function exigirEdicao(id: string) {
    const e = await exigir(id);
    if (!pode.escala(e.congregacao_id, e.departamento_id)) throw new ErroHttp(403, "Só quem cuida desta escala pode mudá-la.");
    return e;
  }
  async function conferir(e: DadosEscala) {
    if (!pode.escala(e.congregacao_id, e.departamento_id)) throw new ErroHttp(403, "Você não monta escalas neste lugar.");
    await exigirLugar(db, igreja.id, e.congregacao_id, e.departamento_id);
  }

  /** Grava as pessoas na ordem. Quem continua na mesma tarefa mantém a resposta, a não ser que o horário tenha mudado. */
  async function gravarPessoas(tx: Executor, id: string, e: DadosEscala, manter: boolean) {
    const ids = [...new Set(e.pessoas.flatMap((p) => p.usuario_id ?? []))];
    const antes = await tx.query<{ usuario_id: string | null; tarefa: string; resposta: string; motivo: string; lembrado_em: Date | null }>(
      "SELECT usuario_id, tarefa, resposta, motivo, lembrado_em FROM escala_pessoas WHERE escala_id = $1",
      [id],
    );
    // Quem saiu da congregação depois de escalado pode continuar numa escala antiga; gente nova tem de ser dali.
    const conhecidos = new Set(antes.map((a) => a.usuario_id));
    const novos = ids.filter((x) => !conhecidos.has(x));
    const validos = await tx.query("SELECT 1 FROM membros WHERE usuario_id = ANY($1::uuid[]) AND igreja_id = $2 AND congregacao_id = $3 AND situacao = 'ativo'", [novos, igreja.id, e.congregacao_id]);
    if (validos.length !== novos.length) throw new ErroHttp(404, "Uma das pessoas não é desta congregação.");
    await tx.query("DELETE FROM escala_pessoas WHERE escala_id = $1", [id]);
    for (const [i, p] of e.pessoas.entries()) {
      const era = manter && p.usuario_id ? antes.find((a) => a.usuario_id === p.usuario_id && a.tarefa === p.tarefa) : undefined;
      // Falta menos de um dia: o aviso de agora já serve de lembrete.
      await tx.query(
        `INSERT INTO escala_pessoas (escala_id, usuario_id, nome, tarefa, ordem, resposta, motivo, lembrado_em)
         SELECT $1, $2, $3, $4, $5, $6, $7, coalesce($8::timestamptz, CASE WHEN e.inicio - ${UM_DIA} <= now() THEN now() END) FROM escalas e WHERE e.id = $1`,
        [id, p.usuario_id, p.usuario_id ? "" : p.nome, p.tarefa, i, era?.resposta ?? "pendente", era?.motivo ?? "", era?.lembrado_em ?? null],
      );
    }
    return (manter ? novos : ids).filter((x) => x !== quem.id);
  }

  /** Quem já está em outra escala perto deste horário. Só avisa: às vezes é de propósito. */
  async function repetidos(id: string) {
    const linhas = await db.query<{ nome: string; titulo: string; inicio: Date; fuso: string }>(
      `SELECT DISTINCT coalesce(nullif(u.nome, ''), 'Uma pessoa') AS nome, o.titulo, o.inicio, o.fuso
         FROM escalas e JOIN escala_pessoas p ON p.escala_id = e.id JOIN usuarios u ON u.id = p.usuario_id
         JOIN escala_pessoas q ON q.usuario_id = p.usuario_id AND q.escala_id <> e.id AND q.resposta <> 'recusada'
         JOIN escalas o ON o.id = q.escala_id AND o.inicio BETWEEN e.inicio - interval '3 hours' AND e.inicio + interval '3 hours'
        WHERE e.id = $1 ORDER BY 1 LIMIT 10`,
      [id],
    );
    const fora = await db.query<{ nome: string }>(
      `SELECT DISTINCT coalesce(nullif(u.nome, ''), 'Uma pessoa') AS nome FROM escalas e JOIN escala_pessoas p ON p.escala_id = e.id JOIN usuarios u ON u.id = p.usuario_id
         JOIN indisponibilidades i ON i.usuario_id = p.usuario_id AND (e.inicio AT TIME ZONE e.fuso)::date BETWEEN i.de AND i.ate
        WHERE e.id = $1 ORDER BY 1`,
      [id],
    );
    return [...fora.map((l) => `${l.nome} avisou que não pode neste dia.`), ...linhas.map((l) => `${l.nome} também está em “${l.titulo}”, ${quando(l.inicio, l.fuso)}.`)];
  }

  return {
    async listar(passadas: boolean): Promise<Escala[]> {
      const escalas = await db.query<Omit<Escala, "pode_editar" | "pessoas" | "onde"> & { cn: string; dn: string | null }>(
        `SELECT e.id, e.titulo, e.inicio, e.observacao, e.congregacao_id, e.departamento_id, c.nome AS cn, d.nome AS dn
           FROM escalas e JOIN congregacoes c ON c.id = e.congregacao_id LEFT JOIN departamentos d ON d.id = e.departamento_id
          WHERE e.igreja_id = $1 AND ($2::boolean OR e.congregacao_id = $3)
            AND ${passadas ? `e.inicio <= ${AINDA_VALE}` : `e.inicio > ${AINDA_VALE}`}
          ORDER BY e.inicio ${passadas ? "DESC LIMIT 60" : "LIMIT 500"}`,
        [igreja.id, pode.presidente, congregacao.id],
      );
      const pessoas = await db.query<PessoaEscalada & { escala_id: string }>(
        `SELECT p.escala_id, p.usuario_id, p.tarefa, p.resposta, p.motivo,
                CASE WHEN p.usuario_id IS NULL THEN p.nome ELSE coalesce(nullif(u.nome, ''), f.nome_completo, 'Sem nome') END AS nome
           FROM escala_pessoas p LEFT JOIN usuarios u ON u.id = p.usuario_id LEFT JOIN fichas f ON f.usuario_id = u.id
          WHERE p.escala_id = ANY($1::uuid[]) ORDER BY p.ordem`,
        [escalas.map((e) => e.id)],
      );
      return escalas.map(({ cn, dn, ...e }) => {
        const pode_editar = pode.escala(e.congregacao_id, e.departamento_id);
        return {
          ...e, pode_editar, onde: [dn, cn].filter(Boolean).join(" · "),
          pessoas: pessoas.filter((p) => p.escala_id === e.id).map(({ escala_id: _, ...p }) => ({ ...p, motivo: pode_editar || p.usuario_id === quem.id ? p.motivo : "" })),
        };
      });
    },
    lugares: () => lugaresDe(db, igreja.id, pode.escala),
    async pessoas(c: string, d: string | null) {
      if (!pode.escala(c, d)) throw new ErroHttp(403, "Você não monta escalas neste lugar.");
      const pessoas = await pessoasDoLugar(db, igreja.id, c, d);
      const fora = await db.query<{ usuario_id: string; de: string; ate: string }>(
        `SELECT usuario_id, to_char(de, 'YYYY-MM-DD') AS de, to_char(ate, 'YYYY-MM-DD') AS ate FROM indisponibilidades WHERE usuario_id = ANY($1::uuid[]) AND ate >= current_date - 1`,
        [pessoas.map((p) => p.id)],
      );
      return pessoas.map((p) => ({ ...p, fora: fora.filter((f) => f.usuario_id === p.id).map(({ de, ate }) => ({ de, ate })) }));
    },

    /** Os dias em que a própria pessoa não pode servir. Quem monta a escala vê o aviso ao lado do nome. */
    meusDias: () => db.query<{ id: string; de: string; ate: string }>(
      "SELECT id, to_char(de, 'YYYY-MM-DD') AS de, to_char(ate, 'YYYY-MM-DD') AS ate FROM indisponibilidades WHERE usuario_id = $1 AND ate >= current_date - 1 ORDER BY de", [quem.id]),
    async marcarDias({ de, ate }: z.output<typeof indisponivel>) {
      const [n] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM indisponibilidades WHERE usuario_id = $1 AND ate >= current_date - 1", [quem.id]);
      if (n!.n >= 60) throw new ErroHttp(409, "Você já marcou muitos dias. Apague algum antes.");
      await db.query("INSERT INTO indisponibilidades (usuario_id, de, ate) VALUES ($1, $2::date, $3::date)", [quem.id, de, ate]);
    },
    async desmarcarDias(id: string) {
      const apagou = await db.query("DELETE FROM indisponibilidades WHERE id = $1 AND usuario_id = $2 RETURNING id", [id, quem.id]);
      if (!apagou.length) throw new ErroHttp(404, "Este período já foi apagado.");
    },

    async criar(e: DadosEscala) {
      await conferir(e);
      const { id, avisar } = await db.tx(async (tx) => {
        const [nova] = await tx.query<{ id: string }>(
          `INSERT INTO escalas (igreja_id, congregacao_id, departamento_id, autor_id, titulo, inicio, fuso, observacao)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
          [igreja.id, e.congregacao_id, e.departamento_id, quem.id, e.titulo, e.inicio, e.fuso, e.observacao],
        );
        return { id: nova!.id, avisar: await gravarPessoas(tx, nova!.id, e, true) };
      });
      return { id, avisar, repetidos: await repetidos(id) };
    },

    async editar(id: string, e: DadosEscala) {
      const antes = await exigirEdicao(id);
      if (antes.congregacao_id !== e.congregacao_id || antes.departamento_id !== e.departamento_id) throw new ErroHttp(400, "Uma escala não muda de lugar. Crie outra no lugar certo.");
      const mesmoHorario = antes.inicio.getTime() === Date.parse(e.inicio);
      const avisar = await db.tx(async (tx) => {
        await tx.query("UPDATE escalas SET titulo = $2, inicio = $3, fuso = $4, observacao = $5, cobrado_em = CASE WHEN inicio = $3 THEN cobrado_em END WHERE id = $1", [id, e.titulo, e.inicio, e.fuso, e.observacao]);
        return gravarPessoas(tx, id, e, mesmoHorario);
      });
      return { id, avisar, repetidos: await repetidos(id) };
    },

    async excluir(id: string) {
      await exigirEdicao(id);
      await db.query("DELETE FROM escalas WHERE id = $1", [id]);
    },

    /** A resposta vale para todas as tarefas da pessoa naquele dia. */
    async responder(id: string, aceita: boolean, motivo: string) {
      await exigir(id);
      const mudou = await db.query(
        `UPDATE escala_pessoas p SET resposta = $3, motivo = $4 FROM escalas e
          WHERE e.id = p.escala_id AND p.escala_id = $1 AND p.usuario_id = $2 AND e.inicio > ${AINDA_VALE} RETURNING p.id`,
        [id, quem.id, aceita ? "aceita" : "recusada", aceita ? "" : motivo],
      );
      if (!mudou.length) throw new ErroHttp(409, "Você não está nesta escala, ou ela já passou.");
    },
  };
}

/** O aviso de quem foi escalado agora. */
export async function avisoDaEscala(db: Db, id: string): Promise<Aviso | undefined> {
  const [e] = await db.query<{ titulo: string; inicio: Date; fuso: string }>("SELECT titulo, inicio, fuso FROM escalas WHERE id = $1 AND inicio > now()", [id]);
  return e && { titulo: `Você foi escalado: ${e.titulo}`, corpo: `${quando(e.inicio, e.fuso)}. Toque para confirmar.`, url: "/escalas" };
}

/** Quando alguém não pode: quem montou a escala fica sabendo, para procurar outra pessoa. */
export async function avisoDeRecusa(db: Db, id: string, usuario: string): Promise<{ para: string; aviso: Aviso } | undefined> {
  const [e] = await db.query<{ titulo: string; inicio: Date; fuso: string; autor_id: string | null; nome: string }>(
    "SELECT e.titulo, e.inicio, e.fuso, e.autor_id, coalesce(nullif(u.nome, ''), 'Alguém') AS nome FROM escalas e JOIN usuarios u ON u.id = $2 WHERE e.id = $1",
    [id, usuario],
  );
  if (!e?.autor_id || e.autor_id === usuario) return undefined;
  return { para: e.autor_id, aviso: { titulo: `${e.nome} não pode ir: ${e.titulo}`, corpo: quando(e.inicio, e.fuso), url: "/escalas" } };
}

/** Manda o lembrete um dia antes, a quem não recusou. Chamado de tempos em tempos, como os da agenda. */
export async function lembrarEscalas(db: Db, avisar: (usuario: string, aviso: Aviso) => Promise<{ enviados: number; falharam: number }>) {
  const devidos = await db.query<{ id: string; escala_id: string; usuario_id: string; tarefa: string; titulo: string; inicio: Date; fuso: string }>(
    `UPDATE escala_pessoas p SET lembrado_em = now() FROM escalas e
      WHERE e.id = p.escala_id AND p.lembrado_em IS NULL AND p.usuario_id IS NOT NULL AND p.resposta <> 'recusada'
        AND e.inicio > now() AND e.inicio - ${UM_DIA} <= now()
    RETURNING p.id, p.escala_id, p.usuario_id, p.tarefa, e.titulo, e.inicio, e.fuso`,
  );
  // Quem tem duas tarefas no mesmo culto recebe um lembrete só.
  const porPessoa = new Map<string, typeof devidos>();
  for (const d of devidos) {
    const chave = `${d.usuario_id} ${d.escala_id}`;
    porPessoa.set(chave, [...(porPessoa.get(chave) ?? []), d]);
  }
  for (const grupo of porPessoa.values()) {
    const [d] = grupo;
    const { enviados, falharam } = await avisar(d!.usuario_id, { titulo: `Sua escala: ${d!.titulo}`, corpo: `${grupo.map((g) => g.tarefa).join(", ")} · ${quando(d!.inicio, d!.fuso)}`, url: "/escalas" });
    if (!enviados && falharam) await db.query("UPDATE escala_pessoas SET lembrado_em = NULL WHERE id = ANY($1::uuid[])", [grupo.map((g) => g.id)]);
  }
  return porPessoa.size;
}

/**
 * Dois dias antes, quem montou a escala fica sabendo quem ainda não confirmou. A que foi montada há pouco espera
 * meio dia, para dar tempo de as pessoas responderem.
 */
export async function cobrarConfirmacoes(db: Db, avisar: (usuario: string, aviso: Aviso) => Promise<{ enviados: number; falharam: number }>) {
  const devidas = await db.query<{ id: string; autor_id: string; titulo: string; inicio: Date; fuso: string }>(
    `UPDATE escalas e SET cobrado_em = now()
      WHERE e.cobrado_em IS NULL AND e.autor_id IS NOT NULL AND e.inicio > now() AND e.inicio - interval '48 hours' <= now() AND e.criado_em < now() - interval '12 hours'
        AND EXISTS (SELECT 1 FROM escala_pessoas p WHERE p.escala_id = e.id AND p.usuario_id IS NOT NULL AND p.resposta = 'pendente')
    RETURNING e.id, e.autor_id, e.titulo, e.inicio, e.fuso`,
  );
  for (const e of devidas) {
    const nomes = (await db.query<{ nome: string }>(
      `SELECT DISTINCT coalesce(nullif(u.nome, ''), 'Sem nome') AS nome FROM escala_pessoas p JOIN usuarios u ON u.id = p.usuario_id WHERE p.escala_id = $1 AND p.resposta = 'pendente' ORDER BY 1`, [e.id])).map((x) => x.nome);
    const quem = nomes.length > 3 ? `${nomes.slice(0, 3).join(", ")} e mais ${nomes.length - 3}` : nomes.join(", ");
    const { enviados, falharam } = await avisar(e.autor_id, { titulo: `Falta confirmar: ${e.titulo}`, corpo: `${quem} · ${quando(e.inicio, e.fuso)}`, url: "/escalas" });
    if (!enviados && falharam) await db.query("UPDATE escalas SET cobrado_em = NULL WHERE id = $1", [e.id]);
  }
  return devidas.length;
}

/** Quem deixou a congregação ou o app não pode continuar contando nas próximas escalas. */
export const tirarDasProximasEscalas = (tx: Executor, usuario: string) =>
  tx.query("DELETE FROM escala_pessoas p USING escalas e WHERE e.id = p.escala_id AND p.usuario_id = $1 AND e.inicio > now()", [usuario]);
