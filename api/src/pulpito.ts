import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { CENARIOS_ESCUROS, type RascunhoDeSlide } from "./ia.js";
import type { Importada } from "./importacao.js";

/**
 * Coleção particular de esboços. O arquivo fica em material/pulpito, fora do repositório, e abre só para a conta do
 * dono: é o e-mail que decide, e não a função na igreja. Para os outros, é como se não existisse.
 */
export interface Esboco {
  n: string;
  vol: number;
  sub: string;
  titulo: string;
  ref: string;
  /** "30–40 min" */
  tempo: string;
  formato: string;
  contexto: string;
  introducao: string;
  pontos: { titulo: string; ref: string; texto: string }[];
  frase: string;
  aplicacao: string[];
  perguntas?: string[];
  atividade?: string[];
  apelo: string;
  oracao: string;
}

const limpo = (email: string) => email.trim().toLowerCase();

export function abrirPulpito(pastaMaterial: string | undefined, dono: string | undefined) {
  const arquivo = pastaMaterial && path.join(pastaMaterial, "pulpito", "pulpito.json");
  if (!dono?.trim() || !arquivo || !existsSync(arquivo)) return undefined;
  const texto = readFileSync(arquivo);
  const { esbocos } = JSON.parse(texto.toString("utf8")) as { esbocos: Esboco[] };
  return {
    ehDono: (conta: { email: string }) => limpo(conta.email) === limpo(dono),
    /** Muda quando o arquivo muda: o aparelho sabe se a cópia dele ainda vale. */
    versao: createHash("sha256").update(texto).digest("hex").slice(0, 12),
    texto,
    comprimido: gzipSync(texto),
    porNumero: new Map(esbocos.map((e) => [e.n, e])),
  };
}

const lista = (itens: string[]) => itens.map((i) => `• ${i}`).join("\n");

/** O esboço vira uma mensagem comum, com o texto como está na coleção, para a pessoa mudar à vontade. */
export function mensagemDoEsboco(e: Esboco) {
  const topico = (titulo: string, observacao: string, mais: { versiculo_base?: string; frase_chave?: string } = {}) => ({
    id: randomUUID() as string, titulo, versiculo_base: "", frase_chave: "", aplicacao: "", ilustracao: "", notas: "", ...mais, observacao,
  });
  const extra = e.perguntas ? topico("Perguntas para conversar", lista(e.perguntas)) : e.atividade && topico("Atividade", lista(e.atividade));
  const introducao = topico("Introdução", `${e.contexto}\n${e.introducao}`, { versiculo_base: e.ref });
  // Na coleção, a frase de impacto fecha os três pontos.
  const pontos = e.pontos.map((p, i) => topico(p.titulo, p.texto, { versiculo_base: p.ref, frase_chave: i === e.pontos.length - 1 ? e.frase : "" }));
  const aplicacao = topico("Aplicação", lista(e.aplicacao));
  const apelo = topico("Apelo", `${e.apelo}\nOração final: ${e.oracao}`);
  const mensagem: Importada & { duracao_minutos: number; esboco: string } = {
    titulo: e.titulo,
    texto_base: e.ref,
    duracao_minutos: Number(e.tempo.match(/\d+/g)?.at(-1) ?? 30),
    esboco: e.n,
    topicos: [introducao, ...pontos, aplicacao, ...(extra ? [extra] : []), apelo],
  };

  const fundo = CENARIOS_ESCUROS[Number(e.n) % CENARIOS_ESCUROS.length]!;
  const slide = (topico_id: string, titulo: string, texto = "", subtitulo = ""): RascunhoDeSlide => ({ topico_id, titulo, texto, subtitulo, fundo });
  const slides = [
    slide(introducao.id, e.titulo, "", e.ref),
    ...pontos.map((p) => slide(p.id, p.titulo, "", p.versiculo_base)),
    slide(pontos.at(-1)!.id, "", e.frase),
    // Uma frase por slide, para dar leitura de longe.
    ...e.aplicacao.map((texto) => slide(aplicacao.id, "Aplicação", texto)),
    ...(extra ? (e.perguntas ?? e.atividade!).map((texto) => slide(extra.id, e.perguntas ? "Para conversar" : "Atividade", texto)) : []),
    slide(apelo.id, "", e.frase),
  ];
  return { mensagem, slides };
}
