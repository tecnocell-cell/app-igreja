import type { z } from "zod";
import { acessoDe } from "./acessos.js";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { familia } from "./esquemasSecretaria.js";
import type { Situacao, Vinculo } from "./igrejas.js";
import { exigirLugar, lugaresDe } from "./lugares.js";

export interface PessoaDaFamilia {
  usuario_id: string | null;
  nome: string;
  nascimento: string | null;
  parentesco: string;
  /** Vazio de quem não tem ficha ou já é de uma congregação que não é de quem está olhando. */
  celular: string;
  situacao: Situacao | null;
  falecido: boolean;
}

const NOME = "coalesce(nullif(f.nome_completo, ''), nullif(u.nome, ''), 'Sem nome')";

/** Só quem cuida do cadastro vê e monta as famílias. */
export function criarFamilias(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);

  async function exigir(ex: Executor, id: string) {
    const [f] = await ex.query<{ congregacao_id: string }>("SELECT congregacao_id FROM familias WHERE id = $1 AND igreja_id = $2 FOR UPDATE", [id, igreja.id]);
    if (!f || !pode.cuidaCadastro(f.congregacao_id)) throw new ErroHttp(404, "Família não encontrada.");
  }

  return {
    async listar() {
      const lugares = (await lugaresDe(db, igreja.id, (c, d) => !d && pode.cuidaCadastro(c))).map(({ id, nome }) => ({ id, nome }));
      if (!lugares.length) throw new ErroHttp(403, "As famílias ficam com a secretaria e com quem dirige a congregação.");
      const meus = lugares.map((l) => l.id);
      const familias = await db.query<{ id: string; congregacao_id: string; nome: string; observacao: string }>(
        "SELECT id, congregacao_id, nome, observacao FROM familias WHERE igreja_id = $1 AND congregacao_id = ANY($2::uuid[]) ORDER BY lower(nome), criado_em",
        [igreja.id, meus],
      );
      const pessoas = await db.query<PessoaDaFamilia & { familia_id: string; congregacao: string | null }>(
        `SELECT p.familia_id, p.usuario_id, p.parentesco, CASE WHEN p.usuario_id IS NULL THEN p.nome ELSE ${NOME} END AS nome,
                to_char(coalesce(f.nascimento, p.nascimento), 'YYYY-MM-DD') AS nascimento, coalesce(f.celular, '') AS celular,
                m.situacao, coalesce(m.saida_motivo = 'falecido', false) AS falecido, m.congregacao_id AS congregacao
           FROM familia_pessoas p JOIN familias fa ON fa.id = p.familia_id
           LEFT JOIN usuarios u ON u.id = p.usuario_id LEFT JOIN fichas f ON f.usuario_id = p.usuario_id LEFT JOIN membros m ON m.usuario_id = p.usuario_id
          WHERE fa.igreja_id = $1 AND fa.congregacao_id = ANY($2::uuid[]) ORDER BY p.ordem`,
        [igreja.id, meus],
      );
      const membros = await db.query<{ id: string; nome: string; congregacao_id: string; familia_id: string | null }>(
        `SELECT m.usuario_id AS id, ${NOME} AS nome, m.congregacao_id, p.familia_id
           FROM membros m JOIN usuarios u ON u.id = m.usuario_id LEFT JOIN fichas f ON f.usuario_id = m.usuario_id
           LEFT JOIN familia_pessoas p ON p.usuario_id = m.usuario_id
          WHERE m.igreja_id = $1 AND m.congregacao_id = ANY($2::uuid[]) AND m.situacao IN ('ativo', 'bloqueado') ORDER BY 2, 1`,
        [igreja.id, meus],
      );
      return {
        congregacoes: lugares,
        membros,
        familias: familias.map((f) => ({
          ...f,
          pessoas: pessoas.filter((p) => p.familia_id === f.id).map(({ familia_id: _, congregacao, ...p }) => ({
            ...p,
            celular: congregacao && pode.cuidaCadastro(congregacao) ? p.celular : "",
            nascimento: congregacao && !pode.cuidaCadastro(congregacao) ? null : p.nascimento,
          })),
        })),
      };
    },

    /** Cria ou troca a família inteira. */
    async salvar(id: string | null, f: z.output<typeof familia>) {
      if (!pode.cuidaCadastro(f.congregacao_id)) throw new ErroHttp(403, "Você não cuida do cadastro desta congregação.");
      await exigirLugar(db, igreja.id, f.congregacao_id, null);
      return db.tx(async (tx) => {
        if (id) await exigir(tx, id);
        const ligados = f.pessoas.flatMap((p) => p.usuario_id ?? []);
        const membros = await tx.query<{ id: string; nome: string; congregacao_id: string; familia_id: string | null }>(
          `SELECT m.usuario_id AS id, ${NOME} AS nome, m.congregacao_id, p.familia_id FROM membros m JOIN usuarios u ON u.id = m.usuario_id
             LEFT JOIN fichas f ON f.usuario_id = m.usuario_id LEFT JOIN familia_pessoas p ON p.usuario_id = m.usuario_id
            WHERE m.igreja_id = $1 AND m.usuario_id = ANY($2::uuid[]) AND m.situacao <> 'pendente'`,
          [igreja.id, ligados],
        );
        for (const u of ligados) {
          const m = membros.find((x) => x.id === u);
          // Quem já estava na família continua, mesmo que tenha mudado de congregação.
          if (!m || (m.congregacao_id !== f.congregacao_id && !(id && m.familia_id === id))) throw new ErroHttp(404, "Uma das pessoas não é desta congregação.");
          if (m.familia_id && m.familia_id !== id) throw new ErroHttp(409, `${m.nome} já está em outra família. Tire de lá antes.`);
        }
        const [salva] = id
          ? await tx.query<{ id: string }>("UPDATE familias SET congregacao_id = $2, nome = $3, observacao = $4 WHERE id = $1 RETURNING id", [id, f.congregacao_id, f.nome, f.observacao])
          : await tx.query<{ id: string }>("INSERT INTO familias (igreja_id, congregacao_id, nome, observacao) VALUES ($1, $2, $3, $4) RETURNING id", [igreja.id, f.congregacao_id, f.nome, f.observacao]);
        await tx.query("DELETE FROM familia_pessoas WHERE familia_id = $1", [salva!.id]);
        for (const [ordem, p] of f.pessoas.entries()) {
          await tx.query("INSERT INTO familia_pessoas (familia_id, usuario_id, nome, nascimento, parentesco, ordem) VALUES ($1, $2, $3, $4, $5, $6)", [
            salva!.id, p.usuario_id, p.nome, p.nascimento, p.parentesco, ordem,
          ]);
        }
        return salva!;
      });
    },

    /** Desfaz a família. O cadastro das pessoas continua. */
    async excluir(id: string) {
      await db.tx(async (tx) => {
        await exigir(tx, id);
        await tx.query("DELETE FROM familias WHERE id = $1", [id]);
      });
    },
  };
}

/** A família acompanha quando o último com cadastro muda de congregação. */
export const levarFamilia = (tx: Executor, usuario: string, congregacao: string) =>
  tx.query(
    `UPDATE familias f SET congregacao_id = $2 WHERE f.id = (SELECT familia_id FROM familia_pessoas WHERE usuario_id = $1)
        AND NOT EXISTS (SELECT 1 FROM familia_pessoas p JOIN membros m ON m.usuario_id = p.usuario_id
                         WHERE p.familia_id = f.id AND m.congregacao_id <> $2 AND m.situacao <> 'desativado')`,
    [usuario, congregacao],
  );

/** Quem exclui a conta leva junto a família em que só essa pessoa tinha cadastro: os nomes dos filhos não ficam para trás. */
export const apagarFamiliaDe = (tx: Executor, usuario: string) =>
  tx.query(
    `DELETE FROM familias f WHERE f.id = (SELECT familia_id FROM familia_pessoas WHERE usuario_id = $1)
        AND NOT EXISTS (SELECT 1 FROM familia_pessoas p WHERE p.familia_id = f.id AND p.usuario_id IS NOT NULL AND p.usuario_id <> $1)`,
    [usuario],
  );
