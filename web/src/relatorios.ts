// As contas de datas e de agrupamento dos relatórios. Os totais vêm do servidor.
import type { Relatorio, TipoLancamento } from "./api";

export interface Periodo { de: string; ate: string }
const ultimoDia = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();
const data = (ano: number, mes: number, dia: number) => `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

/**
 * O mês (AAAA-MM) ou o ano (AAAA) e o anterior, para comparar.
 * Enquanto o período não acabou, o anterior vai só até o mesmo dia: comparar 18 dias com um mês inteiro enganaria.
 */
export function periodos(quando: string, hoje: string): { atual: Periodo; anterior: Periodo; parcial: boolean } {
  const ano = Number(quando.slice(0, 4));
  if (quando.length === 4) {
    const parcial = hoje.startsWith(quando) && hoje < data(ano, 12, 31);
    const [m, d] = parcial ? [Number(hoje.slice(5, 7)), Number(hoje.slice(8))] : [12, 31];
    return {
      atual: { de: data(ano, 1, 1), ate: data(ano, m, d) },
      anterior: { de: data(ano - 1, 1, 1), ate: data(ano - 1, m, Math.min(d, ultimoDia(ano - 1, m))) },
      parcial,
    };
  }
  const mes = Number(quando.slice(5, 7));
  const fim = ultimoDia(ano, mes);
  const [anoA, mesA] = mes === 1 ? [ano - 1, 12] : [ano, mes - 1];
  const fimA = ultimoDia(anoA, mesA);
  const parcial = hoje.startsWith(quando) && Number(hoje.slice(8)) < fim;
  const dia = Number(hoje.slice(8));
  return {
    atual: { de: data(ano, mes, 1), ate: data(ano, mes, parcial ? dia : fim) },
    anterior: { de: data(anoA, mesA, 1), ate: data(anoA, mesA, parcial ? Math.min(dia, fimA) : fimA) },
    parcial,
  };
}

/** Os meses do período, inclusive os sem movimento, com o saldo no fim de cada um. */
export function mesesComSaldo(r: Pick<Relatorio, "de" | "ate" | "saldo_anterior" | "meses">) {
  const lista: { mes: string; entradas: number; saidas: number; saldo: number }[] = [];
  let saldo = r.saldo_anterior;
  let [ano, mes] = [Number(r.de.slice(0, 4)), Number(r.de.slice(5, 7))];
  for (;;) {
    const chave = data(ano, mes, 1).slice(0, 7);
    if (chave > r.ate.slice(0, 7)) return lista;
    const { entradas, saidas } = r.meses.find((m) => m.mes === chave) ?? { entradas: 0, saidas: 0 };
    saldo += entradas - saidas;
    lista.push({ mes: chave, entradas, saidas, saldo });
    if (mes === 12) [ano, mes] = [ano + 1, 1];
    else mes += 1;
  }
}

/** As categorias dos dois períodos lado a lado; a que só existe em um aparece com zero no outro. */
export function compararCategorias(tipo: TipoLancamento, atual: Relatorio["categorias"], anterior: Relatorio["categorias"]) {
  const total = (lista: Relatorio["categorias"], c: string) => lista.find((x) => x.tipo === tipo && x.categoria === c)?.total ?? 0;
  const nomes = new Set([...atual, ...anterior].filter((c) => c.tipo === tipo).map((c) => c.categoria));
  return [...nomes]
    .map((categoria) => ({ categoria, atual: total(atual, categoria), anterior: total(anterior, categoria) }))
    .sort((a, b) => b.atual - a.atual || b.anterior - a.anterior);
}

/** Entradas somadas por dia, caixa, categoria e forma, sem a descrição, que pode trazer o nome de quem contribuiu. */
export function semDescricao(entradas: Relatorio["lancamentos"]) {
  const grupos = new Map<string, { data: string; caixa: string; categoria: string; forma: Relatorio["lancamentos"][number]["forma"]; valor: number }>();
  for (const { data, caixa, categoria, forma, valor } of entradas) {
    const chave = [data, caixa, categoria, forma].join("|");
    const g = grupos.get(chave);
    if (g) g.valor += valor;
    else grupos.set(chave, { data, caixa, categoria, forma, valor });
  }
  return [...grupos.values()].filter((g) => g.valor !== 0);
}

/**
 * Dízimos, ofertas e parecidas, somados por pessoa, em ordem alfabética. O que não tem nome fica numa linha só, no fim;
 * o que tem nome mas não pode ser mostrado a quem está vendo, em outra.
 */
export function porPessoa(lancamentos: Relatorio["lancamentos"]) {
  const grupos = new Map<string, { id: string; nome: string; vezes: number; total: number; categorias: Map<string, number> }>();
  for (const l of lancamentos.filter((x) => x.contribuicao)) {
    const { id, nome } = l.contribuinte ?? (l.identificado ? { id: "~reservado", nome: "Nome reservado" } : { id: "~sem", nome: "Sem nome" });
    const g = grupos.get(id) ?? { id, nome, vezes: 0, total: 0, categorias: new Map() };
    grupos.set(id, g);
    // O estorno desfaz uma contribuição: nem ele nem ela contam como vez.
    if (!l.estorno && !l.estornado) g.vezes += 1;
    g.total += l.valor;
    g.categorias.set(l.categoria, (g.categorias.get(l.categoria) ?? 0) + l.valor);
  }
  return [...grupos.values()]
    .filter((g) => g.vezes > 0 || g.total !== 0)
    .sort((a, b) => Number(a.id.startsWith("~")) - Number(b.id.startsWith("~")) || a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Centavos → "1234,56", como a planilha em português entende. */
export const numeroDePlanilha = (centavos: number) => (centavos / 100).toFixed(2).replace(".", ",");
/** "12,5%" do total; vazio quando não há total. */
export const porcento = (parte: number, total: number) => (total > 0 ? `${((parte / total) * 100).toFixed(1).replace(".", ",")}%` : "");
