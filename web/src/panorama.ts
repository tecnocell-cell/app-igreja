import { carregarArquivo, lerReferencia, nomeDoLivro, type Capitulos, type Local } from "./biblia";

export interface PanoramaDoLivro {
  tema: string;
  autor: string;
  data: string;
  resumo: string;
  contexto: string;
  /** A referência não traz o nome do livro: "1-11", "1:1-2:20". */
  partes: { ref: string; titulo: string }[];
  versos: string[];
  cristo: string;
  pregar: string;
}
export interface Quadro {
  id: string;
  /** Quadros do mesmo grupo ficam seguidos no arquivo. */
  grupo: string;
  titulo: string;
  nota: string;
  itens: { nome: string; quando?: string; texto: string; ref?: string }[];
}
export interface Panorama {
  livros: Record<string, PanoramaDoLivro>;
  quadros: Quadro[];
}

/** Fica junto da Bíblia Livre, e por isso também abre sem internet. */
export const carregarPanorama = () => carregarArquivo<Panorama>("/biblia/panorama.json");

/** "Gênesis 12-25" abre no primeiro capítulo do trecho. */
export const localDoTrecho = (referencia: string): Local | undefined =>
  lerReferencia(referencia.replace(/^([^:]*\d)-\d+$/, "$1"));

export const localNoLivro = (livro: string, ref: string) => localDoTrecho(`${nomeDoLivro(livro)} ${ref}`);

const PALAVRAS_POR_MINUTO = 180;

/** Tempo de leitura em voz calma, arredondado para não parecer exato. */
export function tempoDeLeitura(capitulos: Capitulos): string {
  const palavras = capitulos.flat().reduce((soma, v) => soma + v.split(/\s+/).length, 0);
  const minutos = Math.max(5, Math.round(palavras / PALAVRAS_POR_MINUTO / 5) * 5);
  if (minutos < 60) return `${minutos} min`;
  const resto = minutos % 60;
  return `${Math.floor(minutos / 60)} h${resto ? ` ${resto} min` : ""}`;
}
