import { livroExato, nomeDoLivro } from "./biblia";

/** Um pedaço de texto; com `referencia`, é um trecho da Bíblia que dá para abrir, já por extenso ("Levítico 19:2"). */
export type Trecho = { texto: string; referencia?: string };

const NUMEROS = String.raw`\d{1,3}(?:\s?[:.]\s?\d{1,3})?(?:\s?[-–—]\s?\d{1,3}(?:\s?[:.]\s?\d{1,3})?)?`;
// "Lv 19:2", "Levítico 1-7", "1 Samuel 17", "2Co 5:21".
const COM_LIVRO = new RegExp(String.raw`((?:[1-3]\s?)?\p{Lu}[\p{Ll}\p{Lu}]{0,14})\.?\s(${NUMEROS})(?![\d:])`, "gu");
// "(cap. 1–2)", "(caps. 5–7)", "(1:1–17)", "(v. 13–15)": do livro que se está estudando.
const SO_NUMEROS = new RegExp(String.raw`(?<=\()(?:caps?\.|cap[ií]tulos?|vv?\.)?\s?(${NUMEROS})(?=\))`, "gu");

const arrumar = (numeros: string) => numeros.replace(/\s/g, "").replace(/\./g, ":").replace(/[–—]/g, "-");

/** Acha as referências bíblicas no texto do panorama. Abreviação sem versículo ("Os 12") não conta: pode ser só uma palavra. */
export function separarTrechos(texto: string, livroAtual?: string): Trecho[] {
  const achados: { de: number; ate: number; referencia: string }[] = [];
  for (const m of texto.matchAll(COM_LIVRO)) {
    const livro = livroExato(m[1]!);
    if (!livro || (livro.abreviacao && !/[:.]/.test(m[2]!))) continue;
    achados.push({ de: m.index, ate: m.index + m[0].length, referencia: `${nomeDoLivro(livro.livro)} ${arrumar(m[2]!)}` });
  }
  if (livroAtual) {
    for (const m of texto.matchAll(SO_NUMEROS)) {
      if (achados.some((a) => m.index < a.ate && m.index + m[0].length > a.de)) continue;
      achados.push({ de: m.index, ate: m.index + m[0].length, referencia: `${nomeDoLivro(livroAtual)} ${arrumar(m[1]!)}` });
    }
  }
  achados.sort((a, b) => a.de - b.de);
  const trechos: Trecho[] = [];
  let fim = 0;
  for (const a of achados) {
    if (a.de < fim) continue;
    if (a.de > fim) trechos.push({ texto: texto.slice(fim, a.de) });
    trechos.push({ texto: texto.slice(a.de, a.ate), referencia: a.referencia });
    fim = a.ate;
  }
  if (fim < texto.length) trechos.push({ texto: texto.slice(fim) });
  return trechos;
}
