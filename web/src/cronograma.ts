/** Contas de data do cronograma e das aulas. Tudo em "2026-01-04", sem hora, para o fuso não mudar o dia. */

const emDias = (dia: string) => Date.parse(`${dia}T00:00:00Z`) / 86_400_000;
const deDias = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);

export const somarDias = (dia: string, quantos: number) => deDias(emDias(dia) + quantos);
/** 0 é domingo. */
export const diaDaSemana = (dia: string) => new Date(`${dia}T00:00:00Z`).getUTCDay();

export function hojeLocal(agora = new Date()) {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

/** O trimestre da Escola Bíblica em que o dia cai, como as revistas escrevem. */
export const trimestreDe = (dia: string) => `${Math.ceil(Number(dia.slice(5, 7)) / 3)}º trimestre de ${dia.slice(0, 4)}`;

export const proximoDomingo = (hoje = hojeLocal()) => somarDias(hoje, (7 - diaDaSemana(hoje)) % 7);

/** A aula da vez: a de hoje ou a próxima. Numa revista que já terminou, nenhuma. */
export const licaoDaSemana = <T extends { data: string }>(licoes: T[], hoje: string): T | undefined =>
  licoes.filter((l) => l.data >= hoje).sort((a, b) => a.data.localeCompare(b.data))[0];

/** Dá a cada etapa que falta o próximo dia de estudo, a partir do início. */
export function montarDatas(etapas: string[], feitas: string[], inicio: string, dias: number[]): Record<string, string> {
  if (!dias.length) return {};
  const datas: Record<string, string> = {};
  let dia = inicio;
  for (const etapa of etapas) {
    if (feitas.includes(etapa)) continue;
    while (!dias.includes(diaDaSemana(dia))) dia = somarDias(dia, 1);
    datas[etapa] = dia;
    dia = somarDias(dia, 1);
  }
  return datas;
}

/** Reparte os mesmos dias do cronograma na nova sequência. Voltar à sequência antiga devolve as datas de antes. */
export function reordenarDatas(etapas: string[], datas: Record<string, string>): Record<string, string> {
  const dias = Object.values(datas).sort();
  return Object.fromEntries(etapas.filter((e) => datas[e]).map((e, i) => [e, dias[i]!]));
}

const curta = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const longa = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const dataCurta = (dia: string) => curta.format(new Date(`${dia}T00:00:00Z`)).replaceAll(".", "");
export const dataLonga = (dia: string) => longa.format(new Date(`${dia}T00:00:00Z`));
