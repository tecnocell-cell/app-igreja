import { CEU_DIA, CEU_NOITE, CEU_TARDE, ajoelhado, arca, areia, brilho, casa, ceu, colunas, degrade, estrelas, fogo, luzSol, morro, muralha, palmeira, parede, pedras, pessoa, quadro, raios, repetir, rolo, sacerdote, sala, sentado, sol, templo } from "./traco.mjs";
import { agua, luz, relva } from "./jo-a-proverbios.mjs";
import { lampada, trono } from "./samuel.mjs";
import { barco, crianca } from "./mateus.mjs";
import { mesa, temploGrego } from "./corintios.mjs";
import { soldado, tropa } from "./judite.mjs";
import { cofre } from "./baruque.mjs";
import { carro } from "./sofonias-a-malaquias.mjs";
import { cavaleiro } from "./apocalipse.mjs";
import { elefante, espadaNaMao, palma } from "./macabeus-1.mjs";

const JUDAS = { tunica: "#e6d3a8", manto: "#8a3a2c", cabelo: "#33231a", barba: "#33231a" };
const JEREMIAS = { tunica: "#efe6d2", manto: "#6a5a7a", cabelo: "#d8d2c8", barba: "#d8d2c8" };
const ELEAZAR = { tunica: "#f4ecda", manto: "#5a6a7a", cabelo: "#eeeae2", barba: "#eeeae2" };
const HOMEM = { tunica: "#cfd9e9", manto: "#5a6a4a", cabelo: "#33231a", barba: "#33231a" };
const OUTRO = { tunica: "#f0dfb8", manto: "#7a5a3a", cabelo: "#2a1c14", barba: "#2a1c14" };
const AMIGO = { tunica: "#e9dcc0", manto: "#35588a", cabelo: "#5a4a3a", barba: "#5a4a3a" };
const MULHER = { tunica: "#e9d3b0", manto: "#3f6ea6", pano: "#cfdde6", barba: "" };
const VIUVA = { tunica: "#8a8278", manto: "#4a443e", pano: "#5a5048", barba: "" };
const MOCA = { tunica: "#f3dfe2", manto: "#8a5a7a", pano: "#e6d8e4", barba: "" };
const REI = { tunica: "#f6e6c0", manto: "#6a2a6a", cabelo: "#5a3a20", barba: "" };
const MENELAU = { tunica: "#e9dcc0", manto: "#a86a2c", cabelo: "#2a1c14", barba: "#2a1c14" };
const NICANOR = { tunica: "#e8d8b8", manto: "#a83a3a", cabelo: "#5a3a20", barba: "" };
const OURO = { tunica: "#f2d27a", manto: "#e8b83e", cabelo: "#8a5a2a", barba: "" };
const BRANCO = { tunica: "#ffffff", manto: "#f6ecd2", cabelo: "#8a5a2a", barba: "" };

const chao = (cor = "url(#areia)", y = 400) => `<path d="M0 ${y}Q480 ${y - 24} 960 ${y}V540H0z" fill="${cor}"/>`;
const coroaRei = '<path d="M-11 -92L-13 -106L-6 -98L0 -109L6 -98L13 -106L11 -92Q0 -97 -11 -92z" fill="#e8b83e" stroke="#8a5f12"/>';
const moedas = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})">${[[-18, 0], [0, 2], [18, 0], [-9, -7], [9, -7], [0, -14]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="11" ry="5" fill="#e8b83e" stroke="#8a5f12" stroke-width="1.500"/>`).join("")}</g>`;
const saquinho = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-6 -26Q-24 -8 -17 0H17Q24 -8 6 -26z" fill="#b98a4e"/><path d="M-9 -28Q0 -36 9 -28L6 -22H-6z" fill="#9a6d38"/></g>`;
const ramo = (x, y, e, vira = 1) => `<g transform="translate(${x} ${y}) scale(${e * vira} ${e}) rotate(14)"><path d="M0 6Q4 -26 0 -56" stroke="#6a4a2a" stroke-width="4" fill="none"/>${repetir(5, (i) => `<ellipse cx="-9" cy="${-10 - i * 10}" rx="10" ry="4.500" transform="rotate(28 -9 ${-10 - i * 10})" fill="#4f8a3e"/><ellipse cx="9" cy="${-14 - i * 10}" rx="10" ry="4.500" transform="rotate(-28 9 ${-14 - i * 10})" fill="#6da052"/>`)}</g>`;

export const cenas = {
  "2MA-autor": () => quadro(parede() + luz() + degrade("ceu", CEU_NOITE),
    `${sala("#a8764c")}<path d="M690 90h150v150H690z" fill="url(#ceu)"/>${[[715, 120], [760, 160], [810, 115], [800, 200], [730, 205]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500" fill="#fff"/>`).join("")}<path d="M682 82h166v166H682zM690 90v150h150V90z" fill="#6a4528" fill-rule="evenodd"/><circle cx="560" cy="330" r="300" fill="url(#luz)" opacity=".85"/><path d="M60 200H270V212H60zM60 290H270V302H60z" fill="#6a4528"/>${[0, 1, 2, 3, 4].map((i) => rolo(86 + i * 40, 182, 1.5)).join("")}${rolo(100, 272, 1.5)}${rolo(160, 272, 1.5)}${sentado(400, 512, 3.4, { ...AMIGO, pano: "#d8c39a" })}${mesa(480, 400, 280, 98)}${rolo(560, 380, 2.4)}${rolo(690, 384, 1.6)}<path d="M536 372L560 330" stroke="#3a2a1a" stroke-width="5" stroke-linecap="round"/>${lampada(840, 514)}`),

  "2MA-cartas": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia() + agua(),
    `${ceu()}${sol(200, 90, 270)}<path d="M560 330H960V400H560z" fill="url(#agua)"/>${morro(340, 40, "#d8b888", 5)}${temploGrego(800, 340, 0.9)}${palmeira(110, 440, 1.6)}${palmeira(900, 460, 1.7, -1)}${chao("url(#areia)", 392)}${pessoa(360, 512, 3, { ...OUTRO, braco: "frente", cajado: false })}${rolo(430, 336, 2)}${pessoa(510, 512, 2.9, { ...AMIGO, vira: -1, braco: "frente" })}${pessoa(620, 510, 2.7, { ...MULHER, vira: -1 })}${crianca(690, 516, 1.8, "#d9a860", { vira: -1 })}${pessoa(770, 512, 2.7, { ...ELEAZAR, vira: -1 })}<path d="M180 512q-14 -40 20 -44h44q30 6 18 44z" fill="#a8703c"/><path d="M196 470q24 -18 44 0" stroke="#6a4528" stroke-width="5" fill="none"/>`),

  "2MA-arca": () => quadro(degrade("ceu", CEU_TARDE) + luz() + degrade("rocha", [[0, "#9a8068"], [1, "#54443a"]]) + areia(),
    `${ceu()}${morro(250, 80, "#a07a68", 5)}<path d="M260 540V260Q340 90 560 90Q800 80 960 230V540z" fill="url(#rocha)"/><path d="M420 512Q410 220 620 210Q830 220 820 512z" fill="#241a16"/><circle cx="620" cy="400" r="210" fill="url(#luz)" opacity=".75"/>${chao("url(#areia)", 500)}${arca(620, 490, 1.9)}${pessoa(300, 516, 3.2, { ...JEREMIAS, braco: "frente" })}${pessoa(180, 512, 2.7, { ...HOMEM })}${pessoa(90, 508, 2.6, { ...OUTRO })}${pedras(18, 510, 536, "#7a6858")}`),

  "2MA-suplica": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(480, 150, 320)}${muralha(0, 370, 960, 90, "#cfa67c")}${templo(480, 390, 1.3)}${chao("url(#areia)", 388)}${sacerdote(480, 470, 2.7, { braco: "alto" })}${ajoelhado(300, 480, 2.1, { ...ELEAZAR, manto: "#f4ecda", pano: "#fffdf5", maos: "alto" })}${ajoelhado(670, 480, 2.1, { ...ELEAZAR, manto: "#f4ecda", pano: "#fffdf5", maos: "alto", vira: -1 })}${ajoelhado(170, 526, 2.5, { ...VIUVA, maos: "alto" })}${crianca(265, 524, 1.8, "#c98a5a")}${ajoelhado(800, 526, 2.5, { ...VIUVA, maos: "alto", vira: -1 })}${crianca(705, 524, 1.8, "#d9a860", { vira: -1 })}${pessoa(60, 510, 2.5, { ...MOCA, braco: "alto" })}${pessoa(900, 510, 2.5, { ...MULHER, braco: "alto", vira: -1 })}`),

  "2MA-heliodoro": () => quadro(degrade("parede", [[0, "#8a6238"], [1, "#4a2f1c"]]) + luz(),
    `${sala("#a8743e")}${colunas([60, 900], 50, 450, 60, "#c9a060")}<circle cx="430" cy="230" r="360" fill="url(#luz)"/>${cavaleiro(400, 470, 2.6, "#f6efe0", "#d8c39a", OURO)}${pessoa(170, 480, 2.7, { ...BRANCO, braco: "frente" })}<g transform="translate(700 516) rotate(-6)"><path d="M-90 -6Q-60 -36 0 -34Q50 -34 74 -16L70 2H-90z" fill="#a83a3a"/><path d="M-94 -8L-128 -4V4L-90 4z" fill="#b07a50"/><circle cx="92" cy="-14" r="24" fill="#b07a50"/><path d="M74 -26Q92 -50 112 -28Q120 -8 108 4Q106 -18 74 -26z" fill="#5a3a20"/><path d="M40 -30Q60 -70 84 -72" stroke="#b07a50" stroke-width="13" stroke-linecap="round" fill="none"/></g>${cofre(800, 420, 1.2)}`),

  "2MA-cargo": () => quadro(degrade("parede", [[0, "#d8b48a"], [1, "#8a5a3a"]]) + luz(),
    `<rect width="960" height="540" fill="url(#parede)"/>${colunas([70, 300, 890], 50, 420, 50, "#efdcb4")}<path d="M0 430H960V540H0z" fill="#8a6040"/><path d="M620 500H920V470H660V440H880" fill="#a8743f"/>${trono(780, 470, 1.9)}${sentado(772, 466, 2.7, { ...REI, pano: "#5a3a20", coroa: true, vira: -1 })}${pessoa(430, 514, 3.2, { ...MENELAU, braco: "frente" })}${saquinho(504, 338, 1.5)}${cofre(570, 516, 1.3)}${moedas(570, 470, 1.4)}${pessoa(300, 512, 2.8, { ...HOMEM })}${soldado(160, 510, 2.9)}`),

  "2MA-ginasio": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(480, 90, 270)}${muralha(0, 330, 360, 70, "#dcb684")}${templo(150, 344, 0.8)}<path d="M430 210H960V186H430z" fill="#e8d3a4"/>${colunas([460, 560, 660, 760, 860, 940], 210, 392, 34, "#f4e6c6")}${chao("url(#areia)", 388)}${pessoa(560, 510, 2.9, { tunica: "#f4ecda", cabelo: "#5a3a20", barba: "", braco: "alto" })}<ellipse cx="626" cy="238" rx="19" ry="10" fill="#8a5f3a" stroke="#4a2f1a" stroke-width="3" transform="rotate(-24 626 238)"/>${[[690, "#e8d8b8", "#2a1c14"], [790, "#dfe4ea", "#6a4a2a"], [890, "#f0dfb8", "#33231a"]].map(([x, t, c]) => pessoa(x, 508, 2.6, { tunica: t, cabelo: c, barba: "", vira: -1 })).join("")}${sacerdote(390, 512, 2.7, { sumo: false })}${pessoa(130, 512, 2.8, { ...ELEAZAR, vira: 1 })}${pessoa(230, 512, 2.6, { ...MULHER })}`),

  "2MA-eleazar": () => quadro(degrade("ceu", [[0, "#5a5a6d"], [0.7, "#c89a80"], [1, "#f0c898"]]) + luz() + areia(),
    `${ceu()}${muralha(0, 380, 960, 110, "#c0986e")}${chao("url(#areia)", 392)}<circle cx="420" cy="300" r="280" fill="url(#luz)" opacity=".7"/>${pessoa(420, 514, 3.5, { ...ELEAZAR, braco: "alto" })}${pessoa(610, 512, 3, { ...AMIGO, vira: -1, braco: "frente" })}<ellipse cx="528" cy="356" rx="34" ry="8" fill="#a8703c"/><path d="M508 350Q528 332 548 350z" fill="#a85a4a"/>${pessoa(720, 508, 2.7, { ...OUTRO, vira: -1 })}${soldado(850, 510, 3, -1)}${pessoa(250, 510, 2.5, { ...HOMEM, barba: "" })}${pessoa(165, 512, 2.4, { ...OUTRO, barba: "", manto: "#2f6f5c" })}${crianca(90, 516, 1.9, "#d9a860")}`),

  "2MA-mae": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${raios(480, 130, 22, "#fff6d0", 0.2, 620)}${sol(480, 130, 330)}${morro(330, 60, "#8a7060", 5)}${chao("url(#areia)", 390)}${[[90, "#8a3a2c", 2.8], [190, "#2f6f5c", 2.7], [285, "#35588a", 2.6], [675, "#7a5a3a", 2.6], [770, "#5a6a4a", 2.7], [870, "#6a5a7a", 2.8]].map(([x, m, e], i) => pessoa(x, 508, e, { tunica: "#efe0c0", manto: m, cabelo: "#33231a", barba: i % 5 ? "" : "#33231a", vira: x < 480 ? 1 : -1 })).join("")}${pessoa(430, 516, 3.1, { ...MULHER, braco: "alto" })}${pessoa(555, 518, 2.2, { tunica: "#f0d8a8", manto: "#a8632c", cabelo: "#33231a", barba: "", vira: -1 })}`),

  "2MA-partilha": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(170, 90, 260)}${morro(330, 50, "#a8a070", 5)}${casa(820, 410, 2)}${casa(120, 410, 1.8)}${chao("url(#areia)", 392)}${cofre(330, 500, 1.4)}${moedas(330, 450, 1.3)}${pessoa(420, 512, 3.1, { ...JUDAS, braco: "frente" })}${saquinho(490, 344, 1.3)}${pessoa(570, 512, 2.8, { ...VIUVA, vira: -1, braco: "frente" })}${crianca(640, 518, 1.9, "#c98a5a", { vira: -1 })}${pessoa(730, 512, 2.7, { ...ELEAZAR, vira: -1, cajado: true })}${pessoa(850, 512, 2.6, { ...OUTRO, vira: -1, cajado: true })}${pessoa(210, 512, 2.8, { ...HOMEM, braco: "frente" })}`),

  "2MA-carro": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(180, 200, 290)}${morro(250, 90, "#8a6a7a", 5)}${morro(330, 60, "#8a6a5a", 6)}${chao("url(#areia)", 392)}${tropa(60, 412, 6, 2, 1.2)}${carro(600, 500, 1.9, "#3a2a20", "#120c08", 1)}<ellipse cx="300" cy="512" rx="170" ry="16" fill="#000" opacity=".28"/><g transform="translate(280 504) scale(1.350)"><path d="M-70 -4Q-50 -44 6 -40Q50 -36 64 -10L58 4H-70z" fill="${REI.manto}"/><circle cx="82" cy="-22" r="21" fill="#c08a60"/><path d="M64 -32Q80 -52 98 -36Q108 -18 98 -4Q96 -26 64 -32z" fill="${REI.cabelo}"/><path d="M-70 -8L-104 -4V4L-70 4z" fill="#b07a50"/><path d="M126 -2l-4 -22l12 10l8 -16l8 16l12 -10l-4 22z" fill="#e8b83e" stroke="#8a5f12" stroke-width="2"/></g>${pedras(20, 505, 535, "#8a6a4a")}`),

  "2MA-ramos": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${raios(480, 170, 22, "#fff6d0", 0.24, 640)}${muralha(0, 380, 960, 100, "#dcb684")}${templo(480, 396, 1.35)}${chao("url(#areia)", 394)}${[[120, 2.9, JUDAS, 1], [250, 2.7, MULHER, 1], [380, 2.8, HOMEM, 1], [590, 2.8, OUTRO, -1], [720, 2.7, MOCA, -1], [850, 2.9, AMIGO, -1]].map(([x, e, o, v], i) => `${pessoa(x, 512, e, { ...o, braco: "alto", vira: v })}${i % 2 ? palma(x + v * 17 * e, 512 - 84 * e, 1.1) : ramo(x + v * 18 * e, 512 - 84 * e, 1.2, v)}`).join("")}${crianca(485, 520, 2, "#d9a860", { braco: "alto" })}`),

  "2MA-cavaleiro": () => quadro(degrade("ceu", [[0, "#6a7aa0"], [0.6, "#e8c8a0"], [1, "#fff0c8"]]) + luz() + areia(),
    `${ceu()}${morro(320, 70, "#a08a70", 5)}${muralha(20, 344, 240, 50, "#cfa67c")}${chao("url(#areia)", 392)}<circle cx="620" cy="270" r="300" fill="url(#luz)"/>${cavaleiro(630, 480, 2.7, "#fbf6ea", "#e0d0b0", BRANCO)}${pessoa(400, 514, 3, { ...JUDAS, braco: "alto" })}${[[300, HOMEM], [215, OUTRO], [130, AMIGO], [55, HOMEM]].map(([x, o], i) => pessoa(x, 508 - (i % 2) * 10, 2.6, o)).join("")}`),

  "2MA-jope": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia() + agua(),
    `${ceu()}${sol(700, 200, 300)}<path d="M0 330H960V540H0z" fill="url(#agua)"/><path d="${repetir(18, (i) => `M${(i * 173) % 900} ${350 + ((i * 41) % 170)}q14 -6 28 0t28 0`)}" stroke="#fff" stroke-width="3" fill="none" opacity=".45"/><path d="M0 300Q180 290 300 400Q340 470 300 540H0z" fill="url(#areia)"/>${casa(90, 330, 1.2)}${casa(190, 346, 1)}${pessoa(250, 470, 2, { ...MULHER })}${crianca(300, 476, 1.4, "#d9a860")}${pessoa(190, 480, 2.1, { ...HOMEM })}${pessoa(110, 490, 2.2, { ...OUTRO, braco: "frente" })}${barco(860, 372, 0.6)}${pessoa(590, 446, 1.7, { ...AMIGO })}${pessoa(650, 446, 1.7, { ...MOCA })}${crianca(705, 440, 1.3, "#d9a860", { vira: -1 })}${barco(640, 460, 1.6)}`),

  "2MA-oferta": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(760, 190, 290)}${morro(320, 70, "#8a7060", 5)}${chao("url(#areia)", 390)}${repetir(4, (i) => `<path d="M${70 + i * 78} 420Q${100 + i * 78} 376 ${130 + i * 78} 420z" fill="#a08468"/><path d="M${84 + i * 78} 414h32" stroke="#7a6048" stroke-width="4"/>`)}${cofre(500, 508, 1.4)}${moedas(500, 458, 1.3)}${pessoa(390, 512, 3, { ...JUDAS, braco: "frente" })}${pessoa(620, 512, 2.8, { ...HOMEM, vira: -1, braco: "frente" })}${saquinho(556, 356, 1.1)}${pessoa(730, 510, 2.7, { ...AMIGO, vira: -1 })}${pessoa(830, 510, 2.7, { ...OUTRO, vira: -1 })}${ajoelhado(210, 522, 2.5, { ...VIUVA })}`),

  "2MA-acordo": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(480, 100, 280)}${morro(320, 60, "#a8a070", 5)}${chao("url(#areia)", 388)}${tropa(640, 416, 8, 2, 1.25, -1)}${[60, 125, 190, 255].map((x, i) => pessoa(x, 430 + (i % 2) * 12, 2, [HOMEM, OUTRO, AMIGO, HOMEM][i])).join("")}<path d="M330 514V470H430V514zM530 514V470H630V514z" fill="#a8743f"/>${sentado(381, 508, 2.9, { ...JUDAS, pano: "#33231a" })}${sentado(579, 508, 2.9, { ...NICANOR, pano: "#5a3a20", vira: -1 })}`),

  "2MA-ameaca": () => quadro(degrade("ceu", [[0, "#4a5068"], [0.7, "#b88a78"], [1, "#e8c098"]]) + luzSol() + areia(),
    `${ceu()}${muralha(0, 380, 960, 100, "#c0986e")}${templo(650, 398, 1.45)}${chao("url(#areia)", 396)}${pessoa(330, 514, 3.3, { ...NICANOR, braco: "frente" })}${soldado(190, 510, 2.9)}${soldado(80, 506, 2.7)}${sacerdote(600, 512, 2.8, { sumo: false, braco: "alto", vira: -1 })}${sacerdote(710, 510, 2.7, { sumo: false, braco: "alto", vira: -1 })}${ajoelhado(840, 522, 2.5, { ...ELEAZAR, manto: "#f4ecda", pano: "#fffdf5", maos: "alto", vira: -1 })}`),

  "2MA-sonho": () => quadro(degrade("ceu", CEU_NOITE) + luz() + areia(),
    `${ceu()}${estrelas(60, 300)}<circle cx="560" cy="230" r="330" fill="url(#luz)" opacity=".85"/>${morro(400, 40, "#3a3450", 5)}<path d="M0 430Q480 410 960 430V540H0z" fill="#4a3f4a"/>${pessoa(620, 440, 3.3, { ...JEREMIAS, manto: "#e8d8b0", tunica: "#fffaf0", vira: -1, braco: "frente" })}<g transform="translate(528 262)"><path d="M-6 20L0 -96L6 20z" fill="#f2cf5a" stroke="#a8761a" stroke-width="2"/><path d="M-20 20H20V28H-20z" fill="#c08a2e"/><path d="M-4 28H4V48H-4z" fill="#8a5f12"/></g>${sacerdote(790, 436, 2.9, { braco: "alto", vira: -1 })}${ajoelhado(370, 522, 3, { ...JUDAS, pano: "#33231a", maos: "alto" })}`),

  "2MA-oracao": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(300, 150, 320)}${morro(320, 70, "#8a7060", 5)}${chao("url(#areia)", 390)}${elefante(840, 424, 1.1, -1)}${tropa(560, 430, 8, 3, 1.2, -1)}${pessoa(300, 514, 3.3, { ...JUDAS, braco: "alto" })}${ajoelhado(170, 520, 2.4, { ...HOMEM, pano: "#33231a", maos: "alto" })}${ajoelhado(60, 520, 2.3, { ...OUTRO, pano: "#2a1c14" })}${ajoelhado(420, 524, 2.4, { ...AMIGO, pano: "#5a4a3a", maos: "alto" })}`),
};
