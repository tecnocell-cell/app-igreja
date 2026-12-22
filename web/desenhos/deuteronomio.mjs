import { arca, feixe, CEU_DIA, CEU_NOITE, CEU_TARDE, acaso, alguem, areia, arvore, brilho, capim, casa, ceu, degrade, estrelas, fogo, luzSol, morro, multidao, nuvem, palmeira, pedras, pessoa, pico, quadro, raios, repetir, sol, tenda } from "./traco.mjs";

const moises = (x, y, e, o = {}) => pessoa(x, y, e, { tunica: "#e0cda6", manto: "#8c3b2a", barba: "#f3f0e8", cajado: !o.braco, ...o });

export const cenas = {
  "DEU-fala": () => quadro(degrade("ceu", [[0, "#79a9cf"], [0.65, "#fbe2b0"]]) + luzSol() + areia(),
    `${ceu()}${sol(240, 150, 280)}${morro(270, 34, "#a9a6a8", 7)}${morro(290, 20, "#b9b08a", 7)}<path d="M0 306Q240 292 420 304T960 300V322Q700 330 480 320T0 326z" fill="#6fb0c4"/><path d="${repetir(40, (i) => `M${i * 25} 326q4 -20 12 -26q2 16 -2 26`)}" fill="#5f8a48"/>${morro(330, 8, "url(#areia)", 6)}${[[60, 350, 0.4], [170, 344, 0.36], [290, 348, 0.38], [880, 350, 0.42]].map(([x, y, e]) => tenda(x, y, e)).join("")}
    ${multidao(10, 560, 376, 404, 2, 17, 0.6, 0.72)}<path d="M560 540Q590 430 680 420H800Q900 430 930 540z" fill="#a37d5c"/><path d="M760 420H800Q900 430 930 540H800Q810 470 760 420z" fill="#7d5d45"/>${moises(720, 436, 2, { braco: "frente", vira: -1 })}${pessoa(830, 456, 1.55, { tunica: "#d8c39a", manto: "#4f6a86", vira: -1 })}
    ${multidao(0, 560, 480, 532, 2, 10, 1.05, 1.3, { costas: true })}`),

  "DEU-familia": () => quadro(degrade("parede", [[0, "#c99a66"], [1, "#8d6238"]]) + brilho("luz", [[0, "#fff0c0", 0.95], [0.5, "#ffc870", 0.45], [1, "#f0a040", 0]]) + degrade("noite", CEU_NOITE),
    `<rect width="960" height="540" fill="url(#parede)"/><path d="${repetir(12, (i) => `M0 ${30 + i * 34}H960`)}" stroke="#6d4a2a" opacity=".2" stroke-width="2"/><path d="M0 0H960V26H0z" fill="#5a3b22"/><path d="${repetir(9, (i) => `M${40 + i * 110} 0v42h26V0z`)}" fill="#6d4a2a"/>
    <path d="M70 420V130Q135 90 200 130V420z" fill="url(#noite)"/><g fill="#fff6d8">${[[100, 170], [140, 140], [170, 200], [110, 240], [160, 270]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500"/>`).join("")}</g><path d="M56 424V122Q135 74 214 122V424H198V134Q135 104 72 134V424z" fill="#6a4528"/><g fill="#3a2414"><path d="M58 210h13v52h-13z"/></g><path d="M60 218h9M60 226h9M60 234h9M60 242h9M60 250h9" stroke="#f1dfb8" stroke-width="2"/>
    <path d="M760 120H900V134H760zM760 200H900V214H760z" fill="#6a4528"/>${[[785, 120, "#a8623a"], [825, 120, "#c98650"], [868, 120, "#8a4a2a"], [800, 200, "#c98650"], [860, 200, "#a8623a"]].map(([x, y, c]) => `<path d="M${x - 12} ${y}Q${x - 20} ${y - 24} ${x - 7} ${y - 34}V${y - 44}H${x + 7}V${y - 34}Q${x + 20} ${y - 24} ${x + 12} ${y}z" fill="${c}"/>`).join("")}
    <rect y="420" width="960" height="120" fill="#7a5434"/><ellipse cx="490" cy="488" rx="320" ry="44" fill="#8c3b2a"/><ellipse cx="490" cy="488" rx="286" ry="35" fill="none" stroke="#e8c46a" stroke-width="5"/>
    <circle cx="560" cy="300" r="320" fill="url(#luz)"/><path d="M600 430V300" stroke="#6a4528" stroke-width="8"/><path d="M576 300H624L614 314H586z" fill="#a8623a"/><path d="M600 298q-12 -14 0 -34q12 20 0 34z" fill="#ffd770"/>
    ${pessoa(380, 496, 2.35, { tunica: "#d8c39a", manto: "#4f6a86", braco: "frente" })}${pessoa(720, 494, 2.15, { tunica: "#d9b0b8", manto: "#a8556a", pano: "#f3ead4", barba: "", vira: -1 })}${pessoa(500, 508, 1.35, { tunica: "#dcb06f", cabelo: "#33231a", barba: "", vira: -1 })}${pessoa(570, 518, 1.1, { tunica: "#a9b08a", cabelo: "#4a3222", barba: "", vira: -1 })}${pessoa(645, 512, 1.25, { tunica: "#b9a3c4", pano: "#efe3c8", barba: "", vira: -1 })}`),

  "DEU-feixe": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + degrade("chao", [[0, "#e8c273"], [1, "#a9742f"]]),
    `${ceu()}${sol(700, 260, 320)}${morro(300, 40, "#a98a6a", 6)}<rect y="306" width="960" height="234" fill="url(#chao)"/><path d="${repetir(230, () => { const x = acaso(0, 960), y = acaso(320, 536); return `M${x.toFixed(0)} ${y.toFixed(0)}l${acaso(-2, 3).toFixed(0)} ${(-5 - (y - 300) / 20).toFixed(0)}`; })}" stroke="#8a5f1e" stroke-width="2.200"/>
    ${[[640, 352], [700, 346], [770, 354], [830, 348]].map(([x, y]) => feixe(x, y, 0.55)).join("")}${jumentoCarga(880, 392)}${pessoa(800, 398, 0.85, { tunica: "#d8c39a", manto: "#7a3a2c", costas: true, braco: "frente" })}${pessoa(740, 396, 0.82, { tunica: "#a9b08a", costas: true })}
    <circle cx="470" cy="470" r="120" fill="url(#sol)" opacity=".6"/>${feixe(470, 516, 2)}
    ${pessoa(330, 508, 1.7, { tunica: "#8f97a6", manto: "#4a4f63", pano: "#3f4357", barba: "", braco: "frente" })}${pessoa(240, 518, 1.05, { tunica: "#c7a071", cabelo: "#33231a", barba: "", braco: "frente" })}${pessoa(610, 512, 1.75, { tunica: "#c98f6b", pano: "#d9b04a", manto: "#3f6f73", braco: "frente", vira: -1 })}`),

  "DEU-terraco": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia() + degrade("cal", [[0, "#f6e5bf"], [1, "#d2a76e"]]),
    `${ceu()}${sol(130, 100, 250)}${nuvem(700, 70, 1.2)}${morro(300, 50, "#a9b57e", 6)}${arvore(900, 380, 0.95, ["#6b7a4a", "#8a9a62", "#b0bb86"])}${arvore(70, 388, 0.9, ["#6b7a4a", "#8a9a62", "#b0bb86"])}<rect y="356" width="960" height="184" fill="url(#areia)"/>${casa(170, 400, 1, "#dcbd8c")}
    <g transform="translate(500 500)"><ellipse cx="20" cy="4" rx="290" ry="16" fill="#000" opacity=".2"/><path d="M-230 0V-230H190V0z" fill="url(#cal)"/><path d="M190 0V-230L290 -262V-24z" fill="#b48a56"/><path d="M-230 -230L-130 -262H290L190 -230z" fill="#e3c594"/>
    ${pessoa(-60, -236, 1, { tunica: "#a7b7c4", manto: "#4f6a86", barba: "", braco: "frente" })}${pessoa(30, -238, 1.05, { tunica: "#d8c39a", manto: "#7a3a2c", vira: -1 })}${pessoa(110, -234, 0.62, { tunica: "#dcb06f", cabelo: "#33231a", barba: "", braco: "alto" })}
    <path d="M-230 -228V-276H190V-228z" fill="#ecd3a0"/><path d="M190 -228V-276L290 -308V-260z" fill="#a37a48"/><path d="M-236 -284H194V-274H-236zM194 -284L294 -316V-306L194 -274z" fill="#f9ecca"/><path d="${repetir(7, (i) => `M${-214 + i * 58} -262h34v18h-34z`)}" fill="#d2a76e"/>
    <path d="M-60 0V-112Q-20 -146 20 -112V0z" fill="#5a3b22"/><path d="M-180 -160h50v44h-50zM80 -160h50v44h-50z" fill="#4a2f1a"/><path d="M-180 -138h50M-155 -160v44M80 -138h50M105 -160v44" stroke="#a9783f" stroke-width="4"/><path d="${repetir(8, (i) => `M${194 + i * 10} ${-4 - i * 28}h22v${10}h-22z`)}" fill="#e3c594"/></g>
    ${pessoa(250, 526, 1.3, { tunica: "#c98f6b", manto: "#5b6a4a", braco: "alto" })}<g transform="translate(850 520)"><path d="M-14 0Q-24 -28 -8 -40V-52H8V-40Q24 -28 14 0z" fill="#a8623a"/></g>`),

  "DEU-montes": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("verde", [[0, "#9fb56a"], [1, "#5f7f42"]]) + degrade("seco", [[0, "#c9b08a"], [1, "#8d7656"]]) + areia(),
    `${ceu()}${sol(480, 120, 300)}${nuvem(180, 60, 1)}${nuvem(800, 64, 1.1)}${morro(330, 20, "#b9b08a", 7)}
    <path d="M-60 440Q60 300 170 190Q240 130 300 200Q390 330 470 440z" fill="url(#verde)"/><path d="M240 150Q280 170 300 200Q390 330 470 440H330Q320 280 240 150z" fill="#000" opacity=".13"/><path d="M490 440Q570 330 660 180Q730 116 800 190Q900 300 1020 440z" fill="url(#seco)"/><path d="M740 146Q780 160 800 190Q900 300 1020 440H860Q840 270 740 146z" fill="#000" opacity=".14"/>
    ${repetir(20, () => arvore(acaso(70, 380).toFixed(0), acaso(330, 420).toFixed(0), acaso(0.16, 0.3).toFixed(2)))}
    ${repetir(4, (f) => repetir(4 + f * 2, (i) => alguem(225 + (i - (3 + f * 2) / 2) * 30 + acaso(-4, 4), 258 + f * 28, 0.4 + f * 0.05)))}${repetir(4, (f) => repetir(4 + f * 2, (i) => alguem(735 + (i - (3 + f * 2) / 2) * 30 + acaso(-4, 4), 252 + f * 29, 0.4 + f * 0.05)))}
    <rect y="436" width="960" height="104" fill="url(#areia)"/>${arca(480, 500, 1.1)}${[[382, 506], [578, 506]].map(([x, y]) => pessoa(x, y, 1.05, { tunica: "#fbf6e8", pano: "#fffdf5" })).join("")}${multidao(20, 330, 506, 530, 2, 7, 0.8, 0.9)}${multidao(640, 950, 506, 530, 2, 7, 0.8, 0.9)}
    <g font-family="Arial, sans-serif" font-size="30" font-weight="700" text-anchor="middle" fill="#fff8e6" stroke="#3b2a14" stroke-width="6" paint-order="stroke" stroke-linejoin="round"><text x="225" y="126">Gerizim</text><text x="735" y="112">Ebal</text></g>`),

  "DEU-nebo": () => quadro(degrade("ceu", [[0, "#5f7fb4"], [0.55, "#f3bf88"], [0.7, "#fde6b4"]]) + brilho("sol", [[0, "#fffbe0"], [0.2, "#ffe9a8", 0.9], [1, "#ffcf80", 0]]) + degrade("vale", [[0, "#c9c08a"], [1, "#8a9a5a"]]) + degrade("rocha", [[0, "#a37d5c"], [1, "#54392a"]]),
    `${ceu()}${sol(330, 230, 340)}${raios(330, 230, 26, "#fff3c8", 0.12)}${nuvem(700, 80, 1.7, "#f6dcc0", 0.7)}${nuvem(150, 70, 1.2, "#f6dcc0", 0.7)}${morro(264, 30, "#9a93a8", 8)}${morro(290, 30, "#a79f8e", 7)}${morro(318, 22, "url(#vale)", 7)}
    <path d="M0 446Q130 416 260 444Q340 470 320 540H0z" fill="#6fb0c4"/><path d="M724 306Q640 324 684 346T600 388T470 420T290 466" stroke="#6fb0c4" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M30 470H120M90 496H210M180 462H240" stroke="#d9f3f5" stroke-width="3" opacity=".6" stroke-linecap="round"/>
    ${repetir(16, () => palmeira(acaso(390, 520).toFixed(0), acaso(360, 398).toFixed(0), 0.2))}<g fill="#e3c594" stroke="#a9783f">${repetir(7, (i) => `<path d="M${410 + i * 15} 376v-${10 + (i * 7) % 9}h12v${10 + (i * 7) % 9}z"/>`)}</g>
    <path d="M500 540Q560 470 640 452Q690 400 780 396H960V540z" fill="url(#rocha)"/><path d="M640 452Q690 400 780 396H960V410Q800 406 720 452Q640 476 590 540H500Q560 470 640 452z" fill="#c9a07a" opacity=".55"/>${pedras(0, 0, 0)}
    ${moises(800, 424, 2.35, { cajado: true, vira: -1 })}`),

  "DEU-josue": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia() + brilho("luz", [[0, "#fffef2", 0.9], [1, "#ffe9a8", 0]]),
    `${ceu()}${sol(480, 150, 330)}${raios(480, 150, 26, "#fff6cc", 0.13)}${morro(280, 40, "#a9a08c", 7)}${morro(306, 16, "url(#areia)", 6)}${[[80, 330, 0.44], [200, 324, 0.38], [780, 326, 0.4], [890, 332, 0.46]].map(([x, y, e]) => tenda(x, y, e)).join("")}
    ${multidao(10, 950, 370, 398, 2, 24, 0.68, 0.8)}<circle cx="480" cy="350" r="230" fill="url(#luz)"/>${multidao(10, 300, 460, 520, 2, 6, 1.05, 1.3)}${multidao(680, 960, 460, 520, 2, 6, 1.05, 1.3)}
    ${pessoa(552, 516, 2.1, { tunica: "#d8c39a", manto: "#4f6a86", barba: "#3a281c", vira: -1 })}${moises(432, 514, 2.2, { braco: "abraco" })}`),
};
function jumentoCarga(x, y) { return `<g transform="translate(${x} ${y}) scale(.8)"><path d="M-30 -40V0M-20 -38V0M22 -38V0M31 -40V0" stroke="#8b8179" stroke-width="7"/><path d="M-41 -52Q-38 -68 -14 -65Q10 -62 28 -68L44 -92L62 -86L70 -74L54 -74Q48 -48 32 -38H-34z" fill="#8b8179"/>${feixe(-12, -44, 0.8)}${feixe(10, -44, 0.8)}</g>`; }
