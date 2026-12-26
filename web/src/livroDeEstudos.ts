import { useEffect, useState } from "react";
import type { Bloco, EstudoAprofundado, PaginaDoEstudo } from "./aprofundar";
import { carregarArquivo } from "./biblia";
import type { BlocoDaArvore } from "./genealogia";

/**
 * O livro de estudos: o e-book, os mapas e os estudos do app juntos, na ordem dos fatos.
 * Os períodos são os de `ordens.fatos` do panorama; aqui ficam só os que já têm capítulo (public/estudo/livro).
 */
export const CAPITULOS: readonly { id: string; /** Nome do período em `ordens.fatos`. */ parte: string; titulo: string; resumo: string; /** Os livros da Bíblia que levam a ele. */ livros: string[] }[] = [
  { id: "comecos", parte: "Começos", titulo: "Da criação a Babel", resumo: "Gênesis 1 a 11: a criação, a queda, o dilúvio e os povos.", livros: ["GEN"] },
  { id: "patriarcas", parte: "Patriarcas", titulo: "De Abraão a José", resumo: "Gênesis 12 a 50 e o livro de Jó: a família que recebeu a promessa.", livros: ["GEN", "JOB"] },
  { id: "egito", parte: "Egito, êxodo e deserto", titulo: "Do Egito à beira do Jordão", resumo: "Êxodo, Levítico, Números e Deuteronômio: a libertação, a Lei, o tabernáculo e os quarenta anos no deserto.", livros: ["EXO", "LEV", "NUM", "DEU"] },
  { id: "conquista", parte: "Conquista da terra", titulo: "A entrada na terra prometida", resumo: "O livro de Josué: o Jordão, Jericó, a terra repartida entre as tribos e a escolha em Siquém.", livros: ["JOS"] },
  { id: "juizes", parte: "Juízes", titulo: "Os juízes e Rute", resumo: "Os livros de Juízes e Rute: Débora, Gideão, Jefté, Sansão, os tempos sem rei e a família de Belém.", livros: ["JDG", "RUT"] },
];

export type BlocoDoLivro =
  | Bloco
  | Extract<BlocoDaArvore, { tipo: "ebook" }>
  /** Texto do material da igreja, buscado no servidor: aqui fica só o lugar dele. `itens` conta a partir de 0. */
  | { tipo: "ebook-texto"; titulo: string; livro: string; parte: "abertura" | "jesus" | "temas" | "personagens"; itens?: number[] }
  /** O que ler na Bíblia antes da página; `resto` são os outros capítulos do trecho. */
  | { tipo: "leitura"; refs: string[]; resto?: string[] }
  /** Um quadro do panorama, pelo id. */
  | { tipo: "quadro"; id: string }
  | { tipo: "dias"; titulo: string; itens: { dia: number; de: string; texto: string; ref: string }[] }
  | { tipo: "atalhos"; itens: { para: string; nome: string; texto: string }[] };
export interface PaginaDoLivro extends Omit<PaginaDoEstudo, "blocos"> {
  /** De que livro são os números sem nome: "(3:15)". */
  livro: string;
  blocos: BlocoDoLivro[];
}
export interface CapituloDoLivro { paginas: PaginaDoLivro[]; fontes: EstudoAprofundado["fontes"] }

/** Indefinido enquanto carrega; `null` quando não abriu. */
export function useCapitulo(id: string | undefined) {
  const [capitulo, setCapitulo] = useState<CapituloDoLivro | null>();
  useEffect(() => {
    let atual = true;
    setCapitulo(undefined);
    if (id) {
      carregarArquivo<CapituloDoLivro>(`/estudo/livro/${id}.json`).then(
        (c) => atual && setCapitulo(c),
        () => atual && setCapitulo(null),
      );
    }
    return () => void (atual = false);
  }, [id]);
  return capitulo;
}
