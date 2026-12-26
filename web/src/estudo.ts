import { carregarArquivo, carregarLivro, livros, nomeDoLivro, type Capitulos, type Local } from "./biblia";
import { carregarVersao, type Versao } from "./versoes";

export interface PalavraOriginal {
  forma: string;
  som: string;
  /** Número de Strong. A letra no fim separa palavras diferentes com o mesmo número. */
  numero: string;
  /** A palavra que a traduz neste versículo ou, sem correspondência segura, como ela costuma ser traduzida. Pode ficar vazia. */
  sentido: string;
  geral: boolean;
}
export interface Original {
  palavras: [forma: string, som: string, numero: string][];
  capitulos: number[][][];
  /** Posição da palavra no versículo em português, ou o sentido em inglês. */
  ligacoes: (number | string)[][][];
}
/** `portugues` são as palavras da Bíblia Livre que mais aparecem no lugar desta. */
export type Verbete = [forma: string, som: string, portugues: string[], ingles: string, vezes: number];
export type Lexico = Record<string, Verbete>;

export const carregarLexico = () => carregarArquivo<Lexico>("/estudo/lexico.json");
const originais = (livro: string) => carregarArquivo<Original>(`/estudo/original/${livro}.json`);

/** As palavras de cada versículo do capítulo, na ordem do original. */
export async function originalDoCapitulo(livro: string, capitulo: number): Promise<PalavraOriginal[][]> {
  const [{ palavras, capitulos, ligacoes }, portugues, lexico] = await Promise.all([originais(livro), carregarLivro(livro), carregarLexico()]);
  return (capitulos[capitulo - 1] ?? []).map((verso, v) => {
    const texto = separarPalavras(portugues[capitulo - 1]![v]!);
    return verso.map((i, p) => {
      const [forma, som, numero] = palavras[i]!;
      const ligacao = ligacoes[capitulo - 1]![v]![p]!;
      const geral = typeof ligacao === "string";
      return { forma, som, numero, sentido: geral ? lexico[numero]?.[2][0] ?? "" : texto[ligacao]!, geral };
    });
  });
}
/** Igual à separação de scripts/gerar-estudo.py, que gravou as posições. */
export const separarPalavras = (texto: string): string[] => texto.match(/\p{L}+/gu) ?? [];

export const emHebraico = (livro: string) => livros.findIndex((l) => l.id === livro) < 39;

export interface Passagem extends Local {
  de: number;
  ate: number;
}

/** "ROM 5:8-10", como está nos arquivos de estudo. */
export function lerCodigo(codigo: string): Passagem {
  const [, livro, capitulo, de, ate] = /^(\w{3}) (\d+):(\d+)(?:-(\d+))?$/.exec(codigo)!;
  return { livro: livro!, capitulo: Number(capitulo), de: Number(de), ate: Number(ate ?? de) };
}
export const escreverReferencia = ({ livro, capitulo, de, ate }: Local) =>
  `${nomeDoLivro(livro)} ${capitulo}${de ? `:${de}${ate && ate !== de && ate !== Infinity ? `-${ate}` : ""}` : ""}`;

export async function referenciasDe(livro: string, capitulo: number, versiculo: number) {
  const todas = await carregarArquivo<string[][][]>(`/estudo/referencias/${livro}.json`);
  const passagens = (todas[capitulo - 1]?.[versiculo - 1] ?? []).map(lerCodigo);
  return Promise.all(
    passagens.map(async (p) => {
      const versos = (await carregarLivro(p.livro))[p.capitulo - 1] ?? [];
      return { ...p, texto: versos.slice(p.de - 1, p.ate).filter(Boolean).join(" ") };
    }),
  );
}

/** Onde a palavra original aparece, por livro, na ordem da Bíblia. As comuns demais não têm lista. */
export async function ondeAparece(numero: string): Promise<{ livro: string; locais: Passagem[] }[]> {
  const lote = `${numero[0]}${Math.floor(Number(numero.slice(1, 5)) / 200)}`;
  const onde = (await carregarArquivo<Record<string, Record<string, string>>>(`/estudo/onde/${lote}.json`))[numero] ?? {};
  return livros.filter((l) => onde[l.id]).map(({ id }) => ({
    livro: id,
    locais: onde[id]!.split(" ").map((local) => lerCodigo(`${id} ${local}`)),
  }));
}
export const MAXIMO_DE_OCORRENCIAS = 600;

const simplificar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const LETRAS = /[\p{L}\p{M}]+/gu;

export interface Achado extends Passagem {
  texto: string;
}

/**
 * Versículos com todas as palavras digitadas, em qualquer ordem e sem ligar para acentos.
 * Entre aspas, vale a frase exata. Sem nenhum resultado, aceita começos de palavra: "perdo" acha "perdoar".
 * Com `formas`, basta uma delas: a ficha de "fariseu" acha também "fariseus".
 */
export function procurar(biblia: { livro: string; capitulos: Capitulos }[], busca: string, formas?: string[]): { achados: Achado[]; termos: string[] } {
  const frase = /^["“]/.test(busca.trim());
  const termos = simplificar(busca).match(LETRAS) ?? [];
  if (!termos.length) return { achados: [], termos };
  const alvo = ` ${termos.join(" ")} `;

  const varrer = (serve: (palavras: string[]) => boolean) => {
    const achados: Achado[] = [];
    for (const { livro, capitulos } of biblia) {
      capitulos.forEach((versos, c) =>
        versos.forEach((texto, v) => {
          if (texto && serve(simplificar(texto).match(LETRAS) ?? [])) {
            achados.push({ livro, capitulo: c + 1, de: v + 1, ate: v + 1, texto });
          }
        }),
      );
    }
    return achados;
  };
  if (formas) {
    // Numa expressão, "reino de deus", só a primeira palavra fica em destaque.
    const [palavras, expressoes] = [formas.filter((f) => !f.includes(" ")), formas.filter((f) => f.includes(" "))];
    const serve = (p: string[]) => palavras.some((f) => p.includes(f)) || expressoes.some((f) => ` ${p.join(" ")} `.includes(` ${f} `));
    return { achados: varrer(serve), termos: [...new Set(formas.map((f) => f.split(" ")[0]!))] };
  }
  if (frase) return { achados: varrer((p) => ` ${p.join(" ")} `.includes(alvo)), termos };
  const exatos = varrer((p) => termos.every((t) => p.includes(t)));
  return { achados: exatos.length ? exatos : varrer((p) => termos.every((t) => p.some((x) => x.startsWith(t)))), termos };
}

export async function procurarNaBiblia(busca: string, versao: Versao, formas?: string[]) {
  const biblia = await Promise.all(
    livros.map(async ({ id }) => ({ livro: id, capitulos: await carregarVersao(versao, id) })),
  );
  return procurar(biblia, busca, formas);
}

/** Separa o texto em pedaços, marcando as palavras procuradas. */
export function destacarTermos(texto: string, termos: string[]): { texto: string; achado: boolean }[] {
  const inteira = (p: string) => termos.includes(p);
  const comeco = (p: string) => termos.some((t) => p.startsWith(t));
  const pedacos = texto.split(/([\p{L}\p{M}]+)/u).filter(Boolean);
  const serve = pedacos.some((p) => inteira(simplificar(p))) ? inteira : comeco;
  return pedacos.map((p) => ({ texto: p, achado: serve(simplificar(p)) }));
}

// O navegador só oferece este armazenamento em endereços seguros (https ou o próprio computador).
export const podeBaixar = () => "caches" in window && "serviceWorker" in navigator;

async function situacao() {
  const { arquivos, bytes } = await carregarArquivo<{ arquivos: string[]; bytes: number }>("/estudo/lista.json");
  const cache = await caches.open("estudo-4");
  const guardados = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  return { cache, bytes, total: arquivos.length, faltam: arquivos.map((a) => `/estudo/${a}`).filter((a) => !guardados.has(a)) };
}

export async function faltaBaixar() {
  const { faltam, bytes } = await situacao();
  return faltam.length ? Math.round(bytes / 1_000_000) : 0;
}

export async function baixarEstudo(aoAvancar: (porcento: number) => void) {
  const { cache, faltam, total } = await situacao();
  let prontos = total - faltam.length;
  const fila = [...faltam];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let caminho = fila.shift(); caminho; caminho = fila.shift()) {
        await cache.add(caminho);
        aoAvancar(Math.floor((++prontos / total) * 100));
      }
    }),
  );
}
