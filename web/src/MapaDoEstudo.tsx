import type { Coordenada, MapaDoEstudo } from "./aprofundar";

// Costas e rios traçados à mão, em longitude e latitude, só com o detalhe que cabe na tela.
const AGUAS: Coordenada[][] = [
  // Mediterrâneo oriental
  [[28, 36.7], [29.2, 36.3], [29.6, 36.15], [30.2, 36.25], [30.45, 36.3], [30.55, 36.8], [30.75, 36.87], [31.4, 36.75], [32, 36.5], [32.5, 36.08], [32.9, 36.05], [33.6, 36.15],
    [34, 36.3], [34.6, 36.78], [35.4, 36.58], [35.8, 36.85], [36.15, 36.8], [36.15, 36.55], [35.8, 36.3], [35.95, 36.05], [35.75, 35.6], [35.9, 35.1], [35.95, 34.6], [35.6, 34.1],
    [35.4, 33.7], [35.2, 33.25], [35.08, 32.92], [34.95, 32.82], [34.88, 32.45], [34.6, 31.85], [34.25, 31.35], [33.7, 31.1], [32.5, 31.15], [32, 31.5], [31, 31.55], [30.2, 31.3], [29, 30.85], [28, 31.05]],
  // Mar Vermelho, com os golfos de Suez e de Ácaba
  [[32.55, 29.95], [32.35, 29.6], [32.65, 29], [33.2, 28.2], [33.6, 27.8], [33.8, 27.2], [34.3, 26.2], [35, 24.5], [37.2, 24.8], [36.5, 26], [35.5, 27.3], [34.6, 28.05],
    [34.8, 28.7], [34.98, 29.5], [34.7, 29.1], [34.45, 28.3], [34.25, 27.75], [33.6, 28.3], [33.2, 28.9], [32.75, 29.6]],
  // Golfo Pérsico
  [[48, 29.95], [48.8, 30.3], [49.5, 30.1], [50.2, 30], [50.8, 29], [51.5, 27.9], [52.5, 27.3], [52.5, 25], [50.8, 25], [50.1, 26.4], [49.7, 26.9], [48.8, 27.6], [48.1, 28.7], [48.2, 29.3]],
  // Mar Morto e mar da Galileia
  [[35.55, 31.75], [35.58, 31.5], [35.5, 31.1], [35.4, 31.05], [35.38, 31.4], [35.47, 31.7]],
  [[35.55, 32.9], [35.64, 32.85], [35.62, 32.72], [35.55, 32.72], [35.52, 32.83]],
];
const CHIPRE: Coordenada[] = [[32.3, 35.05], [32.9, 35.4], [33.6, 35.35], [34.55, 35.7], [33.95, 35.3], [34.05, 34.97], [33.6, 34.82], [33, 34.58], [32.5, 34.7]];
const RIOS: Coordenada[][] = [
  // Eufrates
  [[39.5, 39.7], [38.6, 38.8], [38.4, 38], [38.3, 37.4], [37.95, 36.9], [38.05, 36.1], [38.6, 35.85], [39.1, 35.9], [40.15, 35.3], [40.9, 34.45], [41.9, 34.15], [42.8, 33.65], [43.6, 33.3],
    [44.3, 32.6], [44.7, 31.95], [45.3, 31.35], [46.2, 31.05], [47.4, 31], [47.9, 30.5], [48.4, 30.1]],
  // Tigre
  [[39.5, 38.4], [40.2, 37.9], [41.2, 37.6], [42.3, 37.2], [43.1, 36.35], [43.3, 35.5], [43.7, 34.6], [44, 34], [44.4, 33.3], [44.9, 32.7], [45.8, 32.5], [46.5, 31.9], [47.3, 31.4], [47.4, 31]],
  // Nilo e os dois braços do delta
  [[32.6, 26.1], [31.8, 26.6], [31.1, 27.4], [30.8, 28.1], [31.1, 29], [31.2, 30.1], [30.9, 30.6], [30.4, 31.4]],
  [[31.2, 30.1], [31.25, 30.7], [31.8, 31.5]],
  // Jordão
  [[35.6, 33.2], [35.6, 32.9]], [[35.57, 32.72], [35.55, 32.2], [35.52, 31.76]],
];
const NOMES: [Coordenada, string][] = [
  [[32.2, 33.4], "mar Mediterrâneo"], [[40.4, 33.6], "rio Eufrates"], [[44.6, 35.4], "rio Tigre"], [[30.7, 28.9], "rio Nilo"], [[35.7, 27], "mar Vermelho"], [[50.2, 28.2], "golfo Pérsico"],
];

const LARGURA = 640;

/** Mapa simplificado do mundo do Antigo Testamento, com as rotas e os lugares que o estudo pedir. */
export function MapaAntigo({ mapa }: { mapa: MapaDoEstudo }) {
  const [oeste, sul, leste, norte] = mapa.area;
  const escala = LARGURA / (leste - oeste);
  const meio = ((sul + norte) / 2) * (Math.PI / 180);
  const naTela = ([lon, lat]: Coordenada): Coordenada => [(lon - oeste) * escala, ((norte - lat) * escala) / Math.cos(meio)];
  const altura = Math.round(naTela([oeste, sul])[1]);
  const linha = (pontos: Coordenada[]) => `M${pontos.map((p) => naTela(p).map((n) => n.toFixed(1)).join(" ")).join("L")}`;
  const dentro = ([lon, lat]: Coordenada) => lon > oeste + 0.5 && lon < leste - 0.5 && lat > sul + 0.2 && lat < norte - 0.2;

  return (
    <figure className="aprofundar-mapa">
      <figcaption>{mapa.titulo}</figcaption>
      <svg viewBox={`0 0 ${LARGURA} ${altura}`} role="img" aria-label={`${mapa.titulo}. ${mapa.rotas.map((r) => r.nome).join("; ")}`}>
        <path fill="#f1e2bd" d={`M0 0h${LARGURA}v${altura}H0z`} />
        <path fill="#a9d3e8" stroke="#b79a62" strokeLinejoin="round" d={AGUAS.map((a) => `${linha(a)}z`).join("")} />
        <path fill="#f1e2bd" stroke="#b79a62" strokeLinejoin="round" d={`${linha(CHIPRE)}z`} />
        <path fill="none" stroke="#6fb0cf" strokeWidth="2.5" strokeLinejoin="round" d={RIOS.map(linha).join("")} />
        {NOMES.filter(([p]) => dentro(p)).map(([p, nome]) => {
          const [x, y] = naTela(p);
          return <text key={nome} className="aprofundar-agua" x={x} y={y} textAnchor="middle">{nome}</text>;
        })}
        {mapa.rotas.map((r) => {
          const pontos = r.pontos.map(naTela);
          const [[x1, y1], [x2, y2]] = [pontos.at(-2)!, pontos.at(-1)!];
          const giro = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
          return (
            <g key={r.nome}>
              <path fill="none" stroke={r.cor} strokeWidth="3.5" strokeLinejoin="round" strokeDasharray="9 5" d={linha(r.pontos)} />
              <path fill={r.cor} d="M-16 -7L-3 0L-16 7z" transform={`translate(${x2} ${y2}) rotate(${giro})`} />
            </g>
          );
        })}
        {mapa.lugares.map(({ nome, em, lado }) => {
          const [x, y] = naTela(em);
          const [dx, dy, ancora] = ({ d: [9, 5, "start"], e: [-9, 5, "end"], c: [0, -11, "middle"], b: [0, 21, "middle"] } as const)[lado];
          return (
            <g key={nome}>
              <circle cx={x} cy={y} r="5" fill="#ffffff" stroke="#241a00" strokeWidth="2.5" />
              <text className="aprofundar-lugar" x={x + dx} y={y + dy} textAnchor={ancora}>{nome}</text>
            </g>
          );
        })}
      </svg>
      <ul>{mapa.rotas.map((r) => <li key={r.nome}><span style={{ background: r.cor }} />{r.nome}</li>)}</ul>
      {mapa.nota && <p className="discreto miudo">{mapa.nota}</p>}
    </figure>
  );
}
