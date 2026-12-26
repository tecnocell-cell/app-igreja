import { CEU_DIA, CEU_NOITE, CEU_TARDE, acaso, ajoelhado, alguem, areia, brilho, capim, casa, ceu, degrade, estrelas, jumento, luzSol, morro, muralha, multidao, nuvem, ondas, palmeira, pedras, pessoa, pico, quadro, raios, repetir, rolo, sacerdote, sol, tabernaculo, tenda } from "./traco.mjs";

const JOSUE = { tunica: "#d8c39a", manto: "#4f6a86", barba: "#6d5a4a" };
const relva = () => degrade("relva", [[0, "#a9b760"], [1, "#5f7a38"]]);
const espada = '<path d="M22 -66L52 -128" stroke="#e8edf2" stroke-width="5" stroke-linecap="round"/><path d="M16 -72L30 -64" stroke="#c9a24a" stroke-width="4"/>';
const lanca = '<path d="M14 -70L54 -146" stroke="#5a3b20" stroke-width="3.500"/><path d="M50 -142L62 -162L60 -138z" fill="#dfe4ea"/>';
const remendo = '<path d="M-9 -40h9v10h-9zM3 -24h8v9h-8zM-7 -14h8v8h-8z" fill="#8a7a5e" stroke="#5e5240" stroke-width="1" stroke-dasharray="2 1.500"/>';
const pedra = (x, y, l, a, c) => `<path d="M${x} ${y}q-${l * 0.08} -${a * 0.7} ${l * 0.3} -${a}q${l * 0.5} -${a * 0.12} ${l * 0.66} ${a * 0.4}q${l * 0.1} ${a * 0.3} 0 ${a * 0.6}z" fill="${c}" stroke="#6d6253" stroke-width="1.500"/>`;
const pilhaDePedras = (x, y, colunas, filas, l, a) => repetir(filas, (f) => repetir(colunas - (f % 2), (i) => pedra(x + (i + (f % 2) / 2) * l, y - f * a, l, a + 3, ["#a89a88", "#b8ab98", "#978a7a"][(i + f) % 3])));

export const cenas = {
  // 5:13-15: o Príncipe do exército do SENHOR
  "JOS-principe": () => quadro(degrade("ceu", [[0, "#1d2a5e"], [0.6, "#8a6a7e"], [1, "#f0c088"]]) + areia() + brilho("luz", [[0, "#fffbe0", 0.95], [0.45, "#ffe2a0", 0.45], [1, "#ffcf80", 0]]),
    `${ceu()}${estrelas(70, 150)}${muralha(700, 350, 200, 90, "#8a6f66")}<path d="M760 262v-36h50v36z" fill="#8a6f66"/>${morro(350, 14, "url(#areia)", 6)}${palmeira(660, 372, 0.7)}${palmeira(920, 376, 0.8, -1)}<circle cx="560" cy="330" r="270" fill="url(#luz)"/>${pedras(26, 420, 534, "#8b6b4e")}
    ${pessoa(570, 512, 2.7, { tunica: "#fffdf5", manto: "#e8d9a8", pano: "#fffdf5", barba: "#6d5a4a", vira: -1, braco: "frente", extra: espada })}${ajoelhado(300, 516, 2.1, { tunica: JOSUE.tunica, manto: JOSUE.manto, barba: JOSUE.barba })}<g fill="#6a4528"><path d="M196 522q14 -10 28 0v5h-28zM160 526q14 -10 28 0v5h-28z"/></g>`),

  // 7:21: o que Acã escondeu na tenda
  "JOS-aca": () => quadro(degrade("fundo", [[0, "#6a4a34"], [1, "#2e1f18"]]) + degrade("chao", [[0, "#9a7450"], [1, "#5e432e"]]) + brilho("luz", [[0, "#ffe2a0", 0.85], [1, "#f0a040", 0]]),
    `<rect width="960" height="540" fill="url(#fundo)"/><path d="${repetir(13, (i) => `M480 -60L${i * 80} 400`)}" stroke="#241710" stroke-width="3" opacity=".5"/><path d="M700 380L760 120L850 380z" fill="#1d2a5e"/><path d="M748 200l3 7l7 1l-5 5l1 7l-6 -4l-6 4l1 -7l-5 -5l7 -1z" fill="#fdf4d6"/><rect y="376" width="960" height="164" fill="url(#chao)"/><circle cx="450" cy="400" r="260" fill="url(#luz)"/>
    <ellipse cx="500" cy="470" rx="170" ry="46" fill="#3a2518"/><ellipse cx="500" cy="478" rx="150" ry="36" fill="#24150d"/><path d="M380 470Q430 436 500 446T620 466Q590 496 500 494T380 470z" fill="#a3392a"/><path d="M400 470Q450 450 510 458T606 468M410 480Q470 466 590 478" stroke="#e8b83a" stroke-width="4" fill="none" stroke-dasharray="9 6"/><path d="M540 446l64 -10l6 13l-64 11z" fill="#f0c040" stroke="#a9742a" stroke-width="2"/>${repetir(22, () => `<ellipse cx="${acaso(420, 510).toFixed(0)}" cy="${acaso(484, 502).toFixed(0)}" rx="8" ry="4" fill="#dfe4ea" stroke="#8b929b"/>`)}
    ${ajoelhado(270, 512, 2.3, { tunica: "#c98f6b", manto: "#5f4a75", barba: "#33231a", maos: "baixo" })}<path d="M640 500q40 -46 96 0z" fill="#7a5638"/><path d="M130 420h60v-46h-60z" fill="#8a5a34"/><path d="M146 374q14 -34 28 0z" fill="#f28a2e"/><path d="M153 374q7 -20 14 0z" fill="#ffe9a0"/>`),

  // 8:18-20: Josué estende a lança, e a cidade fumega
  "JOS-ai": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia() + relva(),
    `${ceu()}${sol(140, 90, 240)}${pico(720, 390, 760, 200, "#a99a6c", "#8a7a54")}${muralha(580, 260, 240, 60)}<path d="M640 200v-40h46v40zM730 200v-56h40v56z" fill="#c29a66"/>${repetir(16, (i) => nuvem((690 + acaso(-60, 90)).toFixed(0), (170 - i * 11).toFixed(0), (0.6 + i * 0.09).toFixed(2), i % 2 ? "#4c4452" : "#6b5d58", 0.6))}<path d="M650 200q-6 -30 12 -44q-2 18 10 22q4 14 -4 22zM744 200q-6 -30 12 -44q-2 18 10 22q4 14 -4 22z" fill="#f28a2e"/>
    ${morro(392, 18, "url(#areia)", 6)}${repetir(20, (i) => alguem(470 + (i % 10) * 48, 420 + Math.floor(i / 10) * 34, 0.75, { vira: -1, braco: i % 2 ? "alto" : "frente" }))}${pessoa(270, 512, 2.4, { ...JOSUE, braco: "frente", extra: lanca })}${multidao(20, 180, 440, 512, 2, 4, 1.1, 1.4, { barba: "#4a3222" })}${capim(70, 470, 536, "#8a7a3c", 14)}`),

  // 8:30-35: a leitura da lei entre os dois montes
  "JOS-leitura": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva(),
    `${ceu()}${sol(480, 110, 280)}${pico(130, 400, 620, 270, "#8fa06a", "#70844f")}${pico(830, 400, 620, 270, "#a89a72", "#8a7c58")}${morro(392, 10, "url(#relva)", 6)}<g font-family="Arial, sans-serif" font-size="26" font-weight="700" text-anchor="middle" fill="#241a00"><text x="130" y="112">Gerizim</text><text x="830" y="112">Ebal</text></g>
    ${multidao(10, 330, 330, 470, 5, 9, 0.6, 1.1)}${multidao(630, 950, 330, 470, 5, 9, 0.6, 1.1, { vira: -1 })}${pilhaDePedras(410, 470, 4, 4, 36, 22)}<path d="M446 384q-6 -26 8 -42q2 16 12 20q6 -20 0 -34q22 18 18 56z" fill="#f28a2e"/><path d="M640 500V400H700V500z" fill="#f4efe2" stroke="#a89a88" stroke-width="3"/><path d="M650 420h40M650 434h40M650 448h40M650 462h30" stroke="#5e5240" stroke-width="3"/>
    ${pessoa(330, 516, 2.1, { ...JOSUE, braco: "frente" })}<g transform="translate(396 388)">${rolo(0, 0, 1.8)}</g>${[[90, 524, 0.95], [150, 530, 1.05], [800, 526, 1], [870, 532, 0.9]].map(([x, y, e], i) => pessoa(x, y, e, { tunica: ["#dcb06f", "#b7c09a", "#a7b7c4", "#c98f6b"][i], cabelo: "#33231a", barba: "" })).join("")}${pessoa(220, 526, 1.6, { tunica: "#c4a7a0", manto: "#7a3a2c", barba: "" })}${pessoa(740, 526, 1.6, { tunica: "#a7b7c4", manto: "#5f4a75", barba: "", vira: -1 })}`),

  // 9:3-15: os gibeonitas com roupa remendada e pão mofado
  "JOS-gibeonitas": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(800, 100, 250)}${morro(300, 40, "#b9a37e", 6)}${morro(346, 12, "url(#areia)", 6)}${[[60, 378, 0.55], [180, 368, 0.46], [290, 376, 0.5]].map(([x, y, e]) => tenda(x, y, e)).join("")}${multidao(20, 260, 410, 420, 1, 8, 0.8, 0.9)}
    ${pessoa(230, 514, 2.2, { ...JOSUE, braco: "frente" })}${pessoa(130, 508, 1.9, { tunica: "#a9b08a", manto: "#7a3a2c", barba: "#d9d4c8" })}${jumento(800, 500, 1.7, -1)}<path d="M756 432q44 -34 90 0l-8 32h-74z" fill="#9a8560"/><path d="M776 440h16v14h-16zM812 436h14v14h-14z" fill="#6d5c40"/>
    ${pessoa(470, 514, 2.1, { tunica: "#b3a282", manto: "#8a7a62", barba: "#6d5a4a", vira: -1, braco: "frente", extra: `${remendo}<ellipse cx="38" cy="-64" rx="13" ry="7" fill="#8a7448"/><circle cx="33" cy="-66" r="2.500" fill="#5f7a5a"/><circle cx="42" cy="-63" r="2.500" fill="#5f7a5a"/>` })}${pessoa(580, 518, 2, { tunica: "#a8977a", manto: "#77694f", barba: "#33231a", vira: -1, extra: remendo })}${pessoa(680, 510, 1.9, { tunica: "#bba98a", barba: "#8a8078", vira: -1, cajado: true, extra: remendo })}`),

  // 10:12-13: o sol sobre Gibeão e a lua no vale de Aijalom
  "JOS-sol": () => quadro(degrade("ceu", [[0, "#4f86b0"], [0.6, "#f3c98a"], [1, "#fbe6b8"]]) + luzSol() + relva() + areia(),
    `${ceu()}${sol(690, 130, 300)}${raios(690, 130, 26, "#fff0c0", 0.16, 700)}<circle cx="690" cy="130" r="42" fill="#fffbe0"/><path d="M150 80a40 40 0 1 0 34 62a34 34 0 1 1 -34 -62z" fill="#fdf8e6" opacity=".9"/>${pico(700, 380, 640, 190, "#a89a72", "#8a7c58")}${muralha(620, 226, 160, 38)}${morro(360, 50, "#8fa06a", 7)}${morro(404, 14, "url(#areia)", 6)}
    ${repetir(18, (i) => alguem(500 + (i % 9) * 52, 430 + Math.floor(i / 9) * 40, 0.85, { braco: "frente", extra: '<path d="M22 -76L44 -108" stroke="#dfe4ea" stroke-width="3"/>' }))}${pessoa(300, 516, 2.6, { ...JOSUE, braco: "alto" })}${multidao(20, 200, 450, 516, 2, 4, 1.1, 1.4)}${pedras(20, 460, 534, "#8b7a5a")}`),

  // 18:1-10: as sortes em Siló
  "JOS-sortes": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva(),
    `${ceu()}${sol(160, 100, 250)}${nuvem(700, 70, 1.1)}${morro(290, 60, "#93a878", 6)}${morro(340, 24, "#a3b06a", 7)}${tabernaculo(620, 420, 1.35)}<path d="M0 420H960V540H0z" fill="url(#relva)"/>${multidao(20, 250, 440, 470, 2, 7, 0.85, 1)}${multidao(740, 950, 440, 470, 2, 6, 0.85, 1, { vira: -1 })}
    ${pessoa(400, 516, 2.1, { ...JOSUE, barba: "#d9d4c8", braco: "frente" })}${sacerdote(590, 514, 2.1, { vira: -1 })}<path d="M462 470h66l-8 50h-50z" fill="#a8623a"/><ellipse cx="495" cy="470" rx="33" ry="9" fill="#5a3018"/>${repetir(5, (i) => pedra(474 + i * 8, 470 - (i % 2) * 4, 13, 9, "#efe6d2"))}<path d="M150 528h120v-46q-60 -14 -120 0z" fill="#f4e6c4" stroke="#a9783f" stroke-width="3"/><path d="M168 492q20 14 34 2t40 6M176 510q30 -10 72 4" stroke="#8a5a34" stroke-width="2.500" fill="none"/>`),

  // 20:4: o homem chega à porta da cidade de refúgio
  "JOS-refugio": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(180, 220, 280)}${pico(180, 380, 520, 150, "#8f6f78", "#735862")}<rect y="376" width="960" height="164" fill="url(#areia)"/>${muralha(560, 470, 400, 290)}<path d="M650 470V300Q720 230 790 300V470z" fill="#3b2414"/><path d="M660 470V306Q720 246 780 306V470z" fill="#f2c078"/><path d="M650 470V300Q664 284 680 274V470z" fill="#6a4528"/>
    ${pessoa(735, 486, 1.9, { tunica: "#e0cda6", manto: "#4f6a86", barba: "#e8e4da", vira: -1, braco: "frente" })}${pessoa(840, 494, 1.8, { tunica: "#d8c39a", manto: "#7a3a2c", barba: "#d9d4c8", vira: -1 })}
    <g transform="rotate(8 520 500)">${pessoa(520, 506, 2, { tunica: "#c98f6b", barba: "#33231a", cabelo: "#2e1f16", braco: "frente" })}</g>${repetir(4, (i) => nuvem(430 - i * 46, 504, (0.32 + i * 0.05).toFixed(2), "#e8cf9e", 0.6))}<g transform="rotate(6 130 470)">${pessoa(130, 470, 1.25, { tunica: "#a9b08a", manto: "#5f2f2a", barba: "#33231a", braco: "alto", extra: '<path d="M20 -110L30 -146" stroke="#dfe4ea" stroke-width="4"/>' })}</g>${pedras(24, 420, 534, "#8b6b4e")}`),

  // 22:10: o altar grande junto ao Jordão
  "JOS-testemunho": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva() + degrade("agua", [[0, "#8fd0de"], [1, "#2f7f9f"]]),
    `${ceu()}${sol(780, 100, 260)}${morro(270, 50, "#a9a88e", 6)}${morro(310, 24, "#b0b27a", 7)}<path d="M0 330Q300 316 560 332T960 326V400Q700 410 480 398T0 408z" fill="url(#agua)"/>${ondas(340, 398, "#e6f7fb", 40, 0.5)}<path d="M0 404Q300 392 560 404T960 398V540H0z" fill="url(#relva)"/>${pilhaDePedras(330, 496, 8, 8, 38, 30)}<path d="M322 262h318v-16h-318z" fill="#8a7d6c"/>
    ${pessoa(200, 512, 1.9, { tunica: "#c98f6b", manto: "#5b6a4a", braco: "alto" })}${pessoa(110, 518, 1.8, { tunica: "#a7b7c4", manto: "#7a3a2c", barba: "#33231a" })}${sacerdote(740, 512, 1.9, { sumo: false, vira: -1, barba: "#4a3222" })}${multidao(800, 950, 460, 512, 2, 4, 1.1, 1.4, { vira: -1 })}${capim(120, 430, 536, "#4a6a2c", 13)}`),

  // 24:15: "eu e minha casa"
  "JOS-casa": () => quadro(degrade("ceu", CEU_NOITE) + brilho("luz", [[0, "#ffe2a0", 0.95], [1, "#f0a040", 0]]) + degrade("parede", [[0, "#d8b586"], [1, "#a8835a"]]),
    `${ceu()}${estrelas(130, 220)}${morro(330, 60, "#3a3f5e", 6)}<rect y="400" width="960" height="140" fill="#5a4a3a"/>${casa(110, 420, 1.1, "#8a7058")}${casa(880, 420, 1.1, "#8a7058")}<path d="M230 480V170H730V480z" fill="url(#parede)"/><path d="M216 170H744V146H216z" fill="#7a5a3c"/><path d="M260 480V230H700V480z" fill="#f4c878"/><circle cx="480" cy="360" r="260" fill="url(#luz)" opacity=".8"/><path d="M250 480V220H710V480H696V234H264V480z" fill="#6a4528"/>
    ${pessoa(400, 492, 2.1, { ...JOSUE, barba: "#e8e4da", braco: "alto" })}${pessoa(520, 492, 1.95, { tunica: "#c98f6b", manto: "#8a3f5a", barba: "" })}${pessoa(605, 494, 1.7, { tunica: "#a9b08a", manto: "#5b6a4a", vira: -1 })}${pessoa(665, 496, 1.5, { tunica: "#a7b7c4", manto: "#4f6a86", barba: "", vira: -1 })}${pessoa(330, 498, 1.1, { tunica: "#dcb06f", cabelo: "#33231a", barba: "" })}${pessoa(462, 504, 0.9, { tunica: "#b7c09a", cabelo: "#33231a", barba: "" })}${pessoa(566, 506, 1, { tunica: "#d9b0b8", barba: "" })}`),
};
