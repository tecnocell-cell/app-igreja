import { carregarArquivo, lerReferencia, livros, nomeDoLivro, type Capitulos, type Local } from "./biblia";

export interface PanoramaDoLivro {
  tema: string;
  autor: string;
  data: string;
  /** Grupo do livro, no singular: "Evangelho", "Profeta menor". */
  estilo: string;
  /** Fatos da época do livro, em ordem. */
  linha: { nome: string; quando: string }[];
  resumo: string;
  contexto: string;
  /** O livro explicado em parágrafos, e para que foi escrito. */
  explicacao: string[];
  propositos: string[];
  /** A referência não traz o nome do livro: "1-11", "1:1-2:20". */
  partes: { ref: string; titulo: string }[];
  versos: string[];
  cristo: string;
  pregar: string;
}
export interface Quadro {
  id: string;
  titulo: string;
  nota: string;
  itens: { nome: string; quando?: string; texto: string; ref?: string }[];
}
/** Um passo do estudo: um livro com os seus temas, ou só temas. */
export interface Etapa {
  titulo?: string;
  livro?: string;
  quadros: string[];
}
export interface Parte {
  titulo: string;
  quando?: string;
  etapas: string[];
}
/** "biblia" segue a ordem dos livros; "fatos", a dos acontecimentos. As duas têm as mesmas etapas. */
export type Ordem = "biblia" | "fatos";
export interface Panorama {
  livros: Record<string, PanoramaDoLivro>;
  quadros: Quadro[];
  etapas: Record<string, Etapa>;
  ordens: Record<Ordem, Parte[]>;
}

export const nomeDaEtapa = (e: Etapa) => e.titulo ?? nomeDoLivro(e.livro!);
export const sequencia = (p: Panorama, ordem: Ordem) => p.ordens[ordem].flatMap((parte) => parte.etapas);

/** Fica junto da Bíblia Livre, e por isso também abre sem internet. */
export const carregarPanorama = () => carregarArquivo<Panorama>("/biblia/panorama.json");

/** Antigo Testamento em roxo e Novo em azul, em todas as telas do panorama. */
const PRIMEIRO_DO_NOVO = livros.findIndex((l) => l.id === "MAT");
export const numeroDoLivro = (id: string) => livros.findIndex((l) => l.id === id) + 1;
export const corDaEtapa = (id: string) =>
  numeroDoLivro(id) > PRIMEIRO_DO_NOVO || id === "quem" || id === "vida" ? "novo" : numeroDoLivro(id) ? "antigo" : "geral";

/** "Gênesis 12-25" abre no primeiro capítulo do trecho. */
export const comecoDoTrecho = (referencia: string) => referencia.replace(/^([^:]*\d)-\d+$/, "$1");
export const localDoTrecho = (referencia: string): Local | undefined => lerReferencia(comecoDoTrecho(referencia));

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
