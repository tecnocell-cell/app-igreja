import { useEffect, useState } from "react";
import { carregarArquivo } from "./biblia";

/**
 * O estudo aprofundado: cinco páginas por livro, escritas para este app (public/estudo/aprofundar).
 * O que vem de fora da Bíblia fica em notas marcadas, com a fonte. O texto bíblico nunca é copiado para cá:
 * o bloco "verso" guarda só a referência, e a tela busca na Bíblia do app.
 */
export type Marca = "tradicao" | "debate" | "historia";
export type Coordenada = [longitude: number, latitude: number];
export interface PassoDoEstudo { ref?: string; titulo: string; texto: string }
export interface MapaDoEstudo {
  titulo: string;
  /** Oeste, sul, leste, norte. */
  area: [number, number, number, number];
  rotas: { nome: string; cor: string; pontos: Coordenada[] }[];
  /** O lado do nome: direita, esquerda, em cima, embaixo. */
  lugares: { nome: string; em: Coordenada; lado: "d" | "e" | "c" | "b" }[];
  nota?: string;
}
export type Bloco =
  | { tipo: "texto"; titulo: string; paragrafos: string[] }
  | { tipo: "verso"; ref: string }
  | { tipo: "gravura"; de: string }
  /** Desenho próprio do app, em public/estudo/cenas, feito por web/desenhos. */
  | { tipo: "cena"; de: string; legenda: string; ref: string }
  | { tipo: "passos"; titulo: string; itens: PassoDoEstudo[] }
  | { tipo: "tabela"; titulo: string; colunas: string[]; linhas: string[][] }
  | { tipo: "linha"; titulo: string; itens: { quando: string; nome: string; ref?: string }[]; nota?: string }
  | { tipo: "barras"; titulo: string; unidade: string; marca?: { em: number; nome: string }; itens: { nome: string; de: number; ate: number }[]; nota?: string }
  | ({ tipo: "mapa" } & MapaDoEstudo)
  /** `fontes` conta a partir de 1, como aparece na lista do fim. */
  | { tipo: "nota"; marca: Marca; titulo: string; texto: string; fontes?: number[] }
  | { tipo: "perguntas"; itens: { pergunta: string; resposta: string }[] };
export interface PaginaDoEstudo { titulo: string; objetivo: string; blocos: Bloco[] }
export interface EstudoAprofundado { paginas: PaginaDoEstudo[]; fontes: { nome: string; url: string }[] }

export const NOME_DA_MARCA: Record<Marca, string> = { tradicao: "Tradição", debate: "Em debate", historia: "Fora da Bíblia" };

/** Os livros que já têm as cinco páginas. */
export const COM_ESTUDO: readonly string[] = ["GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO", "ECC", "SOL", "ISA", "JER", "LAM", "EZE", "DAN", "HOS", "JOE", "AMO", "OBA", "JON", "MIC", "NAH", "HAB", "ZEP", "HAG", "ZEC", "MAL", "MAT", "MAR", "LUK", "JOH", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHI", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAM", "1PE", "2PE", "1JO", "2JO", "3JO", "JUD", "REV"];

/**
 * Os sete deuterocanônicos ficam à parte dos 66: a Bíblia do app não os tem, então as referências deles não abrem,
 * e toda página diz de que livro é e que serve apenas para fins de estudo.
 */
export const DEUTEROCANONICOS: Readonly<Record<string, { nome: string; /** Como o nome entra na frase: "livro da Sabedoria". */ doNome: string; capitulos: number }>> = {
  TOB: { nome: "Tobias", doNome: "de Tobias", capitulos: 14 },
  JDT: { nome: "Judite", doNome: "de Judite", capitulos: 16 },
  WIS: { nome: "Sabedoria", doNome: "da Sabedoria", capitulos: 19 },
  SIR: { nome: "Eclesiástico", doNome: "do Eclesiástico", capitulos: 51 },
  BAR: { nome: "Baruque", doNome: "de Baruque", capitulos: 6 },
  "1MA": { nome: "1 Macabeus", doNome: "de 1 Macabeus", capitulos: 16 },
  "2MA": { nome: "2 Macabeus", doNome: "de 2 Macabeus", capitulos: 15 },
};
export const DEUTEROCANONICOS_COM_ESTUDO: readonly string[] = ["TOB", "JDT", "WIS", "SIR", "BAR", "1MA", "2MA"];
export const SO_PARA_ESTUDO = "Apenas para fins de estudo";

export const temEstudo = (id: string) => COM_ESTUDO.includes(id) || DEUTEROCANONICOS_COM_ESTUDO.includes(id);

const DE_COLUNA: ReadonlySet<Bloco["tipo"]> = new Set(["texto", "nota", "passos", "linha"]);

/** Junta de dois em dois os blocos de leitura vizinhos, para ficarem lado a lado na tela larga. A ordem não muda. */
export function emDuplas(blocos: Bloco[]): Bloco[][] {
  const grupos: Bloco[][] = [];
  for (const b of blocos) {
    const ultimo = grupos.at(-1);
    if (ultimo?.length === 1 && DE_COLUNA.has(ultimo[0]!.tipo) && DE_COLUNA.has(b.tipo)) ultimo.push(b);
    else grupos.push([b]);
  }
  return grupos;
}

/** Indefinido enquanto carrega; `null` quando não abriu. */
export function useEstudo(livro: string) {
  const [estudo, setEstudo] = useState<EstudoAprofundado | null>();
  useEffect(() => {
    let atual = true;
    carregarArquivo<EstudoAprofundado>(`/estudo/aprofundar/${livro}.json`).then(
      (e) => atual && setEstudo(e),
      () => atual && setEstudo(null),
    );
    return () => void (atual = false);
  }, [livro]);
  return estudo;
}
