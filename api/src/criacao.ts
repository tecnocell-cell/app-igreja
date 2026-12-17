import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Importada } from "./importacao.js";

/**
 * Criar um rascunho de pregação a partir do tema. A IA só indica as passagens; o texto bíblico sai dos
 * arquivos do app, e uma passagem que não existe é descartada.
 */
export interface PedidoDeCriacao {
  tema: string;
  texto: string;
  publico: string;
  objetivo: string;
  minutos: number;
}
export interface Passagem {
  livro: NomeDeLivro;
  capitulo: number;
  de: number;
  ate: number;
}
export interface RascunhoDePregacao {
  titulo: string;
  texto_base: Passagem;
  topicos: {
    titulo: string;
    passagem: Passagem | null;
    frase_chave: string;
    explicacao: string;
    apoio: Passagem[];
    aplicacao: string;
    ilustracao: string;
  }[];
}

const CODIGOS = {
  Gênesis: "GEN", Êxodo: "EXO", Levítico: "LEV", Números: "NUM", Deuteronômio: "DEU", Josué: "JOS", Juízes: "JDG", Rute: "RUT",
  "1 Samuel": "1SA", "2 Samuel": "2SA", "1 Reis": "1KI", "2 Reis": "2KI", "1 Crônicas": "1CH", "2 Crônicas": "2CH", Esdras: "EZR",
  Neemias: "NEH", Ester: "EST", Jó: "JOB", Salmos: "PSA", Provérbios: "PRO", Eclesiastes: "ECC", Cânticos: "SOL", Isaías: "ISA",
  Jeremias: "JER", Lamentações: "LAM", Ezequiel: "EZE", Daniel: "DAN", Oseias: "HOS", Joel: "JOE", Amós: "AMO", Obadias: "OBA",
  Jonas: "JON", Miqueias: "MIC", Naum: "NAH", Habacuque: "HAB", Sofonias: "ZEP", Ageu: "HAG", Zacarias: "ZEC", Malaquias: "MAL",
  Mateus: "MAT", Marcos: "MAR", Lucas: "LUK", João: "JOH", Atos: "ACT", Romanos: "ROM", "1 Coríntios": "1CO", "2 Coríntios": "2CO",
  Gálatas: "GAL", Efésios: "EPH", Filipenses: "PHI", Colossenses: "COL", "1 Tessalonicenses": "1TH", "2 Tessalonicenses": "2TH",
  "1 Timóteo": "1TI", "2 Timóteo": "2TI", Tito: "TIT", Filemom: "PHM", Hebreus: "HEB", Tiago: "JAM", "1 Pedro": "1PE",
  "2 Pedro": "2PE", "1 João": "1JO", "2 João": "2JO", "3 João": "3JO", Judas: "JUD", Apocalipse: "REV",
} as const;
export type NomeDeLivro = keyof typeof CODIGOS;
export const NOMES_DOS_LIVROS = Object.keys(CODIGOS) as [NomeDeLivro, ...NomeDeLivro[]];

/** Um trecho maior que isto entra só pela referência: no púlpito, a leitura longa é feita na Bíblia. */
const MAXIMO_DE_VERSOS = 8;

interface Achada {
  referencia: string;
  citacao: string;
}

async function achar(pasta: string, passagem: Passagem | null): Promise<Achada | undefined> {
  if (!passagem) return undefined;
  const { livro, capitulo, de } = passagem;
  const capitulos = JSON.parse(await readFile(path.join(pasta, "biblia", `${CODIGOS[livro]}.json`), "utf8")) as string[][];
  const versos = capitulos[capitulo - 1];
  if (!versos || de < 1 || !versos[de - 1]) return undefined;
  const ate = Math.min(Math.max(de, passagem.ate), versos.length);
  const trecho = versos.slice(de - 1, ate).filter(Boolean);
  const referencia = `${livro} ${capitulo}:${de}${ate > de ? `-${ate}` : ""}`;
  return { referencia, citacao: ate - de < MAXIMO_DE_VERSOS ? `“${trecho.join(" ")}” (${referencia})` : "" };
}

const campo = (texto: string, maximo = 20_000) => texto.replace(/\0/g, "").trim().slice(0, maximo);

export async function montarRascunho(
  pasta: string,
  rascunho: RascunhoDePregacao,
  pedido: PedidoDeCriacao,
): Promise<Importada & { duracao_minutos: number }> {
  const base = await achar(pasta, rascunho.texto_base);
  const topicos = await Promise.all(
    rascunho.topicos.slice(0, 20).map(async (t, i) => {
      const passagem = await achar(pasta, t.passagem);
      const apoio = (await Promise.all(t.apoio.slice(0, 4).map((p) => achar(pasta, p)))).flatMap((p) => p ?? []);
      return {
        id: randomUUID() as string,
        titulo: campo(t.titulo, 200) || `Tópico ${i + 1}`,
        versiculo_base: passagem?.referencia ?? "",
        frase_chave: campo(t.frase_chave, 500),
        observacao: campo([passagem?.citacao, t.explicacao.trim(), ...apoio.map((p) => p.citacao || `Leia também ${p.referencia}.`)].filter(Boolean).join("\n\n")),
        aplicacao: campo(t.aplicacao),
        ilustracao: campo(t.ilustracao),
        notas: i ? "" : notaDoPedido(pedido),
      };
    }),
  );
  return {
    titulo: campo(rascunho.titulo, 200) || campo(pedido.tema || pedido.texto, 200),
    texto_base: base?.referencia ?? "",
    duracao_minutos: pedido.minutos,
    topicos,
  };
}

/** Fica nas notas, que só quem prega vê, para lembrar de onde a mensagem veio. */
const notaDoPedido = (p: PedidoDeCriacao) =>
  [
    "Rascunho feito com IA. Confira tudo antes de pregar.",
    p.tema && `Tema pedido: ${p.tema}`,
    p.texto && `Texto pedido: ${p.texto}`,
    p.publico && `Público: ${p.publico}`,
    p.objetivo && `Objetivo: ${p.objetivo}`,
  ].filter(Boolean).join("\n");
