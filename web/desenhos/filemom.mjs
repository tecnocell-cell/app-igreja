import { CEU_DIA, ajoelhado, areia, arvore, casa, ceu, colunas, degrade, estrelas, luzSol, morro, nuvem, parede, pessoa, quadro, repetir, sala, sentado, sol } from "./traco.mjs";
import { agua, luz, relva, vaso } from "./jo-a-proverbios.mjs";
import { lampada } from "./samuel.mjs";
import { barco, calice, crianca, pao } from "./mateus.mjs";
import { PAULO, janela, mesa } from "./corintios.mjs";
import { PAULO_SENTADO, TIMOTEO, bolsa } from "./corintios-2.mjs";

const VELHO = { cabelo: "#cfc8bc", barba: "#cfc8bc" };
const PAULO_IDOSO_SENTADO = { ...PAULO_SENTADO, pano: "#cfc8bc", ...VELHO };
const FILEMOM = { tunica: "#f3ead2", manto: "#2f6a5a", cabelo: "#6a5a4a", barba: "#6a5a4a" };
const FILEMOM_SENTADO = { ...FILEMOM, pano: "#6a5a4a" };
const APIA = { tunica: "#f3dfe2", manto: "#a8562f", pano: "#e6cfd8", barba: "" };
const ARQUIPO = { tunica: "#d9e4ea", manto: "#35588a", cabelo: "#33231a", barba: "#33231a" };
const ONESIMO_SENTADO = { tunica: "#f0dfc6", manto: "#b5702f", pano: "#1a100a", pele: "#6d4428", barba: "" };

const TIQUICO = { tunica: "#e6d3a8", manto: "#7a4a6a", cabelo: "#33231a", barba: "#33231a" };
const ONESIMO = { tunica: "#f0dfc6", manto: "#b5702f", cabelo: "#1a100a", pele: "#6d4428", barba: "" };
const IDOSO = { tunica: "#cfe0c4", manto: "#8a4a2c", cabelo: "#d8d2c8", barba: "#d8d2c8" };
const MULHER = { tunica: "#f3dfe2", manto: "#7a3f5a", pano: "#e6cfd8", barba: "" };
/** Folha de carta aberta. */
const carta = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-30 -20H30V24H-30z" fill="#f6ead0" stroke="#c9b48a"/><path d="M-34 -24H34V-17H-34zM-34 21H34V28H-34z" fill="#c99a5a"/><path d="M-22 -8H22M-22 0H22M-22 8H14" stroke="#8a7350" stroke-width="2.500"/></g>`;
const elos = (x, y, n, passo) => repetir(n, (i) => `<ellipse cx="${x + i * passo}" cy="${y}" rx="13" ry="${i % 2 ? 4 : 8}" fill="none" stroke="#8a8f9a" stroke-width="5"/>`);
const guarda = (x, y, e, vira = 1) => pessoa(x, y, e, { tunica: "#a8322a", barba: "", vira, extra: '<path d="M-11 -74Q0 -80 11 -74L13 -47H-13z" fill="#aab2bd" stroke="#6a7280"/><path d="M-12 -66H12M-12 -57H13M0 -76V-47" stroke="#6a7280" stroke-width="1.300"/><path d="M-8.500 -87Q-10 -102 0 -103Q10 -102 8.500 -87L5.500 -89Q5 -95 0 -95Q-5 -95 -5.500 -89z" fill="#c3cad3" stroke="#6a7280" stroke-width=".8"/><path d="M-9 -101Q0 -116 9 -101Q0 -106 -9 -101z" fill="#c43a30"/><path d="M27 2V-122" stroke="#5a3b20" stroke-width="2.600"/><path d="M27 -136l5 15h-10z" fill="#c3cad3"/><path d="M9 -72L17 -60L27 -62" stroke="#a8322a" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="27" cy="-62" r="3.400" fill="#b07a50"/>' });
const moeda = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="6" fill="#e8b83e" stroke="#8a5f12" stroke-width="2"/>`;
/** Casa alugada em Roma, onde Paulo ficava preso com um soldado. */
const quarto = (cor = "#c99a66") => `${sala(cor)}${janela(410, 74, 150, 120)}`;

export const cenas = {
  "PHM-carta": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${quarto()}<circle cx="440" cy="330" r="360" fill="url(#luz)" opacity=".9"/>${sentado(290, 510, 3, PAULO_IDOSO_SENTADO)}${elos(130, 500, 6, 22)}${mesa(410, 430, 200, 76)}<path d="M430 426L446 402H566L582 426z" fill="#f6ead0" stroke="#c9b48a"/><path d="M460 410h88M454 419h100" stroke="#8a7350" stroke-width="3"/><path d="M430 398l-18 -40" stroke="#5a3b20" stroke-width="4" stroke-linecap="round"/>${lampada(596, 424)}${pessoa(710, 514, 2.9, { ...TIMOTEO, vira: -1 })}${pessoa(840, 514, 2.9, { ...ONESIMO, vira: -1 })}`),

  "PHM-casa": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${sala("#d8b27a")}${colunas([60, 900], 90, 430, 46, "#efe0bd")}${janela(200, 80, 130, 120)}${janela(630, 80, 130, 120)}<circle cx="480" cy="320" r="380" fill="url(#luz)" opacity=".9"/>${pessoa(350, 510, 3, { ...FILEMOM, braco: "frente" })}${pessoa(240, 510, 2.8, { ...APIA })}${pessoa(140, 512, 2.8, { ...ARQUIPO })}${mesa(410, 430, 170, 76)}${pao(470, 424, 1.6)}${calice(540, 430, 1.1)}${sentado(670, 512, 2.4, { ...IDOSO, pano: "#d8d2c8", vira: -1 })}${pessoa(780, 512, 2.7, { ...MULHER, vira: -1 })}${crianca(720, 518, 1.6, "#dcb06f", { vira: -1 })}${pessoa(870, 512, 2.7, { tunica: "#cdbb96", manto: "", cabelo: "#33231a", barba: "#33231a", vira: -1 })}`),

  "PHM-fuga": () => quadro(degrade("ceu", [[0, "#0c1230"], [0.7, "#2f3566"], [1, "#5a5a80"]]) + luz() + degrade("chao", [[0, "#4a4a5a"], [1, "#25252f"]]),
    `${ceu()}${estrelas(60, 260)}<circle cx="780" cy="100" r="44" fill="#f6f0d8"/><circle cx="780" cy="100" r="150" fill="url(#luz)" opacity=".6"/>${morro(330, 70, "#2a2f4e", 5)}<path d="M0 400Q480 372 960 400V540H0z" fill="url(#chao)"/><path d="M300 540Q520 460 700 430T960 396V420Q800 440 700 470T560 540z" fill="#6a6a7a"/>${casa(140, 440, 1.9, "#8a7a6a")}${casa(300, 410, 1.1, "#7a6c60")}<path d="M118 440v-46q14 -20 28 0v46z" fill="#ffd27a"/>${pessoa(560, 510, 3, { ...ONESIMO, manto: "#5a4030", braco: "frente" })}${bolsa(510, 430, 1.4)}`),

  "PHM-encontro": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${quarto("#c08f5e")}<circle cx="430" cy="330" r="340" fill="url(#luz)"/>${sentado(300, 512, 3.1, PAULO_IDOSO_SENTADO)}${elos(140, 502, 6, 22)}${ajoelhado(530, 512, 3.1, { ...ONESIMO, pano: "#1a100a", vira: -1, maos: "prece" })}${guarda(800, 512, 2.8, -1)}${vaso(690, 512, 1.2)}${lampada(100, 430)}`),

  "PHM-caminho": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva() + degrade("rua", [[0, "#ead8b0"], [1, "#b8976a"]]),
    `${ceu()}${sol(160, 90, 300)}${nuvem(480, 70, 1.2)}<path d="M430 340L560 210L640 262L760 170L960 330V360H430z" fill="#8f9a96"/><path d="M760 170L716 204L752 214L790 200z" fill="#f4f6f4"/>${morro(340, 40, "#a3b888", 6)}<path d="M0 390Q480 362 960 390V540H0z" fill="url(#relva)"/>${casa(780, 384, 0.8)}${casa(850, 380, 1, "#dcbf8c")}${casa(920, 388, 0.8)}<path d="M160 540Q420 470 600 430T800 384H830Q700 440 640 470T500 540z" fill="url(#rua)"/>${pessoa(330, 512, 3, { ...TIQUICO, cajado: true })}${bolsa(270, 446, 1.3)}${pessoa(470, 512, 3, { ...ONESIMO, braco: "frente" })}${carta(590, 316, 1)}${arvore(110, 440, 1.7)}`),

  "PHM-abraco": () => quadro(degrade("ceu", [[0, "#6a8ac0"], [0.6, "#ffd9a0"], [1, "#fff0c8"]]) + luzSol() + relva() + luz(),
    `${ceu()}${sol(520, 210, 420)}${morro(330, 40, "#a3b888", 6)}<path d="M0 392Q480 366 960 392V540H0z" fill="url(#relva)"/>${casa(170, 440, 2.3)}<circle cx="520" cy="380" r="240" fill="url(#luz)" opacity=".8"/>${pessoa(480, 514, 3.2, { ...FILEMOM, braco: "abraco" })}${pessoa(560, 514, 3.1, { ...ONESIMO, vira: -1, braco: "abraco" })}${pessoa(330, 512, 2.8, { ...APIA, braco: "alto" })}${pessoa(760, 512, 2.8, { ...TIQUICO, vira: -1, braco: "frente" })}${carta(652, 326, 0.9)}${arvore(890, 440, 1.7)}`),

  "PHM-irmaos": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${sala("#d0a06a")}${janela(410, 70, 150, 120)}<circle cx="480" cy="330" r="380" fill="url(#luz)" opacity=".95"/>${sentado(250, 510, 3, { ...FILEMOM_SENTADO })}${sentado(710, 510, 3, { ...ONESIMO_SENTADO, vira: -1 })}${mesa(380, 430, 200, 78)}${pao(480, 424, 1.9)}${calice(416, 430, 1.1)}${calice(544, 430, 1.1)}${pessoa(850, 512, 2.7, { ...APIA, vira: -1 })}${lampada(110, 430)}`),

  "PHM-conta": () => quadro(degrade("madeira", [[0, "#9a6a3c"], [1, "#6a4424"]]) + luz(),
    `<rect width="960" height="540" fill="url(#madeira)"/><path d="M0 130H960M0 270H960M0 410H960" stroke="#4a2c14" stroke-width="4" opacity=".6"/><circle cx="560" cy="250" r="430" fill="url(#luz)" opacity=".7"/><g transform="rotate(-6 250 270)"><path d="M90 130H410V420H90z" fill="#5a3518"/><path d="M112 152H388V398H112z" fill="#2a2018"/><path d="${repetir(4, (i) => `M136 ${196 + i * 50}h${150 - i * 14}`)}" stroke="#e6d3a8" stroke-width="6"/><path d="${repetir(4, (i) => `M320 ${184 + i * 50}v24M334 ${184 + i * 50}v24M348 ${184 + i * 50}v24`)}" stroke="#e6d3a8" stroke-width="5"/><path d="M124 380L378 168" stroke="#c43a30" stroke-width="13" stroke-linecap="round" opacity=".9"/></g><g transform="rotate(4 670 250)"><path d="M490 90H850V410H490z" fill="#f6ead0" stroke="#c9b48a" stroke-width="3"/><path d="M480 80H860V98H480zM480 402H860V420H480z" fill="#c99a5a"/><path d="${repetir(6, (i) => `M524 ${136 + i * 28}h${i === 5 ? 180 : 290}`)}" stroke="#8a7350" stroke-width="4"/><text x="524" y="352" font-family="Georgia, serif" font-size="40" font-weight="700" fill="#3a2418" letter-spacing="4">ΠΑΥΛΟΣ</text></g><path d="M960 540V430Q880 380 800 372L736 356Q716 352 716 364Q718 376 742 382L780 400Q770 420 800 440Q850 480 860 540z" fill="#b07a50"/><path d="M960 540V424Q920 400 884 392L852 540z" fill="#35588a"/><path d="M724 344L820 250" stroke="#5a3b20" stroke-width="8" stroke-linecap="round"/>${[[120, 480], [160, 492], [140, 470], [210, 484], [250, 496], [232, 474]].map(([x, y]) => moeda(x, y)).join("")}`),

  "PHM-quarto": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${sala("#d0a06a")}${janela(180, 76, 170, 140)}<circle cx="420" cy="320" r="380" fill="url(#luz)" opacity=".95"/><path d="M200 420H560V446H200zM210 446V510H228V446zM532 446V510H550V446z" fill="#7a4c28"/><path d="M204 392H556V422H204z" fill="#efe6d2"/><path d="M300 386H556V424H300z" fill="#35588a"/><path d="M340 386V424M400 386V424M460 386V424M520 386V424" stroke="#e8c25a" stroke-width="5"/><path d="M208 372Q250 360 288 374V396H208z" fill="#fdfaf0" stroke="#d8ccb0"/>${pessoa(640, 512, 3, { ...APIA, vira: -1, braco: "frente" })}${pessoa(780, 512, 3, { ...FILEMOM, vira: -1 })}${mesa(70, 440, 90, 66)}${lampada(114, 436)}${vaso(880, 512, 1.4)}`),
};
