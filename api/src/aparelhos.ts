/** "Chrome no Windows": o bastante para a pessoa reconhecer o aparelho. O endereço de rede não é guardado. */
export function nomeDoAparelho(agente = "") {
  const achar = (pares: [RegExp, string][]) => pares.find(([r]) => r.test(agente))?.[1];
  // A ordem importa: quase todos dizem "Chrome" ou "Safari" também.
  const navegador = achar([[/Edg/, "Edge"], [/OPR|Opera/, "Opera"], [/SamsungBrowser/, "Samsung Internet"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]]);
  const sistema = achar([[/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Android/, "Android"], [/Windows/, "Windows"], [/Mac OS/, "Mac"], [/CrOS/, "Chromebook"], [/Linux/, "Linux"]]);
  return navegador && sistema ? `${navegador} no ${sistema}` : (navegador ?? sistema ?? "");
}
