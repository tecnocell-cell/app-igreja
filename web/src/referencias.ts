import { nomeDoLivro, tabela } from "./biblia";

/** Quantos capítulos tem cada livro, na ordem da Bíblia. Evita tomar "Marcos 40" por uma passagem. */
const CAPITULOS = [
  50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4,
  28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22,
];
export const capitulosDe = (livro: string) => CAPITULOS[tabela.findIndex(([id]) => id === livro)] ?? 0;

/** Um pedaço do texto. Com `referencia`, ele é uma passagem que pode ser aberta na Bíblia. */
export interface Pedaco {
  texto: string;
  referencia?: string;
}

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "");
const compacto = (s: string) => s.normalize("NFC").toLowerCase().replace(/[\sªº°]/g, "");

const inteiros = new Map<string, string>();
const abreviados = new Map<string, string>();
for (const [id, nome, abreviacoes] of tabela) {
  // Sem o acento, "Jó" se confundiria com "Jo", que é João.
  inteiros.set(id === "JOB" ? "jó" : semAcento(compacto(nome)), id);
  for (const a of abreviacoes.split(" ")) (/^sl$|\p{L}{4}/u.test(a) ? inteiros : abreviados).set(a, id);
}

function acharLivro(numero: string, nome: string, temVersiculo: boolean) {
  const prefixo = compacto(numero).replace(/^i+$/, (n) => String(n.length));
  const escrito = prefixo + compacto(nome);
  const limpo = semAcento(escrito);
  const inteiro = inteiros.get(escrito) ?? inteiros.get(limpo);
  // Só com o capítulo, as abreviações se confundem com palavras: "Os 12 apóstolos", "Na 3ª aula".
  if (inteiro || !temVersiculo) return inteiro;
  const abreviado = abreviados.get(escrito) ?? abreviados.get(limpo);
  if (abreviado || limpo.length - prefixo.length < 3) return abreviado;
  // "Apoc. 3.20" e "Rom 8.28": o começo do nome.
  return [...inteiros].find(([chave]) => chave.startsWith(limpo))?.[1];
}

const VERSICULO = "(?:\\s?:\\s?|\\.)(\\d{1,3})(?!\\d)";
/** "-18", "-13:4", ",17", ",20-22": o que vem depois do primeiro número. */
const FIM = "((?:\\s?[-–—]\\s?\\d{1,3}(?:[:.]\\d{1,3})?)?(?:,\\s?\\d{1,3}(?![:.]?\\d)(?:\\s?[-–—]\\s?\\d{1,3})?)*)(?![\\p{L}\\p{N}])";
const PASSAGEM = new RegExp(
  `(?<![\\p{L}\\p{M}\\p{N}])((?:[1-3]\\s?[ªº°]?|I{1,3}(?=\\s))?\\s?)(\\p{Lu}[\\p{L}\\p{M}]+)\\.?\\s?(\\d{1,3})(?!\\d)(?:${VERSICULO})?${FIM}`,
  "gu",
);
/** "Gênesis 12.1-3; 15.6" e "Êxodo 30:17-21 e 38:8": a segunda passagem é do mesmo livro. */
const DO_MESMO_LIVRO = new RegExp(`((?:\\s?[;,]|\\s+e)\\s+)(\\d{1,3})${VERSICULO}${FIM}`, "uy");
/** "Tito 2 anos" e "João 3%" não são capítulos. */
const MEDIDA = /^\s?(?:%|[ªº°]|(?:anos?|dias?|meses|m[êe]s|semanas?|horas?|vezes)(?!\p{L}))/u;

/** A passagem como o leitor da Bíblia entende, ou nada, se ela não existe. */
function montar(livro: string, capitulo: string, versiculo: string | undefined, fim: string): string | undefined {
  const total = capitulosDe(livro);
  const cap = Number(capitulo);
  // "Judas 3" é o versículo 3 do único capítulo.
  if (versiculo === undefined && total === 1 && cap > 1) return cap <= 25 ? montar(livro, "1", capitulo, fim) : undefined;
  if (cap < 1 || cap > total) return undefined;
  if (versiculo === undefined) return `${nomeDoLivro(livro)} ${cap}`;
  // Só o Salmo 119 passa do versículo 99. O resto é número com milhar, como em "Os 12.000".
  if (versiculo.startsWith("0") || (Number(versiculo) > 99 && !(livro === "PSA" && cap === 119))) return undefined;
  const de = Number(versiculo);
  const ate = /^\s?[-–—]\s?([\d:.]+)/.exec(fim)?.[1]?.replace(".", ":");
  const seguinte = Number(/^,\s?(\d+)/.exec(fim)?.[1]);
  return `${nomeDoLivro(livro)} ${cap}:${de}${ate ? `-${ate}` : seguinte === de + 1 ? `-${seguinte}` : ""}`;
}

/** Acha as passagens citadas no meio de um texto, sem mudar nenhuma letra dele. */
export function separarPassagens(texto: string): Pedaco[] {
  const pedacos: Pedaco[] = [];
  let lido = 0;
  const marcar = (inicio: number, fim: number, referencia: string) => {
    if (inicio > lido) pedacos.push({ texto: texto.slice(lido, inicio) });
    pedacos.push({ texto: texto.slice(inicio, fim), referencia });
    lido = fim;
  };

  for (const achado of texto.matchAll(PASSAGEM)) {
    const [inteiro, numero, nome, capitulo, versiculo, resto] = achado as unknown as [string, string, string, string, string | undefined, string];
    let fim = achado.index + inteiro.length;
    if (versiculo === undefined && MEDIDA.test(texto.slice(fim))) continue;
    const comNumero = acharLivro(numero, nome, versiculo !== undefined);
    // "1 Mateus 5.3" é o item 1 de uma lista, e não um livro.
    const livro = comNumero ?? acharLivro("", nome, versiculo !== undefined);
    const referencia = livro && montar(livro, capitulo, versiculo, resto);
    if (!livro || !referencia) continue;
    const antes = comNumero ? /^\s*/.exec(numero)![0].length : numero.length;
    marcar(achado.index + antes, fim, referencia);

    for (;;) {
      DO_MESMO_LIVRO.lastIndex = fim;
      const outra = DO_MESMO_LIVRO.exec(texto);
      const seguinte = outra && montar(livro, outra[2]!, outra[3], outra[4]!);
      if (!seguinte) break;
      marcar(fim + outra[1]!.length, fim + outra[0].length, seguinte);
      fim += outra[0].length;
    }
  }
  if (lido < texto.length) pedacos.push({ texto: texto.slice(lido) });
  return pedacos;
}
