import { carregarArquivo, carregarLivro, type Capitulos } from "./biblia";

/** Só traduções em português de hoje. Todos os textos seguem a numeração de versículos da Bíblia Livre. */
export const versoes = {
  livre: { nome: "Bíblia Livre", sigla: "BL" },
  nbv: { nome: "Nova Bíblia Viva", sigla: "NBV" },
  jfaal: { nome: "Almeida atualizada", sigla: "JFAAL" },
} as const;
export type Versao = keyof typeof versoes;
/** O que aparece junto do texto principal. */
export type Ao = Versao | "original" | "";

export interface Leitura {
  principal: Versao;
  ao: Ao;
}
export const PADRAO: Leitura = { principal: "livre", ao: "" };

const ehVersao = (v: string | undefined): v is Versao => v !== undefined && Object.hasOwn(versoes, v);

/** Lê a escolha guardada no aparelho, "nbv+livre". O que não for reconhecido vira a leitura padrão. */
export function lerLeitura(guardada: string | null): Leitura {
  if (guardada === "pt-original") return { principal: "livre", ao: "original" }; // formato antigo
  const [principal, ao = ""] = (guardada ?? "").split("+");
  if (!ehVersao(principal)) return PADRAO;
  return { principal, ao: ao !== principal && (ao === "original" || ehVersao(ao)) ? ao : "" };
}
export const escreverLeitura = ({ principal, ao }: Leitura) => (ao ? `${principal}+${ao}` : principal);

/** Escolher o mesmo texto dos dois lados troca um pelo outro. */
export const trocarPrincipal = (l: Leitura, principal: Versao): Leitura => ({
  principal,
  ao: l.ao === principal ? l.principal : l.ao,
});

/** O palavra por palavra foi ligado à Bíblia Livre; com outro texto, o original continua útil. */
export const carregarVersao = (versao: Versao, livro: string): Promise<Capitulos> =>
  versao === "livre" ? carregarLivro(livro) : carregarArquivo<Capitulos>(`/estudo/${versao}/${livro}.json`);
