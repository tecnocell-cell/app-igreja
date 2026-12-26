import { A, CEU_DIA, CEU_TARDE, acaso, arvore, brilho, capim, ceu, degrade, fogo, luzSol, morro, nuvem, ondas, ovelha, palmeira, pedras, pessoa, pico, quadro, raios, repetir, sol, tenda } from "./traco.mjs";
import { pomba } from "./eclesiastes-e-canticos.mjs";
import { corca, leao } from "./jo-a-proverbios.mjs";
import { anjo } from "./sofonias-a-malaquias.mjs";

const mar = () => degrade("mar", [[0, "#7fc3cf"], [0.3, "#3f8fb0"], [1, "#1b4d78"]]);
const verde = () => degrade("verde", [[0, "#93c162"], [1, "#33713a"]]);
const peixe = (x, y, e, cor, vira = 1) => `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><path d="M-30 0Q0 -22 30 -2L50 -16V14L30 2Q0 22 -30 0z" fill="${cor}"/><path d="M-4 -12Q8 -24 18 -9M-2 11Q6 20 12 8" fill="${cor}" stroke="#000" stroke-opacity=".2"/><circle cx="-18" cy="-3" r="2.600" fill="#10202c"/><path d="M-10 -8Q-4 0 -10 8" stroke="#000" stroke-opacity=".3" stroke-width="2" fill="none"/></g>`;
const ave = (x, y, e, cor = "#f6f2e6") => `<path transform="translate(${x} ${y}) scale(${e})" d="M-26 -10Q-12 -18 0 0Q12 -18 26 -10Q12 -10 0 9Q-12 -10 -26 -10z" fill="${cor}"/>`;
const chao = (cor, y = 400) => `<path d="M0 ${y + 14}Q480 ${y - 14} 960 ${y + 14}V${A}H0z" fill="${cor}"/>`;
const pilha = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cy="2" rx="52" ry="7" fill="#000" opacity=".25"/>${repetir(3, (l) => repetir(5 - l, (i) => `<rect x="${-46 + l * 9 + i * 19}" y="${-16 - l * 15}" width="18" height="15" rx="5" fill="${(i + l) % 2 ? "#a2927a" : "#8a7b66"}"/>`))}</g>`;
const COURO = { tunica: "#8a5f3a", pano: "#4a2f1c" };

export const cenas = {
  "GEN-dia-2": () => quadro(degrade("ceu", [[0, "#4f9fd0"], [1, "#e6f4f4"]]) + mar(),
    `${ceu()}${repetir(16, () => nuvem(acaso(0, 960).toFixed(0), acaso(20, 130).toFixed(0), acaso(1.2, 2.6).toFixed(2), "#ffffff", 0.75))}<rect y="330" width="960" height="210" fill="url(#mar)"/>${ondas(336, 534, "#ffffff", 130, 0.45)}`),

  "GEN-dia-3": () => quadro(degrade("ceu", CEU_DIA) + mar() + verde() + degrade("pedra", [[0, "#c8a97c"], [1, "#8f7150"]]),
    `${ceu()}${nuvem(190, 80, 1.3)}${nuvem(720, 60, 1)}${pico(700, 330, 460, 180, "#a9b9a4", "#7f9484")}${pico(880, 330, 380, 130, "#b7c4ae", "#8da08d")}<rect y="318" width="960" height="222" fill="url(#mar)"/>${ondas(326, 530, "#ffffff", 70, 0.45)}
    <path d="M250 540Q330 420 470 384Q640 330 960 326V540z" fill="url(#pedra)"/><path d="M300 540Q370 436 500 396Q660 344 960 338V540z" fill="url(#verde)"/>
    ${arvore(600, 420, 1.15, undefined, "#d6453c")}${arvore(760, 396, 1, ["#3f7a35", "#579444", "#86b95a"], "#e9a13a")}${arvore(890, 440, 1.35, undefined, "#d6453c")}${palmeira(500, 460, 1)}
    ${repetir(170, () => { const x = acaso(430, 960), y = acaso(430, 536); return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q-3 -10 -6 -14M${x.toFixed(0)} ${y.toFixed(0)}q1 -12 4 -17" stroke="#2b6630" stroke-width="2" fill="none"/>`; })}
    ${repetir(40, () => `<circle cx="${acaso(440, 950).toFixed(0)}" cy="${acaso(450, 532).toFixed(0)}" r="4" fill="${["#f4f0ff", "#f3b9c6", "#f6d55c"][Math.floor(acaso(0, 3))]}"/>`)}`),

  "GEN-dia-4": () => quadro(degrade("ceu", [[0, "#5aa9da"], [0.42, "#f5d99a"], [0.58, "#6a5a8a"], [1, "#0a1033"]], false) + `<linearGradient id="sombra"><stop offset=".4" stop-color="#060b24" stop-opacity="0"/><stop offset="1" stop-color="#060b24" stop-opacity=".6"/></linearGradient>` + luzSol() + verde(),
    `${ceu()}${sol(210, 170, 300)}<circle cx="210" cy="170" r="54" fill="#fff6cf"/>${raios(210, 170, 20, "#fff7d0", 0.2, 230)}
    ${repetir(110, () => `<circle cx="${acaso(560, 955).toFixed(0)}" cy="${acaso(10, 330).toFixed(0)}" r="${acaso(1, 3.2).toFixed(1)}" fill="#fffbe6" opacity="${acaso(0.5, 1).toFixed(2)}"/>`)}
    <circle cx="760" cy="150" r="50" fill="#f3ecd2"/><circle cx="744" cy="138" r="8" fill="#d6ccaa"/><circle cx="776" cy="164" r="11" fill="#d6ccaa"/><circle cx="772" cy="126" r="5" fill="#d6ccaa"/>
    ${morro(390, 60, "#567a5c", 6)}${morro(440, 40, "#33553e", 6)}<path d="M0 340H960V540H0z" fill="url(#sombra)"/>`),

  "GEN-dia-5": () => quadro(degrade("ceu", CEU_DIA) + mar(),
    `${ceu()}${nuvem(760, 70, 1.4)}${nuvem(260, 110, 1)}${[[140, 90, 1.3], [230, 60, 1], [330, 150, 1.5], [480, 80, 1.2], [600, 140, 1], [690, 190, 1.4], [850, 160, 1.1]].map(([x, y, e]) => ave(x, y, e, "#ffffff")).join("")}
    <rect y="250" width="960" height="290" fill="url(#mar)"/><path d="M0 250Q60 238 120 250T240 250T360 250T480 250T600 250T720 250T840 250T960 250V262H0z" fill="#c9eaee" opacity=".7"/>
    <g transform="translate(650 400)"><path d="M-170 6Q-150 -66 -20 -66Q90 -64 150 -8L200 -44Q210 -10 170 14Q196 30 192 52L136 24Q60 60 -60 54Q-160 46 -170 6z" fill="#2f5470"/><path d="M-166 14Q-60 46 80 34Q-20 62 -80 52Q-156 42 -166 14z" fill="#cfdde2"/><circle cx="-122" cy="-8" r="5" fill="#0b1820"/><path d="M-30 30Q-30 70 -60 84Q-66 56 -62 34z" fill="#24445c"/></g>
    ${[[130, 330, 1.1, "#f09a4a"], [210, 380, 0.9, "#f4c95a"], [110, 440, 1.3, "#d9655a"], [300, 330, 0.8, "#e8e2c8"], [330, 460, 1.2, "#7ec2a8"], [860, 300, 0.8, "#f4c95a"], [430, 500, 0.9, "#f09a4a"], [880, 500, 1.1, "#e8e2c8"]].map(([x, y, e, c], i) => peixe(x, y, e, c, i % 3 ? 1 : -1)).join("")}
    ${repetir(40, () => `<circle cx="${acaso(0, 960).toFixed(0)}" cy="${acaso(290, 530).toFixed(0)}" r="${acaso(1.5, 4).toFixed(1)}" fill="#fff" opacity=".35"/>`)}`),

  "GEN-dia-6": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + verde(),
    `${ceu()}${sol(480, 230, 330)}${raios(480, 230, 24, "#fff7d0", 0.2, 640)}${nuvem(140, 80, 1.2)}${nuvem(830, 90, 1.3)}${morro(330, 70, "#94b98c", 5)}${chao("url(#verde)", 376)}
    <path d="M330 392Q480 330 630 392z" fill="#5f9a4e"/>${pessoa(464, 372, 1, { tunica: "#4a4630", pano: "#4a4630", pele: "#4a4630", barba: "" })}${pessoa(496, 372, 0.94, { tunica: "#4a4630", pano: "#4a4630", pele: "#4a4630", barba: "" })}
    ${arvore(90, 410, 1.2)}${arvore(880, 412, 1.3)}${capim(200, 400, 536, "#2b6630", 14)}${leao(250, 500, 1.5)}${corca(700, 480, 1.3, -1)}${corca(780, 500, 1.1, -1)}${ovelha(440, 510, 1.7)}${ovelha(520, 524, 1.5, -1)}`),

  "GEN-dia-7": () => quadro(degrade("ceu", [[0, "#7fa8c4"], [0.6, "#fbe3ae"], [1, "#fff3d2"]]) + luzSol() + mar() + verde(),
    `${ceu()}${sol(480, 280, 420)}<circle cx="480" cy="280" r="46" fill="#fffbe0"/>${raios(480, 280, 30, "#fff9dc", 0.25, 800)}${pico(170, 330, 420, 150, "#a9b9b4", "#8398a0")}${pico(820, 330, 460, 170, "#b0beb4", "#889c9c")}<rect y="320" width="960" height="90" fill="url(#mar)"/><path d="M430 322h100l60 88H370z" fill="#fff3c0" opacity=".6"/>${ondas(326, 404, "#ffffff", 40, 0.4)}
    ${chao("url(#verde)", 402)}${arvore(150, 440, 1.5)}${arvore(810, 436, 1.4, ["#3f7a35", "#579444", "#86b95a"])}${capim(200, 430, 536, "#2b6630", 14)}${corca(360, 490, 1)}${ovelha(600, 500, 1.3)}${ovelha(660, 514, 1.1, -1)}`),

  // 3:21-24: vestidos de peles, para fora do jardim; querubins e a espada acesa guardam o caminho
  "GEN-queda": () => quadro(degrade("ceu", [[0, "#3a3a56"], [0.5, "#8a6a66"], [1, "#e0b27c"]]) + brilho("luz", [[0, "#fff8d8", 0.95], [0.5, "#ffe49a", 0.5], [1, "#ffd070", 0]]) + degrade("seco", [[0, "#b28a5a"], [1, "#6d4d30"]]),
    `${ceu()}<circle cx="740" cy="260" r="360" fill="url(#luz)"/>${arvore(620, 400, 1.7)}${arvore(880, 400, 1.9)}${arvore(750, 380, 1.4, ["#3f7a35", "#579444", "#86b95a"], "#f4d451")}${chao("url(#seco)", 392)}
    ${anjo(670, 440, 1.5)}${anjo(840, 440, 1.5, { vira: -1 })}<g transform="translate(755 330)">${fogo(0, 46, 0.7)}<path d="M-5 60L-4 -70L0 -84L4 -70L5 60z" fill="#fff2b8" stroke="#f08a2c" stroke-width="3"/><path d="M-20 60H20" stroke="#c98a2c" stroke-width="7" stroke-linecap="round"/><path d="M-70 10Q0 -60 70 10M-70 -10Q0 60 70 -10" stroke="#ff9a3a" stroke-width="5" fill="none" opacity=".6"/></g>
    ${repetir(26, () => { const x = acaso(0, 560).toFixed(0), y = acaso(430, 534).toFixed(0); return `<path d="M${x} ${y}l-9 -20M${x} ${y}l2 -25M${x} ${y}l11 -18M${x} ${y}m-5 -11l-9 -2M${x} ${y}m6 -10l10 0" stroke="#5a4a2a" stroke-width="2.200" fill="none"/>`; })}${pedras(16, 440, 534)}
    ${pessoa(330, 510, 2.1, { ...COURO, barba: "#33231a", cabelo: "#33231a", vira: -1 })}${pessoa(420, 512, 1.95, { ...COURO, tunica: "#a0744a", barba: "", cabelo: "#4a2f1c", vira: -1 })}`),

  // 4:3-5: a oferta de Caim, do fruto da terra, e a de Abel, dos primogênitos das ovelhas
  "GEN-ofertas": () => quadro(degrade("ceu", CEU_TARDE) + verde() + brilho("luz", [[0, "#fff8d8", 0.9], [1, "#ffd070", 0]]),
    `${ceu()}${morro(330, 60, "#8a8a68", 6)}${nuvem(200, 90, 1.7, "#6a627a", 0.7)}<path d="M640 0H860L800 420H680z" fill="#fff3c0" opacity=".3"/>${chao("url(#verde)", 390)}${capim(160, 410, 536, "#3a6a34", 12)}<circle cx="735" cy="410" r="170" fill="url(#luz)"/>
    ${pilha(285, 476, 1.5)}<g transform="translate(285 408)"><path d="M-50 0Q-46 -22 -20 -20Q-10 -36 12 -26Q40 -30 50 0z" fill="#7aa045"/><circle cx="-24" cy="-10" r="11" fill="#d2913a"/><circle cx="2" cy="-14" r="13" fill="#b8492f"/><circle cx="28" cy="-10" r="11" fill="#e3b84a"/><path d="M-44 -4l-14 -30M-38 -6l-6 -34" stroke="#d9a63c" stroke-width="4"/></g>
    ${pilha(735, 476, 1.5)}${ovelha(735, 408, 1.6)}${fogo(690, 410, 0.5)}
    ${pessoa(150, 512, 2.3, { tunica: "#a9794e", manto: "#5e3a2a", barba: "#2e1f16" })}${pessoa(600, 512, 2.3, { tunica: "#e3d6b8", manto: "#5f7a8a", barba: "#6a4a2e", braco: "alto" })}${ovelha(880, 510, 1.7, -1)}${ovelha(930, 526, 1.4, -1)}`),

  // 6:14-16, 22: Noé faz a arca de madeira
  "GEN-construcao": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("terra", [[0, "#cdaa70"], [1, "#8a673c"]]),
    `${ceu()}${sol(130, 90, 260)}${nuvem(520, 60, 1.2)}${morro(330, 60, "#94a878", 6)}${arvore(60, 380, 1.2)}${arvore(910, 380, 1.3)}${chao("url(#terra)", 392)}
    <g transform="translate(520 420)"><ellipse cy="10" rx="320" ry="16" fill="#000" opacity=".25"/><path d="M-300 -130H300L276 0H-276z" fill="#b98350"/><path d="M-300 -130H60L52 0H-276z" fill="#8d5b31"/><path d="M-296 -108H296M-292 -86H292M-288 -64H288M-284 -42H284M-280 -20H280" stroke="#3e2512" stroke-width="3" opacity=".6"/>
    <path d="${repetir(9, (i) => `M${84 + i * 25} 0V-196`)}" stroke="#6b4324" stroke-width="8"/><path d="M70 -196H296M70 -150H296" stroke="#6b4324" stroke-width="7"/><path d="M-280 -130V-190H60V-130z" fill="#7a4e2a"/><path d="M-280 -170H60M-280 -150H60" stroke="#3e2512" stroke-width="2.500" opacity=".5"/><path d="M-60 -90H0V0H-60z" fill="#24140a"/><path d="M-210 14L-170 -196M-184 14L-144 -196${repetir(8, (i) => `M${-205 + i * 5} ${-12 - i * 24}h26`)}" stroke="#d6b07a" stroke-width="5"/></g>
    ${repetir(6, (i) => `<path d="M${650 + i * 6} ${512 - i * 9}h210v9h-210z" fill="${i % 2 ? "#c08a57" : "#a87245"}"/>`)}
    ${pessoa(250, 516, 1.75, { tunica: "#e3d6b8", manto: "#6d7f96", barba: "#e8e4da", braco: "frente" })}${pessoa(390, 512, 1.6, { tunica: "#c7a071", cabelo: "#33231a", braco: "alto", extra: '<path d="M19 -116h4v28h-4zM11 -122h20v9h-20z" fill="#5a4a3a"/>' })}${pessoa(600, 516, 1.6, { tunica: "#a9b08a", cabelo: "#4a2f1c", braco: "frente", vira: -1 })}${pessoa(900, 516, 1.6, { tunica: "#d8a56b", manto: "#8a4b3c", barba: "", vira: -1 })}`),

  // 8:11: a pomba volta com a folha de oliveira
  "GEN-pomba": () => quadro(degrade("ceu", [[0, "#6d8fae"], [0.6, "#f0d9ac"], [1, "#fbeccb"]]) + mar() + luzSol() + degrade("madeira", [[0, "#a8713f"], [1, "#5f3a1e"]], false),
    `${ceu()}${sol(300, 300, 340)}${nuvem(170, 90, 1.5)}${nuvem(430, 60, 1)}${pico(250, 372, 260, 70, "#93a0aa", "#717e8b")}<rect y="360" width="960" height="180" fill="url(#mar)"/>${ondas(368, 534, "#ffffff", 90, 0.4)}
    <path d="M560 0H960V540H620Q560 300 560 0z" fill="url(#madeira)"/><path d="${repetir(10, (i) => `M${562 + i * 5} ${40 + i * 54}H960`)}" stroke="#3e2512" stroke-width="4" opacity=".5"/><path d="M660 130H880V370H660z" fill="#23140a"/><path d="M646 116H894V130H646zM646 370H894V388H646zM646 130h14v240h-14zM880 130h14v240h-14z" fill="#7a4e2a"/>
    <clipPath id="vao"><path d="M400 0H880V370H400z"/></clipPath><g clip-path="url(#vao)">${pessoa(765, 560, 3.7, { tunica: "#e3d6b8", manto: "#6d7f96", barba: "#e8e4da", vira: -1, braco: "alto" })}</g>
    <g>${pomba(470, 190, 2.6)}<path d="M552 146q24 -6 40 -24" stroke="#5a7a34" stroke-width="4" fill="none"/><path d="M566 142q4 -18 18 -20q-2 16 -18 20zM574 138q16 4 24 -6q-12 -8 -24 6zM586 130q0 -14 12 -18q2 12 -12 18z" fill="#7da046"/></g>`),

  // 8:20: o altar de Noé
  "GEN-altar": () => quadro(degrade("ceu", [[0, "#7ea6c4"], [0.7, "#f8e7bd"]]) + verde() + luzSol(),
    `${ceu()}${sol(760, 110, 280)}<g fill="none" stroke-width="12" opacity=".55">${["#d6453c", "#ec8a3a", "#f4d451", "#5fae5b", "#3f86c4", "#4a56a6", "#7f4b9c"].map((c, i) => `<circle cx="430" cy="470" r="${420 - i * 12}" stroke="${c}"/>`).join("")}</g>${pico(170, 392, 420, 170, "#97a39c", "#75847f")}${pico(820, 392, 380, 140, "#a3ada4", "#808d88")}${chao("url(#verde)", 388)}${capim(180, 410, 536, "#2b6630", 13)}
    ${repetir(8, (i) => nuvem(480 + acaso(-16, 16), 350 - i * 40, (0.5 + i * 0.13).toFixed(2), "#f2efe8", 0.5))}${pilha(480, 490, 2)}${fogo(450, 402, 0.8)}${fogo(485, 400, 1.1)}${fogo(520, 402, 0.8)}
    ${pessoa(320, 512, 2.3, { tunica: "#e3d6b8", manto: "#6d7f96", barba: "#e8e4da", braco: "alto" })}${pessoa(220, 508, 1.9, { tunica: "#c98f6b", manto: "#8a4b3c", barba: "" })}${pessoa(140, 512, 1.9, { tunica: "#d8c39a", manto: "#5f7a4d" })}${pessoa(650, 510, 1.9, { tunica: "#c7a071", manto: "#6b4a2a", vira: -1 })}${pessoa(735, 512, 1.85, { tunica: "#b9a3c4", barba: "", vira: -1 })}${pessoa(820, 510, 1.9, { tunica: "#a7b7c4", manto: "#3f5a73", vira: -1 })}${pessoa(70, 508, 1.85, { tunica: "#dcb06f", barba: "" })}${pessoa(895, 512, 1.85, { tunica: "#e0cda6", manto: "#a8556a", barba: "", vira: -1 })}`),

  // 11:8: espalhados sobre a face da terra
  "GEN-espalhados": () => quadro(degrade("ceu", CEU_TARDE) + degrade("terra", [[0, "#d8b27a"], [1, "#94693c"]]),
    `${ceu()}${morro(330, 40, "#a78a6a", 6)}<g transform="translate(480 352)">${[[120, 44], [98, 40], [76, 36], [54, 26]].map(([m, h], k) => { const b = -[0, 44, 84, 120][k]; return `<path d="M${-m} ${b}L${-m + 8} ${b - h}H${m - 8}L${m} ${b}z" fill="#a8683e"/><path d="M${m * 0.35} ${b}V${b - h}H${m - 8}L${m} ${b}z" fill="#3d1f12" opacity=".3"/>`; }).join("")}<path d="M-40 -146v-14h16v14M6 -146v-22h14v22" fill="#a8683e"/></g>
    ${chao("url(#terra)", 356)}<path d="M480 360Q300 400 40 540H150Q340 420 486 362zM480 360L430 540H540zM484 360Q680 400 930 540H820Q640 420 480 362z" fill="#ecd09a" opacity=".7"/>
    ${tenda(90, 400, 0.7)}${palmeira(890, 410, 1)}
    ${pessoa(160, 516, 1.6, { tunica: "#d8c39a", manto: "#8a4b3c", cajado: true, vira: -1 })}${pessoa(225, 500, 1.45, { tunica: "#c98f6b", barba: "", vira: -1 })}${pessoa(280, 478, 1.15, { tunica: "#a9b08a", manto: "#5b6a4a", vira: -1 })}${ovelha(100, 526, 1.2, -1)}
    ${pessoa(455, 524, 1.7, { tunica: "#e0cda6", manto: "#4f6a86", cajado: true })}${pessoa(520, 518, 1.6, { tunica: "#b9a3c4", barba: "" })}${pessoa(490, 450, 1.05, { tunica: "#c7a071", manto: "#6b4a2a" })}
    ${pessoa(800, 516, 1.6, { tunica: "#c7a071", manto: "#3f5a73", cajado: true })}${pessoa(735, 500, 1.45, { tunica: "#dcb06f", barba: "" })}${pessoa(675, 476, 1.15, { tunica: "#d8c39a", manto: "#8c3b2a" })}${ovelha(870, 528, 1.2)}`),
};
