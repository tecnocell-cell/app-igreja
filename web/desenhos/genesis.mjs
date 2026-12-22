import { L, A, acaso, arvore, brilho, camelo, capim, degrade, estrelas, morro, nuvem, ovelha, palmeira, pedras, pessoa, pico, quadro, repetir, semear, tenda } from "./traco.mjs";

const ceu = (id = "ceu") => `<rect width="${L}" height="${A}" fill="url(#${id})"/>`;
const sol = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sol)"/>`;
const raios = (x, y, quantos, cor, o, r = 900) => `<g fill="${cor}" opacity="${o}">${repetir(quantos, (i) => { const a = (Math.PI * 2 * i) / quantos, b = a + Math.PI / quantos * 0.7; return `<path d="M${x} ${y}L${(x + Math.cos(a) * r).toFixed(0)} ${(y + Math.sin(a) * r).toFixed(0)}L${(x + Math.cos(b) * r).toFixed(0)} ${(y + Math.sin(b) * r).toFixed(0)}z"/>`; })}</g>`;
const ondas = (y0, y1, cor, quantas, o = 0.5) => `<path d="${repetir(quantas, () => { const y = acaso(y0, y1), t = 14 + (y - y0) / (y1 - y0) * 60, x = acaso(0, L); return `M${x.toFixed(0)} ${y.toFixed(0)}q${(t / 2).toFixed(0)} ${(-t / 9).toFixed(1)} ${t.toFixed(0)} 0`; })}" stroke="${cor}" stroke-width="2" fill="none" opacity="${o}" stroke-linecap="round"/>`;

export const cenas = {
  // 1:1-3: trevas sobre o abismo, as águas e a luz
  "GEN-luz": () => quadro(
    degrade("ceu", [[0, "#070b1d"], [0.45, "#1b2450"], [0.62, "#7c5a6c"]]) + degrade("agua", [[0, "#d9a55c"], [0.12, "#4a5a86"], [0.5, "#15224a"], [1, "#060b1c"]]) + brilho("sol", [[0, "#fffdf0"], [0.12, "#fff0bd"], [0.35, "#f7c268", 0.7], [1, "#f0a040", 0]]) + '<filter id="macio" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="16 5"/></filter>',
    `${ceu()}${estrelas(0, 1)}${sol(480, 318, 460)}<g>${raios(480, 318, 26, "#ffe9b0", 0.16)}</g>
    <g opacity=".75">${repetir(16, () => nuvem(acaso(0, 960).toFixed(0), acaso(20, 190).toFixed(0), acaso(1, 2.5).toFixed(2), acaso() > 0.5 ? "#10183a" : "#26305e", 0.6))}</g>
    <rect y="320" width="960" height="220" fill="url(#agua)"/><g filter="url(#macio)"><path d="M420 322h120l90 218H330z" fill="#ffd98a" opacity=".32"/><path d="M455 322h50l40 218H415z" fill="#fff6d8" opacity=".42"/></g>
    ${ondas(326, 536, "#ffe3a6", 120, 0.4)}${ondas(340, 536, "#0a1230", 90, 0.5)}<ellipse cx="480" cy="320" rx="330" ry="3.500" fill="#fffbe6"/>`),

  // 2:8-15: o jardim, o rio e a árvore; o fruto não tem nome no texto
  "GEN-jardim": () => quadro(
    degrade("ceu", [[0, "#6fb7dc"], [0.6, "#f6e7b8"]]) + degrade("rio", [[0, "#cfeaf0"], [1, "#2f83a8"]]) + brilho("sol", [[0, "#fffbe0"], [0.2, "#fff0b0", 0.9], [1, "#ffe9a0", 0]]) + degrade("relva", [[0, "#8dbf5a"], [1, "#2f6b35"]]),
    `${ceu()}${sol(700, 120, 300)}${raios(700, 120, 22, "#fff7d0", 0.14)}${nuvem(180, 90, 1.1)}${nuvem(420, 60, 0.7)}${morro(270, 70, "#8fb7a0", 6)}${morro(300, 50, "#6da36b", 7)}
    ${repetir(15, (i) => arvore(20 + i * 68, 322 + (i % 3) * 7, 0.55, i % 2 ? ["#2c6b45", "#3c8453", "#66a865"] : ["#3f7a35", "#579444", "#86b95a"]))}
    <rect y="320" width="960" height="220" fill="url(#relva)"/>
    ${capim(260, 350, 536, "#2a6231", 18)}${capim(120, 360, 536, "#a9cf6a", 14)}
    ${repetir(70, () => { const x = acaso(0, 960), y = acaso(400, 534); return x > 560 && x < 890 ? "" : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3.600" fill="${["#f4f0ff", "#f3b9c6", "#f6d55c", "#d86a5a"][Math.floor(acaso(0, 4))]}"/>`; })}
    <path d="M610 322Q560 346 640 372Q760 408 640 452Q540 490 600 540H880Q800 480 860 440Q930 390 760 356Q680 338 660 322z" fill="url(#rio)"/><path d="M650 346q40 12 80 24M700 410q30 16 0 34M640 490q50 -10 110 6M720 520q40 -8 80 2" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>
    ${arvore(110, 430, 1.15)}${arvore(900, 420, 1.05, ["#3f7a35", "#579444", "#86b95a"])}${arvore(370, 480, 2.25, ["#27613a", "#378049", "#6bb05c"], "#e2a53a")}
    ${ovelha(170, 505, 1.3)}${ovelha(235, 520, 1.1, -1)}<g fill="none" stroke="#33506a" stroke-width="2.500" stroke-linecap="round"><path d="M250 150q10 -10 18 0q8 -10 18 0M310 120q8 -8 14 0q6 -8 14 0M210 190q7 -7 12 0q6 -7 12 0"/></g>`),

  // 8:4, 8:18-19 e 9:13: a arca nas montanhas, os animais saem, o arco nas nuvens
  "GEN-arca": () => quadro(
    degrade("ceu", [[0, "#5d83a8"], [0.55, "#cfe0e2"], [0.75, "#f7e6bd"]]) + degrade("madeira", [[0, "#a8713f"], [1, "#5f3a1e"]]) + brilho("sol", [[0, "#fffbe0"], [0.2, "#fff0b0", 0.8], [1, "#ffe9a0", 0]]) + degrade("relva", [[0, "#9bb06a"], [1, "#4e6b38"]]),
    `${ceu()}${sol(110, 120, 260)}<g fill="none" stroke-width="13" opacity=".62">${["#d6453c", "#ec8a3a", "#f4d451", "#5fae5b", "#3f86c4", "#4a56a6", "#7f4b9c"].map((c, i) => `<circle cx="560" cy="430" r="${392 - i * 13}" stroke="${c}"/>`).join("")}</g>
    ${nuvem(860, 90, 1.8, "#dfe7ec")}${nuvem(690, 50, 1.2, "#eef2f4")}${nuvem(250, 210, 1.1, "#ffffff", 0.7)}
    ${pico(140, 390, 420, 190, "#8d9aa6", "#6d7a88")}${pico(860, 390, 460, 220, "#93a0aa", "#717e8b")}${pico(500, 400, 520, 130, "#a3aba6", "#838d8a")}
    ${morro(385, 26, "url(#relva)", 6)}
    <g transform="translate(560 392)"><ellipse cy="8" rx="250" ry="16" fill="#000" opacity=".25"/><path d="M-232 -92H232L212 0Q0 16 -212 0z" fill="url(#madeira)"/><path d="M-228 -74H228M-224 -55H224M-220 -36H220M-216 -18H216" stroke="#3e2512" stroke-width="2.500" opacity=".6"/><path d="${repetir(22, (i) => `M${-215 + i * 20} ${-92 + (i % 4) * 18}v18`)}" stroke="#3e2512" stroke-width="2" opacity=".5"/><path d="M-196 -92V-138H196V-92z" fill="#8d5b31"/><path d="M-216 -136L-180 -172H180L216 -136z" fill="#6b4324"/><path d="M-206 -146H206M-196 -156H196" stroke="#3e2512" stroke-width="2" opacity=".5"/><path d="${repetir(12, (i) => `M${-176 + i * 31} -124h15v12h-15z`)}" fill="#2a180c"/><path d="M-52 -76H8V6H-52z" fill="#1f1209"/><path d="M-52 4H8L-40 66H-124z" fill="#9a6a3b"/><path d="M-62 16H-4M-74 30H-14M-88 44H-26M-104 58H-36" stroke="#5f3a1e" stroke-width="3"/></g>
    ${capim(240, 420, 536, "#48652f", 14)}${camelo(300, 500, 0.92, "#b98a54", "", -1)}${camelo(190, 470, 0.72, "#a97b48", "", -1)}${ovelha(400, 520, 1.4, -1)}${ovelha(452, 498, 1.2, -1)}
    ${pessoa(640, 490, 1.02, { tunica: "#e3d6b8", manto: "#6d7f96", barba: "#e8e4da", braco: "alto", vira: -1 })}${pessoa(690, 494, 0.95, { tunica: "#c98f6b", manto: "#8a4b3c", barba: "" })}${pessoa(735, 488, 0.98, { tunica: "#d8c39a", manto: "#5f7a4d" })}${pessoa(775, 492, 0.92, { tunica: "#b9a3c4", barba: "" })}${pessoa(816, 486, 0.98, { tunica: "#c7a071", manto: "#6b4a2a" })}${pessoa(854, 492, 0.92, { tunica: "#e0cda6", manto: "#a8556a", barba: "" })}${pessoa(893, 487, 0.97, { tunica: "#a7b7c4", manto: "#3f5a73" })}${pessoa(930, 493, 0.91, { tunica: "#dcb06f", barba: "" })}
    <g fill="#f8f5ec"><path d="M330 190q-22 -20 -40 -8q18 2 26 14q-12 4 -22 14q22 2 40 -6q12 4 22 -4l9 -4l-9 -3q-9 -8 -26 -3z"/><path d="M420 132q-16 -14 -29 -6q13 2 19 10q-9 3 -16 10q16 1 29 -4q9 3 16 -3l7 -3l-7 -2q-7 -6 -19 -2z"/></g>`),

  // 11:3-4: tijolos queimados, a cidade e a torre
  "GEN-babel": () => {
    const andares = [[250, 78], [212, 70], [176, 64], [142, 58], [110, 50], [78, 40]];
    let y = 452;
    const torre = andares.map(([m, h], k) => {
      const base = y; y -= h;
      return `<path d="M${-m} ${base}L${-m + 13} ${y}H${m - 13}L${m} ${base}z" fill="url(#barro)"/><path d="M${m * 0.35} ${base}L${m * 0.35} ${y}H${m - 13}L${m} ${base}z" fill="#3d1f12" opacity=".28"/>
      <path d="${repetir(Math.floor(h / 11), (i) => `M${-m + 4 + i} ${base - 11 * (i + 1)}H${m - 4 - i}`)}" stroke="#6b3b22" stroke-width="1" opacity=".5"/>
      <path d="${repetir(Math.floor(m / 21), (i) => { const x = -m + 26 + i * 42; return `M${x} ${base}v${-h * 0.42}q8 -13 16 0v${h * 0.42}z`; })}" fill="#3a1d10"/>
`;
    }).join("");
    return quadro(
      degrade("ceu", [[0, "#48506f"], [0.45, "#c98b6a"], [0.8, "#f6d596"]]) + degrade("barro", [[0, "#b06a3e"], [0.6, "#c98650"], [1, "#a05c36"]], false) + brilho("sol", [[0, "#fff6d0"], [0.2, "#ffe09a", 0.8], [1, "#ffcf80", 0]]) + degrade("chao", [[0, "#c79a62"], [1, "#7d5632"]]),
      `${ceu()}${sol(180, 330, 330)}${morro(400, 20, "#b98a63", 6)}
      <g transform="translate(560 0)">${torre}<path d="M-64 ${y}v-20h20v20M-24 ${y}v-30h18v30M20 ${y}v-14h22v14" fill="#b06a3e"/><path d="M-6 ${y - 28}V${y - 74}M-34 ${y - 66}H40M40 ${y - 66}V${y - 34}M-34 ${y - 66}L-6 ${y - 40}" stroke="#4a2f1a" stroke-width="4" fill="none"/><path d="M32 ${y - 34}h16v10h-16z" fill="#c98650"/></g>
      ${nuvem(380, 96, 1.6, "#e9c3a4", 0.7)}${nuvem(730, 74, 1.9, "#d8ab93", 0.7)}${nuvem(610, 40, 1.3, "#efd2b4", 0.75)}
      <rect y="448" width="960" height="92" fill="url(#chao)"/>
      ${repetir(9, (i) => { const x = [10, 72, 130, 196, 262, 800, 850, 905, 940][i], h = 34 + (i * 17) % 34; return `<path d="M${x - 30} 456v${-h}h58v${h}z" fill="${i % 2 ? "#c08a57" : "#ad7747"}"/><path d="M${x + 8} 456v${-h}h20v${h}z" fill="#000" opacity=".16"/><path d="M${x - 14} 456v-20h12v20z" fill="#3a1d10"/>`; })}
      <g transform="translate(150 508)"><path d="M-40 0V-30Q-38 -58 0 -60Q38 -58 40 -30V0z" fill="#8a5231"/><path d="M-18 0V-20Q0 -38 18 -20V0z" fill="#2a1208"/><path d="M-12 0Q-10 -18 0 -22Q10 -16 12 0z" fill="#f29a3a"/><path d="M-5 0Q-4 -10 0 -13Q5 -8 5 0z" fill="#ffe08a"/><path d="M0 -60q-14 -26 4 -46q18 -20 2 -44" stroke="#5b4a44" stroke-width="13" opacity=".35" fill="none" stroke-linecap="round"/></g>
      <g fill="#b5653a" stroke="#6b3b22">${repetir(18, (i) => `<rect x="${212 + (i % 6) * 21 + (Math.floor(i / 6) % 2) * 8}" y="${500 - Math.floor(i / 6) * 11}" width="20" height="10"/>`)}</g>
      ${pessoa(390, 520, 0.92, { tunica: "#d8c39a", manto: "#8a4b3c", braco: "frente", extra: '<path d="M27 -78h20v10h-20z" fill="#b5653a" stroke="#6b3b22"/>' })}${pessoa(462, 512, 0.86, { tunica: "#c7a071", cabelo: "#33231a", braco: "alto", extra: '<path d="M8 -112h26v10h-26z" fill="#b5653a" stroke="#6b3b22"/>' })}${pessoa(700, 516, 0.9, { tunica: "#a9b08a", manto: "#5b6a4a", braco: "alto", vira: -1 })}${pessoa(752, 522, 0.95, { tunica: "#e0cda6", manto: "#4f6a86", vira: -1 })}`);
  },

  // 15:5: "Olha agora aos céus, e conta as estrelas"
  "GEN-estrelas": () => quadro(
    degrade("ceu", [[0, "#050a22"], [0.55, "#1f2f66"], [0.82, "#6d5a86"]]) + brilho("fogo", [[0, "#ffd98a", 0.9], [1, "#f08a30", 0]]) + brilho("via", [[0, "#cfd6ff", 0.32], [1, "#cfd6ff", 0]]),
    `${ceu()}<g transform="rotate(-24 480 160)"><ellipse cx="480" cy="150" rx="640" ry="82" fill="url(#via)"/>${repetir(260, () => `<circle cx="${acaso(-60, 1020).toFixed(0)}" cy="${(150 + (acaso(-1, 1) + acaso(-1, 1)) * 44).toFixed(0)}" r="${acaso(0.4, 1.3).toFixed(1)}" fill="#fff" opacity="${acaso(0.3, 0.9).toFixed(1)}"/>`)}</g>${estrelas(420, 390)}
    <g fill="#fffbe6">${[[150, 80], [330, 140], [600, 60], [760, 170], [870, 70], [480, 220]].map(([x, y]) => `<path d="M${x} ${y - 11}q1.500 9.500 11 11q-9.500 1.500 -11 11q-1.500 -9.500 -11 -11q9.500 -1.500 11 -11z"/>`).join("")}</g>
    ${morro(400, 60, "#2b2c55", 6)}${morro(430, 40, "#1f1f40", 7)}${morro(462, 24, "#2a2032", 5)}
    <circle cx="705" cy="470" r="170" fill="url(#fogo)" opacity=".55"/>${tenda(770, 478, 1.35, "#5b3d2b", "#8a5c37")}${tenda(905, 452, 0.7, "#3f2c26", "#5b4030")}
    <g transform="translate(610 500)"><path d="M-20 2L20 -5M-20 -5L20 2" stroke="#3b2414" stroke-width="7" stroke-linecap="round"/><path d="M-13 -4Q-15 -24 -3 -40Q-1 -26 6 -31Q15 -16 11 -4z" fill="#f28a2e"/><path d="M-6 -4Q-6 -16 0 -23Q7 -14 5 -4z" fill="#ffe08a"/></g>
    ${pedras(26, 486, 536, "#3d3140")}${pessoa(330, 512, 1.75, { tunica: "#cdbb95", manto: "#7c4a3a", pano: "#eadfc6", costas: true, cajado: true })}
    <path d="M314 372Q310 340 330 336" stroke="#dfe4ff" stroke-width="2" fill="none" opacity=".5"/>`),

  // 28:11-13: a pedra por cabeceira, a escada, os anjos subindo e descendo
  "GEN-escada": () => quadro(
    degrade("ceu", [[0, "#2a3a78"], [0.5, "#25285a"], [1, "#12122e"]]) + brilho("gloria", [[0, "#fffdf0"], [0.18, "#fff2c0", 0.95], [0.5, "#f3c46a", 0.4], [1, "#f3c46a", 0]]) + degrade("degrau", [[0, "#fffbe6"], [0.6, "#f0cd86"], [1, "#9a7a5c"]]),
    `${ceu()}${estrelas(170, 400)}<circle cx="560" cy="20" r="390" fill="url(#gloria)"/>${raios(560, 10, 30, "#fff3c4", 0.12, 1200)}
    ${nuvem(400, 74, 1.9, "#f6e6c0", 0.75)}${nuvem(730, 70, 2, "#f1dcb0", 0.75)}
    ${morro(430, 50, "#1d1d44", 6)}
    ${repetir(24, (i) => { const t = i / 24, y = 462 - Math.pow(t, 0.86) * 430, m = 128 - t * 92, h = 27 - t * 15, x = 500 + t * 60; return `<path d="M${(x - m).toFixed(1)} ${y.toFixed(1)}h${(m * 2).toFixed(1)}v${h.toFixed(1)}h${(-m * 2).toFixed(1)}z" fill="url(#degrau)" opacity="${(0.72 + t * 0.28).toFixed(2)}"/><path d="M${(x - m).toFixed(1)} ${y.toFixed(1)}h${(m * 2).toFixed(1)}" stroke="#fffdf0" stroke-width="2"/>`; })}
    ${[[468, 396, 0.86, 1], [560, 330, 0.72, -1], [505, 262, 0.58, 1], [580, 200, 0.47, -1], [540, 140, 0.36, 1]].map(([x, y, e, v]) => `<ellipse cx="${x}" cy="${y - 50 * e}" rx="${44 * e}" ry="${70 * e}" fill="url(#gloria)" opacity=".75"/>${pessoa(x, y, e, { tunica: "#fffaf0", manto: "#f4e3b4", cabelo: "#8a6238", pele: "#e0b48a", barba: "", vira: v, braco: "frente" })}`).join("")}
    ${morro(480, 18, "#33283a", 5)}${pedras(40, 486, 538, "#51445a")}
    <g transform="translate(190 512)"><ellipse cx="60" cy="4" rx="135" ry="10" fill="#000" opacity=".35"/><path d="M-66 2Q-70 -26 -42 -30Q-12 -32 -8 -8L-6 2z" fill="#8d8494"/><path d="M-24 -31Q-9 -26 -8 -8L-6 2H-26Q-14 -14 -24 -31z" fill="#5d5568"/><path d="M-6 0Q6 -40 46 -36Q96 -34 128 -20Q168 -14 184 0z" fill="#8a4b3c"/><path d="M8 -20Q60 -30 180 -2L184 0H-6z" fill="#5f2f28"/><path d="M36 -36Q56 -20 52 0M84 -32Q100 -16 98 0M124 -21Q134 -10 134 0" stroke="#3b1c18" stroke-width="2" fill="none" opacity=".7"/><ellipse cx="-19" cy="-37" rx="13" ry="11" fill="#b07a50"/><path d="M-32 -39Q-32 -52 -17 -51Q0 -50 0 -34Q-4 -26 -10 -27Q-6 -42 -20 -44Q-28 -44 -32 -39z" fill="#eadfc6"/><path d="M-28 -34Q-22 -24 -9 -27Q-13 -33 -16 -32Q-23 -31 -28 -34z" fill="#4a3222"/><path d="M-25 -39q3 2 5 0" stroke="#2a1a10" stroke-width="1.500" fill="none"/></g>
    `),

  // 37:24-28: a cova vazia, a caravana de camelos, a prata
  "GEN-vendido": () => quadro(
    degrade("ceu", [[0, "#7fb4cf"], [0.6, "#f7deb0"]]) + brilho("sol", [[0, "#fffbe0"], [0.2, "#fff0b0", 0.9], [1, "#ffe9a0", 0]]) + degrade("areia", [[0, "#e6bd7c"], [1, "#b07b44"]]),
    `${ceu()}${sol(790, 110, 260)}${nuvem(220, 80, 1, "#fff", 0.6)}${morro(300, 70, "#c9a27e", 5)}${morro(330, 40, "#d2a974", 6)}${morro(372, 22, "url(#areia)", 5)}
    ${camelo(880, 396, 0.78, "#a87a47", "#4f6a86", -1)}${camelo(760, 404, 0.86, "#b98a54", "#8c3b2a", -1)}${camelo(628, 414, 0.95, "#a87a47", "#5f7a4d", -1)}
    ${pedras(34, 420, 536, "#a27a4e")}${capim(60, 430, 536, "#8d8a4a", 13)}
    <g transform="translate(170 470)"><ellipse rx="96" ry="30" fill="#8f6c46"/><ellipse cy="-6" rx="82" ry="22" fill="#1d120b"/>${repetir(15, (i) => { const a = (i / 15) * Math.PI * 2; return `<ellipse cx="${(Math.cos(a) * 88).toFixed(0)}" cy="${(Math.sin(a) * 25 - 3).toFixed(0)}" rx="19" ry="11" fill="${i % 2 ? "#b8956a" : "#a07c52"}" stroke="#6d5030"/>`; })}<path d="M40 -20Q70 -60 118 -28" stroke="#d9c08a" stroke-width="4" fill="none"/></g>
    ${pessoa(300, 470, 1.12, { tunica: "#a9b08a", manto: "#5b6a4a" })}${pessoa(350, 492, 1.2, { tunica: "#c98f6b", manto: "#7a3a2c", braco: "abraco" })}${pessoa(406, 500, 1.1, { tunica: "#ead9b2", cabelo: "#33231a", barba: "" , extra: '<path d="M-10 -48L10 -44M-10 -44L10 -48" stroke="#8a6a3a" stroke-width="2.500"/>' })}${pessoa(462, 504, 1.22, { tunica: "#d8c39a", manto: "#4f6a86", braco: "frente" })}
    ${pessoa(545, 502, 1.22, { tunica: "#7f4f6d", manto: "#c78a3a", pano: "#f3ead4", braco: "frente", vira: -1, extra: '<path d="M27 -70q9 -6 14 3q3 11 -7 11q-11 -1 -7 -14z" fill="#8a5a2c"/><circle cx="33" cy="-74" r="2.400" fill="#e9edf0"/><circle cx="38" cy="-73" r="2.400" fill="#cfd6da"/>' })}${pessoa(608, 490, 1.12, { tunica: "#3f6f73", manto: "#8c3b2a", pano: "#e8c98a", vira: -1 })}
    ${pessoa(70, 450, 0.98, { tunica: "#d2b48a", manto: "#8a6a3a" })}${pessoa(112, 436, 0.92, { tunica: "#b98a6a" })}`),

  // 41:47-49: o trigo guardado nas cidades
  "GEN-celeiros": () => quadro(
    degrade("ceu", [[0, "#58a5cf"], [0.6, "#f8e6b6"]]) + degrade("nilo", [[0, "#7fc3d0"], [1, "#2f7f9c"]]) + degrade("cal", [[0, "#f4e2bb"], [0.6, "#dcb985"], [1, "#a97f4f"]], false) + degrade("trigo", [[0, "#f0cc62"], [1, "#b98427"]]) + brilho("sol", [[0, "#fffbe0"], [0.2, "#fff0b0", 0.9], [1, "#ffe9a0", 0]]),
    `${ceu()}${sol(150, 100, 260)}${morro(292, 26, "#dcb985", 6)}<rect y="290" width="960" height="60" fill="url(#nilo)"/>${ondas(294, 346, "#fff", 40, 0.6)}
    <g transform="translate(250 326)"><path d="M-64 -8Q0 20 70 -14L58 8Q0 24 -52 8z" fill="#7a4f2a"/><path d="M0 4V-74" stroke="#4a301b" stroke-width="4"/><path d="M4 -72Q48 -48 42 -10H4z" fill="#f7efdc"/></g>
    ${palmeira(60, 356, 0.95)}${palmeira(118, 352, 0.75, -1)}${palmeira(430, 350, 0.7)}<rect y="346" width="960" height="194" fill="#d9b277"/>
    ${[[560, 440, 1], [700, 440, 1.12], [852, 446, 1.2]].map(([x, y, e]) => `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cy="2" rx="72" ry="9" fill="#000" opacity=".2"/><path d="M-60 0V-86Q-54 -150 0 -154Q54 -150 60 -86V0z" fill="url(#cal)"/><path d="M-60 -84Q0 -70 60 -84" stroke="#a97f4f" stroke-width="3" fill="none"/><path d="M-15 -112h30v24h-30z" fill="#4a2f1a"/><path d="M-13 0V-34h26V0z" fill="#6a4528"/><path d="M-12 -22h24M-12 -11h24" stroke="#3b2414" stroke-width="2"/></g>`).join("")}
    <path d="M604 452L672 336M620 456L688 340M610 442l16 4M621 424l16 4M632 406l16 4M643 388l16 4M654 370l16 4M664 352l16 4" stroke="#6a4528" stroke-width="4"/>${pessoa(645, 392, 0.62, { tunica: "#f4ecd8", cabelo: "#1d1410", barba: "", braco: "alto", costas: false, extra: '<ellipse cx="10" cy="-106" rx="16" ry="9" fill="#d9b06a" stroke="#8a6230"/>' })}
    <path d="M0 540V402Q120 384 250 408T420 440L440 540z" fill="url(#trigo)"/><path d="${repetir(330, () => { const x = acaso(0, 425), y = acaso(420, 545); return `M${x.toFixed(0)} ${y.toFixed(0)}q${acaso(-3, 3).toFixed(1)} -16 ${acaso(-5, 7).toFixed(1)} -32`; })}" stroke="#9a6a1c" stroke-width="1.600" fill="none"/>${repetir(330, () => `<ellipse cx="${acaso(0, 425).toFixed(0)}" cy="${acaso(394, 520).toFixed(0)}" rx="2.300" ry="6" fill="${acaso() > 0.5 ? "#f7dc86" : "#e2ae3c"}"/>`)}
    ${[[770, 508], [806, 516], [788, 490], [842, 510]].map(([x, y]) => `<path d="M${x - 19} ${y}q-6 -26 11 -36l-3 -8h22l-3 8q17 10 11 36z" fill="#c99a58" stroke="#8a6230"/>`).join("")}
    ${pessoa(690, 520, 1, { tunica: "#f4ecd8", cabelo: "#1d1410", barba: "", braco: "alto", extra: '<ellipse cx="12" cy="-107" rx="18" ry="10" fill="#d9b06a" stroke="#8a6230"/>' })}${pessoa(610, 526, 0.98, { tunica: "#efe2c4", cabelo: "#1d1410", barba: "", braco: "alto", vira: 1, extra: '<ellipse cx="12" cy="-107" rx="18" ry="10" fill="#d9b06a" stroke="#8a6230"/>' })}
    ${pessoa(505, 528, 1.45, { tunica: "#fffaf0", manto: "#f1ead8", cabelo: "#17100c", barba: "", braco: "frente", extra: '<path d="M-8 -78Q0 -68 8 -78Q0 -73 -8 -78z" fill="#e0a92e" stroke="#e0a92e" stroke-width="3.500"/><path d="M-11.600 -47Q0 -42 12 -47L12.600 -42Q0 -37 -12.200 -42z" fill="#e0a92e"/>' })}`),

  // 45:14-15: José abraça Benjamim diante dos irmãos
  "GEN-abraco": () => quadro(
    degrade("parede", [[0, "#e9c98f"], [1, "#c99a5c"]]) + degrade("piso", [[0, "#b98a54"], [1, "#6d4526"]]) + degrade("coluna", [[0, "#a8552f"], [0.4, "#e0935a"], [1, "#83401f"]], false) + brilho("luz", [[0, "#fff8d8", 0.95], [0.5, "#ffe7a8", 0.4], [1, "#ffe7a8", 0]]),
    `<rect width="960" height="540" fill="url(#parede)"/><path d="M370 0H590V390H370z" fill="#9fd0e0"/><path d="M370 300Q440 286 590 300V390H370z" fill="#5f9f8a"/>${palmeira(430, 330, 0.8)}${palmeira(550, 326, 0.65, -1)}<path d="M360 0H376V392H360zM584 0H600V392H584z" fill="#a9783f"/>
    <path d="M0 40H352M608 40H960M0 64H352M608 64H960" stroke="#2f6f8c" stroke-width="9"/><path d="M0 52H352M608 52H960" stroke="#a3392a" stroke-width="7"/>
    ${[70, 250, 710, 890].map((x) => `<g transform="translate(${x} 0)"><path d="M-27 90H27L32 396H-32z" fill="url(#coluna)"/><path d="M-27 96Q-52 60 -48 26H48Q52 60 27 96z" fill="#3f8a6d"/><path d="M-14 94Q-24 60 -20 28M0 94V28M14 94Q24 60 20 28" stroke="#e8c46a" stroke-width="3.500" fill="none"/><path d="M-28 110H28M-28.500 122H28.500" stroke="#e8c46a" stroke-width="5"/><path d="M-40 390H40V404H-40z" fill="#7a4a28"/></g>`).join("")}
    <rect y="392" width="960" height="148" fill="url(#piso)"/><path d="M480 392L480 540M330 392L230 540M630 392L730 540M180 392L-20 540M780 392L980 540M0 428H960M0 476H960" stroke="#4d2f18" stroke-width="2" opacity=".45"/>
    <path d="M370 392H590L700 540H260z" fill="#fff1c2" opacity=".35"/><circle cx="480" cy="360" r="280" fill="url(#luz)" opacity=".7"/>
    ${[[110, 454, "#a9b08a", "#5b6a4a"], [170, 470, "#c98f6b", "#7a3a2c"], [228, 456, "#d8c39a", "#4f6a86"], [286, 476, "#b9a3c4", "#5f4a75"], [340, 458, "#d2b48a", "#8a6a3a"]].map(([x, y, t, m], i) => pessoa(x, y, 1.3, { tunica: t, manto: m, braco: i % 2 ? "baixo" : undefined })).join("")}
    ${[[620, 458, "#ddc79c", "#8a4b3c"], [676, 476, "#a7b7c4", "#3f5a73"], [734, 456, "#c7a071", "#6b4a2a"], [792, 472, "#b7c09a", "#56703f"], [850, 456, "#e0cda6", "#94603a"]].map(([x, y, t, m], i) => pessoa(x, y, 1.3, { tunica: t, manto: m, vira: -1, braco: i % 2 ? undefined : "baixo" })).join("")}
    ${pessoa(516, 512, 1.62, { tunica: "#c98a4a", manto: "#7f9a5a", cabelo: "#3a2618", barba: "", vira: -1 })}${pessoa(462, 514, 1.8, { tunica: "#fffaf0", manto: "#f1ead8", cabelo: "#17100c", barba: "", extra: '<path d="M-8 -78Q0 -68 8 -78" fill="none" stroke="#e0a92e" stroke-width="4"/><path d="M-11.600 -47Q0 -42 12 -47L12.600 -42Q0 -37 -12.200 -42z" fill="#e0a92e"/>', braco: "abraco" })}
    <path d="M508 384Q490 392 470 386" stroke="#7f9a5a" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="462" cy="384" r="5.500" fill="#b07a50"/>`),
};
for (const [nome, f] of Object.entries(cenas)) { const g = f; cenas[nome] = () => (semear([...nome].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483646 + 1), g()); }
