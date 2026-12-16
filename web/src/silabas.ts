const V = "aeiouáàâãéêíóôõúü";
const C = "bcçdfghjklmnpqrstvxzwy";
const CORTE = new RegExp(`([${V}][${C}]*?)(?=(?:ch|lh|nh|qu|gu|[pbtdcgfv][rl]|[${C}])[${V}])`, "gi");

/**
 * Marca onde a palavra pode quebrar (hífen opcional, invisível fora do fim da linha). Nem todo navegador
 * sabe separar sílabas em português, e sem isso o texto justificado abre buracos em telas estreitas.
 */
export const hifenizar = (texto: string) =>
  texto.replace(/\p{L}{6,}/gu, (palavra) =>
    palavra.replace(CORTE, (trecho, _, inicio: number) => {
      const corte = inicio + trecho.length;
      return corte >= 2 && palavra.length - corte >= 3 ? `${trecho}­` : trecho;
    }),
  );
