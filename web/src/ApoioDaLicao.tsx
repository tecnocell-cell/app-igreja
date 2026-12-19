import { useEffect, useState } from "react";
import { api, textoDoErro, type Licao } from "./api";
import { TextoFormatado } from "./TextoFormatado";

/** Resumo, contexto, perguntas e aplicações, escritos por IA quando o professor pede. Fica guardado na lição. */
export function ApoioDaLicao({ licao, semConexao, aoMudar, aoAbrir }: {
  licao: Licao;
  semConexao: boolean;
  aoMudar: (licao: Licao) => void;
  aoAbrir: (referencia: string) => void;
}) {
  const [temIa, setTemIa] = useState<boolean>();
  const [escrevendo, setEscrevendo] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let atual = true;
    api.recursos().then((r) => atual && setTemIa(r.ia), () => undefined);
    return () => void (atual = false);
  }, []);

  async function escrever() {
    setEscrevendo(true);
    setErro("");
    try {
      aoMudar(await api.escreverApoio(licao.id));
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setEscrevendo(false);
    }
  }

  const a = licao.apoio;
  const botao = temIa && !semConexao && (
    <button type="button" className={a ? "botao" : "botao principal"} disabled={escrevendo} onClick={() => void escrever()}>
      {escrevendo ? "Escrevendo…" : a ? "Escrever de novo" : "Escrever o material de apoio"}
    </button>
  );
  return (
    <section className="apoio">
      <h2>Material de apoio</h2>
      {a ? (
        <>
          <details open><summary>Resumo da lição</summary><TextoFormatado texto={a.resumo} aoAbrir={aoAbrir} /></details>
          <details><summary>Contexto da passagem</summary><TextoFormatado texto={a.contexto} aoAbrir={aoAbrir} /></details>
          <details>
            <summary>Perguntas para a classe</summary>
            <ol>{a.perguntas.map((p) => <li key={p.pergunta}><strong>{p.pergunta}</strong><TextoFormatado texto={p.resposta} aoAbrir={aoAbrir} /></li>)}</ol>
          </details>
          <details><summary>Aplicações para a semana</summary><ul>{a.aplicacoes.map((x) => <li key={x}>{x}</li>)}</ul></details>
          <p className="discreto miudo">Escrito por inteligência artificial. Confira com a revista e com a Bíblia antes da aula.</p>
        </>
      ) : temIa === false ? (
        <p className="discreto">Resumo, contexto, perguntas para a classe e aplicações. Usa inteligência artificial, que ainda não está ligada neste servidor.</p>
      ) : (
        <p className="discreto">Resumo, contexto, perguntas para a classe e aplicações, escritos por inteligência artificial a partir desta lição. As suas anotações não são enviadas.</p>
      )}
      {botao}
      {escrevendo && <p className="discreto" role="status">Pode levar cerca de um minuto.</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </section>
  );
}
