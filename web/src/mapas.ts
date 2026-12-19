import { useEffect, useState } from "react";
import { carregarArquivo } from "./biblia";

/** Uma página por livro: o material que a igreja comprou. Fica só no servidor, em api/material (ver DESENVOLVIMENTO.md). */
export interface MapaDoLivro {
  nome: string;
  secao: string;
  /** Como no material: "50 capítulos", "150 salmos". */
  capitulos: string;
  frase: string;
  panorama: string;
  autor: string;
  personagens: string[];
  palavras: string[];
  partes: { ref: string; titulo: string }[];
  verso: { texto: string; ref: string };
  rota: string[];
  aula: string;
  perguntas: string[];
  /** A página no PDF. */
  pagina: number;
}
export interface Mapas {
  capa: { titulo: string; subtitulo: string; texto: string; selos: string[]; publico: string; nota: string };
  uso: { titulo: string; texto: string; passos: { titulo: string; texto: string }[]; anatomia_titulo: string; anatomia: string[]; nota: string };
  indice: { texto: string; nota: string };
  secoes: { nome: string; cor: string; icone: string; livros: string[] }[];
  bonus: { selo: string; titulo: string; lista: string; texto: string; nota: string; cor: string; livros: string[] };
  fim: { titulo: string; texto: string; jeitos: string[]; dicas_titulo: string; dicas: string[]; verso: { texto: string; ref: string } };
  credito: string;
  livros: Record<string, MapaDoLivro>;
}

const PASTA = "/api/mapas";
export const imagemDoMapa = (nome: string) => `${PASTA}/${nome}.webp`;
export const pdfDosMapas = (pagina?: number) => `${PASTA}/mapas.pdf${pagina ? `#page=${pagina}` : ""}`;
export const corDoMapa = (m: Mapas, livro: string) => m.secoes.find((s) => s.livros.includes(livro))?.cor ?? m.bonus.cor;
export const ordemDosMapas = (m: Mapas) => [...m.secoes.flatMap((s) => s.livros), ...m.bonus.livros];

/** "1–11" de Gênesis abre "Gênesis 1-11". Nos livros de um capítulo, o material conta os versículos. */
export function passagemDaParte(nome: string, { capitulos }: MapaDoLivro, ref: string) {
  const trecho = ref.replace("–", "-").replace(".", ":");
  return `${nome} ${parseInt(capitulos) === 1 ? "1:" : ""}${trecho}`;
}

// Guardado aqui para já estar pronto ao voltar a uma tela, sem empurrar o que a pessoa estava lendo.
let prontos: Mapas | undefined;

/** Indefinido enquanto carrega; `null` quando o material não está neste servidor, ou falta conexão. */
export function useMapas() {
  const [mapas, setMapas] = useState<Mapas | null | undefined>(prontos);
  useEffect(() => {
    if (prontos) return;
    let atual = true;
    carregarArquivo<Mapas>(`${PASTA}/mapas.json`).then(
      (m) => {
        prontos = m;
        if (atual) setMapas(m);
      },
      () => atual && setMapas(null),
    );
    return () => void (atual = false);
  }, []);
  return mapas;
}
