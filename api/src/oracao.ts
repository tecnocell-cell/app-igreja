import type { z } from "zod";
import type { Db } from "./db.js";
import { acessoDe } from "./acessos.js";
import { ErroHttp } from "./erros.js";
import type { mudancaDoPedido, novoPedido, pedidoDoSite } from "./esquemasConvivencia.js";
import type { Vinculo } from "./igrejas.js";
import { conferirVolume, congregacaoDoFormulario } from "./visitantes.js";

export interface PedidoDeOracao {
  id: string;
  texto: string;
  /** Vazio quando a pessoa pediu para não aparecer. */
  nome: string;
  anonimo: boolean;
  /** Só para a equipe, e só nos que vieram pelo site. */
  celular: string;
  meu: boolean;
  do_site: boolean;
  quem_ve: "congregacao" | "equipe";
  situacao: "aberto" | "respondido" | "encerrado";
  testemunho: string;
  congregacao: string;
  criado_em: string;
  orando: number;
  eu_oro: boolean;
  /** Dirige a congregação ou é da equipe de oração. */
  cuido: boolean;
}

/**
 * O pedido da congregação é visto por quem é dela; o reservado, só por quem dirige e pela equipe de oração.
 * O nome de quem pediu sem se identificar não sai daqui para ninguém, nem para a liderança.
 */
export function criarOracao(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja, congregacao } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  const visivel = `p.igreja_id = $1 AND (p.autor_id = $2 OR $4::boolean OR p.congregacao_id = ANY($5::uuid[]) OR (p.congregacao_id = $3 AND p.quem_ve = 'congregacao'))`;
  const parametros = [igreja.id, quem.id, congregacao.id, pode.presidente, pode.congregacoesDaOracao];

  async function exigir(id: string) {
    const [p] = await db.query<{ autor_id: string | null; congregacao_id: string }>(`SELECT p.autor_id, p.congregacao_id FROM pedidos_oracao p WHERE ${visivel} AND p.id = $6`, [...parametros, id]);
    if (!p) throw new ErroHttp(404, "Pedido não encontrado.");
    return { ...p, meu: p.autor_id === quem.id, cuido: pode.cuidaDaOracao(p.congregacao_id) };
  }

  return {
    async listar(): Promise<PedidoDeOracao[]> {
      const linhas = await db.query<Omit<PedidoDeOracao, "cuido"> & { congregacao_id: string }>(
        `SELECT p.id, p.texto, p.anonimo, p.quem_ve, p.situacao, p.testemunho, p.criado_em, p.congregacao_id, c.nome AS congregacao, p.celular,
                CASE WHEN p.anonimo THEN '' ELSE coalesce(nullif(p.nome, ''), nullif(u.nome, ''), '') END AS nome,
                coalesce(p.autor_id = $2, false) AS meu, p.autor_id IS NULL AS do_site,
                (SELECT count(*)::int FROM pedidos_orando o WHERE o.pedido_id = p.id) AS orando,
                EXISTS (SELECT 1 FROM pedidos_orando o WHERE o.pedido_id = p.id AND o.usuario_id = $2) AS eu_oro
           FROM pedidos_oracao p JOIN congregacoes c ON c.id = p.congregacao_id LEFT JOIN usuarios u ON u.id = p.autor_id
          WHERE ${visivel}
          ORDER BY p.situacao = 'aberto' DESC, CASE WHEN p.situacao = 'aberto' THEN p.criado_em ELSE p.mudou_em END DESC LIMIT 1000`,
        parametros,
      );
      return linhas.map(({ congregacao_id, celular, ...p }) => {
        const cuido = pode.cuidaDaOracao(congregacao_id);
        return { ...p, cuido, celular: cuido ? celular : "" };
      });
    },

    async pedir(p: z.infer<typeof novoPedido>) {
      const [novo] = await db.query<{ id: string }>(
        "INSERT INTO pedidos_oracao (igreja_id, congregacao_id, autor_id, texto, quem_ve, anonimo) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        [igreja.id, congregacao.id, quem.id, p.texto, p.quem_ve, p.anonimo],
      );
      return novo!;
    },

    async orar(id: string, sim: boolean) {
      await exigir(id);
      await (sim
        ? db.query("INSERT INTO pedidos_orando (pedido_id, usuario_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [id, quem.id])
        : db.query("DELETE FROM pedidos_orando WHERE pedido_id = $1 AND usuario_id = $2", [id, quem.id]));
    },

    async mudar(id: string, m: z.infer<typeof mudancaDoPedido>) {
      const p = await exigir(id);
      // Contar que Deus respondeu é de quem pediu; nos do site, da equipe. A equipe também encerra os antigos.
      const deQuem = p.meu || (p.cuido && (p.autor_id === null || m.situacao !== "respondido"));
      if (!deQuem) throw new ErroHttp(403, "Só quem pediu a oração pode fazer isto.");
      await db.query("UPDATE pedidos_oracao SET situacao = $2, testemunho = CASE WHEN $2 = 'respondido' THEN $3 ELSE testemunho END, mudou_em = now() WHERE id = $1", [id, m.situacao, m.testemunho]);
    },

    async excluir(id: string) {
      const p = await exigir(id);
      if (!p.meu && !p.cuido) throw new ErroHttp(403, "Só quem pediu ou a equipe de oração apaga.");
      await db.query("DELETE FROM pedidos_oracao WHERE id = $1", [id]);
    },
  };
}

export async function pedidoChegou(db: Db, igreja: string, p: z.infer<typeof pedidoDoSite>) {
  const congregacao = await congregacaoDoFormulario(db, igreja, p.congregacao_id);
  await conferirVolume(db, igreja, "pedidos_oracao");
  await db.query(
    "INSERT INTO pedidos_oracao (igreja_id, congregacao_id, nome, celular, texto, quem_ve, anonimo) VALUES ($1, $2, $3, $4, $5, 'equipe', $6)",
    [igreja, congregacao.id, p.nome, p.celular, p.texto, !p.nome],
  );
  return congregacao;
}
