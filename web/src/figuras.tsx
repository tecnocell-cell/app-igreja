import type { ReactNode } from "react";

/** Desenhos próprios do panorama. Usam as cores do tema; os símbolos que precisam de cor fixa trazem a sua tinta. */

function Desenho({ altura, rotulo, children }: { altura: number; rotulo: string; children: ReactNode }) {
  return (
    <svg className="figura" viewBox={`0 0 360 ${altura}`} role="img" aria-label={rotulo}>
      {children}
    </svg>
  );
}

function Medida({ de, ate, texto }: { de: [number, number]; ate: [number, number]; texto: string }) {
  const vertical = de[0] === ate[0];
  const [x, y] = [(de[0] + ate[0]) / 2, (de[1] + ate[1]) / 2];
  return (
    <>
      <path className="fig-linha" d={`M${de}L${ate}${[de, ate].map(([a, b]) => (vertical ? `M${a - 4} ${b}h8` : `M${a} ${b - 4}v8`)).join("")}`} />
      <text x={vertical ? x + 8 : x} y={vertical ? y + 4 : y + 17} textAnchor={vertical ? "start" : "middle"}>{texto}</text>
    </>
  );
}

// 1,85 unidade por metro: 135 m de comprimento, 13,5 m de altura, pessoa de 1,7 m.
const Arca = () => (
  <Desenho altura={126} rotulo="Arca vista de lado, em escala: 135 metros de comprimento por 13,5 de altura, em três andares, com uma pessoa ao lado e, embaixo, um campo de futebol de 105 metros">
    <path className="fig-relevo" d="M58 32h250v25H58z" />
    <path className="fig-linha" d="M58 32h250v25H58zM58 40.3h250M58 48.6h250" />
    <path className="fig-mata" d="M177 48.6h12V57h-12z" />
    <path className="fig-linha" d="M4 57h352" />
    <path className="fig-mata" d="M23 53.8h1.8V57H23z" />
    <text x="24" y="46" textAnchor="middle">pessoa</text>
    <text x="183" y="20" textAnchor="middle">três andares e uma porta no lado</text>
    <Medida de={[58, 68]} ate={[308, 68]} texto="cerca de 135 m" />
    <Medida de={[318, 32]} ate={[318, 57]} texto="13 m" />
    <rect className="fig-verde" x="58" y="100" width="194" height="20" rx="3" />
    <path className="fig-campo" d="M58 105h8v10h-8M252 105h-8v10h8" />
    <text className="fig-na-uva" x="155" y="114.5" textAnchor="middle">campo de futebol</text>
    <text x="260" y="114.5">105 m</text>
  </Desenho>
);

function Ponto({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <>
      <circle className="fig-mata" cx={x} cy={y} r="11" />
      <text className="fig-sobre-mata" x={x} y={y + 4.5} textAnchor="middle">{n}</text>
    </>
  );
}

const Tabernaculo = () => (
  <Desenho altura={214} rotulo="Planta do tabernáculo: pela entrada do pátio, a leste, vêm o altar, a bacia, a tenda com o Lugar Santo e, depois do véu, o Santo dos Santos">
    <path className="fig-relevo" d="M8 24h344v150H8z" />
    <path className="fig-papel" d="M24 52h186v94H24z" />
    <path className="fig-linha" d="M8 24h344v46M352 128v46H8V24M24 52h186v94H24z" />
    <path className="fig-linha" strokeDasharray="5 4" d="M352 70v58M88 52v94" />
    <text x="56" y="68" textAnchor="middle">Santo dos</text>
    <text x="56" y="82" textAnchor="middle">Santos</text>
    <text x="150" y="68" textAnchor="middle">Lugar Santo</text>
    <text x="284" y="42" textAnchor="middle">Pátio</text>
    <Ponto x={335} y={99} n={1} />
    <Ponto x={290} y={99} n={2} />
    <Ponto x={240} y={99} n={3} />
    <Ponto x={170} y={90} n={4} />
    <Ponto x={170} y={130} n={5} />
    <Ponto x={118} y={106} n={6} />
    <Ponto x={88} y={130} n={7} />
    <Ponto x={54} y={106} n={8} />
    <text x="8" y="194">oeste</text>
    <text x="352" y="194" textAnchor="end">leste, entrada</text>
    <text x="180" y="16" textAnchor="middle">norte</text>
  </Desenho>
);

const REINOS: [string, number, number][] = [
  ["Israel, norte", 930, 722], ["Judá, sul", 930, 586], ["Exílio", 586, 538], ["Volta", 538, 430],
];
const PROFETAS: [string, number, number][] = [
  ["Elias", 870, 850], ["Eliseu", 850, 798], ["Jonas", 785, 755], ["Amós", 765, 750], ["Oseias", 755, 715],
  ["Isaías", 740, 680], ["Miqueias", 735, 700], ["Naum", 660, 615], ["Sofonias", 640, 625], ["Jeremias", 627, 580],
  ["Habacuque", 609, 600], ["Daniel", 605, 535], ["Ezequiel", 593, 570], ["Ageu", 522, 518], ["Zacarias", 520, 480],
  ["Malaquias", 440, 425],
];
const doAno = (ano: number) => 92 + (940 - ano) * 0.5;

const Profetas = () => (
  <Desenho altura={410} rotulo="Gráfico de 930 a 430 antes de Cristo com os dois reinos, o exílio, a volta e a época de cada profeta">
    <text x="0" y="14">Anos a.C.</text>
    {[900, 800, 700, 600, 500].map((ano) => (
      <g key={ano}>
        <path className="fig-grade" d={`M${doAno(ano)} 20v386`} />
        <text x={doAno(ano)} y="14" textAnchor="middle">{ano}</text>
      </g>
    ))}
    {[...REINOS, ...PROFETAS].map(([nome, de, ate], i) => {
      const y = 26 + i * 18 + (i >= REINOS.length ? 14 : 0);
      return (
        <g key={nome}>
          <text x="0" y={y + 11}>{nome}</text>
          <rect className={i < REINOS.length ? "fig-ouro" : "fig-mata"} x={doAno(de)} y={y + 1} width={Math.max(4, (de - ate) * 0.5)} height="12" rx="3" />
        </g>
      );
    })}
  </Desenho>
);

const Trindade = () => (
  <Desenho altura={300} rotulo="Escudo da fé: o Pai, o Filho e o Espírito Santo são, cada um, Deus; e o Pai não é o Filho, o Filho não é o Espírito, o Espírito não é o Pai">
    <path className="fig-faixa" d="M62 52H298L180 244zM62 52L180 120 298 52M180 120V244" />
    {([[180, 57, "não é"], [121, 90, "é"], [239, 90, "é"], [180, 186, "é"], [104, 156, "não é"], [256, 156, "não é"]] as const).map(([x, y, t], i) => (
      <text key={i} x={x} y={y} textAnchor="middle">{t}</text>
    ))}
    {([[62, 52, ["Pai"]], [298, 52, ["Filho"]], [180, 248, ["Espírito", "Santo"]], [180, 122, ["Deus"]]] as [number, number, string[]][]).map(([x, y, linhas]) => (
      <g key={linhas[0]}>
        <circle className={linhas[0] === "Deus" ? "fig-ouro" : "fig-mata"} cx={x} cy={y} r="38" />
        {linhas.map((l, i) => (
          <text key={l} className={linhas[0] === "Deus" ? "fig-sobre-ouro" : "fig-sobre-mata"} x={x} y={y + 5 + (i - (linhas.length - 1) / 2) * 16} textAnchor="middle">{l}</text>
        ))}
      </g>
    ))}
  </Desenho>
);

const UVAS = [["Amor"], ["Alegria"], ["Paz"], ["Paciência"], ["Benigni-", "dade"], ["Bondade"], ["Fideli-", "dade"], ["Mansidão"], ["Domínio", "próprio"]];
// Quatro, três e duas uvas por fileira.
const LUGARES = [[54, 92], [138, 92], [222, 92], [306, 92], [96, 164], [180, 164], [264, 164], [138, 236], [222, 236]] as const;

const Fruto = () => (
  <Desenho altura={282} rotulo="Um só cacho com nove uvas: amor, alegria, paz, paciência, benignidade, bondade, fidelidade, mansidão e domínio próprio">
    <path className="fig-ramo" d="M180 54C178 34 186 20 204 8" />
    <path className="fig-mata" d="M184 34c22-26 58-28 86-12-18 26-56 34-86 12zM178 38c-18-24-46-26-72-14 14 24 46 32 72 14z" />
    {UVAS.map((linhas, i) => {
      const [x, y] = LUGARES[i]!;
      return (
        <g key={linhas[0]}>
          <circle cx={x} cy={y} r="41" fill="#6b3a78" />
          {linhas.map((l, j) => (
            <text key={l} className="fig-na-uva" x={x} y={y + 5 + (j - (linhas.length - 1) / 2) * 15} textAnchor="middle">{l}</text>
          ))}
        </g>
      );
    })}
  </Desenho>
);

const PECAS: [string, string, ReactNode][] = [
  ["Cinto", "verdade", <path key="a" d="M-38-8h76V8h-76zM-11-13h22v26h-22z" />],
  ["Couraça", "justiça", <path key="b" d="M-26-32l13 6Q0-14 13-26l13-6 5 22-7 6 2 34Q0 40-26 30l2-34-7-6zM0-17v51M-23 4Q0 14 23 4" />],
  ["Calçado", "evangelho da paz", <path key="c" d="M-34 18h66c4 0 4 9 0 9h-66zM-30 18v-34M-10 18c0-18-10-26-20-26M14 18C10 0-6-18-30-18M28 18C24 8 18 4 8 4" />],
  ["Escudo", "fé", <path key="d" d="M-23-34h46q6 34 0 68h-46q-6-34 0-68zM0-34v68M-26 0h52M-8 0a8 8 0 1016 0 8 8 0 10-16 0" />],
  ["Capacete", "salvação", <path key="e" d="M-24 26V2C-24-30 24-30 24 2H4v10h8v14zM24 2l8 4M-8-22C-30-46 30-46 14-20" />],
  ["Espada", "Palavra de Deus", <path key="f" d="M-5 12v-40L0-38l5 10v40zM-16 12h32v5h-32zM-3 17h6v15h-6zM-5 32H5v5H-5z" />],
];

const Armadura = () => (
  <Desenho altura={272} rotulo="As seis peças: cinto da verdade, couraça da justiça, calçado do evangelho da paz, escudo da fé, capacete da salvação e espada da Palavra de Deus">
    {PECAS.map(([nome, sentido, desenho], i) => (
      <g key={nome} transform={`translate(${60 + (i % 3) * 120} ${48 + Math.floor(i / 3) * 136})`}>
        <g className="fig-peca">{desenho}</g>
        <text className="fig-forte" y="59" textAnchor="middle">{nome}</text>
        <text y="75" textAnchor="middle">{sentido}</text>
      </g>
    ))}
  </Desenho>
);

const ESTANTE: [string, number, boolean][] = [
  ["Pentateuco", 5, false], ["Históricos", 12, false], ["Poéticos", 5, false], ["Profetas", 17, false],
  ["Evangelhos e Atos", 5, true], ["Cartas de Paulo", 13, true], ["Cartas gerais", 8, true], ["Apocalipse", 1, true],
];
// Alturas repetidas em ciclo, para a fileira parecer de livros de verdade.
const LOMBADAS = [22, 19, 24, 20, 23, 18];

const Estante = () => (
  <Desenho altura={286} rotulo="Estante com os 66 livros: 5 do Pentateuco, 12 históricos, 5 poéticos, 17 profetas, 4 Evangelhos e Atos, 13 cartas de Paulo, 8 cartas gerais e o Apocalipse">
    <text className="fig-forte" x="0" y="13">Antigo Testamento, 39 livros</text>
    <text className="fig-forte" x="0" y="157">Novo Testamento, 27 livros</text>
    {ESTANTE.map(([nome, total, novo], i) => {
      const base = 46 + i * 31 + (novo ? 20 : 0);
      return (
        <g key={nome}>
          <text x="0" y={base - 6}>{nome}</text>
          {Array.from({ length: total }, (_, n) => (
            <rect key={n} className={novo ? "fig-ouro" : "fig-mata"} x={128 + n * 13} y={base - LOMBADAS[n % 6]!} width="11" height={LOMBADAS[n % 6]} rx="1.5" />
          ))}
          <path className="fig-linha" d={`M124 ${base}h236`} />
        </g>
      );
    })}
  </Desenho>
);

const DIAS: [string, string, ReactNode][] = [
  ["1", "Luz", <path key="a" className="fig-linha" d="M0-20V20M-20 0H20M-14-14L14 14M14-14L-14 14" />],
  ["2", "Céu e águas", <path key="b" className="fig-linha" d="M-24-8c0-10 14-12 17-5 4-9 20-6 18 5zM-26 8q6.500-6 13 0t13 0 13 0 13 0M-26 18q6.500-6 13 0t13 0 13 0 13 0" />],
  ["3", "Terra e plantas", <path key="c" className="fig-linha" d="M-26 20h52M0 20V-6M0 4c-14 0-16-10-16-16 10 0 16 4 16 16zM0-2c0-12 6-18 17-18 0 10-6 18-17 18z" />],
  ["4", "Sol, lua e estrelas", <path key="d" className="fig-linha" d="M-22 0a10 10 0 1020 0 10 10 0 10-20 0M-12-18v4M-12 14v4M24 8a10 10 0 11-8-16 8 8 0 008 16zM6-18v8M2-14h8" />],
  ["5", "Peixes e aves", <path key="e" className="fig-linha" d="M-22 12q16-16 32 0-16 16-32 0zM10 12l12-8v16zM-18-10q8-10 14 0 6-10 14 0M6-16q5-6 9 0 4-6 9 0" />],
  ["6", "Animais e gente", <path key="f" className="fig-linha" d="M-26-2h20v10h-20zM-24 8v12M-8 8v12M-6-2l6-8h4M14-18a5 5 0 100 10 5 5 0 000-10zM14-8V8M6-2h16M14 8l-7 12M14 8l7 12" />],
];

const Criacao = () => (
  <Desenho altura={262} rotulo="Nos dias 1 a 3 Deus forma luz, céu e águas, terra e plantas; nos dias 4 a 6 enche cada espaço com sol, lua e estrelas, peixes e aves, animais e gente">
    <text className="fig-forte" x="180" y="13" textAnchor="middle">Deus forma</text>
    <text className="fig-forte" x="180" y="139" textAnchor="middle">Deus enche</text>
    {DIAS.map(([dia, nome, desenho], i) => {
      const [x, y] = [60 + (i % 3) * 120, 22 + Math.floor(i / 3) * 126];
      return (
        <g key={dia} transform={`translate(${x} ${y})`}>
          <rect className="fig-relevo" x="-56" width="112" height="78" rx="8" />
          <g transform="translate(4 40)">{desenho}</g>
          <text className="fig-forte" x="-49" y="16">{dia}</text>
          <text y="95" textAnchor="middle">{nome}</text>
        </g>
      );
    })}
  </Desenho>
);

const EPOCAS: [string, string, boolean][] = [
  ["Começos", "sem data", false], ["Patriarcas", "2100 a.C.", false], ["Êxodo e conquista", "1446 ou 1260 a.C.", false], ["Juízes", "até 1050 a.C.", false],
  ["Reino unido", "1050 a.C.", false], ["Reino dividido", "930 a.C.", false], ["Exílio", "586 a.C.", false], ["Volta", "538 a.C.", false],
  ["Jesus", "5 a.C. a 30 ou 33 d.C.", true], ["Igreja", "a partir de 30 d.C.", false],
];

const Tempo = () => (
  <Desenho altura={EPOCAS.length * 30 + 6} rotulo="Sequência das épocas: começos, patriarcas, êxodo e conquista, juízes, reino unido, reino dividido, exílio, volta, Jesus e igreja">
    <path className="fig-linha" d={`M170 18V${EPOCAS.length * 30 - 12}`} />
    {EPOCAS.map(([nome, quando, centro], i) => (
      <g key={nome}>
        <circle className={centro ? "fig-ouro" : "fig-mata"} cx="170" cy={18 + i * 30} r={centro ? 11 : 7} />
        <text className="fig-forte" x="150" y={22 + i * 30} textAnchor="end">{nome}</text>
        <text x="190" y={22 + i * 30}>{quando}</text>
      </g>
    ))}
  </Desenho>
);

const Moises = () => (
  <Desenho altura={78} rotulo="A vida de Moisés em três períodos de quarenta anos: palácio, Midiã e à frente do povo">
    {["Palácio", "Midiã", "Com o povo"].map((nome, i) => (
      <g key={nome} transform={`translate(${i * 120} 0)`}>
        <rect className={i === 1 ? "fig-ouro" : "fig-mata"} y="10" width="118" height="36" rx="6" />
        <text className={i === 1 ? "fig-sobre-ouro" : "fig-sobre-mata"} x="59" y="32" textAnchor="middle">{nome}</text>
        <text x={i ? 0 : 2} y="66" textAnchor={i ? "middle" : "start"}>{i * 40}</text>
      </g>
    ))}
    <text x="358" y="66" textAnchor="end">120 anos</text>
  </Desenho>
);

/** Uma volta de passos ligados por setas, no sentido do relógio. */
const Ciclo = () => {
  const passos = ["Pecado", "Opressão", "Clamor", "Libertação", "Recomeço"];
  const lugar = (i: number, raio: number): [number, number] => {
    const a = (i / passos.length) * 2 * Math.PI - Math.PI / 2;
    return [180 + raio * 1.25 * Math.cos(a), 130 + raio * Math.sin(a)];
  };
  return (
    <Desenho altura={250} rotulo="Círculo que se repete: pecado, opressão, clamor, libertação, recomeço e de novo pecado">
      <ellipse className="fig-linha" cx="180" cy="130" rx="112" ry="90" strokeDasharray="4 5" />
      {passos.map((nome, i) => {
        const [x, y] = lugar(i, 90);
        const [sx, sy] = lugar(i + 0.5, 90);
        return (
          <g key={nome}>
            <path className="fig-mata" d="M-7 -6L7 0L-7 6z" transform={`translate(${sx} ${sy}) rotate(${((i + 0.5) / passos.length) * 360})`} />
            <rect className={`fig-cor-${i + 1}`} x={x - 48} y={y - 17} width="96" height="34" rx="17" />
            <text className="fig-na-uva" x={x} y={y + 4.5} textAnchor="middle">{nome}</text>
          </g>
        );
      })}
      <text className="fig-forte" x="180" y="127" textAnchor="middle">E tudo começa</text>
      <text className="fig-forte" x="180" y="144" textAnchor="middle">outra vez</text>
    </Desenho>
  );
};

/** Costa simplificada: serve para ver a direção, e não a distância exata. */
const Jonas = () => (
  <Desenho altura={196} rotulo="Mapa simplificado: de Jope, Deus manda Jonas para Nínive, a leste, e ele foge de navio para Társis, a oeste">
    <rect className="fig-terra" x="0" y="0" width="360" height="150" rx="8" />
    <path className="fig-mar" d="M0 46C30 34 44 58 70 48C92 38 98 62 122 60C140 58 142 40 160 46C172 50 168 66 184 64C204 60 222 52 238 58C248 70 244 92 240 112C214 122 190 112 164 120C130 128 108 106 76 110C48 112 28 100 0 104z" />
    <path className="fig-fuga" d="M236 98C180 78 110 92 34 76" />
    <path className="fig-missao" d="M250 96C276 74 298 62 322 54" />
    <path className="fig-mata-fuga" d="M34 76l13-5l-2 12z" />
    <path className="fig-verde" d="M326 52l-14 1l6 9z" />
    <circle className="fig-papel-borda" cx="243" cy="99" r="6" />
    <text className="fig-terra-texto" x="252" y="114">Jope</text>
    <text className="fig-terra-texto" x="344" y="42" textAnchor="end">Nínive</text>
    <text className="fig-terra-texto" x="12" y="34">Társis</text>
    <text className="fig-na-uva" x="122" y="104" textAnchor="middle">mar Mediterrâneo</text>
    <path className="fig-missao" d="M8 172h24" /><text x="40" y="176">para onde Deus mandou</text>
    <path className="fig-fuga" d="M194 172h24" /><text x="226" y="176">para onde ele foi</text>
  </Desenho>
);

// 48 unidades por metro. Golias: seis côvados e um palmo no texto hebraico; a Septuaginta traz quatro côvados.
const Pessoa = ({ x, altura, classe }: { x: number; altura: number; classe: string }) => {
  const cabeca = altura * 0.075;
  const topo = 158 - altura;
  return (
    <g className={classe}>
      <circle cx={x} cy={topo + cabeca} r={cabeca} />
      <path d={`M${x - altura * 0.13} ${topo + altura * 0.18}h${altura * 0.26}l${altura * 0.03} ${altura * 0.36}h${-altura * 0.07}V158h${-altura * 0.09}V${158 - altura * 0.36}h${-altura * 0.06}V158h${-altura * 0.09}V${topo + altura * 0.54}h${-altura * 0.07}z`} />
    </g>
  );
};
const DaviGolias = () => (
  <Desenho altura={186} rotulo="Comparação de altura: um jovem de 1,7 metro ao lado de Golias, com cerca de 2,9 metros">
    {[0, 1, 2, 3].map((m) => (
      <g key={m}>
        <path className="fig-linha fig-grade" d={`M34 ${158 - m * 48}h318`} />
        <text x="26" y={162 - m * 48} textAnchor="end">{m} m</text>
      </g>
    ))}
    <Pessoa x={120} altura={1.7 * 48} classe="fig-ouro" />
    <Pessoa x={250} altura={2.9 * 48} classe="fig-mata" />
    <path className="fig-linha" d="M290 10V158" />
    <path className="fig-mata" d="M290 2l5 14h-10z" />
    <text className="fig-forte" x="120" y="178" textAnchor="middle">Davi (suposto)</text>
    <text className="fig-forte" x="250" y="178" textAnchor="middle">Golias, 1 Samuel 17:4</text>
  </Desenho>
);

const LINHAGEM: [string, string][] = [
  ["Adão", "Lucas começa por Jesus e chega aqui"], ["Noé", "o dilúvio"], ["Abraão", "Mateus começa aqui"], ["Isaque", "o filho da promessa"],
  ["Jacó", "pai das doze tribos"], ["Judá", "a tribo dos reis"], ["Davi", "o trono prometido"],
];
const Genealogia = () => (
  <Desenho altura={404} rotulo="Linha da família: Adão, Noé, Abraão, Isaque, Jacó, Judá e Davi; depois dois ramos, um por Salomão até José e outro por Natã, que muitos ligam a Maria; os dois chegam a Jesus">
    <path className="fig-ramo" d={`M90 18V${LINHAGEM.length * 36}M90 252C90 272 90 270 90 292V330C90 352 180 350 180 372M90 252C90 276 270 262 270 292V330C270 352 180 350 180 372`} />
    {LINHAGEM.map(([nome, texto], i) => (
      <g key={nome} transform={`translate(0 ${i * 36})`}>
        <rect className={nome === "Davi" ? "fig-cor-3" : "fig-cor-1"} x="42" y="4" width="96" height="28" rx="14" />
        <text className="fig-na-uva" x="90" y="22.5" textAnchor="middle">{nome}</text>
        <text x="150" y="22.5">{texto}</text>
      </g>
    ))}
    {([[90, "Salomão", "José"], [270, "Natã", "Maria (provável)"]] as const).map(([x, filho, fim], i) => (
      <g key={filho}>
        {[filho, fim].map((nome, j) => (
          <g key={nome}>
            <rect className={i ? "fig-cor-5" : "fig-cor-4"} x={x - 60} y={280 + j * 38} width="120" height="28" rx="14" />
            <text className="fig-na-uva" x={x} y={298.5 + j * 38} textAnchor="middle">{nome}</text>
          </g>
        ))}
      </g>
    ))}
    <rect className="fig-ouro" x="120" y="364" width="120" height="36" rx="18" />
    <text className="fig-sobre-ouro" x="180" y="387" textAnchor="middle">JESUS</text>
  </Desenho>
);

const IMPERIOS: [string, number, string][] = [
  ["Assíria", 722, "leva o norte"], ["Babilônia", 586, "destrói Jerusalém"], ["Pérsia", 538, "deixa voltar"], ["Grécia", 332, "espalha a sua língua"], ["Roma", 63, "governa no tempo de Jesus"],
];
const Imperios = () => (
  <Desenho altura={IMPERIOS.length * 40} rotulo="Impérios que dominaram a região, em ordem: Assíria, Babilônia, Pérsia, Grécia e Roma">
    {IMPERIOS.map(([nome, ano, texto], i) => (
      <g key={nome} transform={`translate(0 ${i * 40})`}>
        <path className={`fig-cor-${i + 1}`} d="M0 2H118L132 18L118 34H0z" />
        <text className="fig-na-uva" x="12" y="22.5">{nome}</text>
        <text className="fig-forte" x="142" y="22.5">{ano} a.C.</text>
        <text x="206" y="22.5">{texto}</text>
      </g>
    ))}
  </Desenho>
);

/** A chave é o id do quadro em panorama.json. */
export const figuras: Record<string, () => ReactNode> = {
  composicao: Estante, tempo: Tempo, criacao: Criacao, moises: Moises,
  ciclo: Ciclo, jonas: Jonas, davi: DaviGolias, genealogia: Genealogia, queda: Imperios,
  arca: Arca, tabernaculo: Tabernaculo, profetas: Profetas, trindade: Trindade, fruto: Fruto, armadura: Armadura,
};
