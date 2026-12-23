import { CEU_DIA, CEU_TARDE, areia, arvore, casa, ceu, colunas, degrade, luzSol, morro, nuvem, parede, pessoa, quadro, raios, repetir, rolo, sala, sentado, sol } from "./traco.mjs";
import { agua, luz, relva, vaso } from "./jo-a-proverbios.mjs";
import { lampada } from "./samuel.mjs";
import { barco, bebe, crianca, pao } from "./mateus.mjs";
import { PAULO, janela, mesa, temploGrego } from "./corintios.mjs";
import { TITO, bolsa } from "./corintios-2.mjs";

const TITO_SENTADO = { ...TITO, pano: "#6a4a2a" };
const JOVEM = { tunica: "#d9e4ea", manto: "#35588a", cabelo: "#33231a", barba: "" };
const APOLO = { tunica: "#efe3c4", manto: "#5a3f7a", cabelo: "#33231a", barba: "#33231a" };

const HOMEM = { tunica: "#e6d3a8", manto: "#7a3f5a", cabelo: "#33231a", barba: "#33231a" };
const OUTRO = { tunica: "#cfd9e9", manto: "#7a5a3a", cabelo: "#6a5a4a", barba: "#6a5a4a" };
const IDOSO = { tunica: "#cfe0c4", manto: "#8a4a2c", cabelo: "#d8d2c8", barba: "#d8d2c8" };
const MULHER = { tunica: "#f3dfe2", manto: "#7a3f5a", pano: "#e6cfd8", barba: "" };
const MOCA = { tunica: "#e9d3b0", manto: "#35588a", pano: "#cfdde6", barba: "" };
const VIUVA = { tunica: "#d8d2d8", manto: "#4a4458", pano: "#5a5468", barba: "" };
/** Folha de carta aberta. */
const carta = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-30 -20H30V24H-30z" fill="#f6ead0" stroke="#c9b48a"/><path d="M-34 -24H34V-17H-34zM-34 21H34V28H-34z" fill="#c99a5a"/><path d="M-22 -8H22M-22 0H22M-22 8H14" stroke="#8a7350" stroke-width="2.500"/></g>`;
/** Ilha com montanhas ao fundo e mar na frente. */
const ilha = (y) => `<path d="M0 ${y}L90 ${y - 70}L170 ${y - 40}L290 ${y - 150}L380 ${y - 80}L470 ${y - 120}L600 ${y - 30}L720 ${y}z" fill="#8f9a86"/><path d="M290 ${y - 150}L330 ${y - 117}L300 ${y - 110}L262 ${y - 124}z" fill="#f4f6f4"/><path d="M0 ${y}Q180 ${y - 40} 380 ${y - 18}T760 ${y}z" fill="#a3b888"/>`;
const jarro = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-14 0Q-34 -28 -10 -52V-66H10V-52Q34 -28 14 0z" fill="#b8562f"/><path d="M12 -58Q36 -50 22 -26" stroke="#8a3f22" stroke-width="5" fill="none"/></g>`;

export const cenas = {
  "TIT-creta": () => quadro(degrade("ceu", CEU_DIA) + agua() + areia() + luzSol(),
    `${ceu()}${sol(800, 90, 300)}${nuvem(620, 70, 1.2)}${ilha(330)}<path d="M0 326H960V540H0z" fill="url(#agua)"/><path d="M420 352h90M600 372h120M820 350h90" stroke="#eaf6f8" stroke-width="4" opacity=".7"/>${barco(760, 432, 1.35, { vela: true })}<path d="M0 420Q260 396 520 440T960 500V540H0z" fill="url(#areia)"/>${casa(90, 420, 1.2)}${pessoa(300, 514, 3.1, { ...TITO, braco: "frente" })}${pessoa(490, 516, 3.1, { ...PAULO, vira: -1, braco: "alto" })}${bolsa(556, 440, 1.3)}`),

  "TIT-ler": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA) + agua(),
    `${sala("#cf9f68")}${janela(100, 76, 260, 150, `<path d="M100 200L160 150L210 172L270 130L360 200z" fill="#8f9a86"/><path d="M100 196H360V226H100z" fill="url(#agua)"/>`)}<circle cx="540" cy="320" r="360" fill="url(#luz)" opacity=".9"/>${sentado(440, 510, 3.1, { ...TITO_SENTADO })}${mesa(570, 430, 170, 76)}${carta(630, 400, 1.6)}${lampada(716, 424)}${pessoa(840, 514, 2.9, { ...HOMEM, vira: -1 })}${vaso(120, 512, 1.4)}`),

  "TIT-presbiteros": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + relva() + luz(),
    `${ceu()}${sol(140, 180, 320)}${morro(310, 60, "#8f9a86", 5)}<path d="M0 384Q480 356 960 384V540H0z" fill="url(#relva)"/>${casa(150, 400, 1.4)}${casa(300, 384, 1, "#dcbf8c")}${casa(850, 404, 1.5)}${casa(720, 382, 0.9, "#dcbf8c")}<circle cx="480" cy="360" r="260" fill="url(#luz)" opacity=".7"/>${pessoa(380, 514, 3.1, { ...TITO, braco: "frente" })}${pessoa(530, 514, 3, { ...IDOSO, vira: -1 })}${pessoa(640, 512, 2.9, { ...OUTRO, vira: -1 })}${pessoa(745, 510, 2.8, { ...HOMEM, vira: -1 })}${pessoa(230, 510, 2.7, { ...MULHER })}${crianca(160, 514, 1.8)}`),

  "TIT-engano": () => quadro(parede("#6a5140", "#a88a6a") + luz() + degrade("ceu", CEU_TARDE),
    `${sala("#a87a4e")}${janela(420, 74, 130, 110)}<circle cx="300" cy="330" r="260" fill="url(#luz)" opacity=".6"/>${pessoa(260, 514, 3.1, { tunica: "#efe3c4", manto: "#5a1f3a", cabelo: "#33231a", barba: "#33231a", braco: "frente" })}${mesa(340, 440, 130, 66)}<g fill="#e8b83e" stroke="#8a5f12" stroke-width="2"><ellipse cx="380" cy="434" rx="13" ry="5"/><ellipse cx="380" cy="427" rx="13" ry="5"/><ellipse cx="380" cy="420" rx="13" ry="5"/><ellipse cx="412" cy="434" rx="13" ry="5"/><ellipse cx="412" cy="427" rx="13" ry="5"/><ellipse cx="438" cy="435" rx="13" ry="5"/></g>${pessoa(620, 514, 2.9, { ...HOMEM, vira: -1, braco: "alto" })}${pessoa(750, 512, 2.8, { ...MULHER, braco: "frente" })}${pessoa(870, 512, 2.8, { ...JOVEM, vira: 1, costas: true })}${crianca(690, 516, 1.6, "#dcb06f", { vira: -1 })}${vaso(110, 512, 1.4)}`),

  "TIT-idades": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva() + luz(),
    `${ceu()}${sol(160, 90, 300)}${nuvem(640, 66, 1.2)}${morro(320, 50, "#a3b888", 6)}<path d="M0 386Q480 360 960 386V540H0z" fill="url(#relva)"/>${casa(860, 410, 1.7)}${arvore(130, 430, 1.9)}<circle cx="480" cy="380" r="270" fill="url(#luz)" opacity=".7"/>${sentado(330, 512, 2.7, { ...VIUVA, pano: "#d8d2c8" })}${sentado(610, 512, 2.7, { ...MOCA, vira: -1 })}${bebe(556, 420, 1.7)}${crianca(450, 516, 1.7, "#dcb06f")}${pessoa(760, 512, 2.7, { ...MULHER, vira: -1 })}`),

  "TIT-jovens": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(780, 150, 340)}${morro(320, 50, "#8f9a86", 6)}<path d="M0 386Q480 366 960 386V540H0z" fill="url(#areia)"/>${casa(140, 410, 1.7)}<path d="M150 300L230 512M190 296L270 512M166 344L206 340M184 392L224 388M202 440L242 436M220 484L260 480" stroke="#7a4c28" stroke-width="8" stroke-linecap="round"/>${pessoa(370, 514, 3.1, { ...TITO, braco: "frente" })}<path d="M430 300l88 44" stroke="#7a4c28" stroke-width="14" stroke-linecap="round"/>${pessoa(580, 514, 3, { ...JOVEM, vira: -1, braco: "frente" })}${pessoa(710, 512, 2.9, { tunica: "#e6d3a8", manto: "", cabelo: "#5a4030", barba: "", vira: -1, braco: "abraco" })}<path d="M800 512l130 -14M806 496l120 -12M816 482l100 -10" stroke="#8a5a34" stroke-width="13" stroke-linecap="round"/>`),

  "TIT-graca": () => quadro(degrade("ceu", [[0, "#2a3a6a"], [0.5, "#c98a7a"], [1, "#ffe9b8"]]) + luzSol() + relva() + luz(),
    `${ceu()}${sol(480, 320, 520)}${raios(480, 320, 40, "#fffbe0", 0.42, 900)}${morro(350, 40, "#7f8f6a", 6)}<path d="M0 400Q480 370 960 400V540H0z" fill="url(#relva)"/>${pessoa(130, 512, 2.7, { ...IDOSO, braco: "frente" })}${pessoa(240, 514, 2.8, { ...MULHER })}${crianca(320, 516, 1.8, "#dcb06f", { braco: "alto" })}${pessoa(420, 514, 2.9, { ...JOVEM, braco: "alto" })}${pessoa(550, 514, 2.9, { ...MOCA, vira: -1, braco: "alto" })}${pessoa(660, 514, 2.8, { tunica: "#cdbb96", manto: "", cabelo: "#1a1412", barba: "#1a1412", pele: "#6a4028", vira: -1 })}${pessoa(760, 514, 2.8, { ...HOMEM, vira: -1, braco: "frente" })}${pessoa(860, 512, 2.7, { ...VIUVA, vira: -1 })}`),

  "TIT-esperanca": () => quadro(degrade("ceu", [[0, "#7aa0d0"], [0.6, "#ffe0a0"], [1, "#fff3cf"]]) + luzSol() + luz() + relva() + agua(),
    `${ceu()}${sol(620, 130, 460)}${raios(620, 130, 36, "#fffef0", 0.5, 900)}${nuvem(440, 150, 1.6, "#fff6e0")}${nuvem(800, 150, 1.6, "#fff6e0")}${nuvem(620, 200, 1.7, "#ffffff")}<path d="M0 370H960V540H0z" fill="url(#agua)"/><path d="M0 420Q300 380 560 440T960 470V540H0z" fill="url(#relva)"/>${pessoa(200, 512, 2.9, { ...HOMEM, braco: "alto" })}${pessoa(320, 514, 2.8, { ...MULHER, braco: "alto" })}${crianca(400, 516, 1.8, "#a7c4d8", { braco: "alto" })}`),

  "TIT-antes": () => quadro(degrade("ceu", [[0, "#3a3f55"], [0.7, "#8a6a66"], [1, "#b89080"]]) + degrade("chao", [[0, "#8a7666"], [1, "#54443c"]]),
    `${ceu()}${nuvem(220, 80, 2, "#4a4a5c", 0.9)}${nuvem(680, 70, 2.2, "#4a4a5c", 0.9)}${casa(150, 400, 1.5, "#a89274")}${casa(830, 400, 1.6, "#a89274")}<path d="M0 384H960V540H0z" fill="url(#chao)"/>${pessoa(370, 512, 3, { ...HOMEM, braco: "alto" })}${pessoa(540, 512, 3, { ...OUTRO, vira: -1, braco: "alto" })}${pessoa(690, 510, 2.8, { ...MOCA, costas: true })}${pessoa(220, 510, 2.8, { ...JOVEM, vira: -1, costas: true })}<path d="M446 516q14 -26 34 -4M430 520h62" stroke="#a8623a" stroke-width="9" fill="none" stroke-linecap="round"/>`),

  "TIT-banho": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva() + agua() + luz() + degrade("jorro", [[0, "#ffffff"], [1, "#8fd0e0"]]),
    `${ceu()}${sol(480, 60, 420)}${raios(480, 60, 34, "#fffbe0", 0.42, 900)}${morro(300, 50, "#a3b888", 6)}<path d="M0 356Q480 336 960 356V540H0z" fill="url(#relva)"/><path d="M420 150Q480 128 540 150L570 440H390z" fill="url(#jorro)" opacity=".75"/><path d="M438 160L418 430M470 146L464 430M504 146L510 430M528 158L546 430" stroke="#fff" stroke-width="5" opacity=".85"/>${pessoa(480, 486, 3.1, { tunica: "#fdfaf0", manto: "", cabelo: "#4a2c18", barba: "#4a2c18", braco: "alto" })}<path d="M180 450Q320 416 480 440T790 450Q860 500 760 540H220Q110 500 180 450z" fill="url(#agua)" opacity=".94"/><path d="M280 474h110M560 476h120M400 508h170" stroke="#eaf6f8" stroke-width="4"/>${arvore(130, 420, 1.7)}`),

  "TIT-disputa": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(150, 90, 280)}${temploGrego(700, 340, 1.4)}<path d="M0 356H960V540H0z" fill="url(#areia)"/>${casa(130, 380, 1.2)}${pessoa(620, 512, 2.8, { ...HOMEM, braco: "alto" })}${rolo(690, 330, 1.2)}${pessoa(770, 512, 2.8, { ...OUTRO, vira: -1, braco: "alto" })}${pessoa(880, 512, 2.7, { ...APOLO, vira: -1, braco: "frente" })}${pessoa(330, 514, 3.1, { ...TITO, vira: -1, braco: "frente" })}${sentado(170, 514, 2.4, { ...VIUVA })}${pao(246, 404, 1.3)}`),

  "TIT-viagem": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + agua() + areia(),
    `${ceu()}${sol(180, 90, 300)}${nuvem(520, 64, 1.2)}<path d="M0 330H960V540H0z" fill="url(#agua)"/><path d="M60 356h100M330 372h120" stroke="#eaf6f8" stroke-width="4" opacity=".7"/>${barco(790, 430, 1.35, { vela: true })}<path d="M0 430Q300 404 560 440T960 494V540H0z" fill="url(#areia)"/>${casa(80, 430, 1.2)}${pessoa(230, 514, 3, { ...TITO, braco: "frente" })}${bolsa(306, 432, 1.5)}${pessoa(400, 516, 3, { ...APOLO, vira: -1, braco: "frente" })}${pessoa(530, 516, 2.9, { tunica: "#cfd9e9", manto: "#7a5a3a", cabelo: "#8a8078", barba: "#8a8078", vira: -1, cajado: true })}${pessoa(120, 512, 2.7, { ...MULHER, braco: "frente" })}${pao(194, 402, 1.2)}${jarro(640, 520, 1)}${jarro(690, 524, 0.9)}`),
};
