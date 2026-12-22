// Peças de desenho usadas pelas cenas do estudo aprofundado. Tudo em SVG, 960 por 540.
export const L = 960, A = 540;
let semente = 7;
export const semear = (n) => void (semente = n);
export const acaso = (de = 0, ate = 1) => { semente = (semente * 16807) % 2147483647; return de + (semente / 2147483647) * (ate - de); };
const n = (v) => Math.round(v * 10) / 10;
export const repetir = (vezes, f) => Array.from({ length: vezes }, (_, i) => f(i)).join("");

export const degrade = (id, cores, vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${cores.map(([p, c, o = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${o}"/>`).join("")}</linearGradient>`;
export const brilho = (id, cores) => `<radialGradient id="${id}">${cores.map(([p, c, o = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${o}"/>`).join("")}</radialGradient>`;

/** Serra ou duna: uma linha ondulada que desce até a base do quadro. */
export function morro(y, altura, cor, pontos = 7, base = A) {
  const p = Array.from({ length: pontos + 1 }, (_, i) => [(L / pontos) * i, y - acaso(0, altura)]);
  let d = `M0 ${base}L0 ${n(p[0][1])}`;
  for (let i = 1; i < p.length; i++) { const m = (p[i - 1][0] + p[i][0]) / 2; d += `C${n(m)} ${n(p[i - 1][1])} ${n(m)} ${n(p[i][1])} ${n(p[i][0])} ${n(p[i][1])}`; }
  return `<path d="${d}L${L} ${base}z" fill="${cor}"/>`;
}
/** Montanha com o lado da sombra. */
export const pico = (x, y, larg, alt, claro, escuro) =>
  `<path d="M${x - larg / 2} ${y}L${x - larg * 0.16} ${y - alt * 0.72}L${x} ${y - alt}L${x + larg * 0.2} ${y - alt * 0.6}L${x + larg / 2} ${y}z" fill="${claro}"/><path d="M${x} ${y - alt}L${x + larg * 0.2} ${y - alt * 0.6}L${x + larg / 2} ${y}L${x + larg * 0.06} ${y}L${x + larg * 0.1} ${y - alt * 0.4}L${x - larg * 0.03} ${y - alt * 0.6}z" fill="${escuro}"/>`;
export const nuvem = (x, y, e, cor = "#ffffff", o = 0.85) =>
  `<g transform="translate(${x} ${y}) scale(${e})" fill="${cor}" opacity="${o}"><ellipse rx="70" ry="16"/><circle cx="-28" cy="-10" r="20"/><circle cx="4" cy="-20" r="28"/><circle cx="34" cy="-9" r="19"/></g>`;
export const estrelas = (quantas, ate) =>
  repetir(quantas, () => { const g = acaso(); return `<circle cx="${n(acaso(0, L))}" cy="${n(acaso(0, ate))}" r="${n(0.6 + g * g * g * 2.2)}" fill="#fff6d8" opacity="${n(acaso(0.4, 1))}"/>`; });
export const capim = (quantos, y, ate, cor, alt = 14) =>
  `<path d="${repetir(quantos, () => { const x = acaso(0, L), b = acaso(y, ate), a = acaso(alt * 0.5, alt); return `M${n(x)} ${n(b)}q${n(acaso(-3, 3))} ${n(-a * 0.6)} ${n(acaso(-6, 6))} ${n(-a)}`; })}" stroke="${cor}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
export function arvore(x, y, e, folha = ["#2f6b3c", "#3f8549", "#63a457"], fruto) {
  const copa = [[-34, -92, 30], [32, -94, 31], [0, -120, 38], [-14, -84, 28], [18, -82, 27]];
  return `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cx="6" cy="1" rx="46" ry="7" fill="#1d2b17" opacity=".28"/><path d="M-8 0Q-4 -30 -7 -58L-22 -78L-15 -80L-2 -66L2 -90L7 -66L20 -80L25 -76L9 -54Q6 -28 12 0z" fill="#6a4528"/><path d="M4 0Q1 -30 5 -56L9 -54Q6 -28 12 0z" fill="#472c18"/>
  ${copa.map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${folha[0]}"/>`).join("")}${copa.map(([a, b, r]) => `<circle cx="${a - 5}" cy="${b - 6}" r="${r * 0.78}" fill="${folha[1]}"/>`).join("")}${copa.map(([a, b, r]) => `<circle cx="${a - 10}" cy="${b - 12}" r="${r * 0.42}" fill="${folha[2]}" opacity=".8"/>`).join("")}
  ${fruto ? [[-40, -84], [-20, -104], [4, -132], [24, -108], [42, -88], [6, -92], [-6, -74], [26, -74]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4.6" fill="${fruto}"/><circle cx="${a - 1.4}" cy="${b - 1.6}" r="1.4" fill="#fff" opacity=".7"/>`).join("") : ""}</g>`;
}
export const palmeira = (x, y, e, vira = 1) =>
  `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><path d="M-5 0Q2 -60 12 -118L18 -117Q11 -58 7 0z" fill="#7a5733"/><path d="${repetir(9, (i) => `M${-3 + i * 1.7} ${-12 - i * 12}l9 2`)}" stroke="#523820" stroke-width="2"/>${[[-62, -100], [-52, -142], [-14, -166], [34, -164], [76, -136], [80, -96], [-34, -78], [54, -76]].map(([a, b], i) => `<path d="M15 -118Q${(15 + a) / 2} ${Math.min(-118, b) - 22} ${a} ${b}Q${(15 + a) / 2 + 4} ${(b - 118) / 2 - 4} 15 -118z" fill="${i % 2 ? "#3c7a41" : "#2c6236"}"/>`).join("")}</g>`;

/** Uma pessoa de cem unidades de altura, com os pés em (x, y). `costas` esconde o rosto. */
export function pessoa(x, y, e, { tunica = "#d8c39a", manto, pano = "#efe3c8", pele = "#b07a50", barba = "#4a3222", cabelo, costas, braco, cajado, vira = 1, extra = "" } = {}) {
  const mao = (a, b) => `<circle cx="${a}" cy="${b}" r="3.2" fill="${pele}"/>`;
  const manga = (d) => `<path d="${d}" stroke="${manto ?? tunica}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="${d}" stroke="#000" stroke-opacity=".1" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const bracos = {
    alto: manga("M8 -73L17 -84L20 -98") + mao(20.5, -102),
    frente: manga("M7 -72L17 -62L28 -66") + mao(32, -67),
    abraco: manga("M6 -73L18 -68L27 -72") + mao(31, -73),
    baixo: manga("M9 -72L13 -56L9 -45") + mao(8, -41),
  };
  return `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><ellipse cx="4" cy="1" rx="20" ry="3.6" fill="#000" opacity=".22"/>
  ${cajado ? `<path d="M31 0L31 -92Q31 -101 25 -99" stroke="#5a3b20" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : ""}
  <path d="M-8 -3h7v4h-9zM3 -3h7l2 4H3z" fill="${pele}"/>
  <path d="M-15 -2C-14 -30 -13 -55 -9 -77Q0 -85 9 -77C13 -55 15 -30 17 -2Q9 1 1 -1Q-7 1 -15 -2z" fill="${tunica}"/>
  <path d="M2 -80Q6 -80 9 -77C13 -55 15 -30 17 -2Q12 0 7 -1Q9 -40 2 -80z" fill="#000" opacity=".14"/>
  <path d="M-8 -4Q-7 -26 -5 -42M0 -3Q1 -24 1 -41M-11 -30Q-10 -38 -9 -43" stroke="#000" stroke-opacity=".16" stroke-width="1.3" fill="none"/>
  <path d="M-11.6 -47Q0 -42 12 -47L12.6 -42Q0 -37 -12.2 -42z" fill="#7a3f28"/>
  ${manto ? `<path d="M-10 -76Q0 -85 10 -76L15 -40Q18 -16 15 -8L5 -9Q9 -42 -1 -73Q-7 -40 -9 -10L-16 -9Q-15 -45 -10 -76z" fill="${manto}"/><path d="M10 -76L15 -40Q18 -16 15 -8L10 -8.5Q13 -40 5 -79z" fill="#000" opacity=".16"/>` : ""}
  <path d="M-3 -84h6v7q-3 3 -6 0z" fill="${pele}"/>
  ${costas ? `<path d="M-8 -89Q-9 -101 0 -101Q9 -101 8 -89L10 -73Q0 -68 -10 -73z" fill="${pano}"/><path d="M3 -100Q9 -99 8 -89L10 -73Q6 -71 3 -70.500Q5 -86 3 -100z" fill="#000" opacity=".12"/><path d="M-8.300 -92Q0 -89 8.300 -92" stroke="#7a3f28" stroke-width="2" fill="none"/>`
    : `<ellipse cx="0" cy="-90" rx="6.200" ry="7.600" fill="${pele}"/><path d="M1 -97.500Q6.200 -96 6.200 -90Q6 -84 1 -82.500Q4 -90 1 -97.500z" fill="#000" opacity=".12"/>
      <path d="M-3.600 -91.500h2.200M2 -91.500h2.200" stroke="#2a1a10" stroke-width="1.100" stroke-linecap="round"/><path d="M.4 -91l.7 3.200h-1.200" stroke="#7d5234" stroke-width=".7" fill="none"/>
      ${barba ? `<path d="M-6.200 -89Q-6 -77 0 -75.500Q6 -77 6.200 -89Q4 -85.500 0 -86Q-4 -85.500 -6.200 -89z" fill="${barba}"/>` : `<path d="M-1.800 -85.500q1.800 1.200 3.600 0" stroke="#6d3d28" stroke-width=".9" fill="none"/>`}
      ${cabelo ? `<path d="M-7 -87Q-8.500 -100 0 -100.500Q8.500 -100 7 -87Q6.500 -94 3 -95.500Q-3 -94 -5 -95Q-6.500 -92 -7 -87z" fill="${cabelo}"/>`
        : `<path d="M-7.500 -88Q-9 -101 0 -101Q9 -101 7.500 -88L10 -73Q6 -74 6 -90Q0 -98 -6 -90Q-6 -74 -10 -73z" fill="${pano}"/><path d="M-7.800 -93Q0 -99 7.800 -93" stroke="#7a3f28" stroke-width="2" fill="none"/>`}`}
  ${braco ? bracos[braco] : ""}${cajado ? manga("M8 -72L18 -58L29 -62") + mao(31, -62) : ""}${extra}</g>`;
}
export const camelo = (x, y, e, cor = "#b98a54", carga = "#8c3b2a", vira = 1) =>
  `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><ellipse cx="2" cy="1" rx="48" ry="5" fill="#000" opacity=".2"/><path d="M-26 -48L-29 -24L-26 0M22 -46L20 -22L24 0" stroke="${cor}" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M-26 -48L-29 -24L-26 0M22 -46L20 -22L24 0" stroke="#000" stroke-opacity=".25" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M-33 -50Q-36 -36 -34 -24L-37 0M30 -50L31 -24L33 0" stroke="${cor}" stroke-width="7.500" fill="none" stroke-linejoin="round"/>
  <path d="M-40 -56Q-38 -74 -20 -76Q-8 -100 6 -78Q22 -78 34 -68Q48 -58 50 -78Q50 -98 58 -102Q68 -105 77 -96Q80 -92 74 -91L64 -90Q62 -72 56 -56Q48 -42 32 -42Q0 -34 -30 -42Q-40 -46 -40 -56z" fill="${cor}"/><path d="M-40 -56Q-38 -46 -30 -42Q0 -34 32 -42Q48 -42 56 -56Q40 -48 20 -50Q-20 -46 -40 -56z" fill="#000" opacity=".16"/><path d="M59 -102l-2 -6l6 5z" fill="${cor}"/><circle cx="67" cy="-98" r="1.300" fill="#2a1a10"/><path d="M-40 -60Q-47 -48 -43 -38" stroke="${cor}" stroke-width="2.500" fill="none"/>
  ${carga ? `<path d="M-22 -78Q-8 -104 8 -80L16 -52Q-4 -46 -26 -52z" fill="${carga}"/><path d="M-24 -62Q-4 -56 13.500 -62" stroke="#e8c46a" stroke-width="3" fill="none"/>` : ""}</g>`;
export const ovelha = (x, y, e, vira = 1) =>
  `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><path d="M-12 -12V0M-6 -10V0M8 -10V0M13 -12V0" stroke="#4d3c30" stroke-width="3"/><g fill="#e9e1d0"><circle cx="-12" cy="-19" r="9"/><circle cx="0" cy="-23" r="11"/><circle cx="12" cy="-19" r="9"/><ellipse cy="-15" rx="18" ry="8"/></g><path d="M-18 -13Q0 -4 18 -13Q8 -6 0 -7Q-10 -6 -18 -13z" fill="#a99c85"/><ellipse cx="22" cy="-24" rx="6" ry="4.600" transform="rotate(25 22 -24)" fill="#5a4636"/><path d="M17 -27l-5 -1l4 4z" fill="#5a4636"/></g>`;
export const tenda = (x, y, e, cor = "#7b5536", clara = "#a57a4d") =>
  `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cy="2" rx="112" ry="9" fill="#000" opacity=".25"/><path d="M-100 0Q-62 -46 -38 -72Q0 -62 34 -78Q62 -46 104 0z" fill="${cor}"/><path d="M-100 0Q-62 -46 -38 -72Q-24 -68 -12 -68L-24 0z" fill="${clara}"/><path d="M-12 -68L-24 0H24L6 -69z" fill="#1c120b"/><path d="M-12 -68L-24 0H-10Q-4 -36 6 -69z" fill="#d9954a" opacity=".55"/><path d="M-80 -22Q-50 -26 -19 -24M-62 -44Q-40 -46 -15 -44M20 -24Q50 -28 84 -22M14 -46Q40 -50 63 -46" stroke="#000" stroke-opacity=".2" stroke-width="3" fill="none"/><path d="M-38 -72L-40 -84M34 -78L36 -92M-100 0l-22 6M104 0l22 6" stroke="#4a301b" stroke-width="3"/></g>`;
export const pedras = (quantas, y, ate, cor = "#8b7a63") =>
  repetir(quantas, () => { const t = acaso(4, 13), x = n(acaso(0, L)), b = n(acaso(y, ate)); return `<path d="M${n(x - t)} ${b}q${n(t * 0.2)} ${n(-t * 0.9)} ${n(t)} ${n(-t * 0.8)}q${n(t * 0.9)} ${n(t * 0.1)} ${n(t)} ${n(t * 0.8)}z" fill="${cor}"/>`; });
export const quadro = (defs, corpo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}"><defs>${defs}${brilho("borda", [[0.62, "#000", 0], [1, "#1a0f08", 0.34]])}</defs>${corpo}<rect x="-190" y="-110" width="1340" height="760" fill="url(#borda)"/></svg>\n`;
