import { readdir, stat } from "node:fs/promises";
import path from "node:path";

/** Onde ficam as cópias de segurança neste servidor. */
export const pastaDasCopias = () => process.env.PASTA_COPIAS || "/var/backups/app-igreja";

const NOME = /^app-igreja-(\d{4}-\d{2})-\d{2}-\d{6}\.dump$/;
const dois = (n: number) => String(n).padStart(2, "0");
/** O nome leva a data e a hora, e por isso a ordem dos nomes é a ordem do tempo. */
export const nomeDaCopia = (d: Date) =>
  `app-igreja-${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}-${dois(d.getHours())}${dois(d.getMinutes())}${dois(d.getSeconds())}.dump`;

/** As que já podem sair: ficam as 14 mais novas e a última de cada um dos 12 meses mais novos. Outros arquivos não contam. */
export function copiasQueSaem(arquivos: string[]): string[] {
  const copias = arquivos.filter((a) => NOME.test(a)).sort().reverse();
  const ultimaDoMes = new Map<string, string>();
  for (const c of copias) {
    const mes = NOME.exec(c)![1]!;
    if (!ultimaDoMes.has(mes)) ultimaDoMes.set(mes, c);
  }
  const ficam = new Set([...copias.slice(0, 14), ...[...ultimaDoMes.values()].slice(0, 12)]);
  return copias.filter((c) => !ficam.has(c));
}

/** A cópia mais nova, ou null se não há nenhuma. */
export async function ultimaCopia(pasta: string): Promise<{ em: string; tamanho: number } | null> {
  const nomes = await readdir(pasta).catch(() => []);
  const nova = nomes.filter((n) => NOME.test(n)).sort().at(-1);
  if (!nova) return null;
  const { mtime, size } = await stat(path.join(pasta, nova));
  return { em: mtime.toISOString(), tamanho: size };
}
