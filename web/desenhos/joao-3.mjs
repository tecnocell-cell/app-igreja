import { CEU_DIA, CEU_NOITE, CEU_TARDE, ajoelhado, arvore, casa, ceu, degrade, estrelas, luzSol, morro, nuvem, parede, pessoa, quadro, sala, sentado, sol } from "./traco.mjs";
import { luz, relva, vaso } from "./jo-a-proverbios.mjs";
import { lampada } from "./samuel.mjs";
import { crianca, pao } from "./mateus.mjs";
import { janela, mesa } from "./corintios.mjs";

const HOMEM = { tunica: "#e6d3a8", manto: "#7a3f5a", cabelo: "#33231a", barba: "#33231a" };
const OUTRO = { tunica: "#cfd9e9", manto: "#7a5a3a", cabelo: "#6a5a4a", barba: "#6a5a4a" };
const IDOSO = { tunica: "#cfe0c4", manto: "#8a4a2c", cabelo: "#d8d2c8", barba: "#d8d2c8" };
const MULHER = { tunica: "#f3dfe2", manto: "#7a3f5a", pano: "#e6cfd8", barba: "" };
const MOCA = { tunica: "#e9d3b0", manto: "#35588a", pano: "#cfdde6", barba: "" };
const JOAO = { tunica: "#e8e0cc", manto: "#3a5a8a", cabelo: "#e6e0d4", barba: "#e6e0d4" };
const GAIO = { tunica: "#f0e6d0", manto: "#2f7a5a", cabelo: "#4a3222", barba: "#4a3222" };
const DIOTREFES = { tunica: "#f4e8d0", manto: "#8a2a3a", cabelo: "#2a1c14", barba: "#2a1c14" };
const DEMETRIO = { tunica: "#e4e8ec", manto: "#b0762c", cabelo: "#33231a", barba: "#33231a" };
const trouxa = (x, y) => `<path d="M${x - 38} ${y}Q${x - 56} ${y - 42} ${x - 16} ${y - 66}Q${x - 22} ${y - 80} ${x - 12} ${y - 88}H${x + 14}Q${x + 24} ${y - 80} ${x + 18} ${y - 66}Q${x + 58} ${y - 42} ${x + 40} ${y}z" fill="#a87a4a" stroke="#6a4424" stroke-width="3"/><path d="M${x - 18} ${y - 66}Q${x + 1} ${y - 56} ${x + 20} ${y - 66}" stroke="#5a3418" stroke-width="6" fill="none"/>`;
const portal = (x, y, l, a, dentro) => `<path d="M${x} ${y}V${y - a}H${x + l}V${y}z" fill="${dentro}"/><path d="M${x - 8} ${y}V${y - a - 8}H${x + l + 8}V${y}" stroke="#7a4c28" stroke-width="16" fill="none"/>`;

export const cenas = {
  "3JO-carta": () => quadro(parede() + luz() + degrade("ceu", CEU_TARDE),
    `${sala("#c39466")}${janela(90, 80, 160, 140)}<circle cx="520" cy="340" r="360" fill="url(#luz)" opacity=".95"/>${sentado(620, 510, 3.3, { ...JOAO, vira: -1 })}${mesa(270, 420, 290, 88)}<path d="M384 416L402 392H506L524 416z" fill="#f6ead0" stroke="#c9b48a"/><path d="M418 401h78M412 409h92" stroke="#8a7350" stroke-width="3"/><path d="M508 349L488 397" stroke="#7a9a4a" stroke-width="5" stroke-linecap="round"/><path d="M316 420v-22h28v22z" fill="#2a2430"/><path d="M312 398h36" stroke="#4a4250" stroke-width="6"/>${lampada(800, 512)}${vaso(890, 512, 1.7)}`),

  "3JO-relato": () => quadro(parede() + luz(),
    `${sala("#c99a68")}<circle cx="430" cy="340" r="370" fill="url(#luz)" opacity=".95"/>${pessoa(400, 512, 3, { ...DEMETRIO, braco: "frente" })}${pessoa(290, 512, 2.9, { ...OUTRO, braco: "frente" })}${trouxa(180, 512)}${sentado(660, 520, 2.8, { ...JOAO, vira: -1 })}${sentado(790, 520, 2.5, { ...MULHER, vira: -1 })}${sentado(900, 520, 2.4, { ...HOMEM, vira: -1 })}${lampada(540, 512)}`),

  "3JO-saude": () => quadro(parede() + luz() + degrade("ceu", [[0, "#f0a868"], [1, "#fff0c0"]]),
    `${sala("#c99a68")}${janela(560, 70, 230, 180)}<path d="M570 250H780L640 512H240z" fill="#fff6cc" opacity=".35"/><circle cx="430" cy="370" r="320" fill="url(#luz)" opacity=".9"/>${ajoelhado(420, 512, 3.4, { ...JOAO })}${vaso(150, 512, 1.7)}<path d="M700 512V440H860V512z" fill="#8a5a30" stroke="#5a3820" stroke-width="4"/><path d="M730 440q0 -20 20 -20h66q20 0 20 20z" fill="#f6ead0" stroke="#b99a66" stroke-width="3"/>`),

  "3JO-gaio": () => quadro(degrade("ceu", CEU_TARDE) + luz() + degrade("rua", [[0, "#dcc090"], [1, "#a08058"]]),
    `${ceu()}${morro(340, 40, "#8a7a5a", 6)}<path d="M500 412V110H960V412z" fill="#dcbc8a"/><path d="M480 110H960V86H480z" fill="#b8905c"/><path d="M850 180h60v60h-60z" fill="#ffd88a" stroke="#7a4c28" stroke-width="8"/><path d="M0 408H960V540H0z" fill="url(#rua)"/>${portal(640, 412, 150, 242, "#ffdc98")}<circle cx="640" cy="330" r="230" fill="url(#luz)"/>${pessoa(610, 512, 3.1, { ...GAIO, vira: -1, braco: "abraco" })}${pessoa(750, 512, 2.8, { ...MULHER, vira: -1 })}${crianca(840, 514, 2, "#8aa86a", { vira: -1, braco: "alto" })}${pessoa(400, 512, 2.9, { ...DEMETRIO, braco: "frente" })}${pessoa(280, 512, 2.8, { ...OUTRO })}${trouxa(160, 512)}`),

  "3JO-partida": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva() + luz(),
    `${ceu()}${sol(780, 100, 320)}${nuvem(420, 80, 1.2)}${morro(330, 50, "#9ab070", 6)}<path d="M0 384Q480 356 960 384V540H0z" fill="url(#relva)"/>${casa(120, 420, 1.8)}<path d="M120 540Q400 450 620 430T860 370L892 372Q760 440 690 474T560 540z" fill="#ecd8a8"/><circle cx="640" cy="330" r="230" fill="url(#luz)" opacity=".7"/>${pessoa(660, 480, 2.6, { ...DEMETRIO, cajado: true })}${pessoa(560, 500, 2.7, { ...OUTRO, cajado: true })}${pessoa(290, 516, 3, { ...GAIO, braco: "alto" })}${pessoa(180, 516, 2.8, { ...MULHER, braco: "alto" })}${crianca(390, 516, 2, "#e0a860", { braco: "alto" })}`),

  "3JO-diotrefes": () => quadro(degrade("ceu", CEU_NOITE) + luz() + degrade("rua", [[0, "#6a6058"], [1, "#38322e"]]),
    `${ceu()}${estrelas(70, 260)}${morro(340, 40, "#2e3648", 6)}<path d="M460 412V110H960V412z" fill="#8a7458"/><path d="M440 110H960V86H440z" fill="#6a5440"/><path d="M850 180h60v60h-60z" fill="#ffd88a" stroke="#4a3020" stroke-width="8"/><path d="M0 408H960V540H0z" fill="url(#rua)"/>${portal(600, 412, 160, 242, "#f0b860")}<circle cx="670" cy="330" r="190" fill="url(#luz)" opacity=".8"/>${pessoa(620, 512, 3.2, { ...DIOTREFES, vira: -1, braco: "frente" })}${pessoa(780, 512, 2.8, { ...HOMEM, vira: -1 })}${pessoa(360, 512, 2.8, { ...DEMETRIO })}${pessoa(250, 512, 2.8, { ...OUTRO })}${trouxa(130, 512)}`),

  "3JO-imitar": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${sala("#c99a68")}${janela(90, 80, 170, 140)}<circle cx="480" cy="350" r="360" fill="url(#luz)" opacity=".95"/>${sentado(720, 512, 2.9, { ...IDOSO, vira: -1 })}${pessoa(430, 512, 3.2, { ...GAIO, braco: "frente" })}${pao(532, 296, 1.7)}${crianca(290, 514, 2.4, "#e0a860", { braco: "frente" })}${pao(368, 350, 1.3)}${vaso(880, 512, 1.6)}${lampada(140, 512)}`),

  "3JO-demetrio": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("rua", [[0, "#ecd6a8"], [1, "#b8976a"]]) + luz(),
    `${ceu()}${sol(480, 90, 330)}${casa(150, 410, 1.8)}${casa(830, 410, 1.9)}<path d="M0 402H960V540H0z" fill="url(#rua)"/><circle cx="480" cy="350" r="260" fill="url(#luz)" opacity=".9"/>${pessoa(480, 512, 3.2, { ...DEMETRIO })}${pessoa(280, 512, 2.8, { ...MULHER, braco: "frente" })}${pessoa(170, 512, 2.8, { ...HOMEM, braco: "frente" })}${pessoa(680, 512, 2.8, { ...MOCA, vira: -1, braco: "frente" })}${pessoa(800, 512, 2.8, { ...IDOSO, vira: -1, braco: "frente" })}`),

  "3JO-amigos": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva() + luz(),
    `${ceu()}${sol(200, 90, 300)}${nuvem(620, 80, 1.4)}${morro(340, 40, "#9ab070", 6)}${casa(840, 410, 1.8)}<path d="M0 396Q480 378 960 396V540H0z" fill="url(#relva)"/><circle cx="420" cy="360" r="280" fill="url(#luz)" opacity=".85"/>${pessoa(330, 512, 3.1, { ...JOAO, braco: "abraco" })}${pessoa(470, 512, 3.1, { ...GAIO, vira: -1, braco: "abraco" })}${pessoa(610, 512, 2.8, { ...MULHER, vira: -1 })}${crianca(700, 514, 2.1, "#e0a860", { vira: -1, braco: "alto" })}${pessoa(790, 512, 2.8, { ...HOMEM, vira: -1, braco: "alto" })}${arvore(100, 430, 1.7)}${pessoa(210, 512, 2.7, { ...DEMETRIO })}`),
};
