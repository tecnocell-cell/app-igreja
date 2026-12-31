/** A biblioteca particular de geografia bíblica: os livros vêm do servidor, só para a conta do dono. */
export interface LivroDeGeografia {
  id: string;
  titulo: string;
  paginas: number;
  /** As páginas são mais largas do que altas. */
  deitado: boolean;
  /** Tamanho do PDF original, em MB. Sem ele, o arquivo não está no servidor. */
  pdf?: number;
  sumario: { nome: string; pagina: number; dentro?: boolean }[];
}

const PASTA = "/api/geografia";
export const LISTA_DE_LIVROS = `${PASTA}/livros.json`;
export const capaDoLivro = (id: string) => `${PASTA}/${id}/capa.webp`;
export const paginaDoLivro = (id: string, pagina: number) => `${PASTA}/${id}/${pagina}.webp`;
export const miniatura = (id: string, pagina: number) => `${PASTA}/${id}/m${pagina}.webp`;

export const pdfDoLivro = (id: string, pagina = 1) => `${PASTA}/${id}/livro.pdf${pagina > 1 ? `#page=${pagina}` : ""}`;

export const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** O endereço pode vir digitado: sempre cai numa página que existe. */
export const paginaValida = (texto: string | null, total: number) => Math.min(total, Math.max(1, Math.trunc(Number(texto)) || 1));

/**
 * O que a busca acha: livros pelo título e lugares pelo sumário. O livro principal vem em duas versões com o mesmo
 * sumário, e cada lugar aparece uma vez só, na versão que serve ao aparelho.
 */
export function buscarNosLivros(livros: LivroDeGeografia[], busca: string, celular: boolean) {
  const termo = semAcento(busca.trim());
  if (!termo) return { livros, lugares: [] };
  const comSumario = livros.filter((l) => l.sumario.length);
  const fonte = comSumario.find((l) => l.id.endsWith("a") === celular) ?? comSumario[0];
  const achados = (fonte?.sumario ?? []).filter((s) => s.dentro && semAcento(s.nome).includes(termo));
  // Quem começa com o que foi escrito vem antes.
  const primeiro = (nome: string) => (semAcento(nome).startsWith(termo) ? 0 : 1);
  return {
    livros: livros.filter((l) => semAcento(l.titulo).includes(termo)),
    lugares: achados.sort((a, b) => primeiro(a.nome) - primeiro(b.nome)).map((s) => ({ ...s, livro: fonte!.id })),
  };
}

export interface EpisodioDeGeografia {
  titulo: string;
  /** Sem `video`, a editora ainda não liberou a aula. */
  aulas: { nome: string; video?: string; segundos?: number }[];
}
export const LISTA_DE_VIDEOS = `${PASTA}/videos.json`;
/** `capaDoVideo("e01")` é a capa do primeiro episódio; com o código do vídeo, a da aula. */
export const capaDoVideo = (nome: string) => `${PASTA}/videos/${nome}.webp`;
export const duracao = (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
export const aulasLiberadas = (episodios: EpisodioDeGeografia[]) =>
  episodios.flatMap((e) => e.aulas.flatMap((a) => (a.video ? [{ ...a, video: a.video, episodio: e.titulo }] : [])));
