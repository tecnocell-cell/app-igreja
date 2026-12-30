/* Contas da Escola Bíblica, sem tela: trimestres e frequência. */

export interface Trimestre { nome: string; de: string; ate: string }
const dois = (n: number) => String(n).padStart(2, "0");
/** Este trimestre e os anteriores, do mais novo para o mais antigo. */
export function trimestres(hoje: string, quantos = 8): Trimestre[] {
  const [ano, mes] = hoje.split("-").map(Number) as [number, number];
  const atual = ano * 4 + Math.floor((mes - 1) / 3);
  return Array.from({ length: quantos }, (_, i) => {
    const t = atual - i;
    const a = Math.floor(t / 4);
    const primeiro = (t % 4) * 3 + 1;
    const ultimoDia = new Date(Date.UTC(a, primeiro + 2, 0)).getUTCDate();
    return { nome: `${(t % 4) + 1}º trimestre de ${a}`, de: `${a}-${dois(primeiro)}-01`, ate: `${a}-${dois(primeiro + 2)}-${ultimoDia}` };
  });
}
/** De 0 a 100. Sem nenhuma aula, não há o que medir. */
export const frequencia = (presencas: number, esperados: number) => (esperados ? Math.round((presencas / esperados) * 100) : null);
export const porcento = (n: number | null) => (n === null ? "" : `${n}%`);
/** O domingo mais recente, contando hoje. */
export function ultimoDomingo(hoje: string) {
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 10);
}
