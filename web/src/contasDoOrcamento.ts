import type { Orcamento, TipoLancamento } from "./api";

/* As contas do orçamento: o planejado para o ano, a parte dele até hoje e o que aconteceu. Tudo em centavos. */

export interface LinhaDoOrcamento {
  categoria: string;
  planejado: number;
  /** A parte do ano que já passou, mês a mês. */
  ate_agora: number;
  realizado: number;
}

/** Quantos meses do ano já contam: o corrente entra inteiro. */
export function mesesQueContam(ano: number, hoje: string) {
  const atual = Number(hoje.slice(0, 4));
  return ano < atual ? 12 : ano > atual ? 0 : Number(hoje.slice(5, 7));
}

export function linhasDoOrcamento(o: Pick<Orcamento, "ano" | "planejado" | "realizado">, tipo: TipoLancamento, hoje: string): LinhaDoOrcamento[] {
  const meses = mesesQueContam(o.ano, hoje);
  const realizado = new Map<string, number>();
  for (const r of o.realizado) if (r.tipo === tipo) realizado.set(r.categoria, (realizado.get(r.categoria) ?? 0) + r.total);
  const planejado = new Map(o.planejado.filter((p) => p.tipo === tipo).map((p) => [p.categoria, p.valor]));
  return [...new Set([...planejado.keys(), ...realizado.keys()])]
    .map((categoria) => {
      const p = planejado.get(categoria) ?? 0;
      return { categoria, planejado: p, ate_agora: Math.round((p * meses) / 12), realizado: realizado.get(categoria) ?? 0 };
    })
    .filter((l) => l.planejado || l.realizado)
    .sort((a, b) => b.planejado - a.planejado || b.realizado - a.realizado);
}

export const somar = (linhas: LinhaDoOrcamento[]) =>
  linhas.reduce((t, l) => ({ ...t, planejado: t.planejado + l.planejado, ate_agora: t.ate_agora + l.ate_agora, realizado: t.realizado + l.realizado }), { categoria: "", planejado: 0, ate_agora: 0, realizado: 0 });

/** Gastar mais, ou receber menos, do que o planejado até agora. */
export function situacaoDaLinha(l: LinhaDoOrcamento, tipo: TipoLancamento, meses: number): { texto: string; atencao: boolean } {
  if (!l.planejado) return { texto: "Sem previsão", atencao: false };
  if (!meses) return { texto: "Ainda não começou", atencao: false };
  const folga = tipo === "saida" ? l.ate_agora - l.realizado : l.realizado - l.ate_agora;
  // Até 5% de diferença é o normal de um mês para o outro.
  if (Math.abs(folga) <= l.ate_agora * 0.05) return { texto: "No previsto", atencao: false };
  if (tipo === "saida") return folga < 0 ? { texto: "Acima do previsto", atencao: true } : { texto: "Abaixo do previsto", atencao: false };
  return folga < 0 ? { texto: "Abaixo do previsto", atencao: true } : { texto: "Acima do previsto", atencao: false };
}

export function mesesDoOrcamento(o: Pick<Orcamento, "ano" | "realizado">) {
  return Array.from({ length: 12 }, (_, i) => {
    const mes = `${o.ano}-${String(i + 1).padStart(2, "0")}`;
    const total = (t: TipoLancamento) => o.realizado.filter((r) => r.mes === mes && r.tipo === t).reduce((n, r) => n + r.total, 0);
    return { mes, entradas: total("entrada"), saidas: total("saida") };
  });
}
