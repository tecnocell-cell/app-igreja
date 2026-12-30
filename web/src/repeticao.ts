/* As datas de um evento que se repete. Tudo no calendário do aparelho, para a hora não mudar com o fuso. */

export type Repeticao = "semana" | "quinzena" | "mes_semana" | "mes_ultima" | "mes_dia";
export const LIMITE_DE_DATAS = 60;
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
/** "domingo" e "sábado" são masculinos; os outros, "a primeira terça-feira". */
const masculino = (d: number) => d === 0 || d === 6;
const ORDENS = [["primeiro", "primeira"], ["segundo", "segunda"], ["terceiro", "terceira"], ["quarto", "quarta"]] as const;
const ultimoDia = (ano: number, mes: number) => new Date(ano, mes + 1, 0).getDate();

/** O que se pode escolher para esta data: "Todo primeiro domingo do mês", "Toda semana, na terça-feira"… */
export function opcoesDeRepeticao(inicio: Date): { valor: Repeticao; nome: string }[] {
  const d = inicio.getDay();
  const dia = inicio.getDate();
  const ordem = Math.ceil(dia / 7);
  const genero = masculino(d) ? 0 : 1;
  const todo = genero ? "Toda" : "Todo";
  const ultima = dia + 7 > ultimoDia(inicio.getFullYear(), inicio.getMonth());
  return [
    { valor: "semana", nome: `Toda semana, ${genero ? "na" : "no"} ${DIAS[d]}` },
    { valor: "quinzena", nome: `De quinze em quinze dias, ${genero ? "na" : "no"} ${DIAS[d]}` },
    ...(ordem <= 4 ? [{ valor: "mes_semana" as const, nome: `${todo} ${ORDENS[ordem - 1]![genero]} ${DIAS[d]} do mês` }] : []),
    ...(ultima ? [{ valor: "mes_ultima" as const, nome: `${todo} ${genero ? "última" : "último"} ${DIAS[d]} do mês` }] : []),
    { valor: "mes_dia", nome: `Todo dia ${dia} do mês` },
  ];
}

/** As datas depois da primeira, até o fim do dia `ate` ("2027-06-30"). O mês que não tem o dia é pulado. */
export function datasQueRepetem(inicio: Date, modo: Repeticao, ate: string): Date[] {
  const fim = new Date(`${ate}T23:59:59`).getTime();
  const [ano, mes, dia] = [inicio.getFullYear(), inicio.getMonth(), inicio.getDate()];
  const em = (a: number, m: number, d: number) => new Date(a, m, d, inicio.getHours(), inicio.getMinutes());
  const datas: Date[] = [];
  for (let n = 1; datas.length <= LIMITE_DE_DATAS && n <= 400; n++) {
    let d: Date | undefined;
    if (modo === "semana" || modo === "quinzena") d = em(ano, mes, dia + n * (modo === "semana" ? 7 : 14));
    else {
      const primeiro = new Date(ano, mes + n, 1);
      const [a, m] = [primeiro.getFullYear(), primeiro.getMonth()];
      const total = ultimoDia(a, m);
      const avanco = (inicio.getDay() - primeiro.getDay() + 7) % 7;
      const alvo = modo === "mes_dia" ? dia : modo === "mes_semana" ? 1 + avanco + 7 * (Math.ceil(dia / 7) - 1) : 1 + avanco + 7 * Math.floor((total - 1 - avanco) / 7);
      if (primeiro.getTime() > fim) break;
      if (alvo > total) continue;
      d = em(a, m, alvo);
    }
    if (d.getTime() > fim) break;
    datas.push(d);
  }
  return datas;
}
