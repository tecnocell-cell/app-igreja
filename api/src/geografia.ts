import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Biblioteca particular de geografia bíblica. Os livros foram comprados pelo dono e a editora não permite compartilhar:
 * ficam em material/geografia, fora do repositório, e abrem só para a conta dele, como o Púlpito Pronto.
 */
export function abrirGeografia(pastaMaterial: string | undefined, dono: string | undefined) {
  const pasta = pastaMaterial && path.join(pastaMaterial, "geografia");
  const email = dono?.trim().toLowerCase();
  if (!email || !pasta || !existsSync(path.join(pasta, "livros.json"))) return undefined;
  return { pasta, ehDono: (conta: { email: string }) => conta.email.trim().toLowerCase() === email };
}
