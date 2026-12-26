import { A, L, acaso, brilho, capim, casa, ceu, degrade, luzSol, morro, nuvem, quadro, raios, repetir, sol } from "./traco.mjs";

const folha = (x, y, giro, e, cor) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${e})"><path d="M0 0Q-15 -20 0 -48Q15 -20 0 0z" fill="${cor}"/><path d="M0 -2V-42" stroke="#e4f0b8" stroke-width="1.6" opacity=".7"/></g>`;

// Isaías 11:1: o tronco cortado e o ramo que brota dele.
export const cenas = {
  "GENEALOGIA-tronco": () => quadro(
    degrade("ceu", [[0, "#5b7fa6"], [0.55, "#f3c98a"], [1, "#fff1cf"]]) + luzSol() + degrade("chao", [[0, "#8f9a55"], [1, "#4d5a2f"]]) + degrade("casca", [[0, "#4b2f1c"], [0.45, "#8a5d38"], [1, "#3d2616"]], false) + brilho("luz", [[0, "#fff8d0", 0.95], [1, "#ffe9a0", 0]]),
    `${ceu()}${sol(480, 250, 330)}${raios(480, 250, 26, "#fff6cf", 0.28, 700)}${nuvem(150, 90, 1.2)}${nuvem(800, 120, 1.4)}
    ${morro(335, 60, "#a9a878", 6)}${casa(120, 352, 0.45)}${casa(172, 356, 0.38, "#d8b680")}${casa(218, 350, 0.42)}${morro(385, 30, "#8b9560", 5)}
    <path d="M0 418Q480 385 960 418V${A}H0z" fill="url(#chao)"/>${capim(130, 425, 535, "#6f7f3c")}
    <ellipse cx="490" cy="484" rx="250" ry="24" fill="#1d2410" opacity=".35"/>
    <path d="M365 330Q372 405 340 440Q300 468 236 482Q312 484 358 470Q372 484 352 512Q410 498 430 474Q470 500 500 478Q540 508 610 508Q572 484 588 468Q650 486 726 480Q652 462 624 434Q592 402 598 330z" fill="url(#casca)"/>
    <path d="M392 352Q398 410 378 452M432 356Q436 420 428 470M486 358Q484 420 492 474M540 354Q540 414 562 462M574 346Q576 400 602 440" stroke="#2f1c10" stroke-opacity=".55" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="481.500" cy="330" rx="116.500" ry="31" fill="#d9ae74"/><ellipse cx="481.500" cy="330" rx="116.500" ry="31" fill="none" stroke="#5c3a21" stroke-width="7"/>
    ${repetir(6, (i) => `<ellipse cx="${476 + i * 1.5}" cy="330" rx="${98 - i * 17}" ry="${25 - i * 4.4}" fill="none" stroke="#a8763f" stroke-width="2.4"/>`)}
    <circle cx="560" cy="190" r="190" fill="url(#luz)"/>
    <path d="M588 372Q622 340 604 286Q586 232 602 168Q608 136 596 104" stroke="#56752c" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M588 372Q622 340 604 286Q586 232 602 168" stroke="#8fb04a" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${[[604, 300, 72, 1.3], [596, 262, -68, 1.35], [596, 226, 62, 1.45], [599, 192, -60, 1.4], [603, 158, 52, 1.3], [603, 134, -48, 1.2], [597, 108, 8, 1.35]].map(([x, y, g, e], i) => folha(x, y, g, e, i % 2 ? "#6f9a3a" : "#87b548")).join("")}
    ${repetir(14, () => `<circle cx="${acaso(470, 720).toFixed(0)}" cy="${acaso(60, 330).toFixed(0)}" r="${acaso(1.5, 3.5).toFixed(1)}" fill="#fff9da" opacity=".85"/>`)}<path d="M0 ${A}H${L}" stroke="none"/>`),
};
