import { useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { DEUTEROCANONICOS, SO_PARA_ESTUDO, temEstudo } from "./aprofundar";
import { Icone } from "./componentes";
import { imprimirMapa } from "./imprimirMapa";
import { corDoMapa, imagemDoMapa, passagemDaParte, type Mapas } from "./mapas";

function BotaoImprimir({ pagina, nome }: { pagina: number; nome: string }) {
  const [preparando, setPreparando] = useState(false);
  const [erro, setErro] = useState(false);
  async function imprimir() {
    setPreparando(true);
    setErro(false);
    try {
      await imprimirMapa(pagina, `Mapa de ${nome}`);
    } catch {
      setErro(true);
    } finally {
      setPreparando(false);
    }
  }
  return (
    <div>
      <button type="button" className="botao" disabled={preparando} onClick={() => void imprimir()}>
        <Icone nome="exportar" /> {preparando ? "Preparando a página…" : "Imprimir esta página"}
      </button>
      {erro && <p className="erro" role="alert">Não consegui preparar a página. Confira a conexão e tente de novo.</p>}
    </div>
  );
}

/** A página do livro, inteira, em formato de tela. `abrir` falta nos livros que a Bíblia do app não tem. */
export function ConteudoDoMapa({ mapas, livro, nome, abrir }: { mapas: Mapas; livro: string; nome: string; abrir?: (referencia: string) => void }) {
  const m = mapas.livros[livro]!;
  return (
    <div className="mapa-livro" style={{ "--cor-mapa": corDoMapa(mapas, livro) } as CSSProperties}>
      <div className="mapa-abertura">
        <img src={imagemDoMapa(livro)} alt="" loading="lazy" />
        <div>
          <p className="mapa-selos"><span>{m.secao}</span><span>{m.capitulos}</span></p>
          <p className="mapa-frase">{m.frase}</p>
        </div>
      </div>
      {DEUTEROCANONICOS[livro] && <p className="aprofundar-a-parte"><strong>{SO_PARA_ESTUDO}.</strong> O livro {DEUTEROCANONICOS[livro].doNome} é deuterocanônico e não faz parte dos 66 livros da Bíblia deste app.{livro === "SIR" && <> <strong>Não confunda com Eclesiastes</strong>, que é outro livro e está entre os 66.</>}</p>}
      <div className="mapa-blocos">
        <section><h3>Panorama</h3><p>{m.panorama}</p></section>
        <section><h3>Autor e época</h3><p>{m.autor}</p></section>
        <section><h3>Personagens principais</h3><ul>{m.personagens.map((p) => <li key={p}>{p}</li>)}</ul></section>
        <section><h3>Palavra-chave</h3><p className="mapa-palavras">{m.palavras.map((p) => <span key={p}>{p}</span>)}</p></section>
      </div>
      <section>
        <h3>Estrutura do livro</h3>
        <ol className="mapa-partes">
          {m.partes.map((p) => {
            const conteudo = <><strong>{p.ref}</strong><span>{p.titulo}</span></>;
            return (
              <li key={p.ref}>
                {abrir ? <button type="button" onClick={() => abrir(passagemDaParte(nome, m, p.ref))}>{conteudo}</button> : <div>{conteudo}</div>}
              </li>
            );
          })}
        </ol>
        <p className="discreto">Leia 1 bloco por vez: é o mapa de leitura da semana.</p>
      </section>
      <blockquote className="mapa-verso">
        <p>{m.verso.texto}</p>
        {abrir
          ? <button type="button" onClick={() => abrir(m.verso.ref.replace("–", "-"))}>{m.verso.ref}</button>
          : <cite>{m.verso.ref}</cite>}
      </blockquote>
      <section>
        <h3>Rota do livro: onde a história passa</h3>
        <ol className="mapa-rota">{m.rota.map((r) => <li key={r}>{r}</li>)}</ol>
      </section>
      <div className="mapa-blocos">
        <section><h3>Na aula, na célula e na pregação</h3><p>{m.aula}</p></section>
        <section><h3>3 perguntas para o grupo</h3><ol className="mapa-perguntas">{m.perguntas.map((p) => <li key={p}>{p}</li>)}</ol></section>
      </div>
      {temEstudo(livro) && (
        <Link className="aprofundar-convite" to={`/panorama/aprofundar/${livro}`}>
          <span><strong>Continue o estudo com páginas ilustradas</strong><span>{nome} passo a passo, com mapa, linha do tempo e perguntas com resposta.{DEUTEROCANONICOS[livro] && <> {SO_PARA_ESTUDO}.</>}</span></span>
          <Icone nome="avancar" />
        </Link>
      )}
      <BotaoImprimir pagina={m.pagina} nome={nome} />
      <p className="discreto miudo">{mapas.credito}</p>
    </div>
  );
}
