import { CEU_DIA, CEU_NOITE, CEU_TARDE, arvore, casa, ceu, degrade, feixe, fogo, luzSol, morro, nuvem, parede, pessoa, quadro, repetir, sala, sentado, sol } from "./traco.mjs";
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
const porta = (x, y, l, a) => `<path d="M${x} ${y}V${y - a}H${x + l}V${y}z" fill="#3a2414"/><path d="M${x - 8} ${y}V${y - a - 8}H${x + l + 8}V${y}" stroke="#7a4c28" stroke-width="16" fill="none"/>`;
const maoCarta = (x, y) => `<path d="M${x - 24} ${y - 14}h48v28h-48z" fill="#f6ead0" stroke="#b99a66" stroke-width="3"/><circle cx="${x}" cy="${y + 3}" r="6" fill="#a8322a"/>`;

export const cenas = {
  "2JO-carta": () => quadro(parede() + luz(),
    `${sala("#b98a5c")}<circle cx="500" cy="340" r="360" fill="url(#luz)" opacity=".95"/>${sentado(330, 510, 3.3, { ...JOAO })}${mesa(420, 420, 300, 88)}<path d="M430 416L446 392H560L578 416z" fill="#f6ead0" stroke="#c9b48a"/><path d="M458 401h84M452 409h98" stroke="#8a7350" stroke-width="3"/><path d="M442 349L462 397" stroke="#5a3b20" stroke-width="5" stroke-linecap="round"/><path d="M612 420v-22h28v22z" fill="#2a2430"/><path d="M608 398h36" stroke="#4a4250" stroke-width="6"/>${lampada(760, 512)}${vaso(120, 512, 1.7)}<path d="M820 300H930M820 400H930" stroke="#7a4c28" stroke-width="10"/>${[838, 862, 886, 910].map((x) => `<circle cx="${x}" cy="284" r="11" fill="#e8d6ac" stroke="#a88a5a" stroke-width="3"/>`).join("")}${[846, 872, 898].map((x) => `<circle cx="${x}" cy="384" r="11" fill="#e8d6ac" stroke="#a88a5a" stroke-width="3"/>`).join("")}`),

  "2JO-senhora": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("rua", [[0, "#ecd6a8"], [1, "#b8976a"]]) + luz(),
    `${ceu()}${sol(130, 90, 280)}${nuvem(330, 100, 1.2)}<path d="M520 410V130H960V410z" fill="#e2c698"/><path d="M500 130H960V106H500z" fill="#c8a068"/><path d="M560 180h60v60h-60z" fill="#5a3a22"/><path d="M0 406H960V540H0z" fill="url(#rua)"/>${porta(730, 410, 120, 220)}<circle cx="560" cy="380" r="240" fill="url(#luz)" opacity=".7"/>${pessoa(280, 512, 2.9, { ...HOMEM, braco: "frente", pano: "#d8c8a0" })}${maoCarta(382, 316)}${pessoa(600, 512, 3, { ...MULHER, vira: -1, braco: "frente" })}${crianca(720, 514, 2.2, "#e0a860", { vira: -1 })}${crianca(810, 514, 1.9, "#8aa86a", { vira: -1 })}${arvore(90, 430, 1.6)}`),

  "2JO-igreja": () => quadro(parede() + luz() + degrade("ceu", CEU_NOITE),
    `${sala("#c99a68")}${janela(60, 80, 130, 120)}<circle cx="480" cy="340" r="380" fill="url(#luz)" opacity=".95"/>${pessoa(480, 500, 3, { ...IDOSO, braco: "frente" })}<path d="M560 290h46v34h-46z" fill="#f6ead0" stroke="#b99a66" stroke-width="3"/><path d="M568 300h30M568 308h30M568 316h20" stroke="#8a7350" stroke-width="2.5"/>${sentado(230, 520, 2.5, { ...MULHER })}${sentado(110, 520, 2.4, { ...MOCA })}${sentado(740, 520, 2.5, { ...HOMEM, vira: -1 })}${sentado(870, 520, 2.4, { ...OUTRO, vira: -1 })}${crianca(340, 520, 1.8, "#e0a860")}${lampada(650, 512)}`),

  "2JO-verdade": () => quadro(degrade("ceu", CEU_TARDE) + luz() + relva(),
    `${ceu()}${morro(340, 44, "#8a8a5a", 6)}<path d="M0 392Q480 374 960 392V540H0z" fill="url(#relva)"/>${arvore(790, 440, 2.4)}<circle cx="430" cy="350" r="270" fill="url(#luz)" opacity=".95"/><path d="M190 500q10 -46 60 -46H620q50 0 60 46z" fill="#8a8076" stroke="#5e564e" stroke-width="4"/>${sentado(330, 500, 3, { ...IDOSO })}${sentado(570, 500, 3, { ...HOMEM, vira: -1 })}<path d="M412 336h70v44h-70z" fill="#f6ead0" stroke="#b99a66" stroke-width="3"/><path d="M422 348h50M422 358h50M422 368h34" stroke="#8a7350" stroke-width="3"/>`),

  "2JO-caminho": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva() + luz(),
    `${ceu()}${sol(760, 110, 330)}${nuvem(200, 90, 1.4)}${morro(330, 50, "#9ab070", 6)}<path d="M0 380Q480 350 960 380V540H0z" fill="url(#relva)"/><path d="M120 540Q360 450 560 430T780 366L812 368Q700 440 640 470T520 540z" fill="#ecd8a8"/><circle cx="760" cy="300" r="200" fill="url(#luz)" opacity=".8"/>${pessoa(270, 520, 2.9, { ...HOMEM, braco: "frente" })}${pessoa(400, 500, 2.7, { ...MOCA, braco: "frente" })}${crianca(510, 486, 2, "#e0a860", { braco: "frente" })}${pessoa(600, 460, 2.1, { ...MULHER, braco: "frente" })}${arvore(90, 420, 1.5)}${arvore(880, 440, 1.7)}`),

  "2JO-enganador": () => quadro(degrade("ceu", CEU_TARDE) + luz() + degrade("rua", [[0, "#d8bc8c"], [1, "#957450"]]),
    `${ceu()}${casa(170, 410, 1.8)}${casa(820, 410, 1.9)}<path d="M0 400H960V540H0z" fill="url(#rua)"/><circle cx="430" cy="350" r="260" fill="url(#luz)" opacity=".6"/>${pessoa(430, 512, 3.1, { tunica: "#f4e8d0", manto: "#7a2a5a", cabelo: "#2a1c14", barba: "#2a1c14", braco: "alto" })}${pessoa(610, 512, 2.8, { ...MOCA, vira: -1 })}${pessoa(710, 512, 2.8, { ...HOMEM, vira: -1 })}${pessoa(240, 512, 2.8, { ...MULHER })}${crianca(150, 514, 2, "#8aa86a")}`),

  "2JO-colheita": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("campo", [[0, "#e8c860"], [1, "#b08a30"]]) + luz(),
    `${ceu()}${sol(200, 90, 300)}${morro(330, 40, "#a8b070", 6)}<path d="M0 380Q480 362 960 380V540H0z" fill="url(#campo)"/>${repetir(48, (i) => `<path d="M${(i * 41) % 960} ${430 + (i % 4) * 12}v-58" stroke="#c89a30" stroke-width="3"/><path d="M${(i * 41) % 960} ${376 + (i % 4) * 12}q-7 -14 0 -28q7 14 0 28z" fill="#f0cc58"/>`)}<path d="M0 470Q480 452 960 470V540H0z" fill="#b8923e"/><circle cx="520" cy="360" r="240" fill="url(#luz)" opacity=".8"/>${pessoa(340, 516, 3, { ...HOMEM, braco: "frente" })}${pessoa(700, 516, 2.9, { ...MULHER, vira: -1, braco: "frente" })}${feixe(470, 516, 1.6)}${feixe(560, 520, 1.6)}${crianca(830, 516, 2, "#8aa86a", { vira: -1 })}`),

  "2JO-porta": () => quadro(degrade("ceu", CEU_TARDE) + luz() + degrade("rua", [[0, "#d8bc8c"], [1, "#957450"]]),
    `${ceu()}${morro(340, 40, "#8a7a5a", 6)}<path d="M480 412V110H960V412z" fill="#d8b888"/><path d="M460 110H960V86H460z" fill="#b8905c"/><path d="M850 180h60v60h-60z" fill="#ffd88a" stroke="#7a4c28" stroke-width="8"/><path d="M0 408H960V540H0z" fill="url(#rua)"/><path d="M620 412V170H770V412z" fill="#ffdc98"/><path d="M612 412V162H778V412" stroke="#7a4c28" stroke-width="16" fill="none"/><circle cx="690" cy="330" r="190" fill="url(#luz)"/>${pessoa(660, 512, 3, { ...MULHER, vira: -1, braco: "frente" })}${pessoa(780, 512, 2.9, { ...IDOSO, vira: -1 })}${pessoa(340, 512, 3, { tunica: "#f4e8d0", manto: "#7a2a5a", cabelo: "#2a1c14", barba: "#2a1c14" })}<path d="M214 512Q196 470 236 446Q230 432 240 424H266Q276 432 270 446Q310 470 292 512z" fill="#a87a4a" stroke="#6a4424" stroke-width="3"/><path d="M234 446Q253 456 272 446" stroke="#5a3418" stroke-width="6" fill="none"/>`),

  "2JO-hospede": () => quadro(parede() + luz() + degrade("ceu", CEU_NOITE),
    `${sala("#c99a68")}${janela(70, 80, 140, 130)}<circle cx="480" cy="350" r="360" fill="url(#luz)" opacity=".95"/>${sentado(300, 512, 3, { ...HOMEM })}${sentado(690, 512, 3, { ...IDOSO, vira: -1 })}${mesa(410, 430, 180, 82)}${pao(460, 422, 1.7)}${pao(520, 422, 1.7)}${pessoa(840, 512, 2.8, { ...MULHER, vira: -1, braco: "frente" })}${vaso(752, 330, 0.7)}${lampada(140, 512)}`),

  "2JO-papel": () => quadro(parede() + luz() + degrade("tampo", [[0, "#a8703c"], [1, "#6a4020"]]),
    `<path d="M0 0H960V540H0z" fill="url(#parede)"/><circle cx="480" cy="250" r="430" fill="url(#luz)" opacity=".95"/><path d="M0 330H960V540H0z" fill="url(#tampo)"/><path d="M0 380H960M0 440H960M0 500H960" stroke="#5a3418" stroke-width="3" opacity=".5"/><path d="M250 480L310 330H650L690 480z" fill="#f2e2b8" stroke="#b99a66" stroke-width="3"/>${repetir(12, (i) => `<path d="M${268 + i * 36} 478L${322 + i * 29} 332" stroke="#d8c088" stroke-width="2" opacity=".7"/>`)}<path d="M334 360h290M326 384h304M318 408h180" stroke="#4a3a2a" stroke-width="6" stroke-dasharray="26 8 40 9 18 8" fill="none"/><path d="M240 490q-10 -22 12 -26h440q20 6 10 26z" fill="#e2ca94" stroke="#b99a66" stroke-width="3"/><path d="M500 408L640 210" stroke="#7a9a4a" stroke-width="10" stroke-linecap="round"/><path d="M500 408l12 -8l-6 -5z" fill="#2a2430"/><path d="M770 440V370H850V440Q810 456 770 440z" fill="#4a4250"/><ellipse cx="810" cy="370" rx="40" ry="12" fill="#1a1620" stroke="#6a6270" stroke-width="5"/><path d="M130 430q0 -26 34 -26h20q30 0 30 26l-14 14h-56z" fill="#b8703c" stroke="#7a4420" stroke-width="3"/>${fogo(134, 412, 0.7)}`),

  "2JO-encontro": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("rua", [[0, "#ecd6a8"], [1, "#b8976a"]]) + luz(),
    `${ceu()}${sol(200, 90, 300)}${morro(340, 40, "#9ab070", 6)}${casa(800, 410, 2.1)}<path d="M0 402H960V540H0z" fill="url(#rua)"/><circle cx="450" cy="360" r="270" fill="url(#luz)" opacity=".85"/>${pessoa(390, 512, 3, { ...JOAO, braco: "abraco" })}${pessoa(530, 512, 3, { ...MULHER, vira: -1, braco: "abraco" })}${crianca(640, 514, 2.2, "#e0a860", { vira: -1, braco: "alto" })}${crianca(720, 514, 1.9, "#8aa86a", { vira: -1, braco: "alto" })}${pessoa(240, 512, 2.7, { ...HOMEM })}${arvore(90, 430, 1.6)}`),
};
