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
export const ceu = (id = "ceu") => `<rect width="${L}" height="${A}" fill="url(#${id})"/>`;
export const sol = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sol)"/>`;
export const raios = (x, y, quantos, cor, o, r = 900) => `<g fill="${cor}" opacity="${o}">${repetir(quantos, (i) => { const a = (Math.PI * 2 * i) / quantos, b = a + Math.PI / quantos * 0.7; return `<path d="M${x} ${y}L${(x + Math.cos(a) * r).toFixed(0)} ${(y + Math.sin(a) * r).toFixed(0)}L${(x + Math.cos(b) * r).toFixed(0)} ${(y + Math.sin(b) * r).toFixed(0)}z"/>`; })}</g>`;
export const ondas = (y0, y1, cor, quantas, o = 0.5) => `<path d="${repetir(quantas, () => { const y = acaso(y0, y1), t = 14 + (y - y0) / (y1 - y0) * 60, x = acaso(0, L); return `M${x.toFixed(0)} ${y.toFixed(0)}q${(t / 2).toFixed(0)} ${(-t / 9).toFixed(1)} ${t.toFixed(0)} 0`; })}" stroke="${cor}" stroke-width="2" fill="none" opacity="${o}" stroke-linecap="round"/>`;

export const CEU_DIA = [[0, "#6aaed3"], [0.65, "#f7e4b6"]], CEU_NOITE = [[0, "#060b24"], [0.6, "#1d2a5e"], [0.9, "#5a4a74"]], CEU_TARDE = [[0, "#4b557c"], [0.5, "#d08d68"], [0.85, "#f8d795"]];
export const luzSol = () => brilho("sol", [[0, "#fffbe0"], [0.2, "#fff0b0", 0.9], [1, "#ffe9a0", 0]]);
export const areia = () => degrade("areia", [[0, "#e6bd7c"], [1, "#a9733f"]]);
const TUNICAS = ["#d8c39a", "#c98f6b", "#a9b08a", "#b9a3c4", "#a7b7c4", "#c7a071", "#e0cda6", "#dcb06f", "#c4a7a0", "#b7c09a"];
const MANTOS = ["#7a3a2c", "#4f6a86", "#5b6a4a", "#8a6a3a", "#5f4a75", "#94603a", "#3f6f73", "#a8556a", undefined, undefined];
const um = (lista) => lista[Math.floor(acaso(0, lista.length - 0.001))];
/** Homem, mulher ou criança com roupa sorteada. */
export const alguem = (x, y, e, opcoes = {}) => pessoa(Math.round(x), Math.round(y), Math.round(e * 100) / 100, { tunica: um(TUNICAS), manto: um(MANTOS), barba: acaso() > 0.45 ? um(["#4a3222", "#2e1f16", "#8a8078"]) : "", ...opcoes });
/** Gente em fileiras, de trás para a frente. */
export const multidao = (de, ate, y0, y1, filas, porFila, e0, e1, opcoes) =>
  repetir(filas, (f) => { const t = filas > 1 ? f / (filas - 1) : 0; return repetir(porFila, (i) => { const crianca = acaso() < 0.16 ? 0.62 : 1; return alguem(de + ((i + (f % 2) / 2 + acaso(-0.15, 0.15)) / porFila) * (ate - de), y0 + (y1 - y0) * t + acaso(-3, 3), (e0 + (e1 - e0) * t) * crianca, { ...(crianca < 1 ? { barba: "", manto: undefined } : {}), ...opcoes }); }); });
/** Arão ou um filho dele; `sumo` põe o manto azul, o éfode e o peitoral de doze pedras (Êxodo 28). */
export const sacerdote = (x, y, e, { sumo = true, ...resto } = {}) => pessoa(x, y, e, {
  tunica: sumo ? "#2f5c96" : "#fbf6e8", pano: "#fffdf5", barba: "#d9d4c8", ...resto,
  extra: `<path d="M-8 -93Q-10 -106 0 -107Q10 -106 8 -93Q0 -98 -8 -93z" fill="#fffdf5" stroke="#cfc6ae" stroke-width=".8"/>${sumo ? `<path d="M-5 -96H5" stroke="#e0a92e" stroke-width="2.200"/><path d="M-9.500 -76Q0 -82 9.500 -76L12.500 -44Q0 -38 -12.500 -44z" fill="#c9a24a"/><path d="M-10 -68H10.500M-11 -58H11.500M-12 -49H12" stroke="#7a3f6b" stroke-width="1.600"/><path d="M-6.500 -71h13v15h-13z" fill="#f1dc9a" stroke="#8a6230" stroke-width=".8"/>${repetir(12, (i) => `<circle cx="${-4.4 + (i % 3) * 4.4}" cy="${-69 + Math.floor(i / 3) * 3.6}" r="1.300" fill="${["#b3262e", "#e0a92e", "#2c8a4b", "#2b5fb0", "#7a3f8c", "#e9edf0"][i % 6]}"/>`)}<path d="M-14 -4Q0 1 16 -4" stroke="#e0a92e" stroke-width="2.500" stroke-dasharray="2 3" fill="none"/>` : `<path d="M-11.600 -47Q0 -42 12 -47L12.600 -42Q0 -37 -12.200 -42z" fill="#7a3f6b"/>`}${resto.extra ?? ""}`,
});
/** A tenda e o pátio vistos de frente e um pouco do alto. */
export const tabernaculo = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-190 0L-130 -92H130L190 0z" fill="#d9b277"/><path d="M-130 -92V-122H130V-92z" fill="#f3ecd9"/><path d="${repetir(11, (i) => `M${-130 + i * 26} -122V-92`)}" stroke="#a9783f" stroke-width="3"/>
  <path d="M-62 -52L-50 -146H54L66 -52z" fill="#5d3a28"/><path d="M-62 -52L-50 -146H-34L-40 -52z" fill="#7d5138"/><path d="M-50 -146Q0 -160 54 -146L58 -132Q0 -146 -53 -132z" fill="#a8452f"/><path d="M-40 -52V-124H44V-52z" fill="#2f5c96"/><path d="${repetir(6, (i) => `M${-40 + i * 14} -124h7V-52h-7z`)}" fill="#7a3f8c" opacity=".7"/><path d="${repetir(5, (i) => `M${-40 + i * 21} -126V-50`)}" stroke="#e0a92e" stroke-width="4"/>
  <path d="M-24 -18h48v-26h-48z" fill="#b5793a"/><path d="M-24 -44l-3 -8l9 8M24 -44l3 -8l-9 8" fill="#b5793a"/><path d="M-14 -44Q-16 -62 -2 -76Q0 -62 8 -68Q16 -56 12 -44z" fill="#f28a2e"/><path d="M-7 -44Q-6 -56 0 -62Q7 -54 5 -44z" fill="#ffe08a"/><ellipse cx="56" cy="-34" rx="15" ry="5" fill="#8fc3d6" stroke="#b5793a" stroke-width="3"/>
  <path d="M-190 0V-42L-130 -122V-92zM190 0V-42L130 -122V-92z" fill="#e6dcc2"/><path d="M-190 0V-42H-52V0zM190 0V-42H52V0z" fill="#fbf5e4"/><path d="${repetir(6, (i) => `M${-190 + i * 27.6} -44V2M${52 + i * 27.6} -44V2`)}" stroke="#a9783f" stroke-width="4"/><path d="${repetir(5, (i) => `M${-178 + i * 27.6} -40V-2M${64 + i * 27.6} -40V-2`)}" stroke="#d8ccae" stroke-width="2"/></g>`;
export const colunaDeNuvem = (x, y, alto, cor = "#ffffff", o = 0.9) => repetir(9, (i) => nuvem(x + acaso(-10, 10), y - (i / 8) * alto, (0.55 + i * 0.13).toFixed(2), cor, o));
export const fogo = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-24 0Q-32 -30 -12 -58Q-10 -40 -2 -46Q-4 -74 12 -92Q12 -66 22 -52Q34 -28 22 0z" fill="#ec6f25"/><path d="M-15 0Q-18 -22 -4 -40Q0 -30 6 -56Q18 -28 13 0z" fill="#f8a93a"/><path d="M-7 0Q-8 -14 1 -26Q9 -12 6 0z" fill="#fff0ae"/></g>`;
export const bode = (x, y, e, vira = 1, cor = "#9a6b45") => `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><ellipse cx="0" cy="1" rx="30" ry="4" fill="#000" opacity=".2"/><path d="M-20 -28L-22 0M-13 -26L-12 0M14 -26L13 0M20 -28L22 0" stroke="${cor}" stroke-width="5" fill="none"/><path d="M-28 -36Q-24 -48 -4 -47Q14 -48 24 -52L34 -70L46 -68Q52 -60 48 -56L38 -54Q32 -34 18 -27Q-6 -22 -24 -27z" fill="${cor}"/><path d="M-24 -27Q-6 -22 18 -27Q30 -33 35 -46Q14 -32 -26 -36z" fill="#000" opacity=".18"/><path d="M36 -70Q30 -86 18 -84M40 -70Q38 -88 26 -92" stroke="#4d3c30" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M42 -56l2 10l-6 -8M34 -68l-9 2l8 3" fill="${cor}" stroke="${cor}"/><circle cx="42" cy="-64" r="1.500" fill="#1a0f08"/><path d="M-28 -38l-7 -7" stroke="${cor}" stroke-width="4" stroke-linecap="round"/></g>`;
export const jumento = (x, y, e, vira = 1, cor = "#8b8179") => `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><ellipse cx="0" cy="1" rx="46" ry="5" fill="#000" opacity=".22"/><path d="M-30 -40L-33 0M-20 -38L-18 0M22 -38L20 0M31 -40L34 0" stroke="${cor}" stroke-width="7.500" fill="none"/><path d="M-41 -52Q-38 -68 -14 -65Q10 -62 28 -68L44 -96L58 -98Q74 -84 76 -76Q72 -70 64 -74L54 -78Q48 -48 32 -38Q0 -30 -34 -38z" fill="${cor}"/><path d="M-34 -38Q0 -30 32 -38Q44 -44 50 -62Q20 -44 -40 -50z" fill="#000" opacity=".16"/><path d="M46 -95L38 -120L52 -99M53 -97L52 -122L60 -98" fill="${cor}" stroke="${cor}" stroke-width="2"/><path d="M70 -83Q78 -80 76 -75Q72 -70 66 -73z" fill="#d8cfc4"/><circle cx="59" cy="-88" r="1.800" fill="#1a0f08"/><path d="M28 -68L44 -96" stroke="#3b322c" stroke-width="4"/><path d="M-41 -54Q-50 -44 -47 -28" stroke="${cor}" stroke-width="3" fill="none"/></g>`;
export const casa = (x, y, e, cor = "#e3c594", terraco) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-70 0V-84H40V0z" fill="${cor}"/><path d="M40 0V-84L78 -98V-8z" fill="#000" opacity=".3"/><path d="M40 0V-84L78 -98V-8z" fill="${cor}" opacity=".6"/><path d="M-70 -84L-32 -98H78L40 -84z" fill="#c9a26a"/>${terraco ? `<path d="M-70 -84V-108H40V-84zM40 -84V-108L78 -122V-98z" fill="${cor}"/><path d="M40 -84V-108L78 -122V-98z" fill="#000" opacity=".25"/><path d="M-70 -108L-66 -110H38L40 -108z" fill="#f4e2bb"/>` : ""}<path d="M-26 0V-44Q-14 -54 -2 -44V0z" fill="#5a3b22"/><path d="M-56 -62h16v14h-16zM14 -62h14v14h-14z" fill="#4a2f1a"/></g>`;
export const tabuas = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})" fill="#c9c3b8" stroke="#7d766a"><path d="M-17 0V-26Q-17 -35 -9 -35Q-1 -35 -1 -26V0z"/><path d="M1 0V-26Q1 -35 9 -35Q17 -35 17 -26V0z"/><path d="${repetir(5, (i) => `M-14 ${-25 + i * 5}h10M4 ${-25 + i * 5}h10`)}" fill="none"/></g>`;
export const comSemente = (cenas) => Object.fromEntries(Object.entries(cenas).map(([nome, f]) => [nome, () => (semear([...nome].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483646 + 1), f())]));
