import { CEU_DIA, CEU_TARDE, acaso, ajoelhado, arvore, brilho, camelo, capim, ceu, degrade, estrelas, fogo, jumento, luzSol, morro, nuvem, ondas, ovelha, palmeira, pedras, pessoa, pico, quadro, raios, repetir, sentado, sol, tenda } from "./traco.mjs";
import { vaso } from "./jo-a-proverbios.mjs";

const areia = () => degrade("areia", [[0, "#e6bd7c"], [1, "#a87542"]]);
const chao = (cor = "url(#areia)", y = 396) => `<path d="M0 ${y + 12}Q480 ${y - 14} 960 ${y + 12}V540H0z" fill="${cor}"/>`;
const pilha = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cy="2" rx="56" ry="7" fill="#000" opacity=".25"/>${repetir(3, (l) => repetir(5, (i) => `<rect x="${-50 + (l % 2) * 5 + i * 19}" y="${-16 - l * 15}" width="18" height="15" rx="4" fill="${(i + l) % 2 ? "#a2927a" : "#8a7b66"}"/>`))}</g>`;
const poco = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><ellipse rx="70" ry="22" fill="#8f7a5c"/><path d="M-66 0V-34H66V0Q0 34 -66 0z" fill="#b59a72"/><path d="M-66 -17Q0 16 66 -17M-40 -26V-2M-10 -20V8M24 -20V6M50 -26V-4" stroke="#6d5030" stroke-width="2.500" fill="none"/><ellipse cy="-34" rx="66" ry="18" fill="#c8ad84"/><ellipse cy="-34" rx="50" ry="12" fill="#1d3a48"/></g>`;
const lenha = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})">${repetir(5, (i) => `<path d="M${-40 + i * 4} ${-4 - i * 5}H${40 - i * 3}" stroke="${i % 2 ? "#8a5a34" : "#6a4226"}" stroke-width="7" stroke-linecap="round"/>`)}</g>`;
const ISAQUE = { tunica: "#e8d7ae", cabelo: "#33231a", barba: "" };
const ABRAAO = { tunica: "#e3d6b8", manto: "#7c4a3a", barba: "#d8d2c4" };
const JACO = { tunica: "#c9a878", manto: "#4f6a86", barba: "#4a3222" };
const EGITO = { tunica: "#f4ecd8", cabelo: "#17100c", barba: "" };
export const palacio = (corpo) => quadro(degrade("parede", [[0, "#e9c98f"], [1, "#c1914f"]]) + degrade("piso", [[0, "#b98a54"], [1, "#6d4526"]]) + degrade("coluna", [[0, "#a8552f"], [0.4, "#e0935a"], [1, "#83401f"]], false),
  `<rect width="960" height="540" fill="url(#parede)"/><path d="M0 40H960M0 64H960" stroke="#2f6f8c" stroke-width="9"/><path d="M0 52H960" stroke="#a3392a" stroke-width="7"/>
  ${[70, 330, 890].map((x) => `<g transform="translate(${x} 0)"><path d="M-27 90H27L32 396H-32z" fill="url(#coluna)"/><path d="M-27 96Q-52 60 -48 26H48Q52 60 27 96z" fill="#3f8a6d"/><path d="M-28 110H28M-28.500 122H28.500" stroke="#e8c46a" stroke-width="5"/><path d="M-40 390H40V404H-40z" fill="#7a4a28"/></g>`).join("")}
  <rect y="392" width="960" height="148" fill="url(#piso)"/><path d="M480 392V540M330 392L230 540M630 392L730 540M180 392L-20 540M780 392L980 540M0 428H960M0 476H960" stroke="#4d2f18" stroke-width="2" opacity=".45"/>${corpo}`);

export const cenas = {
  // 12:4-5: Abrão, Sarai e Ló saem de Harã
  "GEN-partida": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(760, 250, 330)}${raios(760, 250, 22, "#fff0c0", 0.14, 640)}${morro(320, 60, "#a78a6a", 6)}<g fill="#8f6a48">${[[60, 350, 54], [120, 350, 74], [190, 350, 48], [245, 350, 62]].map(([x, y, h]) => `<path d="M${x} ${y}V${y - h}h52v${h}z"/>`).join("")}</g>${chao()}
    ${camelo(330, 440, 1.05, "#a87a47", "#5f7a4d")}${camelo(210, 446, 1.05, "#b98a54", "#8c3b2a")}${camelo(90, 452, 1.05, "#a87a47", "#4f6a86")}${pedras(20, 440, 534, "#a27a4e")}
    ${ovelha(250, 508, 1.2)}${ovelha(310, 522, 1.2)}${ovelha(180, 524, 1.3)}${ovelha(120, 506, 1.1)}
    ${pessoa(690, 512, 2.1, { ...ABRAAO, barba: "#8a8078", cajado: true })}${pessoa(595, 512, 1.95, { tunica: "#c98f6b", manto: "#8a4b6c", barba: "" })}${pessoa(500, 508, 1.95, { tunica: "#a9b08a", manto: "#5b6a4a" })}${pessoa(415, 506, 1.7, { tunica: "#d2b48a", barba: "" })}`),

  // 14:18-20: pão e vinho de Melquisedeque
  "GEN-melquisedeque": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("verde", [[0, "#a9b770"], [1, "#5f7a3c"]]),
    `${ceu()}${sol(480, 90, 260)}${nuvem(160, 90, 1.2)}${morro(330, 70, "#9aa67c", 6)}<g transform="translate(720 330)"><path d="M-150 0V-70H150V0z" fill="#d9b985"/><path d="M-150 -70v-14h22v14h22v-14h22v14h22v-14h22v14h22v-14h22v14h22v-14h22v14h22v-14h22v14h22v-14h22v14z" fill="#d9b985"/><path d="M-20 0V-44Q0 -62 20 -44V0z" fill="#5a3a22"/><path d="M60 -70V-118H110V-70z" fill="#c9a26a"/></g>${chao("url(#verde)", 384)}${capim(120, 410, 536, "#46622c", 13)}
    ${pessoa(200, 470, 1.5, { tunica: "#a9b08a", manto: "#5b6a4a", cajado: true })}${pessoa(130, 490, 1.6, { tunica: "#c7a071", cajado: true })}${pessoa(250, 500, 1.7, { tunica: "#d2b48a", manto: "#8a6a3a" })}
    ${pessoa(370, 514, 2.3, { ...ABRAAO, barba: "#8a8078", braco: "frente" })}
    ${pessoa(600, 514, 2.4, { tunica: "#fbf6e8", manto: "#5a3f86", pano: "#f3ead4", barba: "#e8e4da", vira: -1, braco: "frente", extra: '<path d="M-11 -101Q0 -108 11 -101L12 -95Q0 -101 -12 -95z" fill="#e0a92e"/>' })}
    <g transform="translate(486 500)"><path d="M-46 -40H46V-32H-46zM-38 -32V6M38 -32V6" fill="#7a4e2a" stroke="#7a4e2a" stroke-width="6"/><ellipse cx="-18" cy="-47" rx="21" ry="9" fill="#d99b4a"/><path d="M-30 -50q4 -4 8 0M-20 -51q4 -4 8 0" stroke="#8a5a24" stroke-width="2" fill="none"/>${vaso(22, -40, 0.62, "#a8623a")}</g>
    ${pessoa(760, 500, 1.7, { tunica: "#e3d6b8", manto: "#6d7f96", vira: -1 })}${pessoa(840, 510, 1.7, { tunica: "#d8c39a", vira: -1, barba: "" })}`),

  // 21:17-19: Deus abre os olhos de Agar, e ela vê a água
  "GEN-agar": () => quadro(degrade("ceu", [[0, "#6fa9c9"], [0.7, "#fbe6b4"]]) + luzSol() + areia() + brilho("gloria", [[0, "#fffbe0", 0.9], [1, "#ffe9a0", 0]]),
    `${ceu()}${sol(180, 90, 280)}<path d="M560 0H760L700 440H560z" fill="#fff6cf" opacity=".35"/>${morro(330, 60, "#c9a27e", 6)}${morro(362, 30, "#d2a974", 6)}${chao()}${pedras(46, 430, 534, "#a27a4e")}${capim(40, 420, 534, "#8d8a4a", 13)}
    <circle cx="640" cy="440" r="170" fill="url(#gloria)" opacity=".7"/>${poco(670, 500, 1.35)}${palmeira(800, 440, 1.2)}
    <g transform="translate(190 470)"><path d="M0 0Q-8 -40 4 -78M2 -40Q-30 -60 -44 -82M4 -56Q34 -70 52 -98" stroke="#6a4a2c" stroke-width="8" fill="none"/>${repetir(26, () => `<ellipse cx="${acaso(-72, 82).toFixed(0)}" cy="${acaso(-128, -72).toFixed(0)}" rx="15" ry="7" fill="${acaso() > 0.5 ? "#8a9a4e" : "#6f8240"}"/>`)}</g>
    ${sentado(215, 500, 1.5, { tunica: "#d8a56b", manto: "#8a6a3a", barba: "" })}
    ${pessoa(510, 514, 2.2, { tunica: "#b9654a", manto: "#3f6f73", pano: "#f0dcae", pele: "#8f5f3c", barba: "", braco: "frente" })}`),

  // 18:1-10: três visitantes debaixo da árvore, e Sara na tenda
  "GEN-visita": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("verde", [[0, "#c2b26a"], [1, "#7d7a3c"]]),
    `${ceu()}${sol(820, 80, 280)}${nuvem(560, 80, 1)}${morro(330, 60, "#a9ad80", 6)}${chao("url(#verde)", 388)}${capim(130, 410, 536, "#6a6a30", 12)}${tenda(170, 480, 2.1)}
    ${pessoa(185, 478, 1.55, { tunica: "#c98f6b", manto: "#8a4b6c", barba: "" })}${arvore(690, 446, 2.6, ["#4a6b34", "#6b8f48", "#8fae60"])}
    <g transform="translate(700 520)"><ellipse rx="120" ry="16" fill="#c9a26a"/><ellipse cx="-50" cy="-4" rx="26" ry="8" fill="#e3b777"/><ellipse cx="4" cy="-5" rx="30" ry="9" fill="#a5643a"/>${vaso(62, 2, 0.6)}</g>
    ${pessoa(610, 496, 1.9, { tunica: "#fbf6e8", manto: "#d9c79a", barba: "#6a4a2e", vira: -1 })}${pessoa(705, 490, 1.9, { tunica: "#fbf6e8", manto: "#b9c4cc", vira: -1 })}${pessoa(800, 496, 1.9, { tunica: "#fbf6e8", manto: "#c9b08a", barba: "#33231a", vira: -1 })}
    ${ajoelhado(450, 516, 1.9, { ...ABRAAO, maos: "prece" })}`),

  // 19:27-28: Abraão olha a fumaça que sobe da planície
  "GEN-sodoma": () => quadro(degrade("ceu", [[0, "#3b3f58"], [0.5, "#a0644e"], [1, "#f0a45a"]]) + brilho("brasa", [[0, "#ffd98a", 0.95], [0.5, "#f0703a", 0.5], [1, "#a8351e", 0]]) + degrade("rocha", [[0, "#6b5340"], [1, "#2f2320"]]),
    `${ceu()}<rect y="330" width="960" height="210" fill="#7a5238"/><ellipse cx="560" cy="352" rx="420" ry="130" fill="url(#brasa)"/>${repetir(4, (c) => repetir(9, (i) => nuvem(420 + c * 105 + i * 9 + acaso(-14, 14), 336 - i * 34, (0.5 + i * 0.13).toFixed(2), i < 3 ? "#5a4038" : "#3a3440", 0.62)))}
    ${repetir(12, (i) => `<path d="M${370 + i * 34} 356v-${(14 + (i * 7) % 22)}h20v${14 + (i * 7) % 22}z" fill="#3a231a"/>`)}${[400, 480, 570, 650, 720].map((x, i) => fogo(x, 356, (0.32 + (i % 3) * 0.1).toFixed(2))).join("")}<path d="M300 380Q600 400 960 372V400Q620 424 300 402z" fill="#c9a08a" opacity=".5"/>
    <path d="M0 420Q170 396 300 440Q420 478 470 540H0z" fill="url(#rocha)"/>${pedras(18, 470, 534, "#4a3a32")}${pessoa(220, 508, 2.4, { ...ABRAAO, costas: true, cajado: true })}`),

  // 22:9-13: o carneiro preso no arbusto
  "GEN-moria": () => quadro(degrade("ceu", [[0, "#6f9cc0"], [0.65, "#f6dfae"], [1, "#fbeccb"]]) + luzSol() + degrade("monte", [[0, "#b59a72"], [1, "#6d5438"]]),
    `${ceu()}${sol(480, 60, 320)}${raios(480, 40, 26, "#fff7d0", 0.2, 700)}${pico(120, 400, 360, 170, "#a59c94", "#857c78")}${pico(880, 400, 380, 150, "#aea59a", "#8c837d")}<path d="M0 470Q240 372 480 376Q740 372 960 460V540H0z" fill="url(#monte)"/>${pedras(40, 430, 534, "#8b7a63")}${capim(50, 430, 534, "#7a7a42", 12)}
    ${pilha(420, 488, 2)}${lenha(420, 396, 1.5)}${pessoa(265, 512, 2.4, { ...ABRAAO, barba: "#e8e4da", braco: "frente" })}${pessoa(560, 508, 2, { ...ISAQUE, vira: -1 })}
    <g transform="translate(790 500)">${repetir(34, () => { const x = acaso(-90, 90).toFixed(0); return `<path d="M${(x * 0.3).toFixed(0)} 4Q${x} -40 ${x} ${acaso(-110, -50).toFixed(0)}" stroke="${acaso() > 0.5 ? "#5d6a34" : "#7a8544"}" stroke-width="4" fill="none"/>`; })}</g>
    <g transform="translate(745 508) scale(-2.300 2.300)"><path d="M-12 -12V0M-6 -10V0M8 -10V0M13 -12V0" stroke="#4d3c30" stroke-width="3"/><g fill="#efe6d2"><circle cx="-12" cy="-19" r="9"/><circle cx="0" cy="-23" r="11"/><circle cx="12" cy="-19" r="9"/><ellipse cy="-15" rx="18" ry="8"/></g><ellipse cx="23" cy="-24" rx="7" ry="5" fill="#7a5d48"/><circle cx="25" cy="-25" r="1" fill="#120c08"/><path d="M19 -28Q10 -40 6 -30Q5 -22 14 -23M22 -29Q26 -42 33 -34Q36 -26 28 -25" stroke="#c9a56a" stroke-width="3.500" fill="none"/></g>
    ${repetir(12, () => { const x = acaso(690, 790).toFixed(0); return `<path d="M${x} 506q-6 -30 ${acaso(-14, 14).toFixed(0)} -52" stroke="#6d7a3c" stroke-width="4" fill="none"/>`; })}`),

  // 24:15-20: Rebeca tira água para os camelos
  "GEN-rebeca": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + areia(),
    `${ceu()}${sol(170, 260, 300)}${morro(330, 40, "#a78a6a", 6)}<g fill="#a87f58">${[[600, 60], [660, 84], [735, 56], [800, 74], [870, 50]].map(([x, h]) => `<path d="M${x} 370v-${h}h60v${h}z"/><path d="M${x + 22} 370v-26h14v26z" fill="#4a301c"/>`).join("")}</g>${chao("url(#areia)", 376)}${palmeira(560, 400, 1.1)}${pedras(20, 430, 534, "#a27a4e")}
    ${camelo(150, 452, 1.25, "#a87a47", "#5f7a4d")}${camelo(60, 494, 1.45, "#b98a54", "#8c3b2a")}${camelo(250, 500, 1.45, "#b98a54", "#4f6a86")}
    <path d="M330 500h150l-10 26H340z" fill="#8f7a5c"/><path d="M336 500h138l-3 8H339z" fill="#4f9ab4"/>
    ${pessoa(540, 516, 2.2, { tunica: "#d0705a", manto: "#3f6f73", pano: "#f3dfae", barba: "", vira: -1, braco: "frente" })}${vaso(490, 470, 0.95)}<path d="M480 424Q462 440 456 498" stroke="#8fd0de" stroke-width="7" fill="none" opacity=".85"/>
    ${poco(680, 506, 1.25)}${pessoa(830, 514, 2.1, { tunica: "#d8c39a", manto: "#6b4a2a", barba: "#b8b0a4", vira: -1 })}`),

  // 25:29-34: o guisado de lentilhas
  "GEN-lentilhas": () => quadro(degrade("ceu", [[0, "#7ea6c4"], [0.7, "#f3d6a0"]]) + areia() + brilho("fogo", [[0, "#ffd98a", 0.9], [1, "#f08a30", 0]]),
    `${ceu()}${morro(330, 60, "#a89a78", 6)}${chao("url(#areia)", 384)}${tenda(740, 470, 2.2)}${tenda(110, 420, 0.9)}${capim(50, 410, 530, "#8d8a4a", 12)}<circle cx="500" cy="480" r="130" fill="url(#fogo)" opacity=".8"/>${fogo(470, 514, 0.45)}${fogo(500, 518, 0.55)}${fogo(530, 514, 0.45)}
    <g transform="translate(500 478)"><path d="M-46 -30Q-52 16 0 18Q52 16 46 -30z" fill="#3a2a22"/><ellipse cy="-30" rx="47" ry="13" fill="#5a4234"/><ellipse cy="-30" rx="40" ry="9" fill="#b34a2a"/>${repetir(16, () => `<circle cx="${acaso(-30, 30).toFixed(0)}" cy="${acaso(-35, -26).toFixed(0)}" r="2.200" fill="#e08a4a"/>`)}</g>${repetir(4, (i) => nuvem(500 + acaso(-8, 8), 420 - i * 26, (0.16 + i * 0.07).toFixed(2), "#ffffff", 0.45))}
    ${pessoa(630, 512, 2.2, { ...JACO, barba: "", cabelo: "#33231a", vira: -1, braco: "frente" })}
    ${pessoa(340, 514, 2.35, { tunica: "#a5562f", manto: "#6b3a20", cabelo: "#8a3a1a", barba: "#a8481f", braco: "frente" })}<path d="M262 330Q226 410 268 486M262 330L268 486" stroke="#6a4226" stroke-width="5" fill="none"/>`),

  // 32:24-31: a luta até raiar a alva
  "GEN-jaboque": () => quadro(degrade("ceu", [[0, "#141a40"], [0.5, "#4b3f74"], [0.85, "#e08a6a"], [1, "#f9cf94"]]) + brilho("alva", [[0, "#fff2c0", 0.9], [1, "#f0a060", 0]]) + degrade("rio", [[0, "#6a7fae"], [1, "#25355f"]]),
    `${ceu()}${estrelas(140, 230)}<circle cx="690" cy="350" r="300" fill="url(#alva)"/>${morro(350, 60, "#3a335c", 6)}${morro(384, 30, "#2c2848", 6)}<path d="M0 420Q300 392 560 430T960 420V470Q700 486 500 462T0 474z" fill="url(#rio)"/>${ondas(426, 462, "#dfe4ff", 40, 0.4)}<path d="M0 472Q300 452 520 470T960 466V540H0z" fill="#3b2f3e"/>${pedras(34, 484, 536, "#5a4a5c")}
    <circle cx="500" cy="420" r="150" fill="url(#alva)" opacity=".55"/>${pessoa(452, 516, 2.5, { ...JACO, braco: "abraco" })}${pessoa(536, 514, 2.6, { tunica: "#fbf6e8", manto: "#d9cfae", cabelo: "#5a4030", barba: "#5a4030", vira: -1, braco: "abraco" })}`),

  // 33:4: Esaú corre e abraça Jacó
  "GEN-esau": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + degrade("verde", [[0, "#b9b06a"], [1, "#74733a"]]),
    `${ceu()}${sol(480, 100, 300)}${nuvem(200, 80, 1.2)}${nuvem(780, 90, 1)}${morro(330, 70, "#a3a47c", 6)}${chao("url(#verde)", 386)}${capim(140, 410, 536, "#66662e", 12)}
    ${repetir(9, (i) => pessoa(30 + i * 26, 430 + (i % 3) * 10, 1.05, { tunica: ["#a5562f", "#8a6a3a", "#b98a6a"][i % 3], manto: ["#6b3a20", "#5b4a2a", undefined][i % 3], barba: "#5a3020", cajado: i % 2 === 0 }))}
    ${camelo(880, 440, 1, "#b98a54", "#8c3b2a", -1)}${pessoa(690, 470, 1.4, { tunica: "#c98f6b", manto: "#7a3a2c", barba: "", vira: -1 })}${pessoa(735, 480, 0.95, { tunica: "#e0cda6", barba: "", cabelo: "#33231a", vira: -1 })}${pessoa(775, 484, 1.45, { tunica: "#d0a0a8", manto: "#3f6f73", barba: "", vira: -1 })}${pessoa(820, 494, 1, { tunica: "#c98a4a", barba: "", cabelo: "#33231a", vira: -1 })}${ovelha(900, 510, 1.3, -1)}${ovelha(660, 524, 1.2, -1)}
    ${pessoa(520, 514, 2.4, { ...JACO, vira: -1, braco: "abraco" })}${pessoa(448, 514, 2.5, { tunica: "#a5562f", manto: "#6b3a20", cabelo: "#8a3a1a", barba: "#a8481f", braco: "abraco" })}`),

  // 40:5-8: José na prisão com o copeiro e o padeiro
  "GEN-prisao": () => quadro(degrade("pedra", [[0, "#4a4038"], [1, "#241d1a"]]) + brilho("luz", [[0, "#fff2c0", 0.8], [1, "#f0b060", 0]]),
    `<rect width="960" height="540" fill="url(#pedra)"/><path d="${repetir(8, (i) => `M0 ${i * 54}H960${repetir(9, (j) => `M${j * 120 + (i % 2) * 60} ${i * 54}v54`)}`)}" stroke="#15100e" stroke-width="3" opacity=".7"/><path d="M680 50H800V170H680z" fill="#cfe4ea"/><path d="M700 50V170M725 50V170M750 50V170M775 50V170" stroke="#1d1512" stroke-width="7"/><path d="M680 170H800L560 540H250z" fill="#fff2c0" opacity=".16"/><rect y="432" width="960" height="108" fill="#5a4634"/>${repetir(120, () => { const x = acaso(0, 960).toFixed(0), y = acaso(440, 536).toFixed(0); return `<path d="M${x} ${y}l${acaso(-16, 16).toFixed(0)} ${acaso(-4, 4).toFixed(0)}" stroke="#c9a25a" stroke-width="2"/>`; })}<circle cx="440" cy="400" r="240" fill="url(#luz)" opacity=".5"/>
    ${pessoa(440, 510, 2.5, { tunica: "#d8c39a", cabelo: "#2a1a10", barba: "", braco: "frente" })}${sentado(620, 510, 1.9, { tunica: "#f4ecd8", manto: "#7a2f4a", pano: "#e9e0c8", barba: "", vira: -1 })}${sentado(790, 512, 1.9, { tunica: "#f4ecd8", manto: "#8a6a3a", pano: "#e9e0c8", barba: "", vira: -1 })}
    <g transform="translate(200 430)"><path d="M-36 0Q0 -14 36 0L30 26H-30z" fill="#6a4a2c"/><ellipse rx="36" ry="9" fill="#8a6238"/></g>`),

  // 41:14-43: José diante de Faraó
  "GEN-farao": () => palacio(`<path d="M640 400H880V440H640z" fill="#a5702f"/><path d="M660 380H860V402H660z" fill="#c78f3f"/><path d="M790 200H850V384H790z" fill="#2f6f8c"/><path d="M786 192H854V208H786z" fill="#e8c46a"/>
    ${sentado(760, 382, 2, { tunica: "#fffaf0", manto: "#e0c05a", pano: "#2f6f8c", barba: "", vira: -1, extra: '<path d="M-10 -96" />' })}
    ${pessoa(470, 512, 2.4, { tunica: "#fffaf0", cabelo: "#17100c", barba: "", braco: "frente", extra: '<path d="M-8 -78Q0 -68 8 -78" fill="none" stroke="#e0a92e" stroke-width="4"/>' })}
    ${pessoa(170, 470, 1.8, EGITO)}${pessoa(235, 484, 1.8, { ...EGITO, tunica: "#e9dcc0" })}${pessoa(590, 470, 1.6, { ...EGITO, vira: -1 })}${pessoa(925, 500, 1.9, { ...EGITO, vira: -1, cajado: true })}`),

  // 48:14: Jacó cruza as mãos sobre Efraim e Manassés
  "GEN-bencao": () => quadro(degrade("parede", [[0, "#e3c594"], [1, "#b98a54"]]) + degrade("piso", [[0, "#a87a4a"], [1, "#6a4526"]]) + brilho("luz", [[0, "#fff8d8", 0.9], [1, "#ffe7a8", 0]]),
    `<rect width="960" height="540" fill="url(#parede)"/><path d="M80 80H230V240H80z" fill="#9fd0e0"/><path d="M80 200Q150 186 230 200V240H80z" fill="#7da05a"/><path d="M72 72H238V84H72zM72 236H238V250H72zM72 72H84V250H72zM226 72H238V250H226z" fill="#7a4e2a"/><rect y="420" width="960" height="120" fill="url(#piso)"/><circle cx="480" cy="330" r="290" fill="url(#luz)" opacity=".7"/>
    <path d="M270 420H690V470H270z" fill="#8a5a34"/><path d="M262 330H282V500H262zM678 380H696V500H678z" fill="#6a4226"/><path d="M280 392H684V424H280z" fill="#efe3c8"/><path d="M280 408H684V446H280z" fill="#8a4b3c"/><path d="M280 420H684M280 432H684" stroke="#d9a56a" stroke-width="3"/>
    <g transform="translate(480 440)"><path d="M-66 0Q-70 -110 -30 -140H30Q70 -110 66 0z" fill="#e3d6b8"/><path d="M-66 0Q-74 -110 -30 -140L-12 -140Q-34 -70 -30 0zM66 0Q74 -110 30 -140L12 -140Q34 -70 30 0z" fill="#4f6a86"/><ellipse cy="-172" rx="30" ry="34" fill="#b07a50"/><path d="M-30 -168Q-28 -96 0 -92Q28 -96 30 -168Q16 -148 0 -150Q-16 -148 -30 -168z" fill="#eeeae0"/><path d="M-36 -170Q-40 -214 0 -214Q40 -214 36 -170Q30 -194 0 -194Q-30 -194 -36 -170z" fill="#efe3c8"/><path d="M-18 -174h10M8 -174h10" stroke="#33231a" stroke-width="3"/><path d="M-6 -152Q0 -148 6 -152" stroke="#8a5a3a" stroke-width="2" fill="none"/></g>
    ${pessoa(395, 520, 1.55, { tunica: "#e0cda6", cabelo: "#17100c", barba: "" })}${pessoa(565, 520, 1.55, { tunica: "#c98a4a", cabelo: "#17100c", barba: "", vira: -1 })}
    <path d="M432 322Q500 350 552 366" stroke="#6d86a0" stroke-width="22" fill="none" stroke-linecap="round"/><ellipse cx="562" cy="368" rx="17" ry="9" fill="#b07a50"/><path d="M528 322Q460 350 408 366" stroke="#4f6a86" stroke-width="22" fill="none" stroke-linecap="round"/><ellipse cx="398" cy="368" rx="17" ry="9" fill="#b07a50"/>
    ${pessoa(800, 516, 2.5, { tunica: "#fffaf0", cabelo: "#17100c", barba: "", vira: -1, extra: '<path d="M-8 -78Q0 -68 8 -78" fill="none" stroke="#e0a92e" stroke-width="4"/>' })}`),
};
