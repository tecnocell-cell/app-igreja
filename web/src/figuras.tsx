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
  <Desenho altura={96} rotulo="Arca vista de lado, em escala: 135 metros de comprimento por 13,5 de altura, em três andares, com uma pessoa ao lado">
    <path className="fig-relevo" d="M58 32h250v25H58z" />
    <path className="fig-linha" d="M58 32h250v25H58zM58 40.3h250M58 48.6h250" />
    <path className="fig-mata" d="M177 48.6h12V57h-12z" />
    <path className="fig-linha" d="M4 57h352" />
    <path className="fig-mata" d="M23 53.8h1.8V57H23z" />
    <text x="24" y="46" textAnchor="middle">pessoa</text>
    <text x="183" y="20" textAnchor="middle">três andares e uma porta no lado</text>
    <Medida de={[58, 68]} ate={[308, 68]} texto="cerca de 135 m" />
    <Medida de={[318, 32]} ate={[318, 57]} texto="13 m" />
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

const Estatua = () => (
  <Desenho altura={330} rotulo="Estátua com cabeça de ouro, peito de prata, ventre de bronze, pernas de ferro e pés de ferro e barro, e uma pedra que vem contra os pés">
    <g stroke="#3a3a3a" strokeWidth="1.5" strokeLinejoin="round">
      <path fill="#e3b93c" d="M105 14c16 0 23 11 23 25s-9 25-23 25-23-11-23-25 7-25 23-25z" />
      <path fill="#c9ced3" d="M94 64h22l34 12 10 62-16 4-11-38v34H77v-34l-11 38-16-4 10-62z" />
      <path fill="#b4793f" d="M77 138h56l6 56H71z" />
      <path fill="#7b848c" d="M71 194h31v92H78zM108 194h31l-7 92h-24z" />
      <path fill="#7b848c" d="M78 286h24v18H60c0-10 8-16 18-18zM108 286h24c10 2 18 8 18 18h-42z" />
      <path fill="#b5623f" d="M84 286h8v18h-12zM118 286h8l4 18h-12z" />
      <path fill="#9a958c" d="M176 280l16-12 20 6 8 18-12 14-26-2-10-12z" />
    </g>
    <path className="fig-linha" d="M172 290h-16M161 285l-6 5 6 5" />
    {([["Ouro", "Babilônia", 34], ["Prata", "Medos e persas", 92], ["Bronze", "Grécia", 160], ["Ferro", "Roma", 226], ["Pedra", "O reino de Deus", 284]] as const).map(
      ([material, reino, y]) => (
        <g key={material}>
          <text className="fig-forte" x="232" y={y}>{material}</text>
          <text x="232" y={y + 16}>{reino}</text>
        </g>
      ),
    )}
    <text x="105" y="322" textAnchor="middle">pés de ferro e barro</text>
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

/** A chave é o id do quadro em panorama.json. */
export const figuras: Record<string, () => ReactNode> = {
  arca: Arca, tabernaculo: Tabernaculo, profetas: Profetas, estatua: Estatua, trindade: Trindade, fruto: Fruto, armadura: Armadura,
};
