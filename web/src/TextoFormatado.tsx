import { separarPassagens } from "./referencias";
import { hifenizar } from "./silabas";

/**
 * Mostra o texto simples dos campos com a forma que ele já sugere: "Subtítulo: texto", citações entre
 * aspas e linhas curtas que apresentam o que vem depois. Nada é acrescentado nem tirado.
 */
export type Bloco =
  | { tipo: "titulo"; texto: string }
  | { tipo: "citacao"; texto: string }
  | { tipo: "paragrafo"; chamada: string; texto: string };

const CHAMADA = /^((?:\d{1,2}[.)]\s+)?\p{Lu}[^:.!\n]{2,90}?(?:\([^()]*\))?\s*:)(?=\s)/u;

export function separarBlocos(texto: string): Bloco[] {
  const linhas = texto.split("\n").map((l) => l.trim()).filter(Boolean);
  return linhas.map((linha, i) => {
    if (/^["“]/.test(linha)) return { tipo: "citacao", texto: linha };
    const seguinte = linhas[i + 1];
    if (seguinte && linha.length <= 80 && seguinte.length > linha.length && !/[.,;!?…]["”]?$/.test(linha) && !/^[-•*]/.test(linha)) {
      return { tipo: "titulo", texto: linha };
    }
    const chamada = CHAMADA.exec(linha)?.[1] ?? "";
    return { tipo: "paragrafo", chamada, texto: linha.slice(chamada.length) };
  });
}

/** O texto com as passagens citadas como botões, quando há onde abri-las. */
export function TextoComPassagens({ texto, aoAbrir }: { texto: string; aoAbrir?: (referencia: string) => void }) {
  if (!aoAbrir) return hifenizar(texto);
  return separarPassagens(texto).map(({ texto: trecho, referencia }, i) =>
    referencia
      ? <button key={i} type="button" className="passagem" onClick={() => aoAbrir(referencia)}>{trecho}</button>
      : hifenizar(trecho),
  );
}

export function TextoFormatado({ texto, aoAbrir }: { texto: string; aoAbrir?: (referencia: string) => void }) {
  const mostrar = (trecho: string) => <TextoComPassagens texto={trecho} aoAbrir={aoAbrir} />;
  return (
    <div className="texto-formatado">
      {separarBlocos(texto).map((b, i) =>
        b.tipo === "titulo" ? (
          <h3 key={i}>{aoAbrir ? mostrar(b.texto) : b.texto}</h3>
        ) : b.tipo === "citacao" ? (
          <blockquote key={i}>{mostrar(b.texto)}</blockquote>
        ) : (
          <p key={i}>{b.chamada && <strong>{mostrar(b.chamada)}</strong>}{mostrar(b.texto)}</p>
        ),
      )}
    </div>
  );
}
