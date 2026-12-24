import { CEU_DIA, CEU_NOITE, CEU_TARDE, ajoelhado, areia, arvore, camelo, casa, cavalo, ceu, degrade, estrelas, fogo, harpa, luzSol, morro, muralha, nuvem, pedras, pessoa, quadro, raios, repetir, sentado, sol, templo, tenda } from "./traco.mjs";
import { luz, relva, vaso } from "./jo-a-proverbios.mjs";
import { trono } from "./samuel.mjs";
import { calice, crianca } from "./mateus.mjs";
import { mesa } from "./corintios.mjs";

const JUDITE = { tunica: "#f7e8cf", manto: "#a3271f", pano: "#e8c36a", barba: "" };
const VIUVA = { tunica: "#8a7a68", manto: "#4a4038", pano: "#2f2a28", barba: "" };
const SERVA = { tunica: "#dfe6d0", manto: "#4f6a3a", pano: "#cfdcc0", barba: "" };
const UZIAS = { tunica: "#e9dcc0", manto: "#35588a", cabelo: "#cfc8bc", barba: "#cfc8bc" };
const ANCIAO = { tunica: "#e6d3a8", manto: "#7a4a22", cabelo: "#8a8078", barba: "#8a8078" };
const HOMEM = { tunica: "#cfd9e9", manto: "#5a6a4a", cabelo: "#33231a", barba: "#33231a" };
const MULHER = { tunica: "#f3dfe2", manto: "#7a3f5a", pano: "#e6cfd8", barba: "" };
const AQUIOR = { tunica: "#f0dfb8", manto: "#2f7a7a", cabelo: "#3a2418", barba: "#3a2418" };
const HOLOFERNES = { tunica: "#6a2a5a", manto: "#c89a3a", pano: "#1f1712", barba: "#1f1712" };
const SACO = { tunica: "#8a7a62", manto: "#6a5c48", cabelo: "#33231a", barba: "#33231a" };
const SACO_BAIXO = { tunica: "#8a7a62", manto: "#6a5c48", pano: "#4a4036" };

/** Soldado assírio: capacete em ponta, couraça de escamas, lança e escudo redondo. */
export const soldado = (x, y, e, vira = 1, armas = true, outros = {}) => pessoa(x, y, e, { tunica: "#7a3a2c", cabelo: "#1f1712", barba: "#1f1712", vira, ...outros, extra: `<path d="M-11 -74Q0 -81 11 -74L13 -46H-13z" fill="#8f98a6" stroke="#5a6270"/><path d="M-12 -67H12M-12 -60H12M-13 -53H13" stroke="#5a6270" stroke-width="1.300"/><path d="M-8 -92Q-8 -100 0 -118Q8 -100 8 -92Q0 -96 -8 -92z" fill="#b8a05a" stroke="#7a6428"/>${armas ? '<path d="M24 0V-122" stroke="#5a3b20" stroke-width="2.600"/><path d="M24 -138L19 -120H29z" fill="#c3cad3"/><circle cx="-13" cy="-50" r="15" fill="#a3271f" stroke="#c89a3a" stroke-width="3"/><circle cx="-13" cy="-50" r="4" fill="#c89a3a"/>' : ""}` });
/** Correndo: o corpo inclinado, uma perna à frente e outra atrás. */
export const correndo = (x, y, e, giro = 15) => `<g transform="rotate(${giro} ${x} ${y})"><path d="M${x - 5 * e} ${y - 8 * e}L${x - 25 * e} ${y - 3 * e}L${x - 34 * e} ${y - 13 * e}M${x + 6 * e} ${y - 8 * e}L${x + 22 * e} ${y - 11 * e}L${x + 29 * e} ${y + 1 * e}" stroke="#b07a50" stroke-width="${6 * e}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${soldado(x, y - 5 * e, e, 1, false, { braco: "frente" })}</g>`;
export const estandarte = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0V-150" stroke="#5a3b20" stroke-width="4"/><path d="M2 -148H50L40 -130L50 -112H2z" fill="#a3271f"/><circle cx="20" cy="-130" r="9" fill="#e8b83e"/><circle cy="-154" r="6" fill="#e8b83e"/></g>`;
export const tropa = (x, y, cols, filas, e, vira = 1) => repetir(filas, (f) => repetir(cols, (c) => soldado(x + c * 26 * e + (f % 2) * 12 * e, y + f * 15 * e, e, vira, (c + f) % 2 === 0)));
const acampamento = (y, e = 1) => [[80, 0.8], [190, 0.9], [310, 0.75], [430, 0.9], [560, 0.8], [690, 0.9], [810, 0.75], [900, 0.85]].map(([x, t], i) => tenda(x, y + (i % 2) * 14, t * e, ...(i % 3 ? ["#7b5536", "#a57a4d"] : ["#6a3a3a", "#9a5a4a"]))).join("");
const chao = (cor = "url(#areia)", y = 400) => `<path d="M0 ${y}Q480 ${y - 24} 960 ${y}V540H0z" fill="${cor}"/>`;
/** Betúlia no alto do monte. */
const betulia = (x, y, e, m = "#b98a58", noite = false) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-260 170Q-150 20 -90 0H90Q150 20 260 170z" fill="${noite ? "#2a2c46" : "#a08c60"}"/><path d="M-60 170Q-90 110 -10 90T20 10" stroke="${noite ? "#4a4a68" : "#e0cc9c"}" stroke-width="12" fill="none"/>${muralha(-100, 6, 200, 50, m)}${casa(-50, -30, 0.42, noite ? "#6a5a5a" : "#e3c594")}${casa(4, -34, 0.5, noite ? "#7a6860" : "#dcb684")}${casa(56, -30, 0.42, noite ? "#6a5a5a" : "#e3c594")}<path d="M-12 6V-20Q0 -34 12 -20V6z" fill="${noite ? "#ffc860" : "#3a2418"}"/></g>`;
const porta = (y, cor = "#c79a66") => `${muralha(0, y, 330, 210, cor)}${muralha(630, y, 330, 210, cor)}${muralha(300, y, 90, 280, "#b08050")}${muralha(570, y, 90, 280, "#b08050")}<path d="M390 ${y - 260}H570V${y - 170}Q480 ${y - 250} 390 ${y - 170}z" fill="${cor}"/>`;
const tocha = (x, y, e) => `<path d="M${x} ${y}V${y - 70 * e}" stroke="#5a3b20" stroke-width="${7 * e}" stroke-linecap="round"/><circle cx="${x}" cy="${y - 90 * e}" r="${70 * e}" fill="url(#luz)"/>${fogo(x, y - 66 * e, 0.42 * e)}`;
const ramo = (x, y, e, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${e})"><path d="M0 0V-46" stroke="#5a4a2a" stroke-width="3"/>${repetir(5, (i) => `<ellipse cx="-8" cy="${-10 - i * 8}" rx="9" ry="3.500" transform="rotate(35 -8 ${-10 - i * 8})" fill="#6a8a4a"/><ellipse cx="8" cy="${-10 - i * 8}" rx="9" ry="3.500" transform="rotate(-35 8 ${-10 - i * 8})" fill="#7f9c5a"/>`)}</g>`;
const bolsa = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-10 -26Q-24 -4 -16 6Q0 13 16 6Q24 -4 10 -26z" fill="#9a6a3a"/><path d="M-10 -26Q0 -46 10 -26" stroke="#5a3b20" stroke-width="4" fill="none"/></g>`;
/** O interior da tenda do general. */
const dentroDaTenda = (escuro = false) => `<rect width="960" height="540" fill="${escuro ? "#4a2438" : "#8a3a4a"}"/><path d="${repetir(9, (i) => `M480 -30L${i * 120} 440h60z`)}" fill="#000" opacity=".12"/><path d="M0 0H960V34Q900 74 840 34Q780 74 720 34Q660 74 600 34Q540 74 480 34Q420 74 360 34Q300 74 240 34Q180 74 120 34Q60 74 0 34z" fill="#d9a83e"/><rect y="430" width="960" height="110" fill="#6a3a2a"/><path d="M130 470H830L900 540H60z" fill="#a3271f"/><path d="M150 480H810L858 530H102z" fill="none" stroke="#e8b83e" stroke-width="4"/>`;

export const cenas = {
  "JDT-judite": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva(),
    `${ceu()}${sol(760, 100, 290)}${nuvem(160, 80, 1.1)}${betulia(330, 220, 1.25)}${chao("url(#relva)", 400)}${arvore(880, 440, 1.7)}${pessoa(560, 520, 3.9, { ...JUDITE })}${pessoa(700, 516, 3.1, { ...SERVA, vira: -1 })}${bolsa(748, 400, 1.6)}`),

  "JDT-exercito": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(820, 200, 260)}${morro(330, 50, "#7a5a6a", 5)}${chao("url(#areia)", 372)}${tropa(330, 400, 13, 3, 1.15)}${estandarte(420, 420, 1.1)}${estandarte(640, 420, 1.1)}${camelo(850, 440, 1.1, "#a87a47")}${cavalo(190, 510, 1.9, "#4a2f1c", "#1a0f08")}${sentado(182, 430, 1.75, { ...HOLOFERNES })}${soldado(400, 520, 2.5)}${soldado(530, 520, 2.5)}${soldado(660, 520, 2.5)}${soldado(790, 520, 2.5)}`),

  "JDT-povo-ora": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + degrade("chao", [[0, "#d8b888"], [1, "#a07a4a"]]),
    `${ceu()}${sol(480, 180, 300)}${muralha(0, 380, 960, 70, "#c9a070")}${templo(480, 380, 1.05)}${chao("url(#chao)", 378)}${pessoa(480, 440, 1.9, { tunica: "#f4ecd8", manto: "#6a5c48", cabelo: "#cfc8bc", barba: "#cfc8bc", braco: "alto" })}${ajoelhado(150, 512, 2.7, { ...SACO_BAIXO, barba: "#33231a" })}${ajoelhado(310, 520, 2.6, { ...SACO_BAIXO, pano: "#b8a890" })}${ajoelhado(660, 520, 2.6, { ...SACO_BAIXO, pano: "#b8a890", vira: -1 })}${ajoelhado(810, 512, 2.7, { ...SACO_BAIXO, barba: "#8a8078", pano: "#8a8078", vira: -1 })}${ajoelhado(420, 526, 1.8, SACO_BAIXO)}${ajoelhado(545, 526, 1.8, { ...SACO_BAIXO, vira: -1 })}`),

  "JDT-aquior": () => quadro(luz(),
    `${dentroDaTenda()}<circle cx="520" cy="300" r="330" fill="url(#luz)" opacity=".5"/>${trono(210, 500, 1.7)}${sentado(200, 500, 2.8, { ...HOLOFERNES })}${pessoa(510, 520, 3.2, { ...AQUIOR, vira: -1, braco: "frente" })}${pessoa(680, 510, 2.8, { ...ANCIAO, manto: "#5a3a6a", vira: -1 })}${pessoa(780, 514, 2.8, { ...HOMEM, manto: "#8a5a22", vira: -1 })}${soldado(890, 516, 2.7, -1)}${soldado(70, 516, 2.6)}`),

  "JDT-amarrado": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva(),
    `${ceu()}${sol(160, 90, 260)}${betulia(660, 200, 1.35)}${acampamento(390, 0.42)}${chao("url(#relva)", 404)}${ajoelhado(400, 516, 3.2, { tunica: AQUIOR.tunica, manto: AQUIOR.manto, pano: "#3a2418", barba: "#3a2418", maos: "nenhuma", extra: '<path d="M-17 -40Q0 -34 14 -42M-17 -32Q0 -26 15 -34M-16 -24Q0 -18 15 -26" stroke="#d8b878" stroke-width="4" fill="none"/>' })}${pessoa(560, 516, 3, { ...HOMEM, vira: -1, braco: "frente" })}${pessoa(680, 512, 2.9, { ...ANCIAO, vira: -1 })}${pessoa(790, 512, 2.9, { ...HOMEM, tunica: "#e6d3a8", manto: "#8a4a2c", vira: -1 })}${arvore(110, 440, 1.7)}`),

  "JDT-sede": () => quadro(degrade("ceu", [[0, "#e0a860"], [1, "#fbe8b8"]]) + luzSol() + degrade("chao", [[0, "#d8b070"], [1, "#a87a40"]]),
    `${ceu()}${sol(500, 80, 340)}${casa(120, 400, 2, "#d8b27a", true)}${casa(840, 400, 2, "#dcb684", true)}${chao("url(#chao)", 396)}<path d="M380 470V400H580V470z" fill="#a8906a"/><ellipse cx="480" cy="400" rx="100" ry="24" fill="#c4ab80"/><ellipse cx="480" cy="400" rx="76" ry="16" fill="#2a1f16"/>${repetir(4, (i) => `<path d="M${384 + i * 50} 424v44" stroke="#7a6444" stroke-width="3"/>`)}${pessoa(330, 512, 2.9, { ...MULHER, braco: "frente" })}${vaso(424, 402, 0.9)}${crianca(250, 518, 1.9, "#d8a878")}${sentado(660, 516, 2.5, { tunica: "#d8c39a", manto: "#6a5a4a", pano: "#d8d2c8", barba: "#d8d2c8", vira: -1 })}${pessoa(780, 512, 2.8, { ...HOMEM, vira: -1 })}<g transform="translate(150 516) rotate(-78)">${vaso(0, 0, 1.5)}</g>${vaso(560, 524, 1.1, "#8a5030")}`),

  "JDT-conselho": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + degrade("chao", [[0, "#d8b888"], [1, "#a07a4a"]]),
    `${ceu()}${sol(800, 180, 250)}${morro(320, 60, "#7a6a7a", 5)}${casa(860, 380, 1, "#c9a070")}${casa(740, 370, 0.8, "#b98a60")}<path d="M0 400H960V540H0z" fill="url(#chao)"/><path d="M0 400V372H960V400z" fill="#e0c090"/><path d="${repetir(9, (i) => `M${50 + i * 108} 372v28`)}" stroke="#a07a4a" stroke-width="3"/>${tenda(170, 470, 1.9, "#4a4038", "#6a5c4c")}${pessoa(380, 516, 3.4, { ...VIUVA, braco: "frente" })}${pessoa(570, 512, 3.1, { ...UZIAS, vira: -1 })}${pessoa(690, 512, 3, { ...ANCIAO, vira: -1 })}${pessoa(810, 512, 2.9, { ...HOMEM, cabelo: "#8a8078", barba: "#8a8078", vira: -1 })}`),

  "JDT-oracao": () => quadro(degrade("ceu", [[0, "#1c2450"], [0.6, "#7a4a74"], [1, "#e89a6a"]]) + luz() + degrade("chao", [[0, "#b08a68"], [1, "#6a4a38"]]),
    `${ceu()}${estrelas(50, 200)}${raios(560, 60, 14, "#ffe8b0", 0.12, 620)}${morro(330, 60, "#3f3558", 5)}<path d="M0 396H960V540H0z" fill="url(#chao)"/><path d="M0 396V366H960V396z" fill="#a8825e"/>${tenda(790, 470, 1.9, "#3a322c", "#5a4c40")}<circle cx="450" cy="380" r="260" fill="url(#luz)" opacity=".6"/>${ajoelhado(420, 516, 4.1, { ...VIUVA, maos: "alto" })}<path d="M600 516q12 -16 30 -16t30 16z" fill="#8a8480"/>`),

  "JDT-saida": () => quadro(degrade("ceu", CEU_TARDE) + luz() + degrade("chao", [[0, "#c9a878"], [1, "#8a6a40"]]),
    `${ceu()}${morro(330, 60, "#6a5a86", 5)}${chao("url(#chao)", 400)}${porta(420, "#b98a5c")}<path d="M400 420H560L720 540H240z" fill="#dcc090"/>${pessoa(420, 520, 3.4, { ...JUDITE })}${pessoa(550, 520, 3.1, { ...SERVA })}${bolsa(600, 396, 1.7)}${pessoa(160, 512, 2.9, { ...UZIAS, braco: "alto" })}${pessoa(270, 508, 2.7, { ...ANCIAO })}${pessoa(760, 510, 2.8, { ...HOMEM, vira: -1 })}${tocha(860, 510, 1.5)}`),

  "JDT-tenda": () => quadro(luz(),
    `${dentroDaTenda()}<circle cx="430" cy="300" r="340" fill="url(#luz)" opacity=".55"/><path d="M600 130H930V160H600z" fill="#7a2a6a"/><path d="M612 160V470M918 160V470" stroke="#d9a83e" stroke-width="12"/><path d="M600 160Q655 220 625 330M930 160Q875 220 905 330" stroke="#7a2a6a" stroke-width="22" fill="none" opacity=".85"/>${sentado(770, 508, 3, { ...HOLOFERNES, vira: -1 })}${pessoa(400, 520, 3.4, { ...JUDITE, braco: "frente" })}${pessoa(260, 516, 3, { ...SERVA })}${bolsa(212, 404, 1.6)}${mesa(490, 450, 120, 64)}${calice(520, 448, 1)}${calice(570, 448, 1)}${soldado(100, 516, 2.7)}`),

  "JDT-noite": () => quadro(degrade("ceu", CEU_NOITE) + luz() + degrade("chao", [[0, "#3a4058"], [1, "#1c2030"]]),
    `${ceu()}${estrelas(100, 280)}<circle cx="170" cy="100" r="44" fill="#f6f0d8"/><circle cx="170" cy="100" r="170" fill="url(#luz)" opacity=".5"/>${betulia(690, 190, 1.4, "#6a5a68", true)}<circle cx="690" cy="180" r="120" fill="url(#luz)" opacity=".5"/>${chao("url(#chao)", 410)}<g opacity=".75">${tenda(70, 440, 0.8, "#3a2a34", "#5a4048")}${tenda(180, 430, 0.7, "#3a2a34", "#5a4048")}</g><path d="M60 540Q330 470 520 440T640 400H664Q600 460 520 486T330 540z" fill="#5a607c"/>${pessoa(390, 520, 3.3, { ...JUDITE, manto: "#6a2430" })}${pessoa(270, 522, 3, { ...SERVA })}${bolsa(320, 406, 1.6)}`),

  "JDT-porta": () => quadro(degrade("ceu", CEU_NOITE) + luz() + degrade("chao", [[0, "#7a5a48"], [1, "#3a2a24"]]),
    `${ceu()}${estrelas(80, 160)}${chao("url(#chao)", 400)}${porta(420, "#7a5a50")}<path d="M390 420V250Q480 170 570 250V420z" fill="#ffc860" opacity=".35"/><circle cx="480" cy="380" r="330" fill="url(#luz)" opacity=".75"/>${pessoa(480, 520, 3.4, { ...JUDITE, braco: "alto" })}${pessoa(590, 520, 3, { ...SERVA, vira: -1 })}${pessoa(330, 514, 3, { ...UZIAS, braco: "alto" })}${pessoa(220, 516, 2.8, { ...MULHER, braco: "alto" })}${crianca(140, 520, 2, "#d8a878", { braco: "alto" })}${pessoa(720, 514, 2.8, { ...HOMEM, vira: -1, braco: "alto" })}${pessoa(820, 516, 2.8, { ...AQUIOR, vira: -1 })}${tocha(60, 516, 1.5)}${tocha(910, 516, 1.5)}`),

  "JDT-fuga": () => quadro(degrade("ceu", [[0, "#6a9ad0"], [1, "#fbdca0"]]) + luzSol() + areia(),
    `${ceu()}${sol(180, 210, 280)}${betulia(230, 190, 1.1)}${chao("url(#areia)", 380)}${tenda(610, 420, 1, "#7b5536", "#a57a4d")}<g transform="translate(760 430) rotate(14)">${tenda(0, 0, 1, "#6a3a3a", "#9a5a4a")}</g>${correndo(450, 446, 1.4, 12)}${correndo(560, 456, 1.5, 16)}${correndo(880, 452, 1.5, 14)}${correndo(420, 520, 2.3, 16)}${correndo(610, 516, 2.4, 13)}${correndo(800, 520, 2.3, 17)}<path d="M250 520L340 504M690 530L750 518" stroke="#5a3b20" stroke-width="7" stroke-linecap="round"/><path d="M344 503l20 -5l-14 14zM754 517l20 -5l-14 14z" fill="#c3cad3"/><g transform="translate(210 490) rotate(8)"><ellipse rx="34" ry="13" fill="#a3271f" stroke="#c89a3a" stroke-width="5"/></g><g transform="translate(520 530) rotate(-6)"><ellipse rx="30" ry="11" fill="#a3271f" stroke="#c89a3a" stroke-width="5"/></g><path d="M110 500q-24 -22 6 -36M180 520q-34 -16 -10 -40" stroke="#fff0d0" stroke-width="7" opacity=".5" fill="none"/>`),

  "JDT-danca": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva(),
    `${ceu()}${sol(480, 90, 330)}${betulia(480, 190, 1.2)}${chao("url(#relva)", 396)}${pessoa(480, 520, 3.4, { ...JUDITE, braco: "alto" })}${ramo(552, 176, 1.5, 12)}${pessoa(340, 516, 3, { ...MULHER, braco: "alto" })}${ramo(402, 212, 1.3, 14)}${pessoa(620, 516, 3, { ...SERVA, vira: -1, braco: "alto" })}${ramo(558, 214, 1.3, -14)}${pessoa(210, 512, 2.8, { tunica: "#e9d3b0", manto: "#35588a", pano: "#cfdde6", barba: "", braco: "alto" })}${ramo(268, 230, 1.2, 14)}${pessoa(750, 512, 2.8, { tunica: "#f0e0b8", manto: "#b5702f", pano: "#f0d8a8", barba: "", vira: -1, braco: "alto" })}${ramo(692, 230, 1.2, -14)}${crianca(110, 518, 2, "#e0a860", { braco: "alto" })}${crianca(850, 518, 2, "#d8a0a8", { vira: -1, braco: "alto" })}`),

  "JDT-cantico": () => quadro(degrade("ceu", [[0, "#6aa4e0"], [1, "#fff0c8"]]) + luzSol() + degrade("chao", [[0, "#e6d0a0"], [1, "#b09060"]]),
    `${ceu()}${sol(480, 150, 380)}${raios(480, 170, 22, "#ffffff", 0.25, 620)}${muralha(0, 390, 960, 80, "#d8b888")}${templo(480, 390, 1.15)}${chao("url(#chao)", 388)}${pessoa(330, 520, 3.3, { ...JUDITE, braco: "alto" })}${pessoa(200, 516, 2.9, { ...SERVA })}${harpa(96, 516, 2)}${pessoa(600, 516, 3, { ...UZIAS, vira: -1, braco: "alto" })}${pessoa(720, 516, 2.9, { ...AQUIOR, vira: -1 })}${pessoa(830, 516, 2.8, { ...MULHER, vira: -1, braco: "alto" })}${crianca(910, 520, 1.9, "#e0a860", { vira: -1 })}<path d="M420 516H520V480H420z" fill="#a8763a"/><path d="M412 480H528L516 464H424z" fill="#7a2a6a"/>${calice(450, 464, 1)}${calice(494, 464, 1)}`),
};
