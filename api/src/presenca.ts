import type { z } from "zod";
import type { Db } from "./db.js";
import { acessoDe } from "./acessos.js";
import { ErroHttp } from "./erros.js";
import type { edicaoReuniao, novaReuniao } from "./esquemasConvivencia.js";
import type { Vinculo } from "./igrejas.js";
import { exigirLugar, lugaresDe, pessoasDoLugar } from "./lugares.js";

export interface Reuniao {
  id: string;
  titulo: string;
  data: string;
  congregacao_id: string;
  departamento_id: string | null;
  onde: string;
  presentes: number;
  visitantes: number;
  outros: number;
}

/** Quantas reuniões seguidas sem aparecer fazem a pessoa entrar na lista de quem faltou. */
export const FALTAS_SEGUIDAS = 4;
const ULTIMAS_DE_CADA_LUGAR = 60;

const COLUNAS = `r.id, r.titulo, to_char(r.data, 'YYYY-MM-DD') AS data, r.congregacao_id, r.departamento_id, r.visitantes, r.outros,
  concat_ws(' · ', d.nome, c.nome) AS onde, (SELECT count(*)::int FROM reuniao_presentes p WHERE p.reuniao_id = r.id) AS presentes`;
const DE = "FROM reunioes r JOIN congregacoes c ON c.id = r.congregacao_id LEFT JOIN departamentos d ON d.id = r.departamento_id";

/** A presença da congregação é da secretaria, da recepção e de quem dirige; a do departamento, também de quem lidera. */
export function criarPresenca(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);

  async function exigir(id: string) {
    const [r] = await db.query<Reuniao>(`SELECT ${COLUNAS} ${DE} WHERE r.id = $1 AND r.igreja_id = $2`, [id, igreja.id]);
    if (!r || !pode.marcaPresenca(r.congregacao_id, r.departamento_id)) throw new ErroHttp(404, "Reunião não encontrada.");
    return r;
  }
  function exigirAcesso(c: string, d: string | null) {
    if (!pode.marcaPresenca(c, d)) throw new ErroHttp(403, "Você não marca a presença neste lugar.");
  }

  return {
    async listar() {
      const lugares = await lugaresDe(db, igreja.id, pode.marcaPresenca);
      if (!lugares.length) throw new ErroHttp(403, "A presença fica com a secretaria, a recepção e quem lidera.");
      // As últimas de cada lugar, e não da igreja toda: um departamento que se reúne pouco não some atrás dos cultos.
      const reunioes = await db.query<Reuniao>(
        `SELECT ${COLUNAS} ${DE}
          WHERE r.igreja_id = $1 AND r.id IN (SELECT x.id FROM (
            SELECT id, row_number() OVER (PARTITION BY congregacao_id, departamento_id ORDER BY data DESC, criado_em DESC) AS n FROM reunioes WHERE igreja_id = $1
          ) x WHERE x.n <= ${ULTIMAS_DE_CADA_LUGAR})
          ORDER BY r.data DESC, r.criado_em DESC`,
        [igreja.id],
      );
      return { lugares, reunioes: reunioes.filter((r) => pode.marcaPresenca(r.congregacao_id, r.departamento_id)) };
    },

    /** Todas de um lugar, para quem quer olhar para trás. */
    async todasDe(c: string, d: string | null) {
      exigirAcesso(c, d);
      return db.query<Reuniao>(`SELECT ${COLUNAS} ${DE} WHERE r.igreja_id = $1 AND r.congregacao_id = $2 AND r.departamento_id IS NOT DISTINCT FROM $3::uuid ORDER BY r.data DESC, r.criado_em DESC LIMIT 3000`, [igreja.id, c, d]);
    },
    async criar(r: z.infer<typeof novaReuniao>) {
      exigirAcesso(r.congregacao_id, r.departamento_id);
      await exigirLugar(db, igreja.id, r.congregacao_id, r.departamento_id);
      const [nova] = await db.query<{ id: string }>(
        `INSERT INTO reunioes (id, igreja_id, congregacao_id, departamento_id, autor_id, titulo, data) VALUES (coalesce($7::uuid, gen_random_uuid()), $1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING RETURNING id`,
        [igreja.id, r.congregacao_id, r.departamento_id, quem.id, r.titulo, r.data, r.id ?? null],
      );
      // O aparelho repete o pedido quando a resposta se perdeu no caminho: é a mesma reunião, e não outra.
      return nova ?? { id: (await exigir(r.id!)).id };
    },
    /** A lista de nomes que o aparelho guarda para marcar a presença sem internet. */
    async pessoas(c: string, d: string | null) {
      exigirAcesso(c, d);
      return pessoasDoLugar(db, igreja.id, c, d);
    },

    async abrir(id: string) {
      const reuniao = await exigir(id);
      const lista = await pessoasDoLugar(db, igreja.id, reuniao.congregacao_id, reuniao.departamento_id);
      const presentes = await db.query<{ id: string; nome: string }>(
        `SELECT u.id, coalesce(nullif(u.nome, ''), f.nome_completo, 'Sem nome') AS nome
           FROM reuniao_presentes p JOIN usuarios u ON u.id = p.usuario_id LEFT JOIN fichas f ON f.usuario_id = u.id WHERE p.reuniao_id = $1`,
        [id],
      );
      const vieram = new Set(presentes.map((p) => p.id));
      // Quem veio naquele dia e depois mudou de lugar continua na lista daquele dia.
      const sairam = presentes.filter((p) => !lista.some((x) => x.id === p.id));
      const [cadastrados] = reuniao.departamento_id ? [] : await db.query<{ n: number }>("SELECT count(*)::int AS n FROM visitantes WHERE congregacao_id = $1 AND ultima_visita = $2", [reuniao.congregacao_id, reuniao.data]);
      return {
        reuniao,
        pessoas: [...lista, ...sairam].map((p) => ({ ...p, presente: vieram.has(p.id) })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
        visitantes_cadastrados: cadastrados?.n ?? 0,
      };
    },

    async editar(id: string, m: z.infer<typeof edicaoReuniao>) {
      await exigir(id);
      await db.query("UPDATE reunioes SET titulo = coalesce($2, titulo), data = coalesce($3::date, data), visitantes = coalesce($4, visitantes), outros = coalesce($5, outros) WHERE id = $1", [
        id, m.titulo ?? null, m.data ?? null, m.visitantes ?? null, m.outros ?? null,
      ]);
    },
    async excluir(id: string) {
      await exigir(id);
      await db.query("DELETE FROM reunioes WHERE id = $1", [id]);
    },

    /** Um nome por vez: duas pessoas na porta podem marcar juntas sem uma apagar o que a outra fez. */
    async marcar(id: string, usuario: string, veio: boolean) {
      const r = await exigir(id);
      if (!veio) return void (await db.query("DELETE FROM reuniao_presentes WHERE reuniao_id = $1 AND usuario_id = $2", [id, usuario]));
      const [m] = await db.query("SELECT 1 FROM membros WHERE usuario_id = $1 AND igreja_id = $2 AND congregacao_id = $3 AND situacao = 'ativo'", [usuario, igreja.id, r.congregacao_id]);
      if (!m) throw new ErroHttp(404, "Pessoa não encontrada.");
      await db.query("INSERT INTO reuniao_presentes (reuniao_id, usuario_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [id, usuario]);
    },

    /**
     * Quem não veio a nenhuma das últimas reuniões daquele lugar. Só contam as que tiveram a lista marcada, e
     * só para quem já era da igreja quando elas começaram.
     */
    async ausentes(c: string, d: string | null) {
      exigirAcesso(c, d);
      const ultimas = await db.query<{ id: string; data: string }>(
        `SELECT r.id, to_char(r.data, 'YYYY-MM-DD') AS data FROM reunioes r
          WHERE r.igreja_id = $1 AND r.congregacao_id = $2 AND r.departamento_id IS NOT DISTINCT FROM $3::uuid
            AND EXISTS (SELECT 1 FROM reuniao_presentes p WHERE p.reuniao_id = r.id)
          ORDER BY r.data DESC, r.criado_em DESC LIMIT ${FALTAS_SEGUIDAS}`,
        [igreja.id, c, d],
      );
      if (ultimas.length < FALTAS_SEGUIDAS) return { reunioes: ultimas.length, precisa: FALTAS_SEGUIDAS, pessoas: [] };
      const lista = await pessoasDoLugar(db, igreja.id, c, d);
      const comContato = pode.cuidaCadastro(c) || (!!d && pode.lidera(c, d));
      const pessoas = await db.query<{ id: string; celular: string | null; ultima: string | null }>(
        `SELECT m.usuario_id AS id, f.celular,
                (SELECT to_char(max(r.data), 'YYYY-MM-DD') FROM reuniao_presentes p JOIN reunioes r ON r.id = p.reuniao_id
                  WHERE p.usuario_id = m.usuario_id AND r.congregacao_id = $4 AND r.departamento_id IS NOT DISTINCT FROM $5::uuid) AS ultima
           FROM membros m LEFT JOIN fichas f ON f.usuario_id = m.usuario_id
          WHERE m.usuario_id = ANY($1::uuid[]) AND m.entrou_em::date <= $3::date
            AND NOT EXISTS (SELECT 1 FROM reuniao_presentes p WHERE p.usuario_id = m.usuario_id AND p.reuniao_id = ANY($2::uuid[]))`,
        [lista.map((p) => p.id), ultimas.map((r) => r.id), ultimas.at(-1)!.data, c, d],
      );
      const nomes = new Map(lista.map((p) => [p.id, p.nome]));
      return {
        reunioes: ultimas.length, precisa: FALTAS_SEGUIDAS,
        pessoas: pessoas.map((p) => ({ ...p, nome: nomes.get(p.id)!, celular: comContato ? p.celular : null })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
      };
    },
  };
}
