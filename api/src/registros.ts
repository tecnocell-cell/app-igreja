import type { z } from "zod";
import { acessoDe } from "./acessos.js";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { ata, baixaDoBem, bem } from "./esquemasRegistros.js";
import type { Vinculo } from "./igrejas.js";
import { exigirLugar, lugaresDe } from "./lugares.js";

const repetido = (e: unknown) => (e as { code?: string }).code === "23505";

/** O livro de atas e os bens da igreja. */
export function criarRegistros(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  const registrar = (ex: Executor, acao: string, detalhes: object) =>
    ex.query("INSERT INTO auditoria (igreja_id, autor_id, acao, detalhes) VALUES ($1, $2, $3, $4::jsonb)", [igreja.id, quem.id, acao, JSON.stringify(detalhes)]);
  async function lugares(regra: (c: string) => boolean, recusa: string) {
    const lista = (await lugaresDe(db, igreja.id, (c, d) => !d && regra(c))).map(({ id, nome }) => ({ id, nome }));
    if (!lista.length) throw new ErroHttp(403, recusa);
    return lista;
  }

  async function exigirAta(id: string, ex: Executor = db) {
    const [a] = await ex.query<{ congregacao_id: string; numero: number | null; fechada_em: string | null; [campo: string]: unknown }>(
      `SELECT a.id, a.congregacao_id, c.nome AS congregacao, a.numero, a.titulo, to_char(a.data, 'YYYY-MM-DD') AS data, a.hora, a.local, a.presidiu, a.secretariou, a.presentes, a.texto, a.fechada_em
         FROM atas a JOIN congregacoes c ON c.id = a.congregacao_id WHERE a.id = $1 AND a.igreja_id = $2`,
      [id, igreja.id],
    );
    if (!a || !pode.cuidaCadastro(a.congregacao_id)) throw new ErroHttp(404, "Ata não encontrada.");
    return a;
  }
  const proximoNumero = async (congregacao: string) =>
    (await db.query<{ n: number }>("SELECT coalesce(max(numero), 0)::int + 1 AS n FROM atas WHERE congregacao_id = $1", [congregacao]))[0]!.n;

  const atas = {
    async listar() {
      const congregacoes = await lugares(pode.cuidaCadastro, "As atas ficam com a secretaria e com quem dirige a congregação.");
      const lista = await db.query(
        `SELECT a.id, a.congregacao_id, a.numero, a.titulo, to_char(a.data, 'YYYY-MM-DD') AS data, a.fechada_em FROM atas a
          WHERE a.igreja_id = $1 AND a.congregacao_id = ANY($2::uuid[]) ORDER BY a.fechada_em IS NULL DESC, a.data DESC, a.numero DESC LIMIT 1000`,
        [igreja.id, congregacoes.map((c) => c.id)],
      );
      return { congregacoes, atas: lista };
    },
    async abrir(id: string) {
      const a = await exigirAta(id);
      return { ...a, proximo: a.numero ?? (await proximoNumero(a.congregacao_id)), pode_reabrir: pode.dirige(a.congregacao_id) };
    },
    async criar(a: z.output<typeof ata>) {
      if (!pode.cuidaCadastro(a.congregacao_id)) throw new ErroHttp(403, "Você não escreve atas desta congregação.");
      await exigirLugar(db, igreja.id, a.congregacao_id, null);
      const [nova] = await db.query<{ id: string }>(
        `INSERT INTO atas (igreja_id, autor_id, congregacao_id, titulo, data, hora, local, presidiu, secretariou, presentes, texto)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
        [igreja.id, quem.id, a.congregacao_id, a.titulo, a.data, a.hora, a.local, a.presidiu, a.secretariou, a.presentes, a.texto],
      );
      return nova!;
    },
    async salvar(id: string, a: z.output<typeof ata>) {
      const antes = await exigirAta(id);
      if (a.congregacao_id !== antes.congregacao_id) throw new ErroHttp(400, "A ata não muda de congregação.");
      const [mudou] = await db.query(
        `UPDATE atas SET titulo = $2, data = $3, hora = $4, local = $5, presidiu = $6, secretariou = $7, presentes = $8, texto = $9, atualizado_em = now()
          WHERE id = $1 AND fechada_em IS NULL RETURNING id`,
        [id, a.titulo, a.data, a.hora, a.local, a.presidiu, a.secretariou, a.presentes, a.texto],
      );
      if (!mudou) throw new ErroHttp(409, "Esta ata já foi fechada e não muda mais.");
    },
    /** Fechada, a ata ganha o número e não muda mais. */
    async fechar(id: string, numero: number) {
      const a = await exigirAta(id);
      if (!String(a.texto).trim()) throw new ErroHttp(409, "Escreva o texto da ata antes de fechar.");
      try {
        await db.tx(async (tx) => {
          const [fechou] = await tx.query("UPDATE atas SET numero = $2, fechada_em = now() WHERE id = $1 AND fechada_em IS NULL RETURNING id", [id, numero]);
          if (!fechou) throw new ErroHttp(409, "Esta ata já está fechada.");
          await registrar(tx, "ata_fechada", { numero, congregacao: a.congregacao_id });
        });
      } catch (e) {
        if (repetido(e)) throw new ErroHttp(409, `Já existe a ata nº ${numero} nesta congregação.`);
        throw e;
      }
    },
    /** Só quem dirige reabre, e fica no histórico. O número continua com ela. */
    async reabrir(id: string) {
      const a = await exigirAta(id);
      if (!pode.dirige(a.congregacao_id)) throw new ErroHttp(403, "Só quem dirige a congregação reabre uma ata.");
      await db.tx(async (tx) => {
        const [abriu] = await tx.query("UPDATE atas SET fechada_em = NULL WHERE id = $1 AND fechada_em IS NOT NULL RETURNING id", [id]);
        if (!abriu) throw new ErroHttp(409, "Esta ata já está aberta.");
        await registrar(tx, "ata_reaberta", { numero: a.numero, congregacao: a.congregacao_id });
      });
    },
    /** Só rascunho que nunca teve número: o livro não pode ficar com falhas. */
    async excluir(id: string) {
      const a = await exigirAta(id);
      if (a.numero !== null) throw new ErroHttp(409, "Uma ata com número não se apaga.");
      await db.query("DELETE FROM atas WHERE id = $1", [id]);
    },
  };

  async function exigirBem(id: string) {
    const [b] = await db.query<{ congregacao_id: string; nome: string; numero: number; baixa_em: string | null }>("SELECT congregacao_id, nome, numero, baixa_em FROM patrimonio WHERE id = $1 AND igreja_id = $2", [id, igreja.id]);
    if (!b || !pode.cuidaDoPatrimonio(b.congregacao_id)) throw new ErroHttp(404, "Bem não encontrado.");
    return b;
  }
  const valores = (b: z.output<typeof bem>) => [b.congregacao_id, b.nome, b.categoria, b.quantidade, b.estado, b.local, b.responsavel, b.origem, b.adquirido_em, b.valor, b.observacao];
  const patrimonio = {
    async listar() {
      const congregacoes = await lugares(pode.cuidaDoPatrimonio, "O patrimônio fica com a secretaria, a tesouraria e quem dirige.");
      const bens = await db.query<{ valor: string | number | null }>(
        `SELECT id, congregacao_id, numero, nome, categoria, quantidade, estado, local, responsavel, origem, to_char(adquirido_em, 'YYYY-MM-DD') AS adquirido_em, valor, observacao,
                to_char(baixa_em, 'YYYY-MM-DD') AS baixa_em, baixa_motivo FROM patrimonio WHERE igreja_id = $1 AND congregacao_id = ANY($2::uuid[]) ORDER BY numero LIMIT 5000`,
        [igreja.id, congregacoes.map((c) => c.id)],
      );
      return { congregacoes, bens: bens.map((b) => ({ ...b, valor: b.valor === null ? null : Number(b.valor) })) };
    },
    async criar(b: z.output<typeof bem>) {
      if (!pode.cuidaDoPatrimonio(b.congregacao_id)) throw new ErroHttp(403, "Você não cuida do patrimônio desta congregação.");
      await exigirLugar(db, igreja.id, b.congregacao_id, null);
      return db.tx(async (tx) => {
        // Um de cada vez, para dois cadastros juntos não pegarem o mesmo número.
        await tx.query("SELECT 1 FROM igrejas WHERE id = $1 FOR UPDATE", [igreja.id]);
        const [novo] = await tx.query<{ id: string; numero: number }>(
          `INSERT INTO patrimonio (igreja_id, numero, congregacao_id, nome, categoria, quantidade, estado, local, responsavel, origem, adquirido_em, valor, observacao)
           VALUES ($1, (SELECT coalesce(max(numero), 0) + 1 FROM patrimonio WHERE igreja_id = $1), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id, numero`,
          [igreja.id, ...valores(b)],
        );
        return novo!;
      });
    },
    async editar(id: string, b: z.output<typeof bem>) {
      const antes = await exigirBem(id);
      if (antes.baixa_em) throw new ErroHttp(409, "Este bem já teve baixa.");
      // Levar um bem para outra congregação: só para onde a pessoa também cuida.
      if (!pode.cuidaDoPatrimonio(b.congregacao_id)) throw new ErroHttp(403, "Você não cuida do patrimônio da outra congregação.");
      await exigirLugar(db, igreja.id, b.congregacao_id, null);
      await db.query(
        `UPDATE patrimonio SET congregacao_id = $2, nome = $3, categoria = $4, quantidade = $5, estado = $6, local = $7, responsavel = $8, origem = $9, adquirido_em = $10, valor = $11,
                observacao = $12, atualizado_em = now() WHERE id = $1`,
        [id, ...valores(b)],
      );
    },
    async darBaixa(id: string, { motivo, data }: z.output<typeof baixaDoBem>) {
      const b = await exigirBem(id);
      await db.tx(async (tx) => {
        const [mudou] = await tx.query("UPDATE patrimonio SET baixa_em = $2, baixa_motivo = $3 WHERE id = $1 AND baixa_em IS NULL RETURNING id", [id, data, motivo]);
        if (!mudou) throw new ErroHttp(409, "Este bem já teve baixa.");
        await registrar(tx, "bem_baixa", { numero: b.numero, nome: b.nome, motivo, congregacao: b.congregacao_id });
      });
    },
    async desfazerBaixa(id: string) {
      const b = await exigirBem(id);
      await db.tx(async (tx) => {
        const [mudou] = await tx.query("UPDATE patrimonio SET baixa_em = NULL, baixa_motivo = '' WHERE id = $1 AND baixa_em IS NOT NULL RETURNING id", [id]);
        if (!mudou) throw new ErroHttp(409, "Este bem não teve baixa.");
        await registrar(tx, "bem_volta", { numero: b.numero, nome: b.nome, congregacao: b.congregacao_id });
      });
    },
  };
  return { atas, patrimonio };
}
