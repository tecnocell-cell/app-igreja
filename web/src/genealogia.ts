import { useEffect, useState } from "react";
import type { Bloco, EstudoAprofundado } from "./aprofundar";
import { carregarArquivo } from "./biblia";

/**
 * A árvore genealógica de Jesus, de Adão até ele (public/estudo/genealogia.json).
 * `web/test/genealogia.test.ts` confere os nomes com Lucas 3, Mateus 1 e 1 Crônicas 3 na Bíblia do app.
 */
export interface PessoaDaArvore {
  id: string;
  /** Geração a partir de Adão. Cada ramo continua a conta de Davi. */
  n: number;
  nome: string;
  /** Como o nome aparece em outro livro. */
  tambem?: string;
  /** A mãe do filho que segue na árvore. */
  com?: string;
  etiqueta?: string;
  /** De quem é filho ou pai, para nomes iguais nos dois ramos. */
  filiacao?: string;
  /** Onde a Bíblia a põe na lista. */
  ref: string;
  /** Sem texto, a Bíblia só dá o nome. */
  texto?: string;
  dados?: { nome: string; valor: string }[];
  chave?: boolean;
  rei?: boolean;
}
export const RAMOS = {
  adao: { nome: "De Adão a Noé", pagina: 2 },
  sem: { nome: "De Sem a Abraão", pagina: 3 },
  isaque: { nome: "De Isaque a Davi", pagina: 4 },
  "jose-reis": { nome: "Família de José, por Salomão", pagina: 5 },
  "maria-reis": { nome: "Família de Maria, por Natã", pagina: 5 },
  "jose-exilio": { nome: "Família de José, depois do exílio", pagina: 6 },
  "maria-exilio": { nome: "Família de Maria, depois do exílio", pagina: 6 },
} as const;
export type Ramo = keyof typeof RAMOS;
export type BlocoDaArvore =
  /** Aqui a referência da cena traz o livro: "GEN 2:8-10". */
  | Bloco
  | { tipo: "arvore" }
  | { tipo: "pessoas"; ramo: Ramo; ao_lado?: Ramo }
  | { tipo: "jesus"; cena: { de: string; ref: string; legenda: string }; nome: string; paragrafos: string[]; titulos: { nome: string; texto: string }[] }
  /** Páginas do material da igreja; somem quando ele não está no servidor. */
  | { tipo: "ebook"; titulo: string; texto: string; paginas: string[] };
export interface Genealogia {
  ramos: Record<Ramo, PessoaDaArvore[]>;
  paginas: { titulo: string; objetivo: string; blocos: BlocoDaArvore[] }[];
  fontes: EstudoAprofundado["fontes"];
}

/** Os livros de onde sai a lista: neles aparece o convite para a árvore. */
export const LIVROS_DA_ARVORE: readonly string[] = ["GEN", "RUT", "1CH", "MAT", "LUK"];

/** Junta as pessoas de quem a Bíblia só dá o nome, para não virarem uma fila de quadros vazios. */
export function emGrupos(pessoas: PessoaDaArvore[]) {
  const grupos: { soNomes: boolean; pessoas: PessoaDaArvore[] }[] = [];
  for (const p of pessoas) {
    const soNomes = !p.texto;
    const ultimo = grupos.at(-1);
    if (ultimo?.soNomes === soNomes) ultimo.pessoas.push(p);
    else grupos.push({ soNomes, pessoas: [p] });
  }
  return grupos;
}

/** Indefinido enquanto carrega; `null` quando não abriu. */
export function useGenealogia() {
  const [arvore, setArvore] = useState<Genealogia | null>();
  useEffect(() => {
    let atual = true;
    carregarArquivo<Genealogia>("/estudo/genealogia.json").then(
      (g) => atual && setArvore(g),
      () => atual && setArvore(null),
    );
    return () => void (atual = false);
  }, []);
  return arvore;
}
