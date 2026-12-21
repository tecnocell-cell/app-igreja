import { useEffect, useState, type ReactNode } from "react";
import { carregarLivro, nomeDoLivro, type Capitulos } from "./biblia";
import { cenas } from "./cenas";
import { figuras } from "./figuras";
import { Gravura } from "./gravuras";
import { ConteudoDoMapa } from "./MapaDoLivro";
import { useMapas } from "./mapas";
import { corDaEtapa, localNoLivro, numeroDoLivro, tempoDeLeitura, type PanoramaDoLivro, type Quadro } from "./panorama";
import { enderecoDaImagem, usePanoramaDoPdf, type ImagemDoPdf, type LivroDoPdf, type PanoramaDoPdf, type TextoComTitulo } from "./panoramaDoPdf";

/** Recebe a referência por extenso, como "Gênesis 12-25". */
type Abrir = (referencia: string) => void;

/** Uma página do e-book. Tocar amplia, para ler as letras pequenas; a imagem fica rolando para o lado. */
export function ImagemDoEbook({ imagem, rotulo }: { imagem: ImagemDoPdf; rotulo: string }) {
  const [grande, setGrande] = useState(false);
  return (
    <figure className={grande ? "pagina-ebook ampliada" : "pagina-ebook"}>
      <button type="button" onClick={() => setGrande(!grande)} aria-pressed={grande} aria-label={`${rotulo}. ${grande ? "Diminuir" : "Ampliar"}`}>
        <img src={enderecoDaImagem(imagem.imagem)} alt="" width={imagem.largura} height={imagem.altura} loading="lazy" />
      </button>
    </figure>
  );
}

function Lista({ titulo, itens }: { titulo: string; itens: TextoComTitulo[] }) {
  if (!itens.length) return null;
  return (
    <section className="lista-ebook">
      <h3>{titulo}</h3>
      {itens.map((i, k) => <p key={k}>{i.titulo && <strong>{i.titulo}: </strong>}{i.texto}</p>)}
    </section>
  );
}

/** O livro como está no e-book: o topo da página como imagem e o texto para ler. */
function FichaDoEbook({ dados, nome, mapa }: { dados: LivroDoPdf; nome: string; mapa: ReactNode }) {
  return (
    <>
      {dados.cabecalho && <ImagemDoEbook imagem={dados.cabecalho} rotulo={`${nome}: números do livro e linha do tempo`} />}
      <section className="ficha-ebook">
        <p><strong>Autor:</strong> {dados.autor}</p>
        <p><strong>Resumo:</strong> {dados.resumo}</p>
        <p><strong>Período histórico:</strong> {dados.periodo}</p>
      </section>
      {mapa}
      <section className="explicacao">
        <h3>Entenda o livro</h3>
        {dados.explicacao.map((p, k) => <p key={k}>{p}</p>)}
      </section>
      {dados.jesus && <section className="em-foco"><h3>{dados.jesus_titulo ?? `Jesus em ${nome}`}</h3><p>{dados.jesus}</p></section>}
      <Lista titulo="Principais personagens" itens={dados.personagens} />
      <Lista titulo={`Temas centrais de ${nome}`} itens={dados.temas} />
    </>
  );
}

/** As páginas ilustradas do e-book que vão nesta etapa. `antes` são as que vêm antes da página do livro. */
export function PaginasDoEbook({ pdf, etapa, antes }: { pdf: PanoramaDoPdf; etapa: string; antes?: boolean }) {
  const primeira = pdf.livros[etapa]?.paginas[0];
  const paginas = (pdf.paginas[etapa] ?? []).filter((p) => antes === undefined || primeira === undefined || (p.pagina < primeira) === antes);
  return <>{paginas.map((p) => <ImagemDoEbook key={p.imagem} imagem={p} rotulo={`Página ${p.pagina} do Panorama Bíblico`} />)}</>;
}

export function FichaDoLivro({ livro, dados, abrir }: { livro: string; dados: PanoramaDoLivro; abrir: Abrir }) {
  const mapas = useMapas();
  const pdf = usePanoramaDoPdf();
  const [texto, setTexto] = useState<{ livro: string; capitulos: Capitulos }>();
  useEffect(() => {
    let atual = true;
    carregarLivro(livro).then(
      (capitulos) => atual && setTexto({ livro, capitulos }),
      () => {
        // Sem o texto, só faltam o tamanho do livro e os versículos por extenso.
      },
    );
    return () => void (atual = false);
  }, [livro]);

  const capitulos = texto?.livro === livro ? texto.capitulos : undefined;
  const nome = nomeDoLivro(livro);
  const mapa = mapas?.livros[livro] && (
    <details className="quadro" open>
      <summary>Mapa do livro</summary>
      <ConteudoDoMapa mapas={mapas} livro={livro} nome={nome} abrir={abrir} />
    </details>
  );
  // Espera saber se o e-book está no servidor, para não mostrar um texto e logo trocar por outro.
  if (pdf === undefined) return <p className="discreto">Carregando…</p>;
  if (pdf?.livros[livro]) return <FichaDoEbook dados={pdf.livros[livro]} nome={nome} mapa={mapa} />;
  return (
    <>
      <div className={`faixa ${corDaEtapa(livro)}`}>
        <p className="faixa-numero">{numeroDoLivro(livro)}º livro</p>
        <p className="faixa-nome">{nome}</p>
        <p>{dados.tema}</p>
        <dl className="selos">
          {capitulos && (
            <>
              <div><dt>Capítulos</dt><dd>{capitulos.length}</dd></div>
              <div><dt>Versículos</dt><dd>{capitulos.flat().length.toLocaleString("pt-BR")}</dd></div>
              <div><dt>Leitura</dt><dd>{tempoDeLeitura(capitulos)}</dd></div>
            </>
          )}
          <div><dt>Estilo</dt><dd>{dados.estilo}</dd></div>
        </dl>
      </div>
      <ol className="linha-livro" aria-label="Linha do tempo do livro" tabIndex={0}>
        {dados.linha.map((f) => <li key={f.nome}><strong>{f.nome}</strong><span>{f.quando}</span></li>)}
      </ol>
      <p className="discreto miudo">Datas aproximadas, segundo a tradição. Para alguns livros, estudiosos propõem outras.</p>
      <Gravura de={livro} />
      <dl className="panorama-ficha">
        <div><dt>Autor</dt><dd>{dados.autor}</dd></div>
        <div><dt>Data</dt><dd>{dados.data}</dd></div>
      </dl>
      {mapa}
      <section><h3>Resumo</h3><p>{dados.resumo}</p></section>
      <section><h3>Contexto</h3><p>{dados.contexto}</p></section>
      <section className="explicacao">
        <h3>Entenda o livro</h3>
        {dados.explicacao.map((p) => <p key={p}>{p}</p>)}
      </section>
      <section>
        <h3>Para que foi escrito</h3>
        <ul className="propositos">{dados.propositos.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
      <section>
        <h3>Como o livro se divide</h3>
        <ul className="ligadas">
          {dados.partes.map((p) => (
            <li key={p.ref}>
              <button type="button" onClick={() => abrir(`${nome} ${p.ref}`)}><strong>{nome} {p.ref}</strong> {p.titulo}</button>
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
                <button type="button" onClick={() => abrir(`${nome} ${ref}`)}>
                  <strong>{nome} {ref}</strong> {versos && versos.join(" ")}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="em-foco"><h3>Jesus em {nome}</h3><p>{dados.cristo}</p></section>
      <section><h3>Para pregar</h3><p>{dados.pregar}</p></section>
    </>
  );
}

/** Estes mudam de cor a cada cartão; os outros usam a cor do Testamento. */
const COLORIDOS = new Set(["pragas", "ciclo", "fruto", "igrejas", "tribos", "estilos"]);

export function QuadroDoPanorama({ quadro: q, abrir }: { quadro: Quadro; abrir: Abrir }) {
  return (
    <details className="quadro" open>
      <summary>{q.titulo}</summary>
      <Gravura de={q.id} />
      {cenas[q.id]?.()}
      {figuras[q.id]?.()}
      <p className="discreto">{q.nota}</p>
      <ul className={`cartoes${q.itens.every((i) => i.quando) ? " em-linha" : ""}${COLORIDOS.has(q.id) ? " coloridos" : ""}`}>
        {q.itens.map((i) => {
          const conteudo = (
            <>
              <strong>{i.nome}</strong>
              {i.quando && <span className="quadro-quando">{i.quando}</span>}
              <span>{i.texto}</span>
              {i.ref && <span className="quadro-ref">{i.ref}</span>}
            </>
          );
          return (
            <li key={i.nome} className={i.nome === "Jesus em foco" ? "cartao-foco" : undefined}>
              {i.ref ? <button type="button" onClick={() => abrir(i.ref!)}>{conteudo}</button> : <div className="quadro-item">{conteudo}</div>}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

export function CreditoPanorama() {
  const pdf = usePanoramaDoPdf();
  if (pdf) return <p className="discreto miudo">Conteúdo de {pdf.credito}</p>;
  return (
    <p className="discreto miudo">
      Escrito para este app com ajuda de inteligência artificial. Autores e datas seguem a tradição cristã, com as dúvidas mais
      conhecidas. Confira antes de pregar.
    </p>
  );
}
