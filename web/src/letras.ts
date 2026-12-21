/** Como a letra colada vira estrofes e coro. O mesmo texto serve ao celular e ao telão. */

export interface Parte {
  coro: boolean;
  texto: string;
}

const NUMERO_SOZINHO = /^\d{1,2}\s*(?:ª|º|[.)\-–:])?$/;
const NUMERO_NA_FRENTE = /^\d{1,2}\s*(?:ª|º)?\s*[.)\-–:]\s*(?=\S)/;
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
  const noTitulo = (h: T) => palavras.every((p) => semAcento(h.titulo).includes(p));
  const naLetra = (h: T) => { const tudo = semAcento(`${h.titulo}\n${h.letra}`).replace(/\s+/g, " "); return tudo.includes(termo) || palavras.every((p) => tudo.includes(p)); };
  return [...hinos.filter(noTitulo), ...hinos.filter((h) => !noTitulo(h) && naLetra(h))];
}

export const primeiraLinha = (letra: string) => partesDoHino(letra)[0]?.texto.split("\n")[0] ?? "";
export const nomeDoHino = (h: { numero: number | null; titulo: string }) => (h.numero ? `${h.numero}. ${h.titulo}` : h.titulo);
