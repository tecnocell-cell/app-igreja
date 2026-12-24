import { CEU_DIA, CEU_NOITE, CEU_TARDE, ajoelhado, areia, arvore, brilho, camelo, capim, casa, ceu, colunas, degrade, estrelas, harpa, luzSol, morro, muralha, nuvem, palmeira, parede, pessoa, quadro, raios, repetir, sala, sentado, sol, templo } from "./traco.mjs";
import { agua, luz, relva, vaso } from "./jo-a-proverbios.mjs";
import { lampada } from "./samuel.mjs";
import { calice, crianca, pao } from "./mateus.mjs";
import { janela, mesa } from "./corintios.mjs";
import { deitado } from "./marcos.mjs";
import { anjo } from "./sofonias-a-malaquias.mjs";

const TOBIT = { tunica: "#e9dcc0", manto: "#35588a", cabelo: "#d8d2c8", barba: "#d8d2c8" };
const TOBIT_BAIXO = { tunica: "#e9dcc0", manto: "#35588a", pano: "#d8d2c8", barba: "#d8d2c8" };
const TOBIAS = { tunica: "#f0dfb8", manto: "#2f7a5a", cabelo: "#3a2418", barba: "" };
const TOBIAS_BAIXO = { tunica: "#f0dfb8", manto: "#2f7a5a", pano: "#3a2418", barba: "" };
/** Rafael viaja como um homem comum: só no fim aparece como anjo. */
const AZARIAS = { tunica: "#f6efe0", manto: "#b5702f", cabelo: "#6a4426", barba: "" };
const ANA = { tunica: "#ecd8c8", manto: "#7a3f5a", pano: "#d8c6cc", barba: "" };
const SARA = { tunica: "#f6e6ea", manto: "#a83a5a", pano: "#f0d0da", barba: "" };
const RAGUEL = { tunica: "#e6d3a8", manto: "#7a4a22", cabelo: "#8a8078", barba: "#8a8078" };
const EDNA = { tunica: "#dfe6d0", manto: "#4f6a3a", pano: "#cfdcc0", barba: "" };
const POBRE = { tunica: "#a8987c", manto: "", cabelo: "#33231a", barba: "#33231a" };
/** O cego: os olhos ficam cobertos por uma película branca. */
const olhoBranco = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f4ee" stroke="#8a6a50" stroke-width=".5"/>`;
const VEU_EM_PE = olhoBranco(-2.6, -91.5, 1.2) + olhoBranco(3, -91.5, 1.2);
const VEU_BAIXO = olhoBranco(5.6, -88, 1.9) + olhoBranco(11.4, -88, 1.7);

const cao = (x, y, e, vira = 1) => `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><ellipse cy="1" rx="26" ry="3.500" fill="#000" opacity=".2"/><path d="M-17 -22L-20 0M-11 -20L-10 0M13 -22L12 0M19 -23L22 0" stroke="#a8763f" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M-20 -26Q-34 -34 -32 -46" stroke="#a8763f" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M-22 -26Q-22 -35 -8 -34H12Q20 -36 23 -42L34 -46Q42 -44 46 -37Q44 -32 34 -32Q28 -20 18 -17Q0 -14 -16 -18Q-22 -20 -22 -26z" fill="#bd8a4e"/><path d="M27 -45Q18 -44 19 -31Q25 -30 29 -42z" fill="#7a5028"/><circle cx="35" cy="-40" r="1.700" fill="#1a0f08"/><circle cx="46" cy="-37" r="2.200" fill="#1a0f08"/></g>`;
const peixe = (x, y, e, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${e})"><path d="M-52 0Q-22 -30 26 -9L56 -26L48 0L56 26L26 9Q-22 30 -52 0z" fill="#7f9fb2"/><path d="M-52 0Q-18 16 26 5L26 9Q-22 30 -52 0z" fill="#e6eff0"/><path d="M-14 -17Q-2 -34 14 -13z" fill="#5f7f90"/><circle cx="-36" cy="-4" r="3.600" fill="#fff"/><circle cx="-36" cy="-4" r="2" fill="#1a0f08"/><path d="M-22 -13Q-14 0 -22 13" stroke="#4f6f80" stroke-width="2.500" fill="none"/><path d="M-8 -6q5 6 0 12M4 -5q5 5 0 10M15 -4q4 4 0 8" stroke="#5f7f90" stroke-width="1.800" fill="none"/></g>`;
const pardal = (x, y, e, vira = 1) => `<g transform="translate(${x} ${y}) scale(${e * vira} ${e})"><path d="M-22 4L-8 -6Q2 -14 12 -9L19 -6L12 -3Q8 8 -4 7z" fill="#8a6240"/><path d="M-10 -3Q-2 -8 4 0Q-2 6 -10 -3z" fill="#5a3a22"/><circle cx="10" cy="-7" r="1.300" fill="#1a0f08"/></g>`;
const pa = (x, y, e) => `<g transform="translate(${x} ${y}) rotate(18) scale(${e})"><path d="M-3 -70H3V0H-3z" fill="#6a4528"/><path d="M-11 0H11L8 24Q0 32 -8 24z" fill="#7a818c"/></g>`;
const saco = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-7 -30Q-26 -10 -19 0H19Q26 -10 7 -30z" fill="#b98a4a"/><path d="M-10 -38H10L6 -28H-6z" fill="#a0743a"/><path d="M-9 -30H9" stroke="#5a3b20" stroke-width="3"/><circle cy="-13" r="5" fill="#a3271f"/></g>`;
const incenso = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-20 -22H20Q18 -6 6 -4V0H-6V-4Q-18 -6 -20 -22z" fill="#a8763a"/><ellipse cy="-22" rx="20" ry="5" fill="#e8702a"/><path d="M-6 -28Q-26 -60 0 -84T-4 -140M8 -28Q26 -54 8 -80T18 -128" stroke="#e8e0ea" stroke-width="9" stroke-linecap="round" fill="none" opacity=".55"/></g>`;
const folha = (x, y, l) => `<path d="M${x} ${y}L${x + 16} ${y - 26}H${x + l - 16}L${x + l} ${y}z" fill="#f6ead0" stroke="#c9b48a"/><path d="M${x + 24} ${y - 18}H${x + l - 26}M${x + 18} ${y - 9}H${x + l - 40}" stroke="#8a7350" stroke-width="2.500"/>`;
const chao = (cor = "url(#areia)", y = 400) => `<path d="M0 ${y}Q480 ${y - 24} 960 ${y}V540H0z" fill="${cor}"/>`;
const ninive = (y) => `${muralha(0, y, 960, 130, "#c79a66")}${[150, 470, 800].map((x) => muralha(x, y, 80, 190, "#b98a58")).join("")}<path d="M480 ${y}v-70q30 -40 60 0v70z" fill="#3a2418"/>`;
const caminho = (y = 384) => `<path d="M60 540Q360 470 560 430T820 ${y}H850Q740 436 660 470T480 540z" fill="#ead8b0"/>`;

export const cenas = {
  "TOB-livro": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${sala("#d0a270")}${janela(410, 74, 150, 120)}<circle cx="480" cy="330" r="370" fill="url(#luz)" opacity=".85"/>${sentado(270, 512, 3.2, TOBIT_BAIXO)}${mesa(390, 430, 210, 76)}${folha(410, 430, 170)}<path d="M382 350L418 414" stroke="#5a3b20" stroke-width="5" stroke-linecap="round"/>${lampada(650, 424)}${pessoa(740, 514, 3, { ...TOBIAS, vira: -1, braco: "frente" })}${vaso(880, 512, 1.3)}`),

  "TOB-pao": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(150, 90, 280)}${nuvem(620, 70, 1.2)}${ninive(370)}${chao("url(#areia)", 372)}${pessoa(330, 512, 3.2, { ...TOBIT, cabelo: "#6a5a4a", barba: "#6a5a4a", braco: "frente" })}${pao(434, 292, 1.4)}<g transform="translate(236 508) scale(1.7)"><path d="M-26 0L-32 -28H32L26 0z" fill="#a8763f"/><path d="M-32 -28H32V-22H-32z" fill="#7a5028"/>${pao(-14, -32, 0.9)}${pao(12, -33, 0.9)}</g>${pessoa(560, 512, 2.9, { ...POBRE, vira: -1, braco: "frente" })}${crianca(660, 516, 2, "#a89a80", { vira: -1, braco: "alto" })}${pessoa(760, 512, 2.8, { ...ANA, tunica: "#b8a88c", manto: "#6a5a4a", vira: -1 })}`),

  "TOB-enterro": () => quadro(degrade("ceu", CEU_NOITE) + luz() + degrade("chao", [[0, "#6a5a50"], [1, "#33291f"]]),
    `${ceu()}${estrelas(90, 280)}<circle cx="760" cy="100" r="42" fill="#f6f0d8"/><circle cx="760" cy="100" r="160" fill="url(#luz)" opacity=".5"/>${morro(330, 60, "#2a2f4e", 5)}${muralha(0, 372, 360, 110, "#4a4258")}${chao("url(#chao)", 380)}<path d="M430 470Q560 436 720 470Q700 508 570 510Q450 506 430 470z" fill="#1c130c"/><path d="M730 474Q780 420 850 470Q880 500 740 498z" fill="#7a5a40"/><g transform="translate(560 474) scale(2)"><path d="M-54 2Q-50 -14 -36 -15H34Q52 -14 54 2Q0 10 -54 2z" fill="#efe6d2"/><path d="M-30 -14V4M-6 -15V6M18 -15V5M40 -13V3" stroke="#c9b48a" stroke-width="2"/></g>${pessoa(340, 512, 3.2, { ...TOBIT, cabelo: "#6a5a4a", barba: "#6a5a4a", braco: "frente" })}${pa(444, 330, 2.1)}<path d="M888 506V452" stroke="#5a3b20" stroke-width="6"/><circle cx="888" cy="438" r="70" fill="url(#luz)"/><path d="M880 452Q874 432 888 416Q902 432 896 452z" fill="#f8a93a"/>`),

  "TOB-cego": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + degrade("chao", [[0, "#c9a070"], [1, "#8a6238"]]),
    `${ceu()}${sol(800, 210, 240)}${morro(330, 40, "#6a5a6a", 6)}${chao("url(#chao)", 390)}${casa(840, 430, 1.9, "#d8b27a", true)}<path d="M60 470V200H640V470z" fill="#d8b27a"/><path d="${repetir(8, (i) => `M60 ${232 + i * 32}H640`)}${repetir(8, (r) => repetir(8, (c) => `M${96 + c * 72 + (r % 2) * 34} ${200 + r * 32}v32`))}" stroke="#8a6238" stroke-width="2" opacity=".5"/><path d="M50 200H650V182H50z" fill="#b98a58"/>${pardal(190, 172, 2)}${pardal(290, 172, 2, -1)}${pardal(400, 173, 2)}${pardal(520, 120, 2, -1)}<path d="M160 484H500V508H160z" fill="#8a4a3a"/><path d="M160 484H500V491H160z" fill="#c98a5a"/>${deitado(330, 482, 3.1, "#35588a", "#cfc8bc")}${pessoa(700, 516, 3, { ...ANA, vira: -1, braco: "frente" })}`),

  "TOB-sara": () => quadro(parede() + brilho("luz", [[0, "#fff6d8", 0.95], [0.5, "#ffd98a", 0.4], [1, "#f0a040", 0]]) + degrade("ceu", CEU_TARDE),
    `${sala("#c08f6a")}${janela(520, 90, 240, 210, '<path d="M520 262L590 210L650 250L710 200L760 240V300H520z" fill="#6a5a86"/>')}<path d="M520 110L250 520H680L760 300z" fill="#fff0c0" opacity=".28"/><circle cx="640" cy="200" r="260" fill="url(#luz)" opacity=".6"/>${ajoelhado(420, 512, 4, { ...SARA, maos: "prece" })}<path d="M60 512V400H250V512z" fill="#7a4a2c"/><path d="M50 400Q150 372 260 400V424H50z" fill="#d8b8c0"/><path d="M70 392Q100 370 134 392z" fill="#fffaf0"/>${lampada(850, 420)}`),

  "TOB-conselhos": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${sala("#c99a66")}${janela(420, 74, 150, 120)}<circle cx="480" cy="330" r="340" fill="url(#luz)" opacity=".8"/>${sentado(330, 512, 3.3, { ...TOBIT_BAIXO, extra: VEU_BAIXO })}<path d="M262 512L246 260" stroke="#5a3b20" stroke-width="8" stroke-linecap="round"/>${ajoelhado(570, 512, 3.3, { ...TOBIAS_BAIXO, maos: "prece", vira: -1 })}${pessoa(790, 512, 2.8, { ...ANA, vira: -1 })}${vaso(120, 512, 1.4)}${vaso(690, 512, 0.9, "#7a4a32")}`),

  "TOB-partida": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + relva(),
    `${ceu()}${sol(780, 120, 280)}${nuvem(380, 70, 1.1)}<path d="M480 340L620 200L700 262L810 180L960 310V350H480z" fill="#8a8aa0"/>${morro(344, 36, "#a3b070", 6)}${chao("url(#relva)", 388)}${caminho(378)}${casa(120, 440, 2, "#dcb684", true)}${pessoa(80, 512, 2.7, { ...TOBIT, extra: VEU_EM_PE, braco: "alto" })}${pessoa(210, 512, 2.7, { ...ANA, braco: "alto" })}${pessoa(470, 512, 3.1, { ...TOBIAS, cajado: true })}${pessoa(630, 508, 3.1, { ...AZARIAS, cajado: true })}${cao(360, 520, 1.9)}${palmeira(890, 430, 1.4, -1)}`),

  "TOB-peixe": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + relva() + agua(),
    `${ceu()}${sol(200, 230, 260)}${morro(300, 60, "#6a5a86", 5)}${morro(330, 20, "#5a7a5a", 7)}<path d="M0 340H960V460Q700 420 520 470T0 540z" fill="url(#agua)"/><path d="${repetir(16, (i) => `M${20 + ((i * 131) % 860)} ${352 + ((i * 29) % 70)}q14 -6 28 0t28 0`)}" stroke="#ffffff" stroke-width="3" opacity=".5" fill="none"/><path d="M0 540Q240 520 460 474T960 424V540z" fill="url(#relva)"/>${pessoa(520, 510, 3.2, { ...TOBIAS, manto: "", vira: -1, braco: "frente" })}<path d="M250 372q20 -40 60 -40M380 366q-10 -30 -40 -40M230 384q50 -14 170 0" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"/>${peixe(354, 306, 2, 24)}${pessoa(700, 506, 3.2, { ...AZARIAS, vira: -1, braco: "alto" })}${cao(850, 512, 1.8, -1)}${capim(60, 500, 538, "#48652f", 16)}`),

  "TOB-casamento": () => quadro(parede() + luz() + degrade("ceu", CEU_DIA),
    `${sala("#d8b27a")}${colunas([50, 910], 90, 430, 44, "#efe0bd")}${janela(405, 74, 150, 120)}<path d="M100 60Q230 130 400 66M560 66Q730 130 860 60" stroke="#6a8a3a" stroke-width="10" fill="none"/>${[150, 200, 250, 300, 350, 610, 660, 710, 760, 810].map((x) => `<circle cx="${x}" cy="${x < 480 ? 96 - Math.abs(250 - x) * 0.18 : 96 - Math.abs(710 - x) * 0.18}" r="9" fill="${x % 100 ? "#f3d9df" : "#d9577a"}"/>`).join("")}<circle cx="480" cy="330" r="360" fill="url(#luz)" opacity=".85"/>${pessoa(400, 512, 3.1, { ...TOBIAS, braco: "frente" })}${pessoa(590, 512, 3, { ...SARA, vira: -1, braco: "frente" })}${pessoa(492, 506, 2.9, { ...RAGUEL })}${pessoa(260, 512, 2.9, { ...AZARIAS })}${sentado(860, 512, 2.6, { ...EDNA, vira: -1 })}${mesa(680, 442, 104, 66)}${folha(684, 442, 96)}${calice(140, 430, 1.2)}<path d="M80 430H200V446H80zM92 446h14v66h-14zM174 446h14v66h-14z" fill="#8a5a34"/>${pao(108, 424, 1.3)}`),

  "TOB-oracao": () => quadro(parede() + luz() + degrade("ceu", CEU_NOITE),
    `${sala("#a8764a")}<rect width="960" height="540" fill="#1a1030" opacity=".25"/>${janela(405, 74, 150, 130, [[430, 100], [470, 128], [505, 94], [530, 140], [448, 158], [498, 170]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500" fill="#fff"/>`).join(""))}<circle cx="480" cy="350" r="380" fill="url(#luz)" opacity=".8"/><path d="M700 512V396H940V512z" fill="#7a4a2c"/><path d="M690 396Q820 366 950 396V424H690z" fill="#d9b8c4"/>${incenso(160, 500, 2)}${ajoelhado(370, 512, 3.7, { ...TOBIAS_BAIXO })}${ajoelhado(610, 512, 3.5, { ...SARA, vira: -1 })}`),

  "TOB-camelos": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + areia(),
    `${ceu()}${sol(820, 90, 280)}<path d="M0 330L130 200L240 270L390 150L520 270L640 210L800 330z" fill="#a08a86"/><path d="M390 150L340 194L380 204L420 190z" fill="#f4f0ec"/>${morro(350, 36, "#cfa873", 6)}${chao("url(#areia)", 396)}${camelo(210, 500, 2)}${camelo(790, 500, 2, "#c49a68", "#35588a")}${pessoa(420, 514, 3, { ...AZARIAS, braco: "frente" })}${pessoa(590, 514, 2.8, { tunica: "#cfd9e9", manto: "#6a5a4a", cabelo: "#33231a", barba: "#33231a", vira: -1 })}${saco(505, 512, 1.7)}${saco(462, 520, 1.3)}`),

  "TOB-mae": () => quadro(degrade("ceu", CEU_TARDE) + luzSol() + degrade("chao", [[0, "#c9a878"], [1, "#8a6a40"]]),
    `${ceu()}${sol(740, 300, 280)}${morro(340, 50, "#6a5a86", 5)}${chao("url(#chao)", 386)}<path d="M320 540Q520 460 640 420T760 366H776Q740 420 700 450T560 540z" fill="#efdcb4"/>${casa(100, 450, 2, "#d8b27a", true)}<path d="M268 516H396V490H268z" fill="#8a6a48"/>${sentado(326, 512, 2.7, { ...ANA })}${arvore(880, 440, 1.8)}${pessoa(500, 516, 2.9, { ...TOBIT, extra: VEU_EM_PE, cajado: true })}`),

  "TOB-cura": () => quadro(degrade("ceu", CEU_DIA) + luzSol() + luz() + degrade("chao", [[0, "#d8b888"], [1, "#a07a4a"]]),
    `${ceu()}${sol(500, 130, 330)}${morro(340, 30, "#a9b57e", 6)}${chao("url(#chao)", 390)}${casa(150, 440, 2.4, "#dcb684", true)}<circle cx="470" cy="260" r="240" fill="url(#luz)"/>${pessoa(400, 514, 3.4, { ...TOBIT })}${pessoa(520, 514, 3.3, { ...TOBIAS, vira: -1 })}<path d="M496 276L456 250L424 212" stroke="#2f7a5a" stroke-width="25" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="419" cy="207" r="10" fill="#b07a50"/>${calice(560, 398, 1.1)}<path d="M536 280L566 330L562 368" stroke="#2f7a5a" stroke-width="25" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="560" cy="384" r="10" fill="#b07a50"/>${pessoa(710, 514, 3, { ...AZARIAS, vira: -1 })}${pessoa(260, 514, 2.9, { ...ANA, braco: "alto" })}${cao(860, 520, 1.9, -1)}`),

  "TOB-rafael": () => quadro(degrade("ceu", [[0, "#5a8ad0"], [1, "#fff0c0"]]) + brilho("gloria", [[0, "#ffffff", 0.98], [0.35, "#fff2b8", 0.7], [1, "#ffd870", 0]]) + degrade("chao", [[0, "#d8c088"], [1, "#a08048"]]),
    `${ceu()}${raios(480, 200, 26, "#ffffff", 0.35, 640)}<circle cx="480" cy="210" r="330" fill="url(#gloria)"/>${chao("url(#chao)", 410)}${nuvem(400, 396, 1.8)}${nuvem(560, 400, 1.9)}${nuvem(480, 410, 1.6)}${anjo(480, 390, 3.2, { braco: "alto" })}${ajoelhado(220, 516, 3.2, { ...TOBIT_BAIXO, maos: "prece" })}${ajoelhado(740, 516, 3.2, { ...TOBIAS_BAIXO, vira: -1 })}`),

  "TOB-louvor": () => quadro(degrade("ceu", [[0, "#6aa4e0"], [1, "#fff0c8"]]) + luzSol() + relva() + brilho("gloria", [[0, "#ffffff", 0.95], [0.4, "#fff0b0", 0.6], [1, "#ffd870", 0]]),
    `${ceu()}<circle cx="620" cy="180" r="330" fill="url(#gloria)"/>${raios(620, 180, 24, "#ffffff", 0.3, 620)}${morro(350, 60, "#a9b86e", 4)}<path d="M360 330H880V240H360z" fill="#f0cf7a"/>${muralha(360, 330, 520, 80, "#f3d890")}${templo(620, 260, 0.62)}${[400, 500, 740, 840].map((x, i) => `<circle cx="${x}" cy="300" r="9" fill="${["#2f8a5a", "#3a5ab8", "#2f8a5a", "#b03a5a"][i]}" stroke="#fff"/>`).join("")}${chao("url(#relva)", 400)}${pessoa(230, 514, 3.2, { ...TOBIT, braco: "alto" })}${pessoa(360, 514, 2.9, { ...ANA })}${pessoa(480, 514, 3, { ...TOBIAS, braco: "alto" })}${pessoa(590, 514, 2.9, { ...SARA })}${crianca(690, 518, 2.1, "#e0a860", { braco: "alto" })}${crianca(760, 518, 1.8, "#cfd9e9")}${crianca(830, 518, 1.6, "#d8a0a8", { vira: -1, braco: "alto" })}${harpa(110, 512, 1.8)}`),
};
