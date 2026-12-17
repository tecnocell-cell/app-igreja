import { lerReferencia } from "./biblia";

/** Separa o texto de uma revista em lições, sem mudar o que está escrito nelas. */
export interface LicaoSeparada {
  titulo: string;
  texto_aureo: string;
  leitura: string;
  texto: string;
}

const NUMERO = "(\\d{1,2}|[IVX]{1,5})";
const NOME = "(?:li[cç][aã]o|aula|estudo)";
const CABECALHO = new RegExp(`^(?:#+\\s*)?(?:${NOME}\\s*(?:n[º°.]+\\s*)?${NUMERO}(?![\\p{L}\\p{N}])\\s*[ªº°]?|(\\d{1,2})\\s*[ªº°]\\s*${NOME}(?!\\p{L}))\\s*[-–—:.|]*\\s*(.*)$`, "iu");
const ROTULO = /^(?:texto [áa]ureo|texto principal|vers[íi]culos? (?:para|de) memoriza|verdade (?:pr[áa]tica|aplicada)|resumo da li[çc][ãa]o|leitura|texto b[íi]blico|texto de refer[êe]ncia|hinos|objetivos?|introdu[çc][ãa]o|esbo[çc]o|plano de aula|ponto central|data(?!\p{L})|\d{1,2}\s+de\s+\p{L}+)/iu;
const AUREO = /^(?:texto [áa]ureo|texto principal|vers[íi]culos? (?:para|de) memoriza\p{L}*)\s*[:–—-]?\s*/iu;
const LEITURA = /^(?:leitura b[íi]blica(?: em classe)?|leitura em classe|texto b[íi]blico(?: b[áa]sico)?|texto de refer[êe]ncia)\s*[:–—-]?\s*/iu;
// Uma linha de título, e não uma frase que por acaso começa com "Lição 3".
const MAIOR_TITULO = 120;
const MENOR_LICAO = 400;

const romano = (s: string) =>
  [...s.toUpperCase()].reduce((soma, letra, i, todas) => {
    const valor = (l?: string) => ({ I: 1, V: 5, X: 10 })[l ?? ""] ?? 0;
    return soma + (valor(letra) < valor(todas[i + 1]) ? -valor(letra) : valor(letra));
  }, 0);

function lerCabecalho(linha: string) {
  const achado = CABECALHO.exec(linha);
  if (!achado || linha.length > MAIOR_TITULO + 12) return undefined;
  const bruto = achado[1] ?? achado[2]!;
  // No sumário, o título termina em pontos e no número da página.
  const titulo = achado[3]!.replace(/\s*(?:\.{2,}|…)[\s.]*\d{0,3}$/, "").trim();
  return { n: /\d/.test(bruto) ? Number(bruto) : romano(bruto), titulo };
}

interface Bloco {
  n: number;
  titulo: string;
  linhas: string[];
}
const tamanho = (b: Bloco) => b.linhas.reduce((soma, l) => soma + l.length, 0);
const comparavel = (s: string) => s.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
const gritado = (s: string) => /\p{Lu}/u.test(s) && s === s.toUpperCase();

/** Quando o título não está na linha de "Lição 1", é a linha seguinte. */
function acharTitulo(bloco: Bloco) {
  const { linhas } = bloco;
  const pode = (l: string | undefined): l is string => l !== undefined && l.length <= MAIOR_TITULO && !ROTULO.test(l) && /\p{L}/u.test(l);
  // O título que veio do sumário costuma se repetir aqui.
  if (pode(linhas[0]) && (!bloco.titulo || comparavel(linhas[0]) === comparavel(bloco.titulo))) bloco.titulo = linhas.shift()!;
  while (bloco.titulo && gritado(bloco.titulo) && pode(linhas[0]) && gritado(linhas[0]) && linhas[0].length <= 60) {
    bloco.titulo += ` ${linhas.shift()!}`;
  }
}

function acharTextoAureo(linhas: string[]) {
  const inicio = linhas.findIndex((l) => AUREO.test(l));
  if (inicio < 0) return "";
  const partes: string[] = [];
  for (const linha of [linhas[inicio]!.replace(AUREO, ""), ...linhas.slice(inicio + 1, inicio + 5)]) {
    if (!linha) continue;
    if (ROTULO.test(linha)) break;
    partes.push(linha);
    // A referência entre parênteses fecha o versículo.
    if (/\([^)]*\d[^)]*\)\W*$/.test(linha)) break;
  }
  const texto = partes.join(" ");
  return texto.length <= 1000 ? texto : "";
}

function acharLeitura(linhas: string[]) {
  for (const [i, linha] of linhas.entries()) {
    if (!LEITURA.test(linha)) continue;
    for (const candidata of [linha.replace(LEITURA, ""), linhas[i + 1] ?? ""]) {
      const limpa = candidata.replace(/[.\s]+$/, "");
      if (/\d/.test(limpa) && limpa.length <= 80 && lerReferencia(limpa)) return limpa;
    }
  }
  return "";
}

export function separarLicoes(texto: string): { abertura: string; licoes: LicaoSeparada[] } {
  const linhas = texto.split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);
  const abertura: string[] = [];
  let blocos: Bloco[] = [];
  const doSumario = new Map<number, string>();

  for (const linha of linhas) {
    const atual = blocos.at(-1);
    const titulo = lerCabecalho(linha);
    if (titulo && atual && titulo.n === atual.n) {
      // Cabeçalho repetido em cada página.
      atual.titulo ||= titulo.titulo;
      continue;
    }
    if (titulo && (!atual || (titulo.n > atual.n && titulo.n <= atual.n + 3))) {
      blocos.push({ ...titulo, linhas: [] });
      continue;
    }
    // A contagem recomeça: o que veio antes era o sumário, se quase tudo nele é curto.
    if (titulo && blocos.length > 1 && blocos.slice(0, -1).every((b) => tamanho(b) < MENOR_LICAO)) {
      for (const b of blocos) doSumario.set(b.n, b.titulo);
      abertura.push(...atual!.linhas);
      blocos = [{ ...titulo, linhas: [] }];
      continue;
    }
    (atual?.linhas ?? abertura).push(linha);
  }

  return {
    abertura: abertura.join("\n"),
    licoes: blocos.map((b) => {
      b.titulo ||= doSumario.get(b.n) ?? "";
      acharTitulo(b);
      return {
        titulo: `Lição ${b.n}${b.titulo ? `: ${b.titulo}` : ""}`.slice(0, 200),
        texto_aureo: acharTextoAureo(b.linhas),
        leitura: acharLeitura(b.linhas),
        texto: b.linhas.join("\n"),
      };
    }),
  };
}
