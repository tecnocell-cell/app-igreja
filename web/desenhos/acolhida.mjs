// A foto pronta "Há um lugar para você": um templo de portas abertas e famílias chegando. Desenho próprio, sem cruz nem imagem.
// Uso: node web/desenhos/acolhida.mjs saida.svg  (depois, converter para web/public/fundos/acolhida.webp)
import { writeFileSync } from "node:fs";

const L = 1600, A = 1000;
let semente = 7;
const acaso = (de, ate) => { semente = (semente * 16807) % 2147483647; return de + (semente / 2147483647) * (ate - de); };
const vezes = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const linear = (id, cores, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${cores.map(([p, c, o = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${o}"/>`).join("")}</linearGradient>`;
const radial = (id, cores) => `<radialGradient id="${id}">${cores.map(([p, c, o = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${o}"/>`).join("")}</radialGradient>`;

const nuvem = (x, y, e, o) => `<g transform="translate(${x} ${y}) scale(${e})" fill="#fffaf0" opacity="${o}"><path d="M-120 20Q-130 -6 -92 -10Q-84 -46 -40 -40Q-14 -74 30 -52Q70 -58 80 -22Q126 -22 122 20z"/></g>`;

/** Copa feita de tufos: sombra embaixo, luz do lado do sol. */
function arvore(x, y, e, [escura, media, clara]) {
  const tufos = [[0, -190, 74], [-62, -150, 62], [62, -150, 62], [-30, -120, 60], [36, -118, 60], [0, -240, 52]];
  return `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cx="14" cy="2" rx="96" ry="12" fill="#1f3320" opacity=".28"/><path d="M-10 0Q-6 -60 -8 -130H10Q8 -60 14 0z" fill="#6b4a33"/><path d="M2 -70L34 -116M0 -86L-30 -124" stroke="#6b4a33" stroke-width="7" stroke-linecap="round"/>${
    tufos.map(([a, b, r]) => `<circle cx="${a}" cy="${b + 8}" r="${r}" fill="${escura}"/>`).join("")}${
    tufos.map(([a, b, r]) => `<circle cx="${a - r * 0.12}" cy="${b - r * 0.08}" r="${r * 0.84}" fill="${media}"/>`).join("")}${
    tufos.map(([a, b, r]) => `<circle cx="${a - r * 0.3}" cy="${b - r * 0.32}" r="${r * 0.42}" fill="${clara}" opacity=".42"/>`).join("")}</g>`;
}
const arbusto = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-70 0Q-78 -34 -42 -38Q-30 -62 0 -54Q34 -64 44 -36Q78 -32 70 0z" fill="#4c7a3f"/><path d="M-56 -8Q-58 -30 -34 -32Q-22 -50 0 -44Q20 -50 30 -34" fill="none" stroke="#86ad5c" stroke-width="7" stroke-linecap="round" opacity=".7"/>${vezes(7, (i) => `<circle cx="${-52 + i * 17}" cy="${-14 - (i % 3) * 11}" r="4.500" fill="${["#fff", "#f5be4c", "#f2a08c"][i % 3]}"/>`)}</g>`;

/** Gente de hoje, vista de costas, a caminho da porta. (x, y) é o chão entre os pés; de pé, 200 de altura. */
function pessoa(x, y, e, { pele, cabelo, longo, coque, roupa, sombra, saia, calca = "#2c3650", biblia, mao = 0, vira = 1 }) {
  const braco = (lado, aberto) => `<path d="M${lado * 25} -146Q${lado * (34 + aberto * 0.4)} -118 ${lado * (31 + aberto)} -86" stroke="${lado * vira > 0 ? sombra : roupa}" stroke-width="15" stroke-linecap="round" fill="none"/><circle cx="${lado * (31 + aberto)}" cy="-80" r="7" fill="${pele}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cx="16" cy="1" rx="46" ry="7" fill="#24331f" opacity=".3"/>${
    saia ? `<path d="M-13 -50L-12 -4M13 -50L12 -8" stroke="${pele}" stroke-width="11"/><path d="M-20 -6h15v8h-16zM5 -10h15l1 8H5z" fill="#3a2a26"/><path d="M-22 -104H22Q34 -60 37 -36Q0 -26 -37 -36Q-34 -60 -22 -104z" fill="${saia}"/><path d="M6 -104H22Q34 -60 37 -36Q26 -32 14 -31z" fill="#000" opacity=".14"/>`
      : `<path d="M-23 -100H23L20 -6H4L0 -72L-5 -2H-21z" fill="${calca}"/><path d="M6 -100H23L20 -6H8z" fill="#000" opacity=".16"/><path d="M-23 -5h19v8h-20zM3 -9h18l1 8H3z" fill="#2b211e"/>`}${
    braco(-1, mao < 0 ? 12 : 0)}${braco(1, mao > 0 ? 12 : 0)}<path d="M-28 -150Q-20 -160 0 -160Q20 -160 28 -150Q29 -124 24 -96Q0 -89 -24 -96Q-29 -124 -28 -150z" fill="${roupa}"/><path d="M8 -159Q22 -158 28 -150Q29 -124 24 -96Q16 -93 8 -92Q14 -126 8 -159z" fill="${sombra}"/><path d="M-7 -170H7V-157Q0 -153 -7 -157z" fill="${pele}"/><circle cx="0" cy="-180" r="17" fill="${pele}"/><path d="${longo ? "M-19 -178Q-20 -201 0 -201Q20 -201 19 -178Q22 -158 17 -140Q0 -133 -17 -140Q-22 -158 -19 -178z" : "M-18 -176Q-20 -200 0 -200Q20 -200 18 -176Q12 -166 0 -166Q-12 -166 -18 -176z"}" fill="${cabelo}"/>${
    coque ? `<circle cx="0" cy="-201" r="10" fill="${cabelo}"/>` : ""}<path d="M-13 -190Q-8 -197 1 -197" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".28"/>${
    biblia ? `<g transform="translate(${biblia * 34} -92) rotate(${biblia * 8})"><rect x="-11" y="-16" width="22" height="31" rx="2.500" fill="#23180f"/><path d="M${biblia > 0 ? -11 : 11} -13V12" stroke="#f5be4c" stroke-width="2.500"/></g>` : ""}</g>`;
}

const janela = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-34 0V-104Q-34 -140 0 -140Q34 -140 34 -104V0z" fill="#d6c9ac"/><path d="M-26 -6V-104Q-26 -131 0 -131Q26 -131 26 -104V-6z" fill="url(#vidro)"/><path d="M-26 -46L26 -92V-104Q26 -120 14 -127L-26 -92z" fill="#fff" opacity=".22"/><path d="M-9 -8V-130M9 -8V-130" stroke="#e9dfc6" stroke-width="3.500"/><path d="M-40 0H40V9H-40z" fill="#c5b592"/></g>`;

const frente = 820, chao = 660; // o meio da porta e a linha do chão
const templo = `
<path d="M${frente + 190} 312L1310 372V${chao}H${frente + 190}z" fill="#d9cba9"/><path d="M${frente} 176V240L${frente + 214} 352L${frente + 226} 334L1334 396L1130 250z" fill="#7b3f33"/><path d="M${frente} 176L1130 250L1140 262L${frente + 14} 190z" fill="#a2594a" opacity=".8"/>
${[1072, 1156, 1236].map((x, i) => `<g transform="translate(${x} ${620 - i * 3}) scale(${0.72 - i * 0.05})">${janela(0, 0)}</g>`).join("")}
<path d="M${frente - 200} ${chao}V318L${frente} 182L${frente + 200} 318V${chao}z" fill="url(#cal)"/>
<path d="M${frente - 226} 336L${frente} 178L${frente + 226} 336L${frente + 212} 350L${frente} 204L${frente - 212} 350z" fill="#8f4c3e"/><path d="M${frente - 226} 336L${frente} 178V204L${frente - 212} 350z" fill="#b1695a"/>
<path d="M${frente - 200} ${chao}V352L${frente - 186} 342V${chao}zM${frente + 186} ${chao}V342L${frente + 200} 352V${chao}z" fill="#cdbd98"/>
<circle cx="${frente}" cy="300" r="35" fill="#d6c9ac"/><circle cx="${frente}" cy="300" r="27" fill="url(#vidro)"/><circle cx="${frente}" cy="300" r="12" fill="none" stroke="#e9dfc6" stroke-width="3"/>
${janela(frente - 138, 610)}${janela(frente + 138, 610)}
<path d="M${frente - 88} ${chao}V470Q${frente - 88} 382 ${frente} 382Q${frente + 88} 382 ${frente + 88} 470V${chao}z" fill="#cbb98f"/>
<path d="M${frente - 74} ${chao}V470Q${frente - 74} 396 ${frente} 396Q${frente + 74} 396 ${frente + 74} 470V${chao}z" fill="url(#dentro)"/>
<g opacity=".9">${[0, 1, 2, 3].map((i) => `<path d="M${frente - 60 + i * 5} ${640 - i * 26}h${44 - i * 5}v10h-${44 - i * 5}zM${frente + 16} ${640 - i * 26}h${44 - i * 5}v10h-${44 - i * 5}z" fill="#8a5a2c" opacity="${0.75 - i * 0.12}"/>`).join("")}<path d="M${frente - 14} 548h28l5 30h-38z" fill="#7a4a20" opacity=".8"/><path d="M${frente - 17} 546Q${frente - 8} 538 ${frente} 545Q${frente + 8} 538 ${frente + 17} 546z" fill="#fff8e2"/></g>
<path d="M${frente - 74} ${chao}V470Q${frente - 74} 430 ${frente - 60} 418L${frente - 116} 440V${chao + 12}z" fill="#7a4526"/><path d="M${frente + 74} ${chao}V470Q${frente + 74} 430 ${frente + 60} 418L${frente + 116} 440V${chao + 12}z" fill="#653720"/>
${[-1, 1].map((s) => `<path d="M${frente + s * 84} 462L${frente + s * 108} 466V534L${frente + s * 84} 528zM${frente + s * 84} 552L${frente + s * 108} 558V640L${frente + s * 84} 630z" fill="none" stroke="#a5673c" stroke-width="3.500"/>`).join("")}
<path d="M${frente - 128} ${chao}h256v14h-256z" fill="#e4d8bb"/><path d="M${frente - 150} ${chao + 14}h300v16h-300z" fill="#d2c39f"/><path d="M${frente - 172} ${chao + 30}h344v16h-344z" fill="#bfae88"/>`;

const claras = { pele: "#d9a27c" }, morenas = { pele: "#a86f49" }, negras = { pele: "#6f4530" };
const gente = [
  pessoa(818, 688, 0.58, { ...negras, cabelo: "#1d1512", roupa: "#e9e2d0", sombra: "#c9bfa6", biblia: -1 }),
  pessoa(872, 690, 0.58, { ...morenas, cabelo: "#2f1d14", longo: true, roupa: "#b34b3a", sombra: "#8d372a", saia: "#2f3d63" }),
  pessoa(706, 752, 0.8, { ...claras, cabelo: "#c9c4bb", roupa: "#53617f", sombra: "#3e4a66", calca: "#4a4038", mao: 1 }),
  pessoa(770, 756, 0.76, { ...claras, cabelo: "#dcd7cf", coque: true, roupa: "#d9a441", sombra: "#b7852c", saia: "#6b4a63", biblia: 1, mao: -1 }),
  pessoa(912, 860, 1.12, { ...negras, cabelo: "#17110f", roupa: "#1f3157", sombra: "#16233f", biblia: -1, mao: 1 }),
  pessoa(985, 866, 0.66, { ...negras, cabelo: "#1b1310", roupa: "#f0b83f", sombra: "#cb932a", calca: "#3f5a7d", mao: 1 }),
  pessoa(1060, 862, 1.06, { ...negras, cabelo: "#1c1310", longo: true, roupa: "#2f7a6b", sombra: "#235d52", saia: "#e8d9b8", mao: -1 }),
  pessoa(478, 900, 1.16, { ...morenas, cabelo: "#2a1a12", longo: true, roupa: "#c9604a", sombra: "#a24635", saia: "#26355b", mao: 1, biblia: -1 }),
  pessoa(558, 908, 0.7, { ...morenas, cabelo: "#2f1d14", longo: true, roupa: "#f4ead2", sombra: "#d6c8a6", saia: "#d98a9a", mao: 1 }),
  pessoa(637, 904, 1.2, { ...morenas, cabelo: "#241610", roupa: "#dfe6ee", sombra: "#b9c5d3", calca: "#39435a", mao: -1 }),
].join("");

const verdes = ["#2f5a34", "#4b7f41", "#a4c064"], fundo = ["#5c8455", "#7ba168", "#c0d389"];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}"><defs>${
  linear("ceu", [[0, "#6fb0d8"], [0.45, "#b9dbe6"], [0.75, "#fdeac0"], [1, "#fbd796"]])}${radial("sol", [[0, "#fffdf0"], [0.16, "#fff4cc", 0.95], [0.5, "#ffe39a", 0.4], [1, "#ffe39a", 0]])}${
  linear("cal", [[0, "#fffaf0"], [1, "#efe2c4"]], 1, 0.5)}${linear("vidro", [[0, "#f9cf72"], [1, "#e79a45"]])}${radial("dentro", [[0, "#fff6d8"], [0.55, "#fbd07a"], [1, "#d98f3c"]])}${
  linear("relva", [[0, "#a7c568"], [0.35, "#7fab50"], [1, "#46773b"]])}${linear("caminho", [[0, "#fbe6b4"], [0.4, "#ecd3a0"], [1, "#d3b27c"]])}${radial("luz", [[0, "#ffe9a8", 0.85], [1, "#ffe9a8", 0]])}${linear("borda", [[0, "#17301c", 0], [1, "#17301c", 0.35]])}</defs>
<rect width="${L}" height="${A}" fill="url(#ceu)"/><circle cx="300" cy="330" r="470" fill="url(#sol)"/>${nuvem(1210, 150, 1.35, 0.8)}${nuvem(640, 96, 0.9, 0.7)}${nuvem(1450, 270, 0.8, 0.55)}${nuvem(120, 170, 0.8, 0.6)}
<path d="M0 520Q180 420 380 486T760 470T1180 452T1600 500V720H0z" fill="#a9c6b4"/><path d="M0 570Q240 490 500 556T980 540T1600 560V740H0z" fill="#8bb184"/>
${arvore(420, 640, 0.75, fundo)}${arvore(520, 648, 0.6, fundo)}${arvore(1420, 650, 0.9, fundo)}
<path d="M0 640Q400 604 820 640T1600 630V${A}H0z" fill="url(#relva)"/>${templo}
<path d="M${frente - 100} ${chao + 46}H${frente + 100}Q${frente + 130} 830 1190 ${A}H410Q${frente - 130} 830 ${frente - 100} ${chao + 46}z" fill="url(#caminho)"/><ellipse cx="${frente}" cy="${chao + 40}" rx="230" ry="80" fill="url(#luz)"/>
<g stroke="#b8965f" stroke-width="3" opacity=".4" fill="none">${[742, 800, 872, 950].map((y, i) => `<path d="M${frente - 116 - i * i * 24 - i * 14} ${y}Q${frente} ${y + 10} ${frente + 116 + i * i * 22 + i * 14} ${y}"/>`).join("")}</g>
${vezes(110, () => { const y = acaso(690, 985), x = acaso(0, L), t = 8 + (y - 690) / 24; return Math.abs(x - frente) < 130 + (y - 690) * 1.15 ? "" : `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q-2 -${(t * 0.7).toFixed(0)} -5 -${t.toFixed(0)}m5 ${t.toFixed(0)}q2 -${t.toFixed(0)} 6 -${(t * 1.1).toFixed(0)}" stroke="${acaso(0, 1) > 0.5 ? "#c3da7f" : "#3d6b35"}" stroke-width="2.500" fill="none" opacity=".7"/>`; })}
${arbusto(575, 690, 0.8)}${arbusto(1066, 690, 0.8)}${arbusto(1180, 690, 0.65)}${arvore(150, 800, 1.75, verdes)}${arvore(1470, 790, 1.6, verdes)}
${gente}${arbusto(70, 975, 1.7)}${arbusto(1500, 985, 1.8)}<rect y="760" width="${L}" height="240" fill="url(#borda)"/></svg>`;
writeFileSync(process.argv[2], svg.replaceAll(".500", ".5"));
