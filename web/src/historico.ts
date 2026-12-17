import type { Compromisso, MensagemResumo } from "./api";

// Um culto que começou há pouco ainda não é passado.
const DURACAO_DO_CULTO = 3 * 60 * 60_000;
export const jaPassou = (c: Pick<Compromisso, "inicio">, agora = Date.now()) => Date.parse(c.inicio) + DURACAO_DO_CULTO < agora;

export const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

const porData = (a: Compromisso, b: Compromisso) => Date.parse(a.inicio) - Date.parse(b.inicio);

/** Vezes em que a mensagem já foi pregada, da mais antiga para a mais recente. */
export const pregacoesDe = (agenda: Compromisso[], mensagemId: string, agora?: number) =>
  agenda.filter((c) => c.mensagem_id === mensagemId && jaPassou(c, agora)).sort(porData);

/** A última vez em que a mensagem foi pregada neste lugar antes da data. Maiúsculas e acentos não importam. */
export function jaPregadaEm(
  agenda: Compromisso[],
  { mensagemId, local, antesDe, exceto }: { mensagemId: string; local: string; antesDe: number; exceto?: string },
  agora?: number,
): Compromisso | undefined {
  const lugar = semAcento(local);
  if (!mensagemId || !lugar) return undefined;
  return pregacoesDe(agenda, mensagemId, agora)
    .filter((c) => c.id !== exceto && Date.parse(c.inicio) < antesDe && semAcento(c.local) === lugar)
    .at(-1);
}

/** Valores sem repetição, em ordem alfabética. "Igreja Central" e "igreja central" contam como um só. */
export function semRepetir(valores: string[]): string[] {
  const unicos = new Map<string, string>();
  for (const v of valores) if (v.trim() && !unicos.has(semAcento(v))) unicos.set(semAcento(v), v.trim());
  return [...unicos.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export const mesmaSerie = (a: string | undefined, b: string) => semAcento(a ?? "") === semAcento(b);

/** Ordem da série: as que têm data primeiro, pela primeira data; depois as outras, pela criação. */
export function ordenarSerie(mensagens: MensagemResumo[], agenda: Compromisso[]): MensagemResumo[] {
  const primeira = new Map<string, number>();
  for (const c of agenda) {
    if (!c.mensagem_id) continue;
    primeira.set(c.mensagem_id, Math.min(primeira.get(c.mensagem_id) ?? Infinity, Date.parse(c.inicio)));
  }
  const data = (m: MensagemResumo) => primeira.get(m.id) ?? Number.MAX_SAFE_INTEGER;
  return [...mensagens].sort((a, b) => data(a) - data(b) || (a.criado_em ?? "").localeCompare(b.criado_em ?? ""));
}

/** Filtra por mensagem, título ou lugar e separa por ano, do mais recente para o mais antigo. */
export function montarHistorico(agenda: Compromisso[], busca: string, agora?: number) {
  const termo = semAcento(busca);
  const achados = agenda
    .filter((c) => jaPassou(c, agora) && semAcento(`${c.titulo}\n${c.mensagem_titulo ?? ""}\n${c.local}`).includes(termo))
    .sort((a, b) => porData(b, a));
  const anos: { ano: number; itens: Compromisso[] }[] = [];
  for (const c of achados) {
    const ano = new Date(c.inicio).getFullYear();
    if (anos.at(-1)?.ano !== ano) anos.push({ ano, itens: [] });
    anos.at(-1)!.itens.push(c);
  }
  return { anos, total: achados.length, lugares: semRepetir(achados.map((c) => c.local)).length };
}
