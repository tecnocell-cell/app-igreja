import { acessoDe } from "./acessos.js";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { Vinculo } from "./igrejas.js";

export interface CamposHino {
  numero: number | null;
  titulo: string;
  letra: string;
}
export type Hino = CamposHino & { id: string; hinario_id: string };
export interface Hinario {
  id: string;
  nome: string;
  total: number;
}

const naoEncontrado = (o: string) => new ErroHttp(404, `${o} não encontrado.`);
const repetido = (erro: unknown, mensagem: string) => {
  if ((erro as { code?: string }).code === "23505") throw new ErroHttp(409, mensagem);
  throw erro;
};
// O PostgreSQL não guarda o caractere nulo, que às vezes vem junto quando se cola de um PDF.
const limpo = <T extends object>(campos: T) =>
  Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, typeof v === "string" ? v.replace(/\0/g, "") : v])) as T;
const jaTem = (numero: number | null | undefined) => `Este hinário já tem o hino ${numero}.`;

/** Os hinários são da igreja toda: todos cantam e leem; quem prega e a secretaria cadastram. */
export function criarHinos(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const igreja = quem.vinculo.igreja.id;
  const podeEditar = acessoDe(quem.id, quem.vinculo).cuidaDosHinos;
  const exigirEdicao = () => {
    if (!podeEditar) throw new ErroHttp(403, "Os hinos são cadastrados por pastores, pregadores e pela secretaria.");
  };
  async function exigirHinario(id: string) {
    const [h] = await db.query<{ id: string; nome: string }>("SELECT id, nome FROM hinarios WHERE id = $1 AND igreja_id = $2", [id, igreja]);
    if (!h) throw naoEncontrado("Hinário");
    return h;
  }
  const HINO = "SELECT h.id, h.hinario_id, h.numero, h.titulo, h.letra FROM hinos h JOIN hinarios x ON x.id = h.hinario_id";
  async function hino(id: string) {
    const [h] = await db.query<Hino>(`${HINO} WHERE h.id = $1 AND x.igreja_id = $2`, [id, igreja]);
    if (!h) throw naoEncontrado("Hino");
    return h;
  }

  return {
    podeEditar,

    listar: () =>
      db.query<Hinario>(
        `SELECT x.id, x.nome, (SELECT count(*)::int FROM hinos h WHERE h.hinario_id = x.id) AS total
           FROM hinarios x WHERE x.igreja_id = $1 ORDER BY x.criado_em, x.nome`,
        [igreja],
      ),

    /** Com as letras: a busca é feita no aparelho, e o hinário abre no culto mesmo com sinal ruim. */
    async obter(id: string) {
      const h = await exigirHinario(id);
      const hinos = await db.query<Omit<Hino, "hinario_id">>(
        "SELECT id, numero, titulo, letra FROM hinos WHERE hinario_id = $1 ORDER BY numero NULLS LAST, titulo",
        [id],
      );
      return { ...h, hinos };
    },

    async criarHinario(nome: string) {
      exigirEdicao();
      const [h] = await db.query<{ id: string }>("INSERT INTO hinarios (igreja_id, nome) VALUES ($1, $2) RETURNING id", [igreja, nome.replace(/\0/g, "")])
        .catch((e) => repetido(e, "Já existe um hinário com este nome."));
      return { id: h!.id, nome, total: 0 };
    },

    async renomear(id: string, nome: string) {
      exigirEdicao();
      await exigirHinario(id);
      await db.query("UPDATE hinarios SET nome = $2 WHERE id = $1", [id, nome.replace(/\0/g, "")])
        .catch((e) => repetido(e, "Já existe um hinário com este nome."));
    },

    async excluirHinario(id: string) {
      exigirEdicao();
      await exigirHinario(id);
      await db.query("DELETE FROM hinarios WHERE id = $1", [id]);
    },

    async criarHino(hinarioId: string, campos: CamposHino) {
      exigirEdicao();
      await exigirHinario(hinarioId);
      const { numero, titulo, letra } = limpo(campos);
      const [h] = await db.query<{ id: string }>(
        "INSERT INTO hinos (hinario_id, numero, titulo, letra) VALUES ($1, $2, $3, $4) RETURNING id",
        [hinarioId, numero, titulo, letra],
      ).catch((e) => repetido(e, jaTem(numero)));
      return hino(h!.id);
    },

    /**
     * Muitos hinos de uma vez. O número que já existe fica como está, a não ser que se peça para substituir.
     * Tudo ou nada: se um falhar, nenhum entra.
     */
    async juntar(hinarioId: string, hinos: (CamposHino & { numero: number })[], substituir: boolean) {
      exigirEdicao();
      await exigirHinario(hinarioId);
      const vistos = new Set<number>();
      for (const { numero } of hinos) {
        if (vistos.has(numero)) throw new ErroHttp(400, `O hino ${numero} aparece duas vezes.`);
        vistos.add(numero);
      }
      return db.tx(async (tx) => {
        const ja = new Set((await tx.query<{ numero: number }>(
          "SELECT numero FROM hinos WHERE hinario_id = $1 AND numero = ANY($2::int[])", [hinarioId, [...vistos]],
        )).map((h) => h.numero));
        let novos = 0;
        let substituidos = 0;
        for (const h of hinos) {
          const { numero, titulo, letra } = limpo(h);
          if (!ja.has(numero)) {
            await tx.query("INSERT INTO hinos (hinario_id, numero, titulo, letra) VALUES ($1, $2, $3, $4)", [hinarioId, numero, titulo, letra]);
            novos++;
          } else if (substituir) {
            await tx.query("UPDATE hinos SET titulo = $3, letra = $4, atualizado_em = now() WHERE hinario_id = $1 AND numero = $2", [hinarioId, numero, titulo, letra]);
            substituidos++;
          }
        }
        return { novos, substituidos, mantidos: hinos.length - novos - substituidos };
      });
    },

    async editarHino(id: string, campos: Partial<CamposHino>) {
      exigirEdicao();
      const atual = await hino(id);
      const { numero, titulo, letra } = { ...atual, ...limpo(campos) };
      await db.query("UPDATE hinos SET numero = $2, titulo = $3, letra = $4, atualizado_em = now() WHERE id = $1", [id, numero, titulo, letra])
        .catch((e) => repetido(e, jaTem(numero)));
      return hino(id);
    },

    async excluirHino(id: string) {
      exigirEdicao();
      await hino(id);
      await db.query("DELETE FROM hinos WHERE id = $1", [id]);
    },
  };
}
