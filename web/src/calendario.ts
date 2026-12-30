import type { Horario, ItemDaAgendaGeral } from "./api";

/* As contas da agenda única, sem tela. */

export type TipoDaAgenda = ItemDaAgendaGeral["tipo"] | "culto";
export const TIPOS_DA_AGENDA: Record<TipoDaAgenda, string> = { culto: "Toda semana", evento: "Evento", escala: "Sua escala", pregacao: "Sua pregação" };
export interface ItemDoDia { chave: string; tipo: TipoDaAgenda; titulo: string; inicio: Date; local: string; onde: string; detalhe: string; para?: string }

const DIAS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** O dia da semana e os minutos de um culto. Dias escritos de outro jeito ("Todo dia 5") ficam de fora. */
export function diaDoCulto(h: Horario) {
  const dia = DIAS.findIndex((d) => semAcento(h.dia).trim().startsWith(d));
  const [hora, minuto] = h.hora.split(":").map(Number);
  return dia < 0 || hora === undefined || minuto === undefined || Number.isNaN(hora + minuto) ? undefined : { dia, hora, minuto };
}

/** Os cultos da semana, repetidos em cada dia do período. */
export function cultosEntre(cultos: Horario[], de: Date, ate: Date): ItemDoDia[] {
  const lista: ItemDoDia[] = [];
  for (const [n, h] of cultos.entries()) {
    const c = diaDoCulto(h);
    if (!c) continue;
    const d = new Date(de.getFullYear(), de.getMonth(), de.getDate() + ((c.dia - de.getDay() + 7) % 7), c.hora, c.minuto);
    for (; d < ate; d.setDate(d.getDate() + 7)) {
      if (d >= de) lista.push({ chave: `c${n}-${d.getTime()}`, tipo: "culto", titulo: h.nome || "Culto", inicio: new Date(d), local: "", onde: "", detalhe: "" });
    }
  }
  return lista;
}

const ENDERECO: Record<ItemDaAgendaGeral["tipo"], (i: ItemDaAgendaGeral) => string> = {
  evento: (i) => (i.inscricao ? `/eventos/${i.id}` : "/mural"),
  escala: () => "/escalas",
  pregacao: () => "/agenda",
};
/** Tudo em ordem de hora. O culto da semana some quando já há um evento ou uma escala com o mesmo nome naquela hora. */
export function juntarAgenda(itens: ItemDaAgendaGeral[], cultos: ItemDoDia[]): ItemDoDia[] {
  const marcados = itens.map((i): ItemDoDia => ({
    chave: `${i.tipo}${i.id}`, tipo: i.tipo, titulo: i.titulo, inicio: new Date(i.inicio), local: i.local, onde: i.onde, detalhe: i.detalhe, para: ENDERECO[i.tipo](i),
  }));
  const repetido = (c: ItemDoDia) => marcados.some((m) => m.tipo !== "pregacao" && m.inicio.getTime() === c.inicio.getTime() && semAcento(m.titulo).trim() === semAcento(c.titulo).trim());
  return [...marcados, ...cultos.filter((c) => !repetido(c))].sort((a, b) => a.inicio.getTime() - b.inicio.getTime() || a.titulo.localeCompare(b.titulo, "pt-BR"));
}
