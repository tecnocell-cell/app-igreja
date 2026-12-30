/* O valor por extenso, para o recibo. */
const ATE_19 = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function ateMil(n: number): string {
  if (n === 100) return "cem";
  const [c, resto] = [Math.floor(n / 100), n % 100];
  const d = resto < 20 ? ATE_19[resto]! : [DEZENAS[Math.floor(resto / 10)], ATE_19[resto % 10]].filter(Boolean).join(" e ");
  return [CENTENAS[c], d].filter(Boolean).join(" e ");
}

function numero(n: number): string {
  const partes: { valor: number; texto: string }[] = [];
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor(n / 1000) % 1000;
  const resto = n % 1000;
  if (milhoes) partes.push({ valor: milhoes, texto: `${ateMil(milhoes)} ${milhoes === 1 ? "milhão" : "milhões"}` });
  if (milhares) partes.push({ valor: milhares, texto: milhares === 1 ? "mil" : `${ateMil(milhares)} mil` });
  if (resto) partes.push({ valor: resto, texto: ateMil(resto) });
  // "mil e cem", "mil e vinte", mas "mil duzentos e trinta".
  return partes.map((p, i) => (i === 0 ? p.texto : `${i === partes.length - 1 && (p.valor <= 100 || p.valor % 100 === 0) ? " e " : " "}${p.texto}`)).join("");
}

/** 15050 vira "cento e cinquenta reais e cinquenta centavos". Vale até 999 milhões. */
export function porExtenso(centavos: number) {
  const reais = Math.floor(centavos / 100);
  const c = centavos % 100;
  const partes = [
    reais > 0 && `${numero(reais)} ${reais === 1 ? "real" : reais % 1_000_000 === 0 ? "de reais" : "reais"}`,
    c > 0 && `${numero(c)} ${c === 1 ? "centavo" : "centavos"}`,
  ].filter(Boolean);
  return partes.length ? partes.join(" e ") : "zero real";
}
