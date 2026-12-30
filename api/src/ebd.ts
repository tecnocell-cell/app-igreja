import type { z } from "zod";
import { acessoDe } from "./acessos.js";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { edicaoAula, novaAula, novosAlunos, periodo, turma } from "./esquemasRegistros.js";
import type { Vinculo } from "./igrejas.js";
import { exigirLugar, lugaresDe, pessoasDoLugar } from "./lugares.js";

const NOME_DO_ALUNO = "CASE WHEN a.usuario_id IS NULL THEN a.nome ELSE coalesce(nullif(u.nome, ''), f.nome_completo, 'Sem nome') END";
const ALUNOS = "FROM ebd_alunos a LEFT JOIN usuarios u ON u.id = a.usuario_id LEFT JOIN fichas f ON f.usuario_id = a.usuario_id";
/** Quem estava na turma naquele dia. */
const NO_DIA = "a.entrou_em <= x.data AND (a.saiu_em IS NULL OR a.saiu_em > x.data)";

/** Turmas e chamada. A secretaria, quem dirige e a superintendência montam; o professor faz a chamada da própria turma. */
export function criarEbd(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  const naoAchou = (o: string) => new ErroHttp(404, `${o} não encontrada.`);

  async function exigirTurma(id: string, monta = false) {
    const [t] = await db.query<{ id: string; nome: string; publico: string; ativa: boolean; congregacao_id: string; onde: string; ensino: boolean }>(
      `SELECT t.id, t.nome, t.publico, t.ativa, t.congregacao_id, c.nome AS onde,
              EXISTS (SELECT 1 FROM ebd_professores p WHERE p.turma_id = t.id AND p.usuario_id = $3) AS ensino
         FROM ebd_turmas t JOIN congregacoes c ON c.id = t.congregacao_id WHERE t.id = $1 AND t.igreja_id = $2`,
      [id, igreja.id, quem.id],
    );
    const cuida = !!t && pode.cuidaDaEscola(t.congregacao_id);
    if (!t || !(cuida || (t.ensino && !monta))) throw naoAchou("Turma");
    const { ensino: _, ...resto } = t;
    return { ...resto, monta: cuida };
  }
  async function exigirAula(id: string) {
    const [a] = await db.query<{ id: string; turma_id: string; data: string; licao: string; visitantes: number; biblias: number; revistas: number; oferta: number }>(
      "SELECT id, turma_id, to_char(data, 'YYYY-MM-DD') AS data, licao, visitantes, biblias, revistas, oferta FROM ebd_aulas WHERE id = $1", [id]);
    if (!a) throw naoAchou("Aula");
    return { aula: a, turma: await exigirTurma(a.turma_id) };
  }
  /** Os professores precisam ser da congregação e estar ativos. */
  async function porProfessores(ex: Pick<Db, "query">, turmaId: string, congregacao: string, ids: string[]) {
    const unicos = [...new Set(ids)];
    const validos = await ex.query("SELECT 1 FROM membros WHERE igreja_id = $1 AND congregacao_id = $2 AND situacao = 'ativo' AND usuario_id = ANY($3::uuid[])", [igreja.id, congregacao, unicos]);
    if (validos.length !== unicos.length) throw new ErroHttp(409, "Um dos professores não é mais desta congregação. Tire-o da lista.");
    await ex.query("DELETE FROM ebd_professores WHERE turma_id = $1", [turmaId]);
    for (const p of unicos) await ex.query("INSERT INTO ebd_professores (turma_id, usuario_id) VALUES ($1, $2)", [turmaId, p]);
  }

  return {
    async listar() {
      const lugares = (await lugaresDe(db, igreja.id, (c, d) => !d && pode.cuidaDaEscola(c))).map(({ id, nome }) => ({ id, nome }));
      const turmas = await db.query<{ congregacao_id: string; ensino: boolean }>(
        `SELECT t.id, t.nome, t.publico, t.ativa, t.congregacao_id, c.nome AS onde,
                (SELECT count(*)::int FROM ebd_alunos a WHERE a.turma_id = t.id AND a.saiu_em IS NULL) AS alunos,
                (SELECT to_char(max(x.data), 'YYYY-MM-DD') FROM ebd_aulas x WHERE x.turma_id = t.id) AS ultima,
                coalesce((SELECT json_agg(json_build_object('id', u.id, 'nome', coalesce(nullif(u.nome, ''), 'Sem nome')) ORDER BY u.nome)
                   FROM ebd_professores p JOIN usuarios u ON u.id = p.usuario_id WHERE p.turma_id = t.id), '[]') AS professores,
                EXISTS (SELECT 1 FROM ebd_professores p WHERE p.turma_id = t.id AND p.usuario_id = $2) AS ensino
           FROM ebd_turmas t JOIN congregacoes c ON c.id = t.congregacao_id
          WHERE t.igreja_id = $1 ORDER BY t.ativa DESC, c.sede DESC, c.nome, t.nome`,
        [igreja.id, quem.id],
      );
      const minhas = turmas.filter((t) => pode.cuidaDaEscola(t.congregacao_id) || t.ensino).map(({ ensino: _, ...t }) => t);
      if (!lugares.length && !minhas.length) throw new ErroHttp(403, "As turmas ficam com a superintendência, a secretaria e os professores.");
      return { lugares, turmas: minhas };
    },

    /** Quem pode ser aluno ou professor. As crianças que só estão na família entram pelo nome. */
    async pessoas(c: string) {
      if (!pode.cuidaDaEscola(c)) throw new ErroHttp(403, "Você não cuida da Escola Bíblica desta congregação.");
      const criancas = await db.query<{ nome: string }>(
        "SELECT DISTINCT p.nome FROM familia_pessoas p JOIN familias f ON f.id = p.familia_id WHERE f.igreja_id = $1 AND f.congregacao_id = $2 AND p.usuario_id IS NULL ORDER BY 1", [igreja.id, c]);
      return { membros: await pessoasDoLugar(db, igreja.id, c, null), criancas: criancas.map((p) => p.nome) };
    },

    async criar({ professores, ...t }: z.output<typeof turma>) {
      if (!pode.cuidaDaEscola(t.congregacao_id)) throw new ErroHttp(403, "Você não cuida da Escola Bíblica desta congregação.");
      await exigirLugar(db, igreja.id, t.congregacao_id, null);
      return db.tx(async (tx) => {
        const [nova] = await tx.query<{ id: string }>("INSERT INTO ebd_turmas (igreja_id, congregacao_id, nome, publico, ativa) VALUES ($1, $2, $3, $4, $5) RETURNING id", [igreja.id, t.congregacao_id, t.nome, t.publico, t.ativa]);
        await porProfessores(tx, nova!.id, t.congregacao_id, professores);
        return nova!;
      });
    },
    async editar(id: string, t: z.output<typeof turma>) {
      const antes = await exigirTurma(id, true);
      if (t.congregacao_id !== antes.congregacao_id) throw new ErroHttp(400, "A turma não muda de congregação. Crie outra lá.");
      await db.tx(async (tx) => {
        await tx.query("UPDATE ebd_turmas SET nome = $2, publico = $3, ativa = $4 WHERE id = $1", [id, t.nome, t.publico, t.ativa]);
        await porProfessores(tx, id, antes.congregacao_id, t.professores);
      });
    },
    /** Turma que já teve aula não se apaga: encerra-se, e o histórico fica. */
    async excluir(id: string) {
      await exigirTurma(id, true);
      const [aula] = await db.query("SELECT 1 FROM ebd_aulas WHERE turma_id = $1 LIMIT 1", [id]);
      if (aula) throw new ErroHttp(409, "Esta turma já teve aulas. Encerre a turma em vez de apagar, para guardar o histórico.");
      await db.query("DELETE FROM ebd_turmas WHERE id = $1", [id]);
    },

    async abrir(id: string) {
      const t = await exigirTurma(id);
      const alunos = await db.query(
        `SELECT a.id, a.usuario_id, ${NOME_DO_ALUNO} AS nome, to_char(a.entrou_em, 'YYYY-MM-DD') AS entrou_em,
                (SELECT count(*)::int FROM ebd_aulas x WHERE x.turma_id = a.turma_id AND ${NO_DIA}) AS aulas,
                (SELECT count(*)::int FROM ebd_presencas p WHERE p.aluno_id = a.id) AS presencas
           ${ALUNOS} WHERE a.turma_id = $1 AND a.saiu_em IS NULL ORDER BY 3, 1`,
        [id],
      );
      const aulas = await db.query(
        `SELECT x.id, to_char(x.data, 'YYYY-MM-DD') AS data, x.licao, x.visitantes, (SELECT count(*)::int FROM ebd_presencas p WHERE p.aula_id = x.id) AS presentes
           FROM ebd_aulas x WHERE x.turma_id = $1 ORDER BY x.data DESC LIMIT 200`,
        [id],
      );
      const professores = await db.query("SELECT u.id, coalesce(nullif(u.nome, ''), 'Sem nome') AS nome FROM ebd_professores p JOIN usuarios u ON u.id = p.usuario_id WHERE p.turma_id = $1 ORDER BY 2", [id]);
      return { turma: { ...t, professores }, alunos, aulas };
    },

    async matricular(id: string, { alunos }: z.output<typeof novosAlunos>) {
      const t = await exigirTurma(id, true);
      const membros = [...new Set(alunos.flatMap((a) => a.usuario_id ?? []))];
      await db.tx(async (tx) => {
        const validos = await tx.query("SELECT 1 FROM membros WHERE igreja_id = $1 AND congregacao_id = $2 AND situacao = 'ativo' AND usuario_id = ANY($3::uuid[])", [igreja.id, t.congregacao_id, membros]);
        if (validos.length !== membros.length) throw new ErroHttp(404, "Uma das pessoas não é desta congregação.");
        for (const m of membros) {
          // Quem volta para a turma recupera o lugar, com as presenças de antes.
          await tx.query("INSERT INTO ebd_alunos (turma_id, usuario_id) VALUES ($1, $2) ON CONFLICT (turma_id, usuario_id) DO UPDATE SET saiu_em = NULL", [id, m]);
        }
        for (const a of alunos.filter((x) => !x.usuario_id)) {
          await tx.query("INSERT INTO ebd_alunos (turma_id, nome) SELECT $1::uuid, $2::text WHERE NOT EXISTS (SELECT 1 FROM ebd_alunos WHERE turma_id = $1 AND usuario_id IS NULL AND lower(nome) = lower($2) AND saiu_em IS NULL)", [id, a.nome]);
        }
      });
    },
    /** Sai da turma. As presenças que já teve continuam contando nos relatórios. */
    async tirarAluno(aluno: string) {
      const [a] = await db.query<{ turma_id: string; tem: boolean }>("SELECT turma_id, EXISTS (SELECT 1 FROM ebd_presencas p WHERE p.aluno_id = a.id) AS tem FROM ebd_alunos a WHERE id = $1", [aluno]);
      if (!a) throw new ErroHttp(404, "Aluno não encontrado.");
      await exigirTurma(a.turma_id, true);
      await db.query(a.tem ? "UPDATE ebd_alunos SET saiu_em = current_date + 1 WHERE id = $1" : "DELETE FROM ebd_alunos WHERE id = $1", [aluno]);
    },

    /** Uma aula por dia em cada turma: abrir o mesmo dia de novo leva à mesma chamada. */
    async novaAula(id: string, a: z.output<typeof novaAula>) {
      const t = await exigirTurma(id);
      if (!t.ativa) throw new ErroHttp(409, "Esta turma está encerrada.");
      // O aparelho repete o pedido quando a resposta se perdeu no caminho.
      if (a.id && (await db.query("SELECT 1 FROM ebd_aulas WHERE id = $1", [a.id])).length) return { id: (await exigirAula(a.id)).aula.id };
      const [aula] = await db.query<{ id: string }>(
        `INSERT INTO ebd_aulas (id, turma_id, data, licao, autor_id) VALUES (coalesce($5::uuid, gen_random_uuid()), $1, $2, $3, $4)
         ON CONFLICT (turma_id, data) DO UPDATE SET licao = CASE WHEN excluded.licao = '' THEN ebd_aulas.licao ELSE excluded.licao END RETURNING id`,
        [id, a.data, a.licao, quem.id, a.id ?? null],
      );
      // Quem foi matriculado logo depois da aula já aparece na chamada dela: conta desde aquele dia, também como falta.
      await db.query("UPDATE ebd_alunos SET entrou_em = $2::date WHERE turma_id = $1 AND saiu_em IS NULL AND entrou_em > $2::date AND entrou_em <= $2::date + 7", [id, a.data]);
      return aula!;
    },
    async abrirAula(id: string) {
      const { aula, turma: t } = await exigirAula(id);
      const alunos = await db.query(
        `SELECT a.id, ${NOME_DO_ALUNO} AS nome, p.aula_id IS NOT NULL AS presente
           ${ALUNOS} JOIN ebd_aulas x ON x.id = $1 LEFT JOIN ebd_presencas p ON p.aluno_id = a.id AND p.aula_id = x.id
          WHERE a.turma_id = x.turma_id AND (p.aula_id IS NOT NULL OR a.saiu_em IS NULL OR a.saiu_em > x.data) ORDER BY 2, 1`,
        [id],
      );
      return { aula, turma: { id: t.id, nome: t.nome, onde: t.onde }, alunos };
    },
    async editarAula(id: string, m: z.output<typeof edicaoAula>) {
      await exigirAula(id);
      try {
        await db.query(
          `UPDATE ebd_aulas SET data = coalesce($2::date, data), licao = coalesce($3, licao), visitantes = coalesce($4, visitantes),
                  biblias = coalesce($5, biblias), revistas = coalesce($6, revistas), oferta = coalesce($7, oferta) WHERE id = $1`,
          [id, m.data ?? null, m.licao ?? null, m.visitantes ?? null, m.biblias ?? null, m.revistas ?? null, m.oferta ?? null],
        );
      } catch (e) {
        if ((e as { code?: string }).code === "23505") throw new ErroHttp(409, "Já existe uma chamada desta turma neste dia.");
        throw e;
      }
    },
    async excluirAula(id: string) {
      await exigirAula(id);
      await db.query("DELETE FROM ebd_aulas WHERE id = $1", [id]);
    },
    async marcar(id: string, aluno: string, veio: boolean) {
      const { aula } = await exigirAula(id);
      if (!veio) return void (await db.query("DELETE FROM ebd_presencas WHERE aula_id = $1 AND aluno_id = $2", [id, aluno]));
      const [a] = await db.query("SELECT 1 FROM ebd_alunos WHERE id = $1 AND turma_id = $2", [aluno, aula.turma_id]);
      if (!a) throw new ErroHttp(404, "Aluno não encontrado.");
      // Aluno que entrou depois e já vinha antes: a matrícula recua até a aula em que foi marcado.
      await db.query("UPDATE ebd_alunos SET entrou_em = $2 WHERE id = $1 AND entrou_em > $2::date", [aluno, aula.data]);
      await db.query("INSERT INTO ebd_presencas (aula_id, aluno_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [id, aluno]);
    },

    /** O relatório do período, por turma e por aluno. */
    async relatorio({ congregacao, de, ate }: z.output<typeof periodo>) {
      if (!pode.cuidaDaEscola(congregacao)) throw new ErroHttp(403, "O relatório fica com a superintendência e a secretaria.");
      const turmas = await db.query<{ id: string }>(
        `SELECT t.id, t.nome, count(x.id)::int AS aulas, coalesce(sum(x.visitantes), 0)::int AS visitantes, coalesce(sum(x.biblias), 0)::int AS biblias,
                coalesce(sum(x.revistas), 0)::int AS revistas, coalesce(sum(x.oferta), 0)::int AS oferta,
                coalesce(sum((SELECT count(*) FROM ebd_presencas p WHERE p.aula_id = x.id)), 0)::int AS presencas,
                coalesce(sum((SELECT count(*) FROM ebd_alunos a WHERE a.turma_id = t.id AND ${NO_DIA})), 0)::int AS esperados,
                (SELECT count(*)::int FROM ebd_alunos a WHERE a.turma_id = t.id AND a.saiu_em IS NULL) AS matriculados
           FROM ebd_turmas t LEFT JOIN ebd_aulas x ON x.turma_id = t.id AND x.data BETWEEN $3 AND $4
          WHERE t.igreja_id = $1 AND t.congregacao_id = $2 GROUP BY t.id HAVING t.ativa OR count(x.id) > 0 ORDER BY t.nome`,
        [igreja.id, congregacao, de, ate],
      );
      const alunos = await db.query<{ turma_id: string }>(
        `SELECT a.turma_id, ${NOME_DO_ALUNO} AS nome, count(x.id)::int AS aulas, count(p.aula_id)::int AS presencas
           ${ALUNOS} JOIN ebd_aulas x ON x.turma_id = a.turma_id AND x.data BETWEEN $2 AND $3 AND ${NO_DIA}
           LEFT JOIN ebd_presencas p ON p.aula_id = x.id AND p.aluno_id = a.id
          WHERE a.turma_id = ANY($1::uuid[]) GROUP BY a.id, a.turma_id, u.nome, f.nome_completo ORDER BY 4 DESC, 2`,
        [turmas.map((t) => t.id), de, ate],
      );
      return turmas.map((t) => ({ ...t, alunos: alunos.filter((a) => a.turma_id === t.id).map(({ turma_id: _, ...a }) => a) }));
    },
  };
}
