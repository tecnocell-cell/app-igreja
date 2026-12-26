import { useEffect, useState } from "react";
import type { Bloco, EstudoAprofundado, PaginaDoEstudo } from "./aprofundar";
import { carregarArquivo } from "./biblia";
import type { BlocoDaArvore } from "./genealogia";

/**
 * O livro de estudos: o e-book, os mapas e os estudos do app juntos, na ordem dos fatos.
 * Os períodos são os de `ordens.fatos` do panorama; cada um tem um ou mais capítulos (public/estudo/livro).
 */
export const CAPITULOS: readonly { id: string; /** Nome do período em `ordens.fatos`. */ parte: string; titulo: string; resumo: string; /** Os livros da Bíblia que levam a ele. */ livros: string[] }[] = [
  { id: "antes", parte: "Antes de começar", titulo: "Conheça a Bíblia", resumo: "Como usar este livro, o que é a Bíblia, como foi escrita, a linha do tempo e as traduções.", livros: [] },
  { id: "comecos", parte: "Começos", titulo: "Da criação a Babel", resumo: "Gênesis 1 a 11: a criação, a queda, o dilúvio e os povos.", livros: ["GEN"] },
  { id: "patriarcas", parte: "Patriarcas", titulo: "De Abraão a José", resumo: "Gênesis 12 a 50 e o livro de Jó: a família que recebeu a promessa.", livros: ["GEN", "JOB"] },
  { id: "egito", parte: "Egito, êxodo e deserto", titulo: "Do Egito à beira do Jordão", resumo: "Êxodo, Levítico, Números e Deuteronômio: a libertação, a Lei, o tabernáculo e os quarenta anos no deserto.", livros: ["EXO", "LEV", "NUM", "DEU"] },
  { id: "conquista", parte: "Conquista da terra", titulo: "A entrada na terra prometida", resumo: "O livro de Josué: o Jordão, Jericó, a terra repartida entre as tribos e a escolha em Siquém.", livros: ["JOS"] },
  { id: "juizes", parte: "Juízes", titulo: "Os juízes e Rute", resumo: "Os livros de Juízes e Rute: Débora, Gideão, Jefté, Sansão, os tempos sem rei e a família de Belém.", livros: ["JDG", "RUT"] },
  { id: "davi", parte: "Reino unido", titulo: "Samuel, Saul e Davi", resumo: "1 e 2 Samuel e 1 Crônicas: o povo pede um rei, e Deus escolhe um pastor de ovelhas.", livros: ["1SA", "2SA", "1CH"] },
  { id: "salomao", parte: "Reino unido", titulo: "Salomão e o templo", resumo: "1 Reis 1 a 11 e 2 Crônicas 1 a 9: a sabedoria, o templo e o coração que se desviou.", livros: ["1KI", "2CH"] },
  { id: "salmos", parte: "Reino unido", titulo: "Salmos", resumo: "Os cinco livros de cânticos e orações, para a alegria e para a dor.", livros: ["PSA"] },
  { id: "sabedoria", parte: "Reino unido", titulo: "Provérbios, Eclesiastes e Cantares", resumo: "Conselhos para viver, perguntas sobre a vida e uma canção de amor.", livros: ["PRO", "ECC", "SOL"] },
  { id: "dividido", parte: "Reino dividido", titulo: "Dois reinos", resumo: "1 Reis 12 a 2 Reis 17 e 2 Crônicas 10 a 28: Israel e Judá, Elias, Eliseu e a queda de Samaria.", livros: ["1KI", "2KI", "2CH"] },
  { id: "profetas", parte: "Reino dividido", titulo: "Jonas, Amós, Oseias, Joel e Miqueias", resumo: "Os profetas que falaram enquanto o reino estava dividido.", livros: ["JON", "AMO", "HOS", "JOE", "MIC"] },
  { id: "isaias", parte: "Reino dividido", titulo: "Isaías", resumo: "O Santo de Israel, o consolo e o Servo que sofreu por nós.", livros: ["ISA"] },
  { id: "juda", parte: "Judá sozinho", titulo: "Os últimos reis de Judá", resumo: "2 Reis 18 a 25 e 2 Crônicas 29 a 36: Ezequias, Josias e a queda de Jerusalém.", livros: ["2KI", "2CH"] },
  { id: "fimdejuda", parte: "Judá sozinho", titulo: "Naum, Sofonias, Jeremias e Habacuque", resumo: "Os profetas que avisaram antes da queda.", livros: ["NAH", "ZEP", "JER", "HAB"] },
  { id: "exilio", parte: "Exílio", titulo: "Lamentações, Obadias, Ezequiel e Daniel", resumo: "O choro pela cidade e a fé longe de casa.", livros: ["LAM", "OBA", "EZE", "DAN"] },
  { id: "volta", parte: "Volta", titulo: "A volta para casa", resumo: "Esdras, Ageu, Zacarias, Ester, Neemias e Malaquias: o templo, o muro e a última promessa.", livros: ["EZR", "HAG", "ZEC", "EST", "NEH", "MAL"] },
  { id: "entre", parte: "Entre os Testamentos", titulo: "De Malaquias a João Batista", resumo: "Cristo no Antigo Testamento, os quatrocentos anos, os grupos do tempo de Jesus e quem Deus é.", livros: [] },
  { id: "jesus", parte: "Jesus", titulo: "Jesus: do começo às multidões", resumo: "Os quatro Evangelhos juntos: o nascimento, o batismo, o ensino e os milagres.", livros: ["MAT", "MAR", "LUK", "JOH"] },
  { id: "cruz", parte: "Jesus", titulo: "Jesus: a cruz e a ressurreição", resumo: "O caminho para Jerusalém, a última semana, o túmulo vazio e a missão.", livros: ["MAT", "MAR", "LUK", "JOH"] },
  { id: "atos", parte: "Igreja nascente", titulo: "Atos dos Apóstolos", resumo: "De Jerusalém a Roma: o Espírito Santo, Pedro e as viagens de Paulo.", livros: ["ACT"] },
  { id: "primeiras", parte: "Igreja nascente", titulo: "Gálatas e Tessalonicenses", resumo: "A liberdade em Cristo e a esperança da volta de Jesus.", livros: ["GAL", "1TH", "2TH"] },
  { id: "corinto", parte: "Igreja nascente", titulo: "Coríntios e Romanos", resumo: "Uma igreja com problemas de verdade e a carta que explica o Evangelho.", livros: ["1CO", "2CO", "ROM"] },
  { id: "prisao", parte: "Igreja nascente", titulo: "Efésios, Colossenses, Filemom e Filipenses", resumo: "As cartas que Paulo escreveu preso.", livros: ["EPH", "COL", "PHM", "PHI"] },
  { id: "pastorais", parte: "Igreja nascente", titulo: "Timóteo e Tito", resumo: "Conselhos para quem cuida da igreja.", livros: ["1TI", "TIT", "2TI"] },
  { id: "tiago", parte: "Igreja nascente", titulo: "Tiago e Hebreus", resumo: "A fé que age e Jesus maior do que tudo.", livros: ["JAM", "HEB"] },
  { id: "pedro", parte: "Igreja nascente", titulo: "Pedro e Judas", resumo: "Esperança para quem sofre e aviso contra o engano.", livros: ["1PE", "2PE", "JUD"] },
  { id: "joao", parte: "Igreja nascente", titulo: "As três cartas de João", resumo: "Deus é luz, Deus é amor, e a verdade anda junto.", livros: ["1JO", "2JO", "3JO"] },
  { id: "apocalipse", parte: "Igreja nascente", titulo: "Apocalipse", resumo: "Lido com calma, do começo ao fim: Jesus vence e faz tudo novo.", livros: ["REV"] },
  { id: "fora", parte: "Igreja nascente", titulo: "Os livros que ficaram fora da Bíblia", resumo: "O que aconteceu em Niceia, como as listas se formaram e que livros são esses.", livros: [] },
];

export type BlocoDoLivro =
  /** `livro` quando os números sem nome do bloco são de outro livro que não o da página. */
  | (Bloco & { livro?: string })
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
