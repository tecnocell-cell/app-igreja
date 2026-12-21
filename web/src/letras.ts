/** Como a letra colada vira estrofes e coro. O mesmo texto serve ao celular e ao telão. */

export interface Parte {
  coro: boolean;
  texto: string;
}

const NUMERO_SOZINHO = /^\d{1,2}\s*(?:ª|º|[.)\-–:])?$/;
// "2. Cristo" e também "2 Cristo", como vem em muitos PDFs; "12 tribos", em minúscula, é letra.
const NUMERO_NA_FRENTE = /^\d{1,2}\s*(?:ª|º)?\s*(?:[.)\-–:]\s*|\s+(?=\p{Lu}|0\p{Ll})|(?=\p{Lu}\p{Ll}))(?=\S)/u;
// "Coro" sozinho, ou seguido de dois-pontos: "Coro de anjos" é letra.
const CORO = /^(?:coro|refr[ãa]o|estribilho)\s*(?:[:.\-–]\s*|$)/i;

/**
 * Estrofes separadas por linha em branco. O coro é o bloco que começa com "Coro" (ou "Refrão"); a palavra pode estar
 * sozinha numa linha, até no meio de uma estrofe colada sem linha em branco. Os números das estrofes saem.
 */
export function partesDoHino(letra: string): Parte[] {
  const partes: Parte[] = [];
  const blocos = letra.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  for (const bloco of blocos) {
    let atual: Parte = { coro: false, texto: "" };
    const fechar = () => {
      const texto = atual.texto.trim();
      if (texto) partes.push({ coro: atual.coro, texto });
    };
    bloco.split("\n").forEach((bruta, i) => {
      let linha = bruta.trim();
      if (!linha) return;
      if (i === 0 || !atual.texto) {
        if (NUMERO_SOZINHO.test(linha)) return;
        linha = linha.replace(NUMERO_NA_FRENTE, "");
      }
      if (CORO.test(linha)) {
        fechar();
        atual = { coro: true, texto: "" };
        linha = linha.replace(CORO, "");
        if (!linha) return;
      }
      atual.texto += `${atual.texto ? "\n" : ""}${linha}`;
    });
    fechar();
  }
  // Muitos hinários escrevem o coro em maiúsculas, sem a palavra "Coro".
  const emMaiusculas = (p: Parte) => /\p{Lu}/u.test(p.texto) && !/\p{Ll}/u.test(p.texto);
  if (partes.some((p) => !emMaiusculas(p))) for (const p of partes) if (emMaiusculas(p)) p.coro = true;
  return partes;
}

/** A ordem de cantar: com um coro escrito uma vez só, ele volta depois de cada estrofe. */
export function ordemDeCantar(partes: Parte[]): Parte[] {
  const coros = partes.filter((p) => p.coro);
  if (coros.length !== 1) return partes;
  const [coro] = coros;
  const estrofes = partes.filter((p) => !p.coro);
  const ordem = estrofes.flatMap((e) => [e, coro!]);
  return partes[0]?.coro ? [coro!, ...ordem] : ordem;
}

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Pelo número exato, ou por palavras do título e da letra, sem ligar para acentos. */
export function buscarHinos<T extends { numero: number | null; titulo: string; letra: string }>(hinos: T[], busca: string): T[] {
  const termo = semAcento(busca.trim());
  if (!termo) return hinos;
  if (/^\d+$/.test(termo)) {
    const numero = Number(termo);
    return hinos.filter((h) => h.numero === numero || String(h.numero ?? "").startsWith(termo)).sort((a, b) => Number(b.numero === numero) - Number(a.numero === numero));
  }
  const palavras = termo.split(/\s+/);
  const tudo = (h: T) => semAcento(`${h.titulo}\n${h.letra}`).replace(/[^\p{L}\p{N}]+/gu, " ");
  const frase = ` ${termo.replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  // Primeiro o título, depois a frase exata na letra, depois as palavras soltas.
  const nota = (h: T) => palavras.every((p) => semAcento(h.titulo).includes(p)) ? 3 : ` ${tudo(h)} `.includes(frase) ? 2 : palavras.every((p) => tudo(h).includes(p)) ? 1 : 0;
  return hinos.map((h) => ({ h, n: nota(h) })).filter((x) => x.n).sort((a, b) => b.n - a.n).map((x) => x.h);
}

export const primeiraLinha = (letra: string) => partesDoHino(letra)[0]?.texto.split("\n")[0] ?? "";
export const nomeDoHino = (h: { numero: number | null; titulo: string }) => (h.numero ? `${h.numero}. ${h.titulo}` : h.titulo);

export interface HinoSeparado {
  numero: number;
  titulo: string;
  letra: string;
  /** O número que estava escrito, quando era um engano do texto (o PDF diz 442 no meio dos 500). */
  escrito?: number;
}

// "15 - Conversão", "015. CONVERSÃO", "Hino 15 – Conversão", "Nº 15: Conversão".
const CABECALHO = /^(hino\s*)?(?:n[º°o.]\s*)?(0*)(\d{1,3})\s*([-–—.:)]\s*|\s+(?=\p{Lu}))(\S.*)$/iu;
const PRIMEIRA_ESTROFE = /^1\s*(?:ª|º|[.)\-–:])?(?:\s|$)/;
const PEQUENAS = new Set(["a", "à", "ao", "aos", "as", "com", "da", "das", "de", "do", "dos", "e", "em", "na", "nas", "no", "nos", "o", "os", "ou", "para", "pela", "pelo", "por", "que", "um", "uma"]);

/** Títulos em maiúsculas ficam como se escreve: "CHUVAS DE GRAÇA" vira "Chuvas de Graça". */
function arrumarTitulo(titulo: string) {
  const limpo = titulo.replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();
  if (limpo !== limpo.toLocaleUpperCase("pt-BR") || !/\p{L}{2}/u.test(limpo)) return limpo;
  return limpo.toLocaleLowerCase("pt-BR").split(" ")
    .map((p, i) => (i > 0 && PEQUENAS.has(p) ? p : p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1)))
    .join(" ");
}

/**
 * Separa um hinário colado inteiro. Cada hino começa com o número e o título na mesma linha. Como "2. Deus..." também
 * pode ser a segunda estrofe, escolhe a sequência de cabeçalhos que mais parece um hinário: números que sobem de um em
 * um, logo seguidos da primeira estrofe, com títulos curtos.
 */
export function separarHinario(texto: string): HinoSeparado[] {
  const linhas = texto.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim());
  const proximaCheia = (i: number) => { for (let j = i + 1; j < linhas.length; j++) if (linhas[j]) return linhas[j]!; return ""; };
  const candidatos = linhas.flatMap((linha, i) => {
    const m = CABECALHO.exec(linha);
    if (!m) return [];
    const [, prefixo, zeros, numero, separador, titulo] = m;
    let peso = 1;
    // "2. TÍTULO" é cabeçalho; "2 Cristo nos tem concedido" costuma ser estrofe.
    if (separador!.trim()) peso += 1;
    if (/\p{Ll}/u.test(titulo!)) peso -= 1;
    if (prefixo) peso += 3;
    if (zeros) peso += 1.5;
    if (titulo!.length <= 60) peso += 0.5; else peso -= 2;
    if (!/\p{Ll}/u.test(titulo!) && /\p{L}{3}/u.test(titulo!)) peso += 1;
    if (PRIMEIRA_ESTROFE.test(proximaCheia(i))) peso += 1.5;
    if (i === 0 || !linhas[i - 1]) peso += 0.5;
    if (/[,;]$/.test(titulo!)) peso -= 1.5;
    return [{ i, numero: Number(numero), titulo: titulo!, peso }];
  });

  // A melhor cadeia de números crescentes; cada salto que não é de um em um custa.
  const melhor = candidatos.map((c) => ({ total: c.peso, antes: -1 }));
  for (let k = 0; k < candidatos.length; k++) {
    for (let j = Math.max(0, k - 80); j < k; j++) {
      const salto = candidatos[k]!.numero - candidatos[j]!.numero;
      if (salto <= 0) continue;
      const total = melhor[j]!.total + candidatos[k]!.peso + (salto === 1 ? 2 : -Math.min(salto - 1, 4) * 0.5);
      if (total > melhor[k]!.total) melhor[k] = { total, antes: j };
    }
  }
  let fim = melhor.reduce((m, x, k) => (x.total > (melhor[m]?.total ?? -Infinity) ? k : m), -1);
  const escolhidos: typeof candidatos = [];
  for (; fim >= 0; fim = melhor[fim]!.antes) escolhidos.unshift(candidatos[fim]!);

  // Uma estrofe escolhida no lugar de um cabeçalho forte que ficou de fora: o número do cabeçalho estava errado.
  const corrigidos = new Map<number, number>();
  for (let k = 1; k < escolhidos.length; k++) {
    const fraco = escolhidos[k]!;
    if (fraco.peso >= 2.5) continue;
    const ate = escolhidos[k + 1]?.i ?? linhas.length;
    const forte = candidatos.find((c) => c.i > escolhidos[k - 1]!.i && c.i < ate && c.peso >= 3 && c !== fraco);
    if (!forte) continue;
    escolhidos[k] = { ...forte, numero: fraco.numero };
    corrigidos.set(forte.i, forte.numero);
  }
  // Um buraco de um número só, com um cabeçalho forte no meio que ficou de fora: é o número escrito errado.
  for (let k = escolhidos.length - 1; k > 0; k--) {
    const [a, b] = [escolhidos[k - 1]!, escolhidos[k]!];
    if (b.numero - a.numero !== 2) continue;
    const meio = candidatos.find((c) => c.i > a.i && c.i < b.i && c.peso >= 3);
    if (!meio) continue;
    escolhidos.splice(k, 0, { ...meio, numero: a.numero + 1 });
    corrigidos.set(meio.i, meio.numero);
  }

  return escolhidos.map((c, k) => {
    const ate = escolhidos[k + 1]?.i ?? linhas.length;
    // As iniciais do autor no fim ("Do santo Preceptor. J.R.") não são letra para cantar.
    const letra = linhas.slice(c.i + 1, ate).join("\n").replace(/\n{3,}/g, "\n\n").trim().replace(/\s+(?:\p{Lu}\.\s?){1,4}\p{Lu}?$/u, "");
    const escrito = corrigidos.get(c.i);
    return { numero: c.numero, titulo: arrumarTitulo(c.titulo), letra, ...(escrito === undefined ? {} : { escrito }) };
  });
}

/** O que vale conferir antes de salvar. */
export function conferirHinario(hinos: HinoSeparado[]) {
  const numeros = hinos.map((h) => h.numero);
  const faltando: number[] = [];
  for (let n = Math.min(...numeros); n < Math.max(...numeros); n++) if (!numeros.includes(n)) faltando.push(n);
  return {
    faltando,
    semLetra: hinos.filter((h) => !partesDoHino(h.letra).length).map((h) => h.numero),
    // Uma letra comprida demais costuma ser dois hinos juntos.
    compridos: hinos.filter((h) => h.letra.length > 3500).map((h) => h.numero),
    corrigidos: hinos.filter((h) => h.escrito !== undefined).map((h) => `${h.numero} (no texto, ${h.escrito})`),
  };
}

/** "3, 7 a 9, 12". */
export function faixas(numeros: number[]) {
  const partes: string[] = [];
  for (let i = 0; i < numeros.length; i++) {
    let j = i;
    while (numeros[j + 1] === numeros[j]! + 1) j++;
    partes.push(j > i ? `${numeros[i]} a ${numeros[j]}` : String(numeros[i]));
    i = j;
  }
  return partes.join(", ");
}
