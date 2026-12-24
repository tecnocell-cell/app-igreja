import type { Marca } from "./aprofundar";

/**
 * As fichas de palavras da Bíblia, escritas para este app. A busca carrega este arquivo só quando alguém procura.
 * O que vem de fora da Bíblia leva marca e fonte; o resto traz a referência no próprio texto.
 */
export interface ItemDaFicha {
  texto: string;
  marca?: Marca;
  /** Conta a partir de 1, como aparece na lista de fontes. */
  fontes?: number[];
}
export interface FichaDePalavra {
  nome: string;
  /** Todas as formas que a busca reconhece, sem acento e em minúsculas. */
  formas: string[];
  resumo: string;
  secoes: { titulo: string; itens: ItemDaFicha[] }[];
  fontes: { nome: string; url: string }[];
}

export const fichas: FichaDePalavra[] = [
  {
    nome: "Fariseu",
    formas: ["fariseu", "fariseus", "farisaico", "farisaica", "farisaismo"],
    resumo:
      "Membro de um grupo judeu que estudava a Lei de Moisés e procurava segui-la com rigor no dia a dia. Os fariseus eram respeitados pelo povo. Jesus repreendeu a hipocrisia que viu entre eles, e por isso a palavra ganhou o sentido de “hipócrita”.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do aramaico, por meio do grego “pharisaios”. O sentido mais aceito é “separado”.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Quem eram",
        itens: [
          { texto: "O grupo atuou desde meados do século 2 a.C. até a destruição do Templo, no ano 70 d.C.", marca: "historia", fontes: [1] },
          { texto: "O historiador judeu Flávio Josefo, do século 1, conta que o povo ficava do lado deles, enquanto os saduceus só convenciam os ricos. Ele fala em mais de 6 mil fariseus no tempo de Herodes, o Grande.", marca: "historia", fontes: [2] },
          { texto: "Não eram o mesmo que os sacerdotes. O grupo mais ligado aos sacerdotes do Templo era o dos saduceus.", marca: "historia", fontes: [1, 3] },
          { texto: "Também não eram o mesmo que os escribas. Escriba era uma função, a de estudar e ensinar a Lei; fariseu era quem pertencia ao grupo. Havia escribas fariseus (Atos 23:9)." },
        ],
      },
      {
        titulo: "No que acreditavam",
        itens: [
          { texto: "Na ressurreição, nos anjos e nos espíritos, que os saduceus negavam (Atos 23:8)." },
          { texto: "Além da Lei escrita, guardavam a tradição dos antigos, como lavar as mãos antes de comer (Marcos 7:3-5)." },
          { texto: "Paulo chama o grupo de a divisão mais rigorosa da religião dele (Atos 26:5)." },
        ],
      },
      {
        titulo: "Por que Jesus os repreendeu",
        itens: [
          { texto: "Porque diziam e não praticavam. Mesmo assim, Jesus mandou guardar o que eles ensinavam da cadeira de Moisés (Mateus 23:2-3)." },
          { texto: "Porque davam o dízimo até dos temperos e desprezavam a justiça, a misericórdia e a fidelidade (Mateus 23:23)." },
          { texto: "Porque punham a tradição no lugar do mandamento de Deus (Marcos 7:8-9)." },
          { texto: "Na parábola do fariseu e do publicano, quem confia na própria justiça e despreza os outros não volta justificado (Lucas 18:9-14)." },
        ],
      },
      {
        titulo: "Na prisão e na morte de Jesus",
        itens: [
          { texto: "Fariseus se reuniram com os herodianos para ver como matar Jesus (Marcos 3:6)." },
          { texto: "Eles e os sacerdotes convocaram o conselho (João 11:47-53) e mandaram guardas para prendê-lo (João 18:3)." },
          { texto: "Os chefes dos sacerdotes também estavam à frente do plano, ao lado dos escribas (Marcos 14:1)." },
        ],
      },
      {
        titulo: "Nem todos eram iguais",
        itens: [
          { texto: "Nicodemos procurou Jesus (João 3:1-2), pediu que ele fosse ouvido antes de ser condenado (João 7:50-51) e ajudou no sepultamento (João 19:39-40)." },
          { texto: "Alguns avisaram Jesus de que Herodes queria matá-lo (Lucas 13:31)." },
          { texto: "Gamaliel aconselhou o conselho a deixar os apóstolos em paz (Atos 5:34-39)." },
          { texto: "Alguns creram e entraram na igreja (Atos 15:5)." },
          { texto: "Paulo se apresentava como fariseu, mesmo depois de crer em Jesus (Atos 23:6; Filipenses 3:5)." },
        ],
      },
      {
        titulo: "A palavra hoje",
        itens: [
          { texto: "No dicionário, “fariseu” também é quem mostra virtudes que não tem, o hipócrita. Esse sentido vem das repreensões nos Evangelhos; não era o significado do nome.", marca: "historia", fontes: [1, 4] },
          { texto: "Depois do ano 70, os ensinos dos fariseus viraram a base do judaísmo dos rabinos. Por isso, muitos judeus se ofendem quando a palavra é usada como xingamento.", marca: "historia", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Pharisees", url: "https://en.wikipedia.org/wiki/Pharisees" },
      { nome: "Flávio Josefo, Antiguidades Judaicas, livros 13, 17 e 18, em inglês, Projeto Gutenberg", url: "https://www.gutenberg.org/ebooks/2848" },
      { nome: "Wikipédia em inglês, Sadducees", url: "https://en.wikipedia.org/wiki/Sadducees" },
      { nome: "Wikcionário, fariseu", url: "https://pt.wiktionary.org/wiki/fariseu" },
    ],
  },
];

// "o que é fariseu", "quem eram os fariseus", "significado de fariseu": sobra a palavra.
const PERGUNTA = new Set("o a os as um uma que quem e eh era eram sao foi foram quer dizer significa significado sentido de do da dos das palavra".split(" "));

/** A ficha da palavra procurada. Entre aspas a pessoa quer só os versículos. */
export function fichaDe(busca: string): FichaDePalavra | undefined {
  if (/^["“]/.test(busca.trim())) return undefined;
  const palavras = busca.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/\p{L}+/gu) ?? [];
  const resto = palavras.filter((p) => !PERGUNTA.has(p));
  return resto.length === 1 ? fichas.find((f) => f.formas.includes(resto[0]!)) : undefined;
}
