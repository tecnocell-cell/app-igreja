import type { ReactNode } from "react";

/**
 * O texto das páginas do site, com quatro sinais simples: "## Subtítulo", "- item", **negrito** e [texto](link).
 * Vira elementos da tela, nunca HTML solto: o que alguém colar aqui aparece como texto.
 */
export type Trecho = { tipo: "texto" | "forte"; texto: string } | { tipo: "link"; texto: string; link: string };
export interface Parte { tipo: "subtitulo" | "paragrafo" | "lista"; linhas: Trecho[][] }

const LINK_SEGURO = /^(?:https:\/\/|mailto:|tel:|\/site(?:[/#]|$))[^\s"'<>]*$/i;

export function separarTrechos(linha: string): Trecho[] {
  const trechos: Trecho[] = [];
  let resto = 0;
  for (const m of linha.matchAll(/\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m[3] !== undefined && !LINK_SEGURO.test(m[3])) continue;
    if (m.index > resto) trechos.push({ tipo: "texto", texto: linha.slice(resto, m.index) });
    trechos.push(m[1] !== undefined ? { tipo: "forte", texto: m[1] } : { tipo: "link", texto: m[2]!, link: m[3]! });
    resto = m.index + m[0].length;
  }
  if (resto < linha.length) trechos.push({ tipo: "texto", texto: linha.slice(resto) });
  return trechos;
}

export function separarPartes(texto: string): Parte[] {
  const partes: Parte[] = [];
  let aberta: Parte | undefined;
  for (const linha of texto.split("\n").map((l) => l.trim())) {
    if (!linha) {
      aberta = undefined;
      continue;
    }
    const subtitulo = /^#{1,3}\s+(.+)/.exec(linha)?.[1];
    const item = /^[-•*]\s+(.+)/.exec(linha)?.[1];
    const tipo = subtitulo ? "subtitulo" : item ? "lista" : "paragrafo";
    if (!aberta || aberta.tipo !== tipo || tipo === "subtitulo") {
      aberta = { tipo, linhas: [] };
      partes.push(aberta);
    }
    aberta.linhas.push(separarTrechos(subtitulo ?? item ?? linha));
  }
  return partes;
}

/** "1 Coríntios 15:3" não se parte no fim da linha. */
const semQuebra = (t: string) => t.replace(/(?:[1-3] )?\p{Lu}\p{L}+ \d+:\d+/gu, (r) => r.replaceAll(" ", "\u00a0"));

const mostrar = (trechos: Trecho[]): ReactNode =>
  trechos.map((t, i) =>
    t.tipo === "forte" ? <strong key={i}>{t.texto}</strong>
      : t.tipo === "link" ? <a key={i} href={t.link} {...(t.link.startsWith("https") && { target: "_blank", rel: "noopener noreferrer" })}>{t.texto}</a>
        : semQuebra(t.texto),
  );

/** Três ou mais subtítulos, todos perguntas: cada resposta abre ao tocar. */
export function separarPerguntas(partes: Parte[]) {
  const perguntas: { pergunta: Parte; resposta: Parte[] }[] = [];
  for (const p of partes) {
    if (p.tipo === "subtitulo") perguntas.push({ pergunta: p, resposta: [] });
    else if (perguntas.length) perguntas.at(-1)!.resposta.push(p);
    else return undefined;
  }
  const certas = perguntas.every((x) => x.resposta.length && x.pergunta.linhas[0]!.at(-1)?.texto.trim().endsWith("?"));
  return perguntas.length >= 3 && certas ? perguntas : undefined;
}

export function SiteTexto({ texto }: { texto: string }) {
  const partes = separarPartes(texto);
  const perguntas = separarPerguntas(partes);
  if (perguntas) {
    return (
      <div className="s-texto s-perguntas">
        {perguntas.map((x, i) => <details key={i} open={!i}><summary>{mostrar(x.pergunta.linhas[0]!)}</summary><Partes partes={x.resposta} /></details>)}
      </div>
    );
  }
  return <div className="s-texto"><Partes partes={partes} /></div>;
}

function Partes({ partes }: { partes: Parte[] }) {
  return (
    <>
      {partes.map((p, i) =>
        p.tipo === "subtitulo" ? <h3 key={i}>{mostrar(p.linhas[0]!)}</h3>
          : p.tipo === "lista" ? <ul key={i}>{p.linhas.map((l, j) => <li key={j}>{mostrar(l)}</li>)}</ul>
            : <p key={i}>{p.linhas.map((l, j) => <span key={j}>{j > 0 && <br />}{mostrar(l)}</span>)}</p>,
      )}
    </>
  );
}
