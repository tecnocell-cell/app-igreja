import { CEU_DIA, CEU_NOITE, CEU_TARDE, ajoelhado, areia, arvore, brilho, capim, casa, cavalo, ceu, colunas, degrade, estrelas, fogo, harpa, luzSol, morro, muralha, nuvem, palmeira, parede, pedras, pessoa, quadro, raios, repetir, rolo, sacerdote, sala, sentado, sol, templo } from "./traco.mjs";
import { agua, luz, relva } from "./jo-a-proverbios.mjs";
import { lampada } from "./samuel.mjs";
import { crianca, pao } from "./mateus.mjs";
import { mesa } from "./corintios.mjs";
import { videira } from "./eclesiastes-e-canticos.mjs";
import { deitado } from "./marcos.mjs";
import { fumaca } from "./isaias-a-lamentacoes.mjs";
import { correndo, estandarte, soldado, tropa } from "./judite.mjs";
import { candelabro } from "./hebreus.mjs";
import { trombeta } from "./tessalonicenses.mjs";

const MATATIAS = { tunica: "#efe6d2", manto: "#5a6a7a", cabelo: "#d8d2c8", barba: "#d8d2c8" };
const JUDAS = { tunica: "#e6d3a8", manto: "#8a3a2c", cabelo: "#33231a", barba: "#33231a" };
const JONATAS = { tunica: "#d8e0c4", manto: "#2f6f5c", cabelo: "#3a2418", barba: "#3a2418" };
const SIMAO = { tunica: "#e9dcc0", manto: "#35588a", cabelo: "#5a4a3a", barba: "#5a4a3a" };
const HOMEM = { tunica: "#cfd9e9", manto: "#5a6a4a", cabelo: "#33231a", barba: "#33231a" };
const OUTRO = { tunica: "#f0dfb8", manto: "#7a5a3a", cabelo: "#2a1c14", barba: "#2a1c14" };
const MULHER = { tunica: "#e9d3b0", manto: "#3f6ea6", pano: "#cfdde6", barba: "" };
const MOCA = { tunica: "#f3dfe2", manto: "#8a5a7a", pano: "#e6d8e4", barba: "" };
const REI = { tunica: "#f6e6c0", manto: "#6a2a6a", cabelo: "#5a3a20", barba: "" };
const ROMANO = { tunica: "#ffffff", manto: "#f0e8dc", cabelo: "#5a4a3a", barba: "" };

const chao = (cor = "url(#areia)", y = 400) => `<path d="M0 ${y}Q480 ${y - 24} 960 ${y}V540H0z" fill="${cor}"/>`;
const ouro = '<path d="M-11 -92L-13 -106L-6 -98L0 -109L6 -98L13 -106L11 -92Q0 -97 -11 -92z" fill="#e8b83e" stroke="#8a5f12"/>';
export const espadaNaMao = '<path d="M18 -84L30 -124L33 -122L23 -82z" fill="#cfd6de"/><path d="M12 -86L28 -80" stroke="#8a5f12" stroke-width="4"/>';
export const elefante = (x, y, e, vira = 1) => `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><ellipse cy="1" rx="82" ry="7" fill="#000" opacity=".25"/><path d="M-58 0V-44H-36V0zM22 0V-44H44V0z" fill="#6a6a74"/><path d="M-74 0V-70Q-78 -116 -20 -118H30Q64 -116 62 -76V0H38V-36Q0 -26 -50 -36V0z" fill="#8a8a94"/><path d="M-73 -78Q-86 -60 -80 -34" stroke="#6a6a74" stroke-width="5" fill="none"/><path d="M44 -112Q92 -128 102 -88Q108 -60 104 -34Q102 -14 114 -14V-6Q92 -4 92 -34Q92 -56 82 -64Q56 -62 44 -80z" fill="#9a9aa4"/><path d="M50 -110Q24 -106 30 -76Q36 -56 54 -62Q66 -84 60 -108z" fill="#7a7a84"/><path d="M84 -62Q100 -50 122 -58" stroke="#fbf4e0" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="80" cy="-92" r="3" fill="#1f1712"/><path d="M-46 -116H30L34 -66H-50z" fill="#a83a3a"/><path d="M-50 -66H34M-48 -76H33" stroke="#e8b83e" stroke-width="4"/><path d="M-42 -116V-158H26V-116z" fill="#7a5030"/><path d="M-46 -158V-172H-34V-164H-22V-172H-8V-164H6V-172H18V-164H30V-158z" fill="#8a5f3a"/><path d="M-42 -138H26M-20 -158V-116M4 -158V-116" stroke="#4a2f1a" stroke-width="2"/></g>`;
const altarDePedra = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})">${[0, 1, 2].map((f) => repetir(6 - f % 2, (i) => `<rect x="${-72 + (f % 2) * 12 + i * 24}" y="${-24 - f * 22}" width="23" height="21" rx="6" fill="${["#b8a890", "#a89880", "#c4b49c"][(i + f) % 3]}"/>`)).join("")}</g>`;
const arbusto = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0L-16 -34M0 0L-4 -46M0 0L12 -40M0 0L24 -26" stroke="#5a6a34" stroke-width="4"/><path d="M-26 -30Q-16 -52 -6 -36Q0 -62 10 -44Q26 -52 32 -24Q14 -16 0 -22Q-14 -14 -26 -30z" fill="#6d8a3e"/></g>`;
export const palma = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e}) rotate(14)"><path d="M0 0Q2 -30 0 -62" stroke="#5a7a34" stroke-width="3" fill="none"/><path d="${repetir(8, (i) => `M0 ${-14 - i * 6}L-14 ${-26 - i * 6}M0 ${-14 - i * 6}L14 ${-26 - i * 6}`)}" stroke="#4f8a3e" stroke-width="4"/></g>`;

export const cenas = {
  "1MA-alexandre": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(700, 180, 320)}${morro(330, 60, "#8a6a6a", 5)}${chao("url(#areia)", 384)}${tropa(60, 410, 9, 3, 1.3)}${estandarte(110, 440, 1.4)}${estandarte(380, 440, 1.4)}${cavalo(650, 510, 2.8, "#2f241e", "#120c08")}${sentado(638, 392, 2.4, { tunica: "#f6e6c0", manto: "#a83a3a", pano: "#b8843a", barba: "" })}`),

  "1MA-saque": () => quadro(degrade("ceu", [[0, "#5a5a6d"], [0.7, "#c89a80"], [1, "#f0c898"]]) + luzSol() + areia(),
    `${ceu()}${muralha(0, 380, 960, 110, "#cfa67c")}${templo(300, 400, 1.35)}${chao("url(#areia)", 398)}${pessoa(300, 500, 3.2, { ...REI, braco: "frente", extra: ouro })}${soldado(500, 500, 2.8)}${soldado(690, 500, 2.8)}<path d="M490 372H720" stroke="#7a5030" stroke-width="9"/>${candelabro(605, 372, 1.1)}${sacerdote(90, 500, 2.5, { sumo: false })}${ajoelhado(170, 524, 2, { ...MULHER })}${soldado(860, 494, 2.6)}`),

  "1MA-livros": () => quadro(degrade("ceu", [[0, "#3a3a50"], [0.6, "#9a6a5a"], [1, "#e8b080"]]) + brilho("luz", [[0, "#fff0b0", 0.9], [0.5, "#ff8a3a", 0.4], [1, "#e04a10", 0]]) + areia(),
    `${ceu()}${fumaca(480, 230, 1.2)}${casa(120, 410, 2.2)}${casa(850, 410, 2)}${chao("url(#areia)", 390)}<circle cx="480" cy="420" r="260" fill="url(#luz)"/><path d="M390 510L570 480M400 480L560 512" stroke="#4a2f1c" stroke-width="16" stroke-linecap="round"/>${fogo(440, 498, 1.7)}${fogo(520, 498, 1.7)}${fogo(480, 500, 2.3)}${rolo(410, 504, 1.7)}${rolo(560, 510, 1.7)}${rolo(480, 522, 1.5)}${soldado(290, 508, 3)}${rolo(360, 330, 1.5)}${soldado(690, 508, 3, -1)}${pessoa(830, 514, 2.6, { ...MATATIAS, vira: -1 })}${ajoelhado(910, 526, 2, { ...MULHER, vira: -1 })}`),

  "1MA-matatias": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(150, 90, 260)}${morro(320, 60, "#a8a070", 5)}${casa(130, 420, 2)}${casa(860, 410, 1.8)}${chao("url(#areia)", 390)}${altarDePedra(600, 500, 1.5)}${fogo(600, 406, 0.9)}${pessoa(400, 514, 3.5, { ...MATATIAS, braco: "alto" })}${pessoa(760, 508, 3, { ...REI, manto: "#a83a3a", vira: -1, braco: "frente" })}${soldado(880, 506, 2.8, -1)}${[JUDAS, JONATAS, SIMAO, HOMEM, OUTRO].map((o, i) => pessoa(60 + i * 58, 500 + (i % 2) * 18, 2.5, o)).join("")}`),

  "1MA-caverna": () => quadro(degrade("ceu", CEU_TARDE) + luz() + degrade("rocha", [[0, "#8a7464"], [1, "#4a3c34"]]) + areia(),
    `${ceu()}${morro(250, 80, "#a07a68", 5)}<path d="M0 540V200Q120 90 330 110Q560 60 760 150Q900 180 960 300V540z" fill="url(#rocha)"/><path d="M200 520Q180 240 460 220Q760 230 740 520z" fill="#241a16"/><circle cx="470" cy="420" r="230" fill="url(#luz)" opacity=".7"/>${pessoa(390, 510, 2.6, { ...HOMEM })}${pessoa(480, 514, 2.5, { ...MULHER, vira: -1 })}${crianca(545, 516, 1.7, "#d9a860", { vira: -1 })}${sentado(630, 512, 2.1, { ...MATATIAS, pano: "#d8d2c8", vira: -1 })}${ajoelhado(310, 520, 2, { ...MOCA })}${lampada(700, 518)}${pedras(16, 505, 535, "#7a6858")}`),

  "1MA-conselho": () => quadro(parede() + luz() + degrade("ceu", CEU_NOITE),
    `${sala("#a8764c")}<circle cx="480" cy="340" r="340" fill="url(#luz)" opacity=".8"/>${[[560, JUDAS], [660, SIMAO], [760, JONATAS], [850, OUTRO]].map(([x, o]) => pessoa(x, 470, 2.7, { ...o, vira: -1 })).join("")}${deitado(330, 500, 4, "#d8c8a8", "#d8d2c8")}${ajoelhado(560, 526, 2.6, { ...HOMEM, pano: "#5a4a3a", vira: -1 })}${lampada(70, 510)}`),

  "1MA-poucos": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia() + relva(),
    `${ceu()}${sol(180, 100, 280)}${morro(300, 60, "#a8b078", 5)}${chao("url(#areia)", 400)}${tropa(600, 420, 11, 4, 1.25, -1)}${estandarte(700, 440, 1.3)}${estandarte(880, 440, 1.3)}<path d="M0 540V290Q180 270 330 330Q450 390 540 540z" fill="url(#relva)"/><path d="M330 330Q450 390 540 540H470Q400 400 330 330z" fill="#000" opacity=".15"/>${pessoa(260, 400, 2.7, { ...JUDAS, braco: "alto", extra: "" })}${pessoa(170, 390, 2.2, { ...JONATAS })}${pessoa(100, 400, 2.2, { ...HOMEM })}${pessoa(40, 392, 2.1, { ...OUTRO })}${pessoa(200, 470, 2.4, { ...SIMAO })}${pessoa(110, 480, 2.4, { ...HOMEM, manto: "#7a5a7a" })}`),

  "1MA-mispa": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + luz() + areia(),
    `${ceu()}${sol(480, 200, 340)}${morro(330, 70, "#8a7a68", 5)}${muralha(720, 316, 200, 50, "#c9a47c")}${chao("url(#areia)", 390)}${mesa(410, 440, 140, 60)}${rolo(480, 424, 2.6)}${pessoa(480, 430, 2.7, { ...JUDAS, braco: "alto" })}${ajoelhado(270, 520, 2.6, { tunica: "#8a8278", manto: "#5a5048", pano: "#4a443e", barba: "#33231a", maos: "alto" })}${ajoelhado(130, 520, 2.3, { ...MULHER })}${ajoelhado(690, 520, 2.6, { tunica: "#8a8278", manto: "#6a5a48", pano: "#4a443e", barba: "#5a4a3a", vira: -1 })}${ajoelhado(840, 520, 2.3, { ...MOCA, vira: -1 })}${pessoa(330, 420, 2.1, { ...JONATAS })}${pessoa(620, 420, 2.1, { ...SIMAO, vira: -1 })}`),

  "1MA-abandonado": () => quadro(degrade("ceu", [[0, "#5a5a6d"], [0.7, "#b8988a"], [1, "#e8c8a0"]]) + degrade("chao", [[0, "#9a8468"], [1, "#5a4a3c"]]),
    `${ceu()}${muralha(0, 380, 330, 90, "#b8956e")}${muralha(720, 380, 240, 60, "#b8956e")}${templo(520, 400, 1.5, "#c4b08a")}<path d="M440 230l20 40l-14 30l22 40M640 250l-16 36l14 34" stroke="#5a4a34" stroke-width="4" fill="none"/>${chao("url(#chao)", 398)}${pedras(30, 420, 530, "#8a7860")}${arbusto(380, 420, 1.6)}${arbusto(470, 440, 1.3)}${arbusto(700, 430, 1.8)}${arbusto(820, 470, 2)}${arbusto(610, 500, 1.5)}${arbusto(80, 440, 1.7)}${pessoa(210, 510, 3, { ...JUDAS })}${ajoelhado(330, 524, 2.6, { ...JONATAS, pano: "#3a2418", maos: "alto" })}${pessoa(110, 500, 2.5, { ...SIMAO })}`),

  "1MA-altar": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(170, 90, 270)}${muralha(0, 370, 960, 90, "#dcb684")}${templo(700, 390, 1.1)}${chao("url(#areia)", 388)}${altarDePedra(460, 500, 2.2)}<rect x="560" y="462" width="52" height="42" rx="12" fill="#b8a890"/><rect x="250" y="476" width="54" height="42" rx="12" fill="#a89880"/>${sacerdote(260, 480, 2.7, { sumo: false, braco: "frente" })}${pessoa(130, 510, 2.8, { ...JUDAS, braco: "frente" })}${sacerdote(690, 510, 2.8, { sumo: false, vira: -1, braco: "frente" })}${pessoa(840, 510, 2.7, { ...HOMEM, vira: -1 })}`),

  "1MA-luzes": () => quadro(degrade("parede", [[0, "#9a6a3a"], [1, "#5a3820"]]) + luz(),
    `${sala("#a8743e")}${colunas([70, 890], 60, 450, 60, "#c9a060")}<circle cx="480" cy="250" r="360" fill="url(#luz)"/>${candelabro(480, 460, 2.6)}${mesa(690, 420, 160, 80)}${pao(730, 412, 1.3)}${pao(790, 412, 1.3)}${pao(760, 392, 1.3)}${sacerdote(250, 514, 3.2, { braco: "frente" })}`),

  "1MA-festa": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${raios(480, 160, 22, "#fff6d0", 0.25, 640)}${muralha(0, 380, 960, 100, "#dcb684")}${templo(480, 396, 1.4)}<path d="${repetir(5, (i) => `M${372 + i * 54} 178a13 13 0 1 0 .1 0z`)}" fill="none" stroke="#e8b83e" stroke-width="6"/>${chao("url(#areia)", 394)}${harpa(190, 450, 1.6)}${pessoa(110, 512, 2.9, { ...HOMEM, braco: "frente" })}${pessoa(290, 512, 2.7, { ...JUDAS, braco: "alto" })}${crianca(390, 520, 1.9, "#d9a860", { braco: "alto" })}${pessoa(480, 514, 2.7, { ...MULHER, braco: "alto" })}${crianca(560, 520, 1.8, "#c98a5a", { braco: "alto", vira: -1 })}${pessoa(660, 512, 2.8, { ...MATATIAS, manto: "#7a5a7a", braco: "alto", vira: -1 })}${pessoa(760, 512, 2.7, { ...MOCA, vira: -1 })}${pessoa(860, 512, 2.8, { ...SIMAO, braco: "alto", vira: -1 })}`),

  "1MA-resgate": () => quadro(degrade("ceu", [[0, "#6aaed3"], [0.7, "#fbe0a0"], [1, "#fff4d0"]]) + luzSol() + areia() + agua() + relva(),
    `${ceu()}${sol(800, 180, 300)}${morro(320, 60, "#a8a070", 5)}<path d="M0 370Q480 350 960 372V430Q480 408 0 430z" fill="url(#agua)"/><path d="M80 398q30 -8 60 0M400 388q30 -8 60 0M700 396q30 -8 60 0" stroke="#fff" stroke-width="4" opacity=".6" fill="none"/>${chao("url(#relva)", 424)}${pessoa(180, 512, 3.1, { ...JUDAS, vira: -1, cajado: true })}${pessoa(320, 510, 2.7, { ...MULHER, vira: -1 })}${crianca(390, 516, 1.8, "#d9a860", { vira: -1 })}${pessoa(480, 508, 2.6, { ...MATATIAS, manto: "#7a5a3a", vira: -1, cajado: true })}${pessoa(590, 510, 2.7, { ...MOCA, vira: -1 })}${crianca(655, 516, 1.7, "#7fa0c0", { vira: -1 })}${pessoa(740, 508, 2.6, { ...OUTRO, vira: -1, costas: false })}${pessoa(860, 512, 2.9, { ...JONATAS, vira: -1 })}`),

  "1MA-elefante": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(480, 180, 330)}${morro(320, 70, "#8a6a62", 5)}${chao("url(#areia)", 388)}${elefante(850, 400, 0.9, -1)}${elefante(130, 396, 0.8, -1)}${tropa(700, 440, 6, 2, 1.3, -1)}${elefante(520, 506, 2.2, -1)}${pessoa(180, 516, 2.9, { ...JONATAS, manto: "#a8632c", braco: "alto", extra: espadaNaMao })}`),

  "1MA-roma": () => quadro(degrade("parede", [[0, "#efe0c4"], [1, "#b89a74"]]) + luz(),
    `<rect width="960" height="540" fill="url(#parede)"/>${colunas([60, 210, 360, 600, 750, 900], 60, 400, 46, "#fbf2de")}<path d="M0 60H960V36H0z" fill="#d8c29a"/><path d="M0 400H960V540H0z" fill="#a88a66"/><path d="M560 470H960V500H560zM600 440H960V470H600z" fill="#e8d8b8"/>${sentado(700, 470, 2.3, { ...ROMANO, pano: "#8a7a6a", vira: -1 })}${sentado(800, 470, 2.3, { ...ROMANO, pano: "#c8c0b4", vira: -1 })}${sentado(900, 470, 2.3, { ...ROMANO, pano: "#4a3a2c", vira: -1 })}<path d="M432 330H524V452H432z" fill="#b5803a" stroke="#7a5020" stroke-width="4"/><path d="M444 350H512M444 366H512M444 382H506M444 398H512M444 414H498" stroke="#6a4418" stroke-width="4"/>${pessoa(580, 516, 3, { ...ROMANO, manto: "#c83a3a", vira: -1, braco: "frente" })}${pessoa(330, 516, 3, { ...HOMEM, braco: "frente" })}${pessoa(190, 516, 2.9, { ...OUTRO })}`),

  "1MA-jordao": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + relva() + agua() + areia(),
    `${ceu()}${sol(200, 200, 280)}${morro(300, 60, "#8a7a6a", 5)}<path d="M0 330H960V400H0z" fill="url(#relva)"/>${soldado(560, 384, 1.5)}${soldado(630, 380, 1.5)}${soldado(700, 384, 1.5)}${soldado(780, 380, 1.5)}${soldado(860, 384, 1.5)}<path d="M0 392Q480 376 960 392V540H0z" fill="url(#agua)"/>${[[260, 470, 1.2, JONATAS], [390, 440, 1, HOMEM], [500, 486, 1.15, SIMAO], [640, 450, 1, OUTRO], [140, 440, 1, HOMEM]].map(([x, y, e, o]) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M10 8Q46 -10 70 8" stroke="${o.manto}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M-10 6L-44 -14" stroke="#b07a50" stroke-width="10" stroke-linecap="round"/><circle cy="-8" r="17" fill="#b07a50"/><path d="M-17 -8Q-14 -30 4 -27Q20 -22 17 -2Q8 -16 -17 -8z" fill="${o.cabelo}"/><path d="M-14 -2Q-8 16 8 6L6 0Q-4 2 -14 -2z" fill="${o.cabelo}"/><path d="M-60 14q20 -9 40 0t40 0t40 0t40 0" stroke="#fff" stroke-width="5" fill="none" opacity=".75"/></g>`).join("")}<path d="${repetir(16, (i) => `M${(i * 137) % 900} ${408 + ((i * 43) % 120)}q14 -6 28 0t28 0`)}" stroke="#fff" stroke-width="3" fill="none" opacity=".45"/>${capim(40, 520, 540, "#5a7a3a", 60)}`),

  "1MA-veste": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${raios(480, 180, 22, "#fff6d0", 0.22, 640)}${muralha(0, 380, 960, 100, "#dcb684")}${templo(480, 396, 1.25)}${chao("url(#areia)", 394)}${sacerdote(480, 510, 3.4, { barba: "#3a2418" })}<g>${[200, 760].map((x) => `<path d="M${x - 60} 512L${x - 46} 400H${x + 46}L${x + 60} 512" stroke="#8a5a34" stroke-width="7" fill="none"/><path d="M${x - 60} 402Q${x} 340 ${x + 60} 402z" fill="#4f8a3e"/>`).join("")}</g>${palma(170, 380, 1)}${palma(240, 384, 1)}${palma(730, 382, 1)}${palma(796, 384, 1)}${pessoa(320, 512, 2.7, { ...SIMAO, braco: "alto" })}${pessoa(640, 512, 2.7, { ...HOMEM, braco: "alto", vira: -1 })}${pessoa(80, 512, 2.4, { ...MULHER })}${pessoa(890, 512, 2.4, { ...OUTRO, vira: -1 })}`),

  "1MA-portas": () => quadro(degrade("ceu", [[0, "#4a5a7a"], [0.7, "#c89a80"], [1, "#f0c898"]]) + luzSol() + areia() + agua(),
    `${ceu()}<path d="M0 330H300V400H0z" fill="url(#agua)"/>${muralha(180, 410, 780, 240, "#c0986e")}<path d="M430 410V220Q430 150 520 150Q610 150 610 220V410z" fill="#2a1a12"/><path d="M430 410V224Q432 160 500 152V410zM540 410V152Q608 160 610 224V410z" fill="#7a5030"/><path d="M430 260H500M430 340H500M540 260H610M540 340H610" stroke="#4a4a52" stroke-width="8"/>${chao("url(#areia)", 402)}${pessoa(520, 512, 3.1, { ...JONATAS, manto: "#7a2a6a" })}${soldado(350, 512, 3)}${soldado(240, 506, 2.7)}${soldado(690, 512, 3, -1)}${soldado(800, 506, 2.7, -1)}${soldado(300, 176, 1.4)}${soldado(740, 176, 1.4, -1)}`),

  "1MA-paz": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva(),
    `${ceu()}${sol(480, 110, 320)}${nuvem(200, 90, 1.2)}${morro(330, 50, "#9ab080", 5)}${casa(800, 410, 1.7)}${chao("url(#relva)", 390)}${arvore(230, 460, 2.6, ["#3f6b34", "#5a8a44", "#7aa85c"], "#5a2f5a")}${videira(660, 510, 2.6)}<path d="M180 512V476H300V512z" fill="#a08a68"/>${sentado(240, 508, 2.7, { ...MATATIAS, pano: "#d8d2c8" })}${sentado(400, 514, 2.6, { ...SIMAO, pano: "#8a7a5a", vira: -1 })}${crianca(520, 518, 2, "#d9a860", { braco: "alto" })}${crianca(590, 520, 1.8, "#c98a9a", { braco: "alto", vira: -1 })}${pessoa(820, 512, 2.7, { ...MULHER, vira: -1 })}${capim(60, 410, 540, "#6d8a3e")}`),

  "1MA-tumulo": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia() + agua(),
    `${ceu()}${sol(150, 230, 280)}<path d="M0 340H420V390H0z" fill="url(#agua)"/>${morro(360, 30, "#a08a68", 5)}${chao("url(#areia)", 390)}<path d="M200 440H900V404H200z" fill="#cbb088"/><path d="M200 440H900V452H200z" fill="#8a7050"/>${repetir(7, (i) => { const x = 258 + i * 97; return `<path d="M${x - 42} 404L${x} 260L${x + 42} 404z" fill="#ead6ac"/><path d="M${x} 260L${x + 42} 404H${x + 12}z" fill="#b89a6c"/>`; })}${colunas([190, 910], 210, 440, 34, "#f0e0c0")}<path d="M150 210H230L214 184H166zM870 210H950L934 184H886z" fill="#c9a46c"/><path d="M166 176Q190 196 214 176M190 180V146L210 170zM886 176Q910 196 934 176M910 180V146L930 170z" stroke="#7a5a34" stroke-width="5" fill="none"/>${pessoa(500, 518, 2.9, { ...SIMAO })}${ajoelhado(640, 530, 2.3, { ...MULHER, vira: -1 })}${pessoa(400, 516, 2.6, { ...HOMEM })}`),

  "1MA-palmas": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(150, 90, 270)}${muralha(300, 400, 660, 190, "#c9a47c")}${muralha(660, 400, 240, 290, "#b8936c")}<path d="M420 400V280Q420 236 476 236Q532 236 532 280V400z" fill="#5a3a24"/>${chao("url(#areia)", 392)}${pessoa(420, 512, 3.1, { ...SIMAO, braco: "alto" })}${palma(478, 250, 1.3)}${pessoa(300, 510, 2.8, { ...HOMEM, braco: "alto" })}${palma(352, 272, 1.2)}${pessoa(190, 512, 2.7, { ...MULHER, braco: "alto" })}${palma(240, 284, 1.1)}${crianca(110, 518, 2, "#d9a860", { braco: "alto" })}${harpa(590, 450, 1.6)}${pessoa(660, 512, 2.8, { ...OUTRO, vira: -1, braco: "frente" })}${pessoa(800, 512, 2.8, { ...JONATAS, manto: "#5a7a4a", vira: -1 })}${trombeta(772, 278, -1)}`),
};
