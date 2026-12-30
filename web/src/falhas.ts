import { api, contaAtual, ErroApi } from "./api";

/* As falhas que a pessoa nem sempre vê. Segue só a mensagem do erro e a tela; nunca o que estava escrito nela. */

const MAXIMO = 5;
const jaForam = new Set<string>();
/** Não são defeito do app: rede, pedidos cancelados, avisos do navegador e extensões. */
const COMUNS = /ResizeObserver|AbortError|aborted|Failed to fetch|NetworkError|Load failed|dynamically imported module|Importing a module script|preload CSS|Script error|NotAllowedError|chrome-extension|moz-extension|safari-(web-)?extension/i;

export function deveAnotar(erro: unknown): erro is Error {
  return erro instanceof Error && !(erro instanceof ErroApi) && !COMUNS.test(`${erro.name} ${erro.message} ${erro.stack ?? ""}`);
}
export function anotarFalha(erro: unknown, onde = "") {
  if (!deveAnotar(erro) || !contaAtual() || jaForam.size >= MAXIMO) return;
  const texto = `${erro.name}: ${erro.message}`.slice(0, 500);
  if (jaForam.has(texto)) return;
  jaForam.add(texto);
  void api.anotarFalha({ texto, tela: location.pathname, detalhe: `${erro.stack ?? ""}\n${onde}`.trim().slice(0, 4_000) }).catch(() => {});
}
export function ouvirFalhas() {
  window.addEventListener("error", (e) => anotarFalha(e.error));
  window.addEventListener("unhandledrejection", (e) => anotarFalha(e.reason));
}
