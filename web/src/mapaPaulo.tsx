/** Quatro mapas simplificados, um por viagem. Pontos em longitude e latitude, e por isso as cidades ficam no lugar certo. */
type Ponto = [number, number];

// Costas traçadas à mão, só com o detalhe que cabe na tela.
const TERRAS: Ponto[][] = [
  // Ásia Menor, Síria, Judeia, Egito e norte da África
  [[29.05, 41.2], [31.4, 41.3], [33.3, 42], [35.1, 42], [36.3, 41.3], [42, 41], [42, 28], [10, 28], [10, 33.6], [11.2, 33.2], [13.2, 32.9], [15.2, 32.4], [15.5, 31.6],
    [19.2, 30.3], [20, 31], [20.1, 32.2], [21.7, 32.9], [23.1, 32.6], [23.2, 32.2], [24.9, 31.95], [25.2, 31.6], [27, 31.3], [27.8, 31.1], [29, 30.85], [30.2, 31.3],
    [31, 31.55], [32, 31.5], [32.5, 31.15], [33.7, 31.1], [34.25, 31.35], [34.6, 31.85], [34.88, 32.45], [34.95, 32.82], [35.08, 32.92], [35.2, 33.25], [35.4, 33.7],
    [35.6, 34.1], [35.95, 34.6], [35.9, 35.1], [35.75, 35.6], [35.95, 36.05], [35.8, 36.3], [36.15, 36.55], [36.15, 36.8], [35.8, 36.85], [35.4, 36.58], [34.6, 36.78],
    [34, 36.3], [33.6, 36.15], [32.9, 36.05], [32.5, 36.08], [32, 36.5], [31.4, 36.75], [30.75, 36.87], [30.55, 36.8], [30.45, 36.3], [30.2, 36.25], [29.6, 36.15],
    [29.2, 36.3], [29, 36.65], [28.4, 36.75], [28.1, 36.75], [27.4, 36.68], [28, 37], [27.35, 37], [27.6, 37.2], [27.3, 37.3], [27.1, 37.65], [27.25, 37.95],
    [26.35, 38.2], [26.4, 38.5], [26.9, 38.5], [26.75, 39], [26.9, 39.5], [26.15, 39.5], [26.2, 40], [26.7, 40.35], [27.3, 40.4], [28, 40.45], [28.9, 40.45], [29.3, 40.75], [29.05, 41]],
  // Macedônia, Acaia e a costa do Adriático
  [[28, 43.5], [27.6, 42.6], [28.1, 41.65], [29, 41.22], [28.95, 41], [28, 41], [27.5, 40.9], [26.9, 40.55], [26.2, 40.1], [26.3, 40.3], [26.75, 40.6], [26.1, 40.6],
    [25.9, 40.85], [25.1, 40.95], [24.4, 40.93], [23.9, 40.75], [23.75, 40.6], [24, 40.4], [24.35, 40.15], [23.9, 40.25], [23.95, 40], [23.65, 40.2], [23.4, 40.2], [23.7, 39.95],
    [23.35, 39.95], [22.9, 40.4], [22.94, 40.62], [22.65, 40.5], [22.65, 40.1], [22.9, 39.6], [23.3, 39.2], [23.1, 39.1], [22.95, 39.3], [22.9, 38.9], [23.3, 38.6],
    [24, 38.25], [24.05, 37.7], [23.65, 37.93], [23, 37.93], [23.15, 37.6], [23.4, 37.4], [22.8, 37.5], [22.9, 37], [23.15, 36.5], [22.75, 36.75], [22.5, 36.45], [22.15, 36.95],
    [21.9, 36.75], [21.6, 37], [21.6, 37.4], [21.15, 37.8], [21.4, 38.2], [21.9, 38.3], [22.85, 37.95], [22.9, 38.1], [22.4, 38.35], [21.5, 38.33], [21.1, 38.35], [20.75, 38.9],
    [20.2, 39.5], [19.4, 40.3], [19.4, 41.3], [19.5, 41.8], [18.5, 42.4], [16.5, 43.5], [15, 44.5], [28, 44.5]],
  // Itália
  [[10, 44.5], [12.4, 44.2], [13.6, 43.5], [14.2, 42.5], [15.2, 41.95], [16.15, 41.9], [16, 41.5], [17, 41.05], [18, 40.65], [18.5, 40.15], [18.35, 39.8], [17.9, 40.25],
    [17.2, 40.45], [16.9, 40.4], [16.55, 39.75], [17.15, 39.35], [17.1, 38.9], [16.55, 38.7], [16.5, 38.35], [16.05, 37.92], [15.65, 37.98], [15.65, 38.2], [15.9, 38.5],
    [16.2, 38.85], [15.9, 39.5], [15.6, 40.05], [14.95, 40.2], [14.8, 40.65], [14.4, 40.62], [14.25, 40.85], [13.9, 40.85], [13, 41.25], [12.3, 41.75], [11.6, 42.3], [11, 42.4], [10, 43]],
  // Sicília, Malta, Creta, Chipre, Rodes, Eubeia, Lesbos, Quios e Samos
  [[12.45, 37.9], [13.3, 38.2], [14.5, 38.05], [15.55, 38.28], [15.1, 37.5], [15.3, 37.05], [15.1, 36.68], [14.3, 37], [13.3, 37.35], [12.5, 37.6]],
  [[14.2, 36.05], [14.55, 35.95], [14.5, 35.8], [14.32, 35.85]],
  [[23.55, 35.6], [24.2, 35.55], [25.1, 35.35], [25.75, 35.35], [26.3, 35.25], [26.2, 35], [25.5, 35], [24.75, 34.95], [24.1, 35.2], [23.55, 35.25]],
  [[32.3, 35.05], [32.9, 35.4], [33.6, 35.35], [34.55, 35.7], [33.95, 35.3], [34.05, 34.97], [33.6, 34.82], [33, 34.58], [32.5, 34.7]],
  [[27.75, 36.15], [28.2, 36.45], [28.1, 36.05], [27.75, 35.9]],
  [[23.3, 39], [24.2, 38.65], [24.55, 38.05], [24.2, 38.1], [23.6, 38.45], [22.95, 38.85]],
  [[25.9, 39.3], [26.4, 39.35], [26.55, 39.05], [26, 39.1]],
  [[25.95, 38.55], [26.15, 38.3], [26, 38.2]],
  [[26.6, 37.75], [27, 37.75], [26.8, 37.68]],
];

const L = {
  jerusalem: [35.23, 31.78], cesareia: [34.89, 32.5], sidom: [35.37, 33.56], tiro: [35.2, 33.27], antioquia: [36.16, 36.2], seleucia: [35.92, 36.12], tarso: [34.9, 36.92],
  salamina: [33.9, 35.18], pafos: [32.41, 34.76], perge: [30.85, 36.96], atalia: [30.7, 36.88], pisidia: [31.19, 38.31], iconio: [32.49, 37.87], listra: [32.35, 37.58], derbe: [33.36, 37.35],
  troade: [26.16, 39.75], filipos: [24.29, 41.01], tessalonica: [22.94, 40.64], bereia: [22.2, 40.52], atenas: [23.73, 37.97], corinto: [22.88, 37.91], efeso: [27.34, 37.94],
  mileto: [27.28, 37.53], patara: [29.31, 36.26], mirra: [29.98, 36.25], bonsPortos: [24.8, 34.95], malta: [14.4, 35.95], siracusa: [15.29, 37.06], regio: [15.65, 38.11], puteoli: [14.12, 40.82], roma: [12.5, 41.9],
} satisfies Record<string, Ponto>;

/** O lado diz onde vai o nome: d direita, e esquerda, c em cima, b embaixo. */
type Cidade = [Ponto, string, "d" | "e" | "c" | "b"];
interface Viagem {
  titulo: string;
  cor: string;
  /** Oeste, sul, leste, norte. */
  area: [number, number, number, number];
  ida: Ponto[];
  volta?: Ponto[];
  cidades: Cidade[];
  mares: [Ponto, string][];
  resumo: string;
}

const VIAGENS: Viagem[] = [
  {
    titulo: "Primeira viagem, Atos 13 e 14", cor: "#c4212a", area: [29.3, 34, 37.6, 39],
    ida: [L.antioquia, L.seleucia, [34.75, 35.6], L.salamina, L.pafos, [31.4, 35.7], L.perge, L.pisidia, L.iconio, L.listra, L.derbe],
    volta: [L.atalia, [31.4, 36.45], [32.6, 35.85], [34.2, 35.95], L.seleucia],
    cidades: [[L.antioquia, "Antioquia", "b"], [L.salamina, "Salamina", "d"], [L.pafos, "Pafos", "e"], [L.perge, "Perge", "c"], [L.pisidia, "Antioquia da Pisídia", "c"], [L.iconio, "Icônio", "d"], [L.listra, "Listra", "e"], [L.derbe, "Derbe", "d"], [L.atalia, "Atália", "b"]],
    mares: [[[31, 35.2], "mar Mediterrâneo"], [[33.1, 35.02], "Chipre"]],
    resumo: "De Antioquia da Síria a Chipre, Perge, Antioquia da Pisídia, Icônio, Listra e Derbe; volta pelas mesmas cidades e navega de Atália",
  },
  {
    titulo: "Segunda viagem, Atos 15:36 a 18:22", cor: "#17705a", area: [21, 31, 39.6, 41.8],
    ida: [L.antioquia, [36.2, 36.7], L.tarso, L.derbe, L.listra, L.iconio, [30.6, 39.2], L.troade, [25.5, 40.4], [24.45, 40.9], L.filipos, L.tessalonica, L.bereia, [22.62, 40.2], [23.6, 39.3], [24.75, 38.2], [24.1, 37.55], L.atenas, L.corinto],
    volta: [L.corinto, [23.3, 37.65], [24.6, 37.45], [26.4, 37.55], L.efeso, [26.9, 37.3], [27.1, 36.3], [28.5, 35.6], [31.5, 34.3], L.cesareia, L.jerusalem, [36, 33.4], L.antioquia],
    cidades: [[L.antioquia, "Antioquia", "d"], [L.tarso, "Tarso", "c"], [L.derbe, "Derbe", "b"], [L.listra, "Listra", "e"], [L.troade, "Trôade", "d"], [L.filipos, "Filipos", "c"], [L.tessalonica, "Tessalônica", "b"], [L.bereia, "Bereia", "c"], [L.atenas, "Atenas", "c"], [L.corinto, "Corinto", "b"], [L.efeso, "Éfeso", "d"], [L.cesareia, "Cesareia", "e"], [L.jerusalem, "Jerusalém", "e"]],
    mares: [[[27.5, 33.2], "mar Mediterrâneo"]],
    resumo: "De Antioquia por Tarso, Derbe e Listra até Trôade; depois Filipos, Tessalônica, Bereia, Atenas e Corinto; volta por Éfeso, Cesareia e Jerusalém",
  },
  {
    titulo: "Terceira viagem, Atos 18:23 a 21:17", cor: "#0b4bd0", area: [21, 31, 39.6, 41.8],
    ida: [L.antioquia, [36.2, 36.7], L.tarso, L.derbe, L.iconio, L.pisidia, L.efeso, [27.6, 38.8], L.troade, [25.5, 40.4], [24.45, 40.9], L.filipos, L.tessalonica, [22.3, 39.6], L.corinto],
    volta: [L.corinto, [22.7, 39.4], L.filipos, [24.7, 40.5], L.troade, [25.75, 39.2], [26.3, 38], L.mileto, [27.1, 36.8], [28.4, 36.6], L.patara, [31.5, 34.5], L.tiro, L.cesareia, L.jerusalem],
    cidades: [[L.antioquia, "Antioquia", "d"], [L.tarso, "Tarso", "c"], [L.pisidia, "Galácia e Frígia", "c"], [L.efeso, "Éfeso", "d"], [L.troade, "Trôade", "d"], [L.filipos, "Filipos", "c"], [L.corinto, "Corinto", "b"], [L.mileto, "Mileto", "e"], [L.patara, "Pátara", "d"], [L.tiro, "Tiro", "d"], [L.cesareia, "Cesareia", "e"], [L.jerusalem, "Jerusalém", "e"]],
    mares: [[[27.5, 33.2], "mar Mediterrâneo"]],
    resumo: "De Antioquia pela Galácia e Frígia até Éfeso; depois Macedônia e Grécia; volta por Filipos, Trôade, Mileto, Pátara, Tiro e Cesareia até Jerusalém",
  },
  {
    titulo: "Viagem a Roma, Atos 27 e 28", cor: "#8a1f9c", area: [11, 30.6, 37.6, 43],
    ida: [L.cesareia, L.sidom, [35, 35.9], [33.5, 35.95], [31.5, 36.2], L.mirra, [28.4, 36.5], [27.1, 36.55], [26.6, 35.2], [25.6, 34.8], L.bonsPortos, [23.5, 34.8], [19, 35.3], L.malta, L.siracusa, [15.58, 37.9], L.regio, [15.4, 38.6], L.puteoli, L.roma],
    cidades: [[L.cesareia, "Cesareia", "e"], [L.sidom, "Sidom", "e"], [L.mirra, "Mirra", "c"], [L.bonsPortos, "Bons Portos", "b"], [L.malta, "Malta", "b"], [L.siracusa, "Siracusa", "d"], [L.puteoli, "Putéoli", "d"], [L.roma, "Roma", "c"]],
    mares: [[[18.5, 33.4], "mar Mediterrâneo"]],
    resumo: "De Cesareia a Sidom, Mirra e Bons Portos, em Creta; a tempestade leva o navio até Malta; depois Siracusa, Régio, Putéoli e Roma",
  },
];

function Mapa({ v }: { v: Viagem }) {
  const [oeste, sul, leste, norte] = v.area;
  const escala = 360 / (leste - oeste);
  // Um grau de latitude é mais comprido que um de longitude nesta região, perto de 36 graus.
  const naTela = ([lon, lat]: Ponto): Ponto => [(lon - oeste) * escala, ((norte - lat) * escala) / Math.cos((36 * Math.PI) / 180)];
  const altura = Math.round(naTela([oeste, sul])[1]);
  const linha = (pontos: Ponto[]) => `M${pontos.map((p) => naTela(p).map((n) => n.toFixed(1)).join(" ")).join("L")}`;

  const setas = (pontos: Ponto[]) =>
    pontos.slice(1).flatMap((p, i) => {
      const [[x1, y1], [x2, y2]] = [naTela(pontos[i]!), naTela(p)];
      if (Math.hypot(x2 - x1, y2 - y1) < 26) return [];
      const giro = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      return <path key={i} fill={v.cor} d="M-5 -5L6 0L-5 5z" transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${giro})`} />;
    });

  return (
    <figure className="mapa">
      <figcaption style={{ background: v.cor }}>{v.titulo}</figcaption>
      <svg className="cena" viewBox={`0 0 360 ${altura}`} role="img" aria-label={v.resumo}>
        <path fill="#a9d3e8" d={`M0 0h360v${altura}H0z`} />
        <path fill="#f1e2bd" stroke="#b79a62" strokeLinejoin="round" d={TERRAS.map((t) => `${linha(t)}z`).join("")} />
        <g fill="none" stroke={v.cor} strokeWidth="2.5" strokeLinejoin="round">
          <path d={linha(v.ida)} />
          {v.volta && <path strokeDasharray="6 4" d={linha(v.volta)} />}
        </g>
        {setas(v.ida)}
        {v.volta && setas(v.volta)}
        {v.mares.map(([p, nome]) => {
          const [x, y] = naTela(p);
          return <text key={nome} x={x} y={y} textAnchor="middle" fill="#1f5f82" fontStyle="italic">{nome}</text>;
        })}
        {v.cidades.map(([p, nome, lado]) => {
          const [x, y] = naTela(p);
          const [dx, dy, ancora] = ({ d: [7, 4, "start"], e: [-7, 4, "end"], c: [0, -8, "middle"], b: [0, 17, "middle"] } as const)[lado];
          return (
            <g key={nome}>
              <circle cx={x} cy={y} r="4" fill="#ffffff" stroke="#241a00" strokeWidth="2" />
              <text className="cena-forte mapa-nome" x={x + dx} y={y + dy} textAnchor={ancora}>{nome}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export const MapasDePaulo = () => (
  <>
    <div className="mapas">{VIAGENS.map((v) => <Mapa key={v.titulo} v={v} />)}</div>
    <p className="discreto miudo">Linha cheia: ida. Linha tracejada: volta. Mapas simplificados; o caminho exato entre as cidades é aproximado.</p>
  </>
);
