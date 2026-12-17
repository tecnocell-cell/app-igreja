import { Fragment, useEffect, useRef, useState } from "react";
import { carregarLivro, livros, nomeDoLivro, type Capitulos, type Local } from "./biblia";
import { Dialogo, Icone } from "./componentes";
import { figuras } from "./figuras";
import { carregarPanorama, localDoTrecho, localNoLivro, tempoDeLeitura, type Panorama } from "./panorama";

/** Visão geral do livro aberto e quadros da Bíblia inteira. Cada referência leva ao texto. */
export function PainelPanorama({ livro: inicial, ir, aoFechar }: {
  livro: string;
  ir: (local: Local) => void;
  aoFechar: () => void;
}) {
  const [livro, setLivro] = useState(inicial);
  const [geral, setGeral] = useState(false);
  const [panorama, setPanorama] = useState<Panorama>();
  const [texto, setTexto] = useState<{ livro: string; capitulos: Capitulos }>();
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let atual = true;
    setFalhou(false);
    Promise.all([carregarPanorama(), carregarLivro(livro)]).then(
      ([p, capitulos]) => {
        if (!atual) return;
        setPanorama(p);
        setTexto({ livro, capitulos });
      },
      () => atual && setFalhou(true),
    );
    return () => void (atual = false);
  }, [livro, tentativa]);

  useEffect(() => {
    // Com chaves: em navegadores novos scrollTo devolve uma Promise, que o React tomaria por função de limpeza.
    topo.current?.closest("dialog")?.scrollTo(0, 0);
  }, [livro, geral]);

  function abrir(local: Local | undefined) {
    if (!local) return;
    aoFechar();
    ir(local);
  }

  const dados = panorama?.livros[livro];
  const capitulos = texto?.livro === livro ? texto.capitulos : undefined;
  const nome = nomeDoLivro(livro);

  return (
    <Dialogo rotulo="Panorama bíblico" classe="gaveta gaveta-estudo" aoFechar={aoFechar}>
      <div className="panorama-topo">
        <h2>Panorama bíblico</h2>
        <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar panorama">
          <Icone nome="fechar" />
        </button>
      </div>
      <div className="estudo panorama" ref={topo}>
        <div className="abas">
          <button type="button" aria-pressed={!geral} onClick={() => setGeral(false)}>Livro</button>
          <button type="button" aria-pressed={geral} onClick={() => setGeral(true)}>Bíblia toda</button>
        </div>

        {falhou && (
          <div className="aviso" role="alert">
            <span>O panorama não carregou.</span>
            <button type="button" className="botao" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
          </div>
        )}
        {!panorama && !falhou && <p className="discreto">Carregando…</p>}

        {!geral && dados && (
          <>
            <select aria-label="Livro do panorama" value={livro} onChange={(e) => setLivro(e.target.value)}>
              {livros.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            </select>
            <p className="panorama-tema">{dados.tema}</p>
            <dl className="panorama-ficha">
              <div><dt>Autor</dt><dd>{dados.autor}</dd></div>
              <div><dt>Data</dt><dd>{dados.data}</dd></div>
              {capitulos && (
                <div>
                  <dt>Tamanho</dt>
                  <dd>
                    {capitulos.length} {capitulos.length === 1 ? "capítulo" : "capítulos"}, {capitulos.flat().length.toLocaleString("pt-BR")} versículos,
                    cerca de {tempoDeLeitura(capitulos)} de leitura
                  </dd>
                </div>
              )}
            </dl>
            <section><h3>Resumo</h3><p>{dados.resumo}</p></section>
            <section><h3>Contexto</h3><p>{dados.contexto}</p></section>
            <section>
              <h3>Como o livro se divide</h3>
              <ul className="ligadas">
                {dados.partes.map((p) => (
                  <li key={p.ref}>
                    <button type="button" onClick={() => abrir(localNoLivro(livro, p.ref))}>
                      <strong>{nome} {p.ref}</strong> {p.titulo}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h3>Versículos principais</h3>
              <ul className="ligadas">
                {dados.versos.map((ref) => {
                  const local = localNoLivro(livro, ref);
                  const versos = local?.de && capitulos?.[local.capitulo - 1]?.slice(local.de - 1, local.ate);
                  return (
                    <li key={ref}>
                      <button type="button" onClick={() => abrir(local)}>
                        <strong>{nome} {ref}</strong> {versos && versos.join(" ")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section><h3>Jesus neste livro</h3><p>{dados.cristo}</p></section>
            <section><h3>Para pregar</h3><p>{dados.pregar}</p></section>
          </>
        )}

        {geral && panorama?.quadros.map((q, n, todos) => (
          <Fragment key={q.id}>
          {q.grupo !== todos[n - 1]?.grupo && <h3 className="quadro-grupo">{q.grupo}</h3>}
          <details className="quadro">
            <summary>{q.titulo}</summary>
            {figuras[q.id]?.()}
            <p className="discreto">{q.nota}</p>
            <ul className="ligadas">
              {q.itens.map((i) => {
                const conteudo = (
                  <>
                    <strong>{i.nome}</strong>
                    {i.quando && <span className="quadro-quando">{i.quando}</span>}
                    {i.texto}
                    {i.ref && <span className="quadro-ref">{i.ref}</span>}
                  </>
                );
                return (
                  <li key={i.nome}>
                    {i.ref
                      ? <button type="button" onClick={() => abrir(localDoTrecho(i.ref!))}>{conteudo}</button>
                      : <div className="quadro-item">{conteudo}</div>}
                  </li>
                );
              })}
            </ul>
          </details>
          </Fragment>
        ))}

        {panorama && (
          <p className="discreto miudo">
            Escrito para este app com ajuda de inteligência artificial. Autores e datas seguem a tradição cristã, com as dúvidas
            mais conhecidas. Confira antes de pregar.
          </p>
        )}
      </div>
    </Dialogo>
  );
}
