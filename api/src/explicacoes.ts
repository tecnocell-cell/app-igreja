import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { Explicacao, Explicador, MaterialDoVersiculo } from "./ia.js";

interface Original {
  palavras: [forma: string, som: string, numero: string][];
  capitulos: number[][][];
}
type Lexico = Record<string, [forma: string, som: string, portugues: string[], ingles: string, vezes: number]>;

/** O texto sai dos arquivos do app, e não do pedido: a explicação guardada serve a todas as contas. */
async function reunir(pasta: string, livro: string, capitulo: number, versiculo: number): Promise<MaterialDoVersiculo> {
  const ler = async <T>(nome: string) => JSON.parse(await readFile(path.join(pasta, nome), "utf8")) as T;
  const inexistente = () => new ErroHttp(404, "Esse versículo não existe.");
  const capitulos = await ler<string[][]>(`biblia/${livro}.json`).catch((erro: NodeJS.ErrnoException) => {
    throw erro.code === "ENOENT" ? inexistente() : erro;
  });
  const versos = capitulos[capitulo - 1];
  const texto = versos?.[versiculo - 1];
  if (!versos || !texto) throw inexistente();

  const [kingJames, original, lexico] = await Promise.all([
    ler<string[][]>(`estudo/kjv/${livro}.json`),
    ler<Original>(`estudo/original/${livro}.json`),
    ler<Lexico>("estudo/lexico.json"),
  ]);
  const inicio = Math.max(0, versiculo - 5);
  return {
    referencia: `${livro} ${capitulo}:${versiculo}`,
    texto,
    trecho: versos.slice(inicio, versiculo + 4).map((t, i) => `${inicio + i + 1} ${t}`),
    king_james: kingJames[capitulo - 1]?.[versiculo - 1] ?? "",
    original: (original.capitulos[capitulo - 1]?.[versiculo - 1] ?? []).map((indice) => {
      const [forma, som, numero] = original.palavras[indice]!;
      return [forma, som, lexico[numero]?.[3]].filter(Boolean).join(" | ");
    }),
  };
}

export function criarExplicacoes(db: Db, pasta: string | undefined, explicar: Explicador | undefined) {
  const emAndamento = new Map<string, Promise<Explicacao>>();

  async function guardada(livro: string, capitulo: number, versiculo: number) {
    const [linha] = await db.query<Explicacao>(
      "SELECT simples, detalhes, contexto FROM explicacoes WHERE livro = $1 AND capitulo = $2 AND versiculo = $3",
      [livro, capitulo, versiculo],
    );
    return linha;
  }

  async function gerar(livro: string, capitulo: number, versiculo: number): Promise<Explicacao> {
    const nova = await explicar!(await reunir(pasta!, livro, capitulo, versiculo));
    await db.query(
      `INSERT INTO explicacoes (livro, capitulo, versiculo, simples, detalhes, contexto)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
      [livro, capitulo, versiculo, nova.simples, nova.detalhes, nova.contexto],
    );
    return nova;
  }

  return {
    disponivel: Boolean(pasta && explicar),
    guardada,
    /** `aoGerar` roda só quando a IA vai mesmo ser usada. */
    async obter(livro: string, capitulo: number, versiculo: number, aoGerar: () => void) {
      const pronta = await guardada(livro, capitulo, versiculo);
      if (pronta) return pronta;
      if (!pasta || !explicar) throw new ErroHttp(503, "A IA não está configurada neste servidor.");
      const chave = `${livro} ${capitulo}:${versiculo}`;
      let pedido = emAndamento.get(chave);
      if (!pedido) {
        aoGerar();
        pedido = gerar(livro, capitulo, versiculo).finally(() => emAndamento.delete(chave));
        emAndamento.set(chave, pedido);
      }
      return pedido;
    },
  };
}
