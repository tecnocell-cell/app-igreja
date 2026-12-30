import type { z } from "zod";
import { acessoDe } from "./acessos.js";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { novosDocumentos } from "./esquemasSecretaria.js";
import type { Vinculo } from "./igrejas.js";
import { VERSAO_DA_FOTO } from "./fotosDosMembros.js";
import { exigirLugar, lugaresDe } from "./lugares.js";

type Novos = z.output<typeof novosDocumentos>;
/** O que está impresso, do jeito que saiu. */
export interface ConteudoDoDocumento extends Omit<Novos["itens"][number], "usuario_id" | "nome"> {
  cidade: string;
  assinaturas: Novos["assinaturas"];
}
const CAMPOS = `d.id, d.tipo, d.ano, d.numero, d.nome, d.congregacao_id, to_char(d.data, 'YYYY-MM-DD') AS data, to_char(d.validade, 'YYYY-MM-DD') AS validade,
  d.cancelado_em, d.motivo, nullif(u.nome, '') AS autor`;

/** Carteirinhas, cartas e certificados: quem cuida do cadastro emite e guarda o registro. */
export function criarDocumentos(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  async function minhas() {
    const lugares = (await lugaresDe(db, igreja.id, (c, d) => !d && pode.cuidaCadastro(c))).map(({ id, nome }) => ({ id, nome }));
    if (!lugares.length) throw new ErroHttp(403, "Os documentos ficam com a secretaria e com quem dirige a congregação.");
    return lugares;
  }

  return {
    async listar() {
      const congregacoes = await minhas();
      const ids = congregacoes.map((c) => c.id);
      const documentos = await db.query(
        `SELECT ${CAMPOS} FROM documentos d LEFT JOIN usuarios u ON u.id = d.autor_id
          WHERE d.igreja_id = $1 AND d.congregacao_id = ANY($2::uuid[]) ORDER BY d.ano DESC, d.numero DESC LIMIT 10000`,
        [igreja.id, ids],
      );
      // Quem assinou o último costuma assinar o próximo.
      const [ultimo] = await db.query<{ cidade: string; assinaturas: ConteudoDoDocumento["assinaturas"] }>(
        `SELECT conteudo->>'cidade' AS cidade, conteudo->'assinaturas' AS assinaturas FROM documentos
          WHERE igreja_id = $1 AND congregacao_id = ANY($2::uuid[]) AND cancelado_em IS NULL ORDER BY criado_em DESC LIMIT 1`,
        [igreja.id, ids],
      );
      return { documentos, congregacoes, ultimo: ultimo ?? null };
    },

    /** As folhas para imprimir, na ordem em que foram emitidas. */
    async folhas(ids: string[]) {
      const lugares = (await minhas()).map((c) => c.id);
      const folhas = await db.query<{ id: string }>(
        `SELECT ${CAMPOS}, c.nome AS congregacao, d.conteudo, d.usuario_id, ${VERSAO_DA_FOTO} AS foto
           FROM documentos d JOIN congregacoes c ON c.id = d.congregacao_id LEFT JOIN usuarios u ON u.id = d.autor_id
           LEFT JOIN fotos_membros foto ON foto.usuario_id = d.usuario_id
          WHERE d.igreja_id = $1 AND d.congregacao_id = ANY($2::uuid[]) AND d.id = ANY($3::uuid[]) ORDER BY d.ano, d.numero`,
        [igreja.id, lugares, ids],
      );
      if (folhas.length !== new Set(ids).size) throw new ErroHttp(404, "Documento não encontrado.");
      return folhas;
    },

    async emitir({ itens, ...d }: Novos) {
      if (!pode.cuidaCadastro(d.congregacao_id)) throw new ErroHttp(403, "Você não emite documentos desta congregação.");
      await exigirLugar(db, igreja.id, d.congregacao_id, null);
      const pessoas = [...new Set(itens.flatMap((i) => i.usuario_id ?? []))];
      const ano = Number(d.data.slice(0, 4));
      return db.tx(async (tx) => {
        const achadas = await tx.query("SELECT 1 FROM membros WHERE igreja_id = $1 AND congregacao_id = $2 AND usuario_id = ANY($3::uuid[]) AND situacao <> 'pendente'", [igreja.id, d.congregacao_id, pessoas]);
        if (achadas.length !== pessoas.length) throw new ErroHttp(404, "Uma das pessoas não é desta congregação.");
        const [n] = await tx.query<{ ultimo: number }>(
          `INSERT INTO documentos_numeros (igreja_id, ano, ultimo) VALUES ($1, $2, $3)
           ON CONFLICT (igreja_id, ano) DO UPDATE SET ultimo = documentos_numeros.ultimo + excluded.ultimo RETURNING ultimo`,
          [igreja.id, ano, itens.length],
        );
        const ids: string[] = [];
        for (const [i, { usuario_id, nome, ...resto }] of itens.entries()) {
          const conteudo: ConteudoDoDocumento = { ...resto, cidade: d.cidade, assinaturas: d.assinaturas };
          const [novo] = await tx.query<{ id: string }>(
            `INSERT INTO documentos (igreja_id, congregacao_id, usuario_id, autor_id, tipo, ano, numero, nome, data, validade, conteudo)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb) RETURNING id`,
            [igreja.id, d.congregacao_id, usuario_id, quem.id, d.tipo, ano, n!.ultimo - itens.length + 1 + i, nome, d.data, d.validade, JSON.stringify(conteudo)],
          );
          ids.push(novo!.id);
        }
        return { ids };
      });
    },

    /** O número continua no registro, como cancelado. */
    async cancelar(id: string, motivo: string) {
      const [d] = await db.query<{ congregacao_id: string; cancelado_em: Date | null; numero: number; ano: number }>("SELECT congregacao_id, cancelado_em, numero, ano FROM documentos WHERE id = $1 AND igreja_id = $2", [id, igreja.id]);
      if (!d || !pode.cuidaCadastro(d.congregacao_id)) throw new ErroHttp(404, "Documento não encontrado.");
      await db.tx(async (tx) => {
        const [mudou] = await tx.query("UPDATE documentos SET cancelado_em = now(), motivo = $2 WHERE id = $1 AND cancelado_em IS NULL RETURNING id", [id, motivo]);
        if (!mudou) throw new ErroHttp(409, "Este documento já está cancelado.");
        await tx.query("INSERT INTO auditoria (igreja_id, autor_id, acao, detalhes) VALUES ($1, $2, 'documento_cancelado', $3::jsonb)", [igreja.id, quem.id, JSON.stringify({ numero: `${d.numero}/${d.ano}`, congregacao: d.congregacao_id })]);
      });
    },
  };
}
