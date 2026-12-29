import { api } from "./api";
import { semAcento } from "./historico";
import { local } from "./local";
import { separarPassagens } from "./referencias";

/** Coleção particular de esboços. O conteúdo vem do servidor, só para a conta do dono. */
export interface Esboco {
  n: string;
  vol: number;
  sub: string;
  titulo: string;
  ref: string;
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
export interface Volume { n: number; nome: string; subs: string[]; ocasiao: string }
export interface SemanaDoPlano { semana: number; data: string; ocasiao: string; domingo: string; celula: string; ebd: string }
export interface Roteiro {
  volumes: number[];
  titulo: string;
  intro: string;
  passos: { titulo: string; tempo: string; texto: string }[];
  cuidados: string[];
}
export interface ColecaoDeEsbocos {
  volumes: Volume[];
  esbocos: Esboco[];
  /** Falta nos arquivos copiados antes de o guia entrar. */
  guia?: ParteDoGuia[];
  plano: { ano: number; comoUsar?: ItemDoGuia[]; meses: { mes: number; serie: string; texto: string }[]; semanas: SemanaDoPlano[] };
  roteiros: Roteiro[];
}
export interface ItemDoGuia { titulo: string; texto: string }
export interface ParteDoGuia { titulo: string; intro?: string; numerado?: boolean; itens: ItemDoGuia[] }

export const PARTES = ["culto", "celula", "ebd"] as const;
/** O que cada semana do plano tem: o culto, a lição da célula e a da EBD. */
export type Parte = (typeof PARTES)[number];
/** Esboço trocado, dia em que foi feito e observações. Só existe o que a pessoa anotou. */
export type Anotacao = Partial<Record<Parte | `${Parte}_em` | "obs", string>>;
export type MudancaDeAnotacao = { [C in keyof Anotacao]?: string | null };
export type Anotacoes = Record<string, Anotacao>;
export interface EsbocoUsado { esboco: string; id: string; titulo: string }

let aberta: { versao: string; dados: Promise<ColecaoDeEsbocos> } | undefined;
/** Baixa uma vez e guarda no aparelho, para abrir sem internet. A cópia sai quando a conta sai. */
export function abrirColecao(versao: string): Promise<ColecaoDeEsbocos> {
  if (aberta?.versao !== versao) {
    const dados = (async () => {
      const guardada = await local.lerValor<{ versao: string; dados: ColecaoDeEsbocos }>("pulpito");
      if (guardada?.versao === versao) return guardada.dados;
      const nova = await api.pulpito();
      await local.guardarValor("pulpito", { versao, dados: nova });
      return nova;
    })();
    aberta = { versao, dados };
    dados.catch(() => (aberta = undefined));
  }
  return aberta!.dados;
}

/** A coleção escreve Cantares e Salmo; a Bíblia do app, Cânticos e Salmos. As formas têm de se achar. */
const nomes = (s: string) => semAcento(s).replace(/\bcantares\b/g, "canticos").replace(/\bsalmos\b/g, "salmo");
type Preparado = { e: Esboco; titulo: string; tema: string; refs: string; corpo: string };
const preparados = new WeakMap<Esboco[], Preparado[]>();
function preparar(esbocos: Esboco[]) {
  let lista = preparados.get(esbocos);
  if (!lista) {
    lista = esbocos.map((e) => ({
      e,
      titulo: ` ${nomes(e.titulo)}`,
      tema: ` ${nomes(e.sub)} ${nomes(e.ref)}`,
      refs: ` ${nomes(e.pontos.map((p) => `${p.titulo} ${p.ref}`).join(" "))}`,
      corpo: ` ${nomes([e.contexto, e.introducao, ...e.pontos.map((p) => p.texto), e.frase, ...e.aplicacao, e.apelo, e.oracao, ...(e.perguntas ?? []), ...(e.atividade ?? [])].join(" ")).replace(/[^\p{L}\p{N}]+/gu, " ")}`,
    }));
    preparados.set(esbocos, lista);
  }
  return lista;
}

/** Por número, passagem ("Jo 3.16"), título, tema ou palavras do texto. O que bate no título vem primeiro. */
export function buscarEsbocos(esbocos: Esboco[], busca: string): Esboco[] {
  const pedido = busca.trim();
  if (!pedido) return esbocos;
  if (/^\d{1,4}$/.test(pedido)) return esbocos.filter((e) => Number(e.n) === Number(pedido));
  const [passagem, resto] = separarPassagens(pedido.replace(/^\p{L}/u, (l) => l.toUpperCase()).replace(/^(\d\s*)(\p{L})/u, (_, n: string, l: string) => n + l.toUpperCase()));
  if (passagem?.referencia && !resto) {
    const alvo = nomes(passagem.referencia).replace(/-.*/, "");
    // "João 3" acha João 3:16, e não João 30; "João 3:1" não acha João 3:16.
    const achou = (ref: string) => new RegExp(`^${alvo}(?!\\d)`).test(nomes(ref));
    return [...esbocos.filter((e) => achou(e.ref)), ...esbocos.filter((e) => !achou(e.ref) && e.pontos.some((p) => achou(p.ref)))];
  }
  const termos = nomes(pedido).split(/[^\p{L}\p{N}:]+/u).filter(Boolean);
  if (!termos.length) return [];
  const contem = (texto: string) => termos.every((t) => texto.includes(` ${t}`));
  return preparar(esbocos)
    .map((p) => ({
      e: p.e,
      peso: contem(p.titulo) ? 4 : contem(p.titulo + p.tema) ? 3 : contem(p.titulo + p.tema + p.refs) ? 2 : contem(p.titulo + p.tema + p.refs + p.corpo) ? 1 : 0,
    }))
    .filter((p) => p.peso)
    .sort((a, b) => b.peso - a.peso)
    .map((p) => p.e);
}

/** Os temas da coleção que a busca cita, pelo nome ou pela ocasião: "aniversário" leva a Culto no Lar e a Datas Especiais. */
export function volumesDaBusca(volumes: Volume[], busca: string): Volume[] {
  const termos = nomes(busca).split(/[^\p{L}]+/u).filter((t) => t.length > 2);
  return termos.length ? volumes.filter((v) => termos.every((t) => ` ${nomes(`${v.nome} ${v.ocasiao}`).replace(/[^\p{L}]+/gu, " ")}`.includes(` ${t}`))) : [];
}

/** O domingo de hoje ou o próximo; antes do plano começar, o primeiro. */
export const semanaAtual = (semanas: SemanaDoPlano[], hoje: string) => semanas.find((s) => s.data >= hoje);

export const chaveDaSemana = (s: SemanaDoPlano) => `s${s.data}`;
export const doPlano = (s: SemanaDoPlano, parte: Parte) => (parte === "culto" ? s.domingo : s[parte]);

/** A anotação depois da mudança, como o servidor a deixará: nulo e vazio saem. */
export function mudarAnotacao(antes: Anotacao | undefined, mudanca: MudancaDeAnotacao): Anotacao {
  return Object.fromEntries(Object.entries({ ...antes, ...mudanca }).filter(([, valor]) => valor != null && valor !== ""));
}

/** Datas especiais são as semanas fora das séries do mês e da Ceia. */
export const datasEspeciais = (semanas: SemanaDoPlano[]) => semanas.filter((s) => s.ocasiao !== "Santa Ceia" && !/\(\d+\/\d+\)$/.test(s.ocasiao));

/** Marcar no sábado um culto do domingo anterior guarda o domingo; antes da hora, guarda hoje. */
export const diaDeFeito = (s: SemanaDoPlano, hoje: string) => (s.data < hoje ? s.data : hoje);

const diaMesAno = (dia = "") => dia.split("-").reverse().join("/");
/** Aspas em volta, e um apóstrofo no que o Excel leria como fórmula. */
const celula = (texto: string) => `"${(/^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto).replaceAll('"', '""')}"`;

/** A mesma planilha da coleção, com o que a pessoa anotou, pronta para o Excel. */
export function planilhaDoPlano({ plano, esbocos, volumes }: ColecaoDeEsbocos, anotacoes: Anotacoes): string {
  const por = new Map(esbocos.map((e) => [e.n, e]));
  const linhas = plano.semanas.map((s) => {
    const a = anotacoes[chaveDaSemana(s)] ?? {};
    const [c, cel, ebd] = PARTES.map((p) => por.get(a[p] ?? doPlano(s, p))!);
    return [
      String(s.semana), diaMesAno(s.data), s.ocasiao, c!.n, c!.titulo, c!.ref, volumes[c!.vol - 1]!.nome, diaMesAno(a.culto_em),
      cel!.n, cel!.titulo, diaMesAno(a.celula_em), ebd!.n, ebd!.titulo, diaMesAno(a.ebd_em), a.obs ?? "",
    ];
  });
  const topo = ["Semana", "Data", "Ocasião", "Domingo: nº", "Domingo: título", "Texto-base", "Volume", "Pregado em", "Célula: nº", "Célula: título", "Célula em", "EBD: nº", "EBD: título", "EBD em", "Observações"];
  return `\uFEFF${[topo, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n")}\r\n`;
}
