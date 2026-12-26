import { useEffect, useState } from "react";
import { carregarArquivo } from "./biblia";

/**
 * O e-book "Panorama Bíblico" que a igreja comprou, separado em texto e imagens (ver DESENVOLVIMENTO.md).
 * Fica só no servidor, em api/material/panorama, como os Mapas da Bíblia.
 */
export interface ImagemDoPdf {
  imagem: string;
  largura: number;
  altura: number;
}
export interface TextoComTitulo {
  /** Vazio quando o parágrafo não tem título em negrito. */
  titulo: string;
  texto: string;
}
export interface LivroDoPdf {
  /** As páginas do e-book de onde saiu o texto. */
  paginas: number[];
  /** O topo da página do livro: nome, números e linha do tempo. */
  cabecalho?: ImagemDoPdf;
  autor: string;
  resumo: string;
  periodo: string;
  explicacao: string[];
  /** Só nos livros do Antigo Testamento. */
  jesus: string;
  jesus_titulo?: string;
  personagens: TextoComTitulo[];
  temas: TextoComTitulo[];
}
export interface PanoramaDoPdf {
  livros: Record<string, LivroDoPdf>;
  /** As páginas ilustradas de cada etapa, em ordem. */
  paginas: Record<string, (ImagemDoPdf & { pagina: number })[]>;
  credito: string;
}

const PASTA = "/api/panorama-pdf";
export const enderecoDaImagem = (nome: string) => `${PASTA}/${nome}.webp`;

let pronto: PanoramaDoPdf | undefined;

/** Indefinido enquanto carrega; `null` quando o material não está neste servidor, ou falta conexão. */
export function usePanoramaDoPdf() {
  const [dados, setDados] = useState<PanoramaDoPdf | null | undefined>(pronto);
  useEffect(() => {
    if (pronto) return;
    let atual = true;
    carregarArquivo<PanoramaDoPdf>(`${PASTA}/panorama.json`).then(
      (d) => {
        // Em alguns livros, o número da página veio colado no fim deste texto.
        for (const l of Object.values(d.livros)) l.jesus = l.jesus.replace(new RegExp(`\\s+(${l.paginas.map((p) => `${p}|${p + 1}`).join("|")})$`), "");
        pronto = d;
        if (atual) setDados(d);
      },
      () => atual && setDados(null),
    );
    return () => void (atual = false);
  }, []);
  return dados;
}
