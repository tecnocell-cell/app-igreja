import type { ReactNode } from "react";
import { MapasDePaulo } from "./mapaPaulo";

/** Cenas coloridas, desenhadas para este app. As cores são fixas: cada cena traz o próprio fundo e vale nos dois temas. */

function Cena({ altura, rotulo, children }: { altura: number; rotulo: string; children: ReactNode }) {
  return (
    <svg className="figura cena" viewBox={`0 0 360 ${altura}`} role="img" aria-label={rotulo}>
      {children}
    </svg>
  );
}

const DaviGolias = () => (
  <Cena altura={230} rotulo="No vale, o jovem Davi gira a funda diante de Golias, muito maior, com lança, escudo e armadura de bronze">
    <path fill="#f6c77d" d="M0 0h360v230H0z" />
    <circle cx="70" cy="52" r="24" fill="#fff0bf" />
    <path fill="#d99a5b" d="M0 120L60 84l50 26 62-44 70 46 50-30 68 40v90H0z" />
    <path fill="#b9773f" d="M0 148l80-26 90 18 100-22 90 22v92H0z" />
    <path fill="#8d5a30" d="M0 186c90-16 240-16 360-2v46H0z" />
    <g fill="#6f4526"><ellipse cx="40" cy="214" rx="16" ry="5" /><ellipse cx="172" cy="218" rx="10" ry="4" /><ellipse cx="332" cy="208" rx="14" ry="5" /></g>
    {/* Davi */}
    <ellipse cx="98" cy="203" rx="27" ry="5" fill="#5d391e" opacity=".5" />
    <path fill="none" stroke="#9c6440" strokeWidth="7" strokeLinecap="round" d="M94 176l-12 24M102 176l11 24M106 150l20 4M92 150l-11-17" />
    <path fill="#f3e6c8" d="M89 142h20l6 36H83z" />
    <path fill="#8a4b23" d="M86 163h26l1 5H85z" />
    <path fill="none" stroke="#8a4b23" strokeWidth="3" d="M91 143l17 20" />
    <circle cx="99" cy="131" r="10" fill="#a96d46" />
    <path fill="#3b2314" d="M88 131c-1-14 20-18 22-4-6-3-12-2-15 0-1 3-1 6-3 8-3-1-4-2-4-4z" />
    <path fill="none" stroke="#4b2c18" strokeWidth="2" d="M81 133C66 122 62 108 72 100M81 133C76 120 76 110 78 102" />
    <circle cx="75" cy="99" r="5" fill="#70655c" />
    <path fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="5 5" opacity=".7" d="M58 120c-8-24 8-42 30-34" />
    {/* Golias */}
    <ellipse cx="258" cy="208" rx="50" ry="7" fill="#5d391e" opacity=".5" />
    <path fill="none" stroke="#5a3a20" strokeWidth="5" strokeLinecap="round" d="M206 206L218 30" />
    <path fill="#c3cad0" d="M219 4l9 26-18-1z" />
    <path fill="#8f5a3a" d="M238 146h16v42h-16zM264 146h16v42h-16z" />
    <path fill="#b07a2c" d="M236 166h20l-2 34h-17zM262 166h20l-1 34h-17z" />
    <path fill="#4a2f1b" d="M232 200h24v7h-28zM262 200h22l5 7h-27z" />
    <path fill="#7a2e22" d="M233 126h52l5 34h-62z" />
    <path stroke="#5d1f16" strokeWidth="2" d="M246 130l-4 30M259 130v30M272 130l4 30" />
    <path fill="#c08a36" d="M230 72h58l-4 56h-50z" />
    <path fill="none" stroke="#8c601d" strokeWidth="2" d="M232 86h54M233 99h52M234 112h50" />
    <path fill="none" stroke="#8f5a3a" strokeWidth="14" strokeLinecap="round" d="M232 80l-16 32M288 80l14 30" />
    <path fill="#d6a14a" d="M220 84c0-12 10-18 20-14l-4 20zM298 84c0-12-10-18-20-14l4 20z" />
    <circle cx="259" cy="52" r="16" fill="#8f5a3a" />
    <path fill="#2f1c10" d="M246 56c2 20 24 20 26 0-6 5-20 5-26 0z" />
    <path fill="#c08a36" d="M241 52c-2-28 38-28 36 0l-8-2v-5h-20v5z" />
    <path fill="#a5261f" d="M240 34c6-18 32-18 38 0-10-7-28-7-38 0z" />
    <path stroke="#1c0f08" strokeWidth="2" d="M250 49l6 2M268 49l-6 2" />
    <circle cx="308" cy="122" r="29" fill="#8c601d" />
    <circle cx="308" cy="122" r="23" fill="#c08a36" />
    <circle cx="308" cy="122" r="8" fill="#efcf86" />
  </Cena>
);

const ArcaNoMar = () => (
  <Cena altura={210} rotulo="A arca, uma grande caixa de madeira, flutua sobre as águas com chuva de um lado e o arco-íris do outro">
    <path fill="#7fa3bd" d="M0 0h360v210H0z" />
    <path fill="#cfe3ec" d="M190 0h170v140H150z" />
    {["#d3434a", "#ee9537", "#f6d04d", "#57a85a", "#3c7fc4", "#6a4ba3"].map((cor, i) => (
      <circle key={cor} cx="266" cy="150" r={112 - i * 6} fill="none" stroke={cor} strokeWidth="6" opacity=".75" />
    ))}
    <path fill="#52697a" d="M0 0h196c4 18-12 28-28 24-8 16-34 18-46 6-14 14-42 12-50-4C50 40 14 38 0 24z" />
    <path stroke="#dcebf3" strokeWidth="1.5" opacity=".7" d={Array.from({ length: 16 }, (_, i) => `M${14 + i * 11} ${46 + ((i * 29) % 60)}l-4 13`).join("")} />
    <path fill="#8a5429" d="M66 92h228v62H66z" />
    <path fill="#a96a36" d="M66 92h228v20H66zM66 133h228v21H66z" />
    <path stroke="#643a1a" strokeWidth="1.5" fill="none" d={`M66 92h228v62H66zM66 112h228M66 133h228${Array.from({ length: 11 }, (_, i) => `M${85 + i * 19} ${i % 2 ? 92 : 112}v20M${76 + i * 19} 133v20`).join("")}`} />
    <path fill="#5b3417" d="M56 92l14-16h220l14 16z" />
    <path fill="#e9c98a" d={Array.from({ length: 10 }, (_, i) => `M${80 + i * 21} 80h10v7h-10z`).join("")} />
    <path fill="#3c210d" d="M168 112h26v42h-26z" />
    <path stroke="#8a5429" strokeWidth="2" d="M181 112v42" />
    <path fill="#ffffff" d="M318 46c8-8 14-6 18-2 6-6 12-6 16-4-8 2-10 12-22 12-6 0-10-2-12-6z" />
    <path fill="none" stroke="#4e7f39" strokeWidth="2" d="M318 47l-9 5M312 50l-3-4" />
    <path fill="#2f7196" d="M0 150c20-10 34-10 52 0s36 10 54 0 34-10 52 0 36 10 54 0 34-10 52 0 34 10 52 0 30-8 44-2v62H0z" />
    <path fill="#235a7c" d="M0 176c24-9 40-9 62 0s40 9 62 0 40-9 62 0 40 9 62 0 40-9 62 0 34 8 50 2v32H0z" />
    <path fill="none" stroke="#b9dbea" strokeWidth="2" opacity=".7" d="M20 164c8-5 16-5 24 0M130 166c8-5 16-5 24 0M236 164c8-5 16-5 24 0M76 192c8-5 16-5 24 0M290 194c8-5 16-5 24 0" />
  </Cena>
);

/** x vai do oeste ao leste e y do fundo à frente, em metros; z é a altura. */
const ponto = (x: number, y: number, z = 0) => `${(12 + x * 6 + y * 3).toFixed(1)} ${(64 + x * 1.1 + y * 4.2 - z * 7).toFixed(1)}`;
const plano = (...p: [number, number, number?][]) => `M${p.map((q) => ponto(...q)).join("L")}z`;
const caixa = (x: number, y: number, z: number, [c, l, a]: [number, number, number], [topo, frente, lado]: [string, string, string]) => (
  <>
    <path fill={frente} d={plano([x, y + l, z], [x + c, y + l, z], [x + c, y + l, z + a], [x, y + l, z + a])} />
    <path fill={lado} d={plano([x + c, y, z], [x + c, y + l, z], [x + c, y + l, z + a], [x + c, y, z + a])} />
    <path fill={topo} d={plano([x, y, z + a], [x + c, y, z + a], [x + c, y + l, z + a], [x, y + l, z + a])} />
  </>
);
const postes = (pontos: [number, number][]) => pontos.map(([x, y]) => `M${ponto(x, y)}L${ponto(x, y, 2.6)}`).join("");
const fila = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

const TabernaculoNoDeserto = () => (
  <Cena altura={226} rotulo="O tabernáculo no deserto: cerca de linho, entrada colorida, altar com fumaça, bacia de bronze e a tenda ao fundo">
    <path fill="#f3d9a4" d="M0 0h360v226H0z" />
    <path fill="#a9cfe4" d="M0 0h360v46H0z" />
    <path fill="#c99a62" d="M0 46l50-24 46 18 60-30 54 26 60-20 90 30v12H0z" />
    <path fill="#e6c283" d={plano([0, 0], [45, 0], [45, 22], [0, 22])} />
    <path fill="#faf5e8" d={plano([0, 0], [45, 0], [45, 0, 2.3], [0, 0, 2.3])} />
    <path fill="#e7dfcb" d={plano([0, 0], [0, 22], [0, 22, 2.3], [0, 0, 2.3])} />
    <path fill="none" stroke="#8d6a3a" strokeWidth="1.5" d={postes(fila(10).map((t) => [45 * t, 0])) + postes(fila(5).map((t) => [0, 22 * t]))} />
    {caixa(3, 6.5, 0, [18, 8, 5.2], ["#6f3f2c", "#8a5238", "#d9a93f"])}
    <path fill="none" stroke="#5a3122" strokeWidth="1.2" d={fila(8).map((t) => `M${ponto(3 + 18 * t, 6.5, 5.2)}L${ponto(3 + 18 * t, 14.5, 5.2)}L${ponto(3 + 18 * t, 14.5)}`).join("")} />
    {["#3558a8", "#7a3c96", "#b7313a", "#3558a8"].map((cor, i) => (
      <path key={i} fill={cor} d={plano([21, 7 + i * 1.8, 0], [21, 8.6 + i * 1.8, 0], [21, 8.6 + i * 1.8, 4.8], [21, 7 + i * 1.8, 4.8])} />
    ))}
    <path fill="#ffffff" opacity=".55" d="M66 78c-14-12 4-20-4-32-6-12 6-20 14-30 22-6 48 0 40 16-6 12-22 14-18 26 2 10-8 12-10 20z" />
    {caixa(27, 10, 0, [2.2, 2.2, 1.3], ["#8fd0e6", "#b57a35", "#96602a"])}
    {caixa(33.5, 8.8, 0, [4.4, 4.4, 2.1], ["#4a2b1b", "#b57a35", "#96602a"])}
    <g transform={`translate(${ponto(35.7, 11, 2.1)})`}>
      <path fill="#e9772e" d="M-10 1c-4-9 3-10 2-17 7 4 5 9 8 10 1-5 4-6 4-10 7 6 8 12 5 17z" />
      <path fill="#f9d04f" d="M-5 1c-2-5 2-5 2-9 4 3 4 5 8 9z" />
      <path fill="#8b8580" opacity=".5" d="M-3-15c-8-10 6-16-1-28 12 6 14 12 8 18 8 2 4 10-3 10z" />
    </g>
    {([[31, 16, "#f7f3e8"], [40, 8, "#f7f3e8"], [24.5, 17, "#3558a8"]] as const).map(([x, y, cor]) => (
      <g key={x} transform={`translate(${ponto(x, y)})`}>
        <path fill={cor} stroke="#7b674a" strokeWidth=".6" d="M-3.5 0l1.5-11h4l1.5 11z" />
        <circle cy="-13" r="2.8" fill="#8f5a3a" />
      </g>
    ))}
    <path fill="#fffaf0" opacity=".82" d={plano([0, 22], [45, 22], [45, 22, 2.3], [0, 22, 2.3])} />
    <path fill="#efe6d0" opacity=".9" d={plano([45, 0], [45, 6.5], [45, 6.5, 2.3], [45, 0, 2.3]) + plano([45, 15.5], [45, 22], [45, 22, 2.3], [45, 15.5, 2.3])} />
    {["#3558a8", "#7a3c96", "#b7313a"].map((cor, i) => (
      <path key={cor} fill={cor} d={plano([45, 6.5 + i * 3], [45, 9.5 + i * 3], [45, 9.5 + i * 3, 2.3], [45, 6.5 + i * 3, 2.3])} />
    ))}
    <path fill="none" stroke="#8d6a3a" strokeWidth="1.5" d={postes(fila(10).map((t) => [45 * t, 22])) + postes([[45, 0], [45, 6.5], [45, 15.5]])} />
  </Cena>
);

const Estatua = () => (
  <Cena altura={340} rotulo="A estátua do sonho: cabeça de ouro, peito e braços de prata, ventre de bronze, pernas de ferro e pés de ferro e barro, com uma pedra que rola contra os pés">
    <path fill="#241046" d="M0 0h360v340H0z" />
    <path fill="#43207a" d="M0 236l70-40 60 30 80-50 70 44 80-30v150H0z" />
    <path fill="#17092f" d="M0 304h360v36H0z" />
    {[[22, 30], [60, 70], [190, 24], [330, 40], [300, 96], [30, 130], [204, 110], [342, 150]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill="#fff3c4" />)}
    <path fill="#6d6a75" d="M56 300h104l10 14H46z" />
    {/* ferro */}
    <path fill="#6f7983" d="M78 204h27l-3 82H84zM111 204h27l-6 82h-18z" />
    <path fill="#939da6" d="M82 204h8l2 82h-6zM116 204h8l-1 82h-6z" />
    <path fill="#545d66" d="M82 236h21v5H82zM112 236h22v5h-22z" />
    {/* pés de ferro e barro */}
    <path fill="#6f7983" d="M84 284h18v17H70c0-9 6-14 14-17zM114 284h18c8 3 14 8 14 17h-32z" />
    <path fill="#b8623c" d="M76 292l8-8 6 8-5 9H72zM96 284h6v10l-8 3zM118 284l8 8-4 9h-8v-10zM136 287c5 3 9 7 10 12l-9-2z" />
    {/* bronze */}
    <path fill="#b0702f" d="M82 146h52l8 62H74z" />
    <path fill="#d29650" d="M88 146h12l-4 62H82z" />
    <path stroke="#7e4b1a" strokeWidth="1.5" d="M100 162l-4 46M108 162v46M117 162l5 46" />
    <path fill="#8a5420" d="M80 150h56l1 9H79z" />
    {/* prata */}
    <path fill="#b9c1c9" d="M72 78c10-7 62-7 72 0l-8 70H80z" />
    <path fill="#d9dfe4" d="M78 80c8-4 18-5 26-5l-4 73H84z" />
    <path fill="none" stroke="#8d97a1" strokeWidth="2" d="M108 82v62M84 104c8 6 18 6 24 0 6 6 16 6 24 0" />
    <path fill="none" stroke="#b9c1c9" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" d="M71 88l-9 38 10 34M145 88l9 38-10 34" />
    <path stroke="#8d97a1" strokeWidth="3" d="M55 124h14M147 124h14" />
    {/* ouro */}
    <path fill="#d9a32c" d="M99 62h18v14H99z" />
    <path fill="#f0c24a" d="M90 42c0-28 36-28 36 0 0 14-8 24-18 24S90 56 90 42z" />
    <path fill="#d9a32c" d="M95 52c4 4 22 4 26 0 0 14-6 22-13 22s-13-8-13-22z" />
    <path fill="#f8dc85" d="M86 34l4-22 10 10 8-14 8 14 10-10 4 22z" />
    <path stroke="#7c5510" strokeWidth="2" strokeLinecap="round" d="M98 43h6M112 43h6M104 56h8" />
    {/* pedra */}
    <path fill="#a49c92" d="M176 270l20-13 24 7 9 22-13 18-32 2-14-18z" />
    <path fill="#c6bfb5" d="M176 270l20-13 24 7-22 12z" />
    <path fill="none" stroke="#fff3c4" strokeWidth="2.5" strokeLinecap="round" d="M236 262l14-8M240 278l16-3M236 294l14 3" />
    {([["Ouro", "Babilônia", 40, "#f0c24a"], ["Prata", "Medos e persas", 102, "#d9dfe4"], ["Bronze", "Grécia", 172, "#e0a35a"], ["Ferro", "Roma", 228, "#aeb8c2"]] as const).map(
      ([material, reino, y, cor]) => (
        <g key={material}>
          <path stroke={cor} strokeDasharray="3 4" d={`M166 ${y}h54`} />
          <text className="cena-forte" x="228" y={y} fill={cor}>{material}</text>
          <text x="228" y={y + 16} fill="#ffffff">{reino}</text>
        </g>
      ),
    )}
    <text x="108" y="330" textAnchor="middle" fill="#ffffff">pés de ferro e barro</text>
    <text x="262" y="330" textAnchor="middle" fill="#ffffff">a pedra: o reino de Deus</text>
  </Cena>
);

const GrandePeixe = () => (
  <Cena altura={220} rotulo="Debaixo da tempestade, Jonas afunda no mar e um grande peixe vem ao encontro dele; em cima, o navio se afasta">
    <path fill="#4c5f78" d="M0 0h360v80H0z" />
    <path fill="#34435a" d="M0 0h360v18c-20 14-44 12-56 0-16 16-50 16-64 2-18 14-50 14-64 0-18 14-48 12-60-2-20 14-50 12-62 0-18 10-40 10-54 0z" />
    <path fill="#ffe27a" d="M122 18l-12 20h9l-8 18 22-24h-10l9-14z" />
    <path fill="#7a4a25" d="M228 48h74l-12 20h-50z" />
    <path stroke="#4f2e14" strokeWidth="3" d="M264 48V14" />
    <path fill="#efe3c8" d="M267 16c18 6 24 18 22 28h-22z" />
    <path fill="#1f6f97" d="M0 66c18-9 30-9 46 0s30 9 46 0 30-9 46 0 30 9 46 0 30-9 46 0 30 9 46 0 30-9 46 0 26 7 38 2v152H0z" />
    <path fill="#17587b" d="M0 112c60 12 120-10 180 2s120 8 180-4v110H0z" />
    <path fill="#0f4260" d="M0 164c70-10 120 10 190 0s110-8 170 2v54H0z" />
    <path fill="#0a2f46" d="M0 206c40-12 80-6 120 0s90-8 130-2 80-4 110 0v16H0z" />
    <path fill="none" stroke="#2f8a5b" strokeWidth="5" strokeLinecap="round" d="M24 214c-8-14 8-22 0-38M36 214c8-10-4-18 4-28M336 214c-8-14 8-20 0-34" />
    {/* peixe */}
    <path fill="#3c5c86" d="M352 108c-12 4-22 14-30 28-30-38-112-52-166-12-14 10-22 22-24 32 8 2 14 2 22 0-8 4-14 6-20 6 34 40 136 42 182 0 10 14 22 22 36 24-6-12-8-24-8-38 0-14 2-28 8-40z" />
    <path fill="#9fb9cf" d="M134 162c34 40 136 42 182 0-50 14-130 16-162-6-8 4-14 6-20 6z" />
    <path fill="none" stroke="#7896b3" strokeWidth="2" d="M168 176c8 8 16 12 26 14M194 180c8 6 16 9 26 10M222 180c8 4 14 6 22 6" />
    <path fill="#2c4669" d="M224 152c10 12 14 24 8 36-14-6-24-18-26-32zM210 98c10-14 26-20 40-18-4 10-4 18 0 26z" />
    <circle cx="176" cy="138" r="6" fill="#ffffff" />
    <circle cx="174" cy="138" r="3" fill="#13233a" />
    {/* Jonas */}
    <g transform="rotate(-24 82 142)">
      <path fill="none" stroke="#a96d46" strokeWidth="6" strokeLinecap="round" d="M74 132l-18-12M76 142l-14 14M104 138l18-6M104 146l18 6" />
      <path fill="#d9534a" d="M72 128h22l14 8v12l-14 6H74z" />
      <circle cx="64" cy="138" r="9" fill="#a96d46" />
      <path fill="#3b2314" d="M56 134c2-8 14-10 17-2l-3 4c-4-3-8-3-12 2zM58 143c3 6 9 7 13 3l1 4c-6 4-13 2-14-7z" />
    </g>
    <g fill="none" stroke="#d6eef8" strokeWidth="1.5"><circle cx="52" cy="112" r="4" /><circle cx="60" cy="98" r="3" /><circle cx="50" cy="88" r="2" /></g>
  </Cena>
);

/** A chave é o id do quadro em panorama.json. A cena vem antes do esquema de figuras.tsx, quando há os dois. */
export const cenas: Record<string, () => ReactNode> = {
  arca: ArcaNoMar, tabernaculo: TabernaculoNoDeserto, davi: DaviGolias, estatua: Estatua, jonas: GrandePeixe, paulo: MapasDePaulo,
};
