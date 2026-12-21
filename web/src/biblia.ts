/** [código do arquivo, nome, abreviações]. A ordem é a da Bíblia e desempata buscas por prefixo. */
export const tabela: [string, string, string][] = [
  ["GEN", "Gênesis", "gn"], ["EXO", "Êxodo", "ex"], ["LEV", "Levítico", "lv"], ["NUM", "Números", "nm"],
  ["DEU", "Deuteronômio", "dt"], ["JOS", "Josué", "js"], ["JDG", "Juízes", "jz"], ["RUT", "Rute", "rt"],
  ["1SA", "1 Samuel", "1sm"], ["2SA", "2 Samuel", "2sm"], ["1KI", "1 Reis", "1rs"], ["2KI", "2 Reis", "2rs"],
  ["1CH", "1 Crônicas", "1cr"], ["2CH", "2 Crônicas", "2cr"], ["EZR", "Esdras", "ed"], ["NEH", "Neemias", "ne"],
  ["EST", "Ester", "et"], ["JOB", "Jó", "jó"], ["PSA", "Salmos", "sl salmo"], ["PRO", "Provérbios", "pv"],
  ["ECC", "Eclesiastes", "ec"], ["SOL", "Cânticos", "ct cantares cantico"], ["ISA", "Isaías", "is"],
  ["JER", "Jeremias", "jr"], ["LAM", "Lamentações", "lm"], ["EZE", "Ezequiel", "ez"], ["DAN", "Daniel", "dn"],
  ["HOS", "Oseias", "os"], ["JOE", "Joel", "jl"], ["AMO", "Amós", "am"], ["OBA", "Obadias", "ob"],
  ["JON", "Jonas", "jn"], ["MIC", "Miqueias", "mq"], ["NAH", "Naum", "na"], ["HAB", "Habacuque", "hc"],
  ["ZEP", "Sofonias", "sf"], ["HAG", "Ageu", "ag"], ["ZEC", "Zacarias", "zc"], ["MAL", "Malaquias", "ml"],
  ["MAT", "Mateus", "mt"], ["MAR", "Marcos", "mc"], ["LUK", "Lucas", "lc"], ["JOH", "João", "jo"],
  ["ACT", "Atos", "at"], ["ROM", "Romanos", "rm"], ["1CO", "1 Coríntios", "1co"], ["2CO", "2 Coríntios", "2co"],
  ["GAL", "Gálatas", "gl"], ["EPH", "Efésios", "ef"], ["PHI", "Filipenses", "fp"], ["COL", "Colossenses", "cl"],
  ["1TH", "1 Tessalonicenses", "1ts"], ["2TH", "2 Tessalonicenses", "2ts"], ["1TI", "1 Timóteo", "1tm"],
  ["2TI", "2 Timóteo", "2tm"], ["TIT", "Tito", "tt"], ["PHM", "Filemom", "fm filemon"], ["HEB", "Hebreus", "hb"],
  ["JAM", "Tiago", "tg"], ["1PE", "1 Pedro", "1pe"], ["2PE", "2 Pedro", "2pe"], ["1JO", "1 João", "1jo"],
  ["2JO", "2 João", "2jo"], ["3JO", "3 João", "3jo"], ["JUD", "Judas", "jd"], ["REV", "Apocalipse", "ap"],
];

export const livros = tabela.map(([id, nome]) => ({ id, nome }));
export const nomeDoLivro = (id: string) => livros.find((l) => l.id === id)?.nome ?? id;

const deUmCapitulo = new Set(["OBA", "PHM", "2JO", "3JO", "JUD"]);

export interface Local {
  livro: string;
  capitulo: number;
  /** Sem versículo, o local é o capítulo inteiro. */
  de?: number;
  ate?: number;
}

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "");
const compactar = (s: string) => s.toLowerCase().replace(/[\s.]/g, "");

const indice = tabela.map(([id, nome, abreviacoes]) => ({
  id,
  nome: semAcento(compactar(nome)),
  abreviacoes: abreviacoes.split(" "),
}));

function acharLivro(texto: string): string | undefined {
  // "II Coríntios" vira "2 Coríntios"; o espaço distingue o número romano de "Isaías".
  const digitado = compactar(texto.trim().replace(/^(i{1,3})\s+/i, (_, romano: string) => String(romano.length)));
  // O acento só importa aqui: "jó" é Jó e "jo" é João.
  const exato = indice.find((l) => l.abreviacoes.includes(digitado));
  if (exato) return exato.id;
  const limpo = semAcento(digitado);
  return (
    indice.find((l) => l.nome === limpo || l.abreviacoes.includes(limpo)) ??
    (limpo.length >= 2 ? indice.find((l) => l.nome.startsWith(limpo)) : undefined)
  )?.id;
}

/** O livro pelo nome ou pela abreviação exatos, sem adivinhar pelo começo da palavra. `abreviacao` diz qual foi. */
export function livroExato(texto: string): { livro: string; abreviacao: boolean } | undefined {
  const digitado = compactar(texto.trim());
  // Como em acharLivro, o acento decide primeiro: "Jo" é João e "Jó" é Jó.
  const sigla = indice.find((l) => l.abreviacoes.includes(digitado));
  if (sigla) return { livro: sigla.id, abreviacao: !sigla.nome.startsWith(semAcento(digitado)) || digitado.length < 4 };
  const limpo = semAcento(digitado);
  const porNome = indice.find((l) => l.nome === limpo);
  if (porNome) return { livro: porNome.id, abreviacao: false };
  const porSigla = indice.find((l) => l.abreviacoes.includes(limpo));
  return porSigla && { livro: porSigla.id, abreviacao: true };
}

/** Entende "João 3:16", "jo 3.16", "2 Co 12:7-10", "Sl 23", "Judas 3". Em listas, vale a primeira referência. */
export function lerReferencia(texto: string): Local | undefined {
  const primeira = texto.split(";")[0]!.trim();
  const partes =
    /^((?:[1-3]|i{1,3}(?=\s))?\s*[ªº°]?\s*\p{L}[\p{L}\s.]*?)\s*(?:(\d+)(?:\s*[:.,\s]\s*(\d+)(?:\s*([-–—,])\s*(\d+)(\s*[:.]\s*\d+)?)?)?[^\d]*)?$/iu.exec(
      primeira,
    );
  if (!partes) return undefined;
  const [, nome, cap, ver, , fim, outroCapitulo] = partes;
  const livro = acharLivro(nome!.replace(/[ªº°]/g, ""));
  if (!livro) return undefined;

  if (cap && !ver && deUmCapitulo.has(livro) && Number(cap) > 1) {
    return { livro, capitulo: 1, de: Number(cap), ate: Number(cap) };
  }
  const capitulo = cap ? Number(cap) : 1;
  if (!ver) return { livro, capitulo };
  const de = Number(ver);
  // "12:1-13:4" atravessa capítulos: destaca até o fim do primeiro.
  const ate = outroCapitulo ? Infinity : fim ? Math.max(de, Number(fim)) : de;
  return { livro, capitulo, de, ate };
}

/** "Êxodo 30:17-21 e 38:8" são duas leituras. O que não for reconhecido volta inteiro, como foi escrito. */
export function separarReferencias(texto: string): { rotulo: string; referencia: string }[] {
  let livro = "";
  const partes = texto.split(/\s+e\s+|\s*;\s*|\s*,\s*(?=(?:[1-3]\s?)?\p{L})/u).filter(Boolean).map((parte) => {
    const rotulo = /^\d+\s*[:.]\s*\d/.test(parte) && livro ? `${livro} ${parte}` : parte.trim();
    livro = /^((?:[1-3]\s*)?\p{L}[\p{L}\s.]*?)\s*\d/u.exec(rotulo)?.[1] ?? livro;
    // "Hebreus 3–4" abre no primeiro capítulo, e "51:1-2, 10" no primeiro trecho.
    const referencia = rotulo.replace(/^([^:.]*[^\d:.]\d+)\s*[-–—]\s*\d+$/, "$1").replace(/^(.+[:.]\s*\d+\s*[-–—]\s*\d+)\s*,.*$/, "$1");
    return { rotulo, referencia };
  });
  return partes.every((p) => lerReferencia(p.referencia)) ? partes : [{ rotulo: texto, referencia: texto }];
}

export type Capitulos = string[][];
const carregados = new Map<string, Promise<unknown>>();

export function carregarArquivo<T>(caminho: string): Promise<T> {
  let arquivo = carregados.get(caminho);
  if (!arquivo) {
    arquivo = fetch(caminho).then((r) => {
      if (!r.ok) throw new Error(`${caminho}: ${r.status}`);
      return r.json();
    });
    carregados.set(caminho, arquivo);
    // Uma falha não pode ficar guardada, senão nunca mais tentaria de novo.
    arquivo.catch(() => carregados.delete(caminho));
  }
  return arquivo as Promise<T>;
}

export const carregarLivro = (id: string) => carregarArquivo<Capitulos>(`/biblia/${id}.json`);
