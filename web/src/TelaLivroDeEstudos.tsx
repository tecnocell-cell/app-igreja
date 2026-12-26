import { Fragment, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { Bloco } from "./aprofundar";
import { CreditoPanorama, QuadroDoPanorama } from "./BlocosPanorama";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { ComReferencias, DadosDoLivro } from "./EtapaGuiada";
import { CAPITULOS, useCapitulo, type BlocoDoLivro } from "./livroDeEstudos";
import { carregarPanorama, comecoDoTrecho, type Panorama } from "./panorama";
import { usePanoramaDoPdf } from "./panoramaDoPdf";
import { AVISO_DAS_REFERENCIAS, BlocosDoEstudo, BotaoImprimirTudo, FolhasDoEstudo } from "./TelaAprofundar";
import { PaginasDoEbook } from "./TelaGenealogia";

const ENDERECO = "/panorama/livro";
type Abrir = (referencia: string) => void;

function useDadosDoPanorama() {
  const [dados, setDados] = useState<Panorama | null>();
  useEffect(() => {
    let atual = true;
    carregarPanorama().then((d) => atual && setDados(d), () => atual && setDados(null));
    return () => void (atual = false);
  }, []);
  return dados;
}

/** O índice: todos os períodos na ordem dos fatos, com os que ainda não têm capítulo à mostra. */
export function TelaDoLivro() {
  const dados = useDadosDoPanorama();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Livro de estudos da Bíblia" voltar={{ para: "/panorama", nome: "Panorama" }} />
      <p>A Bíblia contada na ordem em que os fatos aconteceram. Cada capítulo junta as páginas do Panorama Bíblico, os mapas, os desenhos e os estudos do app.</p>
      {dados === undefined && <p className="discreto">Carregando…</p>}
      {dados === null && <p className="aviso" role="alert">O livro não abriu. Confira a conexão e tente de novo.</p>}
      {dados && (
        <ol className="livro-capitulos">
          {dados.ordens.fatos.map((parte, i) => {
            const pronto = CAPITULOS.find((c) => c.parte === parte.titulo);
            const conteudo = (
              <>
                <b>{i + 1}</b>
                <span>
                  <strong>{pronto?.titulo ?? parte.titulo}</strong>
                  {pronto && <span>{pronto.resumo}</span>}
                  <span className="discreto">{parte.quando}{!pronto && `${parte.quando ? " · " : ""}Em preparação`}</span>
                </span>
              </>
            );
            return <li key={parte.titulo}>{pronto ? <Link to={`${ENDERECO}/${pronto.id}`}>{conteudo}<Icone nome="avancar" /></Link> : <div>{conteudo}</div>}</li>;
          })}
        </ol>
      )}
    </main>
  );
}

function TextoDoEbook({ b, abrir }: { b: Extract<BlocoDoLivro, { tipo: "ebook-texto" }>; abrir: Abrir }) {
  const dados = usePanoramaDoPdf()?.livros[b.livro];
  if (!dados) return null;
  const lista = b.parte === "temas" || b.parte === "personagens" ? (b.itens ?? dados[b.parte].map((_, i) => i)).flatMap((i) => dados[b.parte as "temas"][i] ?? []) : [];
  return (
    <section className="livro-ebook">
      <h3>{b.titulo}</h3>
      {b.parte === "abertura" && (
        <>
          <DadosDoLivro livro={b.livro} dados={dados} abrir={abrir} />
          {dados.explicacao.map((p) => <p key={p}><ComReferencias texto={p} livro={b.livro} abrir={abrir} /></p>)}
        </>
      )}
      {b.parte === "jesus" && <p><ComReferencias texto={dados.jesus} livro={b.livro} abrir={abrir} /></p>}
      {lista.map((i) => <p key={i.titulo}><strong>{i.titulo}: </strong><ComReferencias texto={i.texto} livro={b.livro} abrir={abrir} /></p>)}
    </section>
  );
}

const DO_LIVRO: ReadonlySet<string> = new Set(["ebook", "ebook-texto", "leitura", "quadro", "dias", "atalhos"]);

function BlocosDoLivro({ blocos, livro, panorama, abrir }: { blocos: BlocoDoLivro[]; livro: string; panorama?: Panorama | null; abrir: Abrir }) {
  // Os blocos comuns vão juntos, para que os de leitura fiquem lado a lado.
  const botao = (r: string) => <button key={r} type="button" className="botao" onClick={() => abrir(r)}><Icone nome="biblia" /> {r}</button>;
  const grupos: BlocoDoLivro[][] = [];
  for (const b of blocos) {
    const ultimo = grupos.at(-1);
    if (ultimo && !DO_LIVRO.has(b.tipo) && !DO_LIVRO.has(ultimo[0]!.tipo)) ultimo.push(b);
    else grupos.push([b]);
  }
  return grupos.map((grupo, k) => {
    const b = grupo[0]!;
    switch (b.tipo) {
      case "leitura":
        return (
          <div key={k} className="livro-leitura">
            <strong>Leia primeiro na Bíblia:</strong>
            {b.refs.map(botao)}
            {b.resto && <details><summary>Os outros capítulos deste trecho ({b.resto.length})</summary><div>{b.resto.map(botao)}</div></details>}
          </div>
        );
      case "quadro": {
        const quadro = panorama?.quadros.find((q) => q.id === b.id);
        return quadro ? <QuadroDoPanorama key={k} quadro={quadro} abrir={abrir} /> : null;
      }
      case "dias":
        return (
          <section key={k}>
            <h3>{b.titulo}</h3>
            <ol className="livro-dias">
              {b.itens.map((i) => (
                <li key={i.dia}>
                  <img src={`/estudo/cenas/${i.de}.svg`} alt="" width="960" height="540" />
                  <div><h4>Dia {i.dia}</h4><p><ComReferencias texto={`${i.texto} (${i.ref})`} livro={livro} abrir={abrir} /></p></div>
                </li>
              ))}
            </ol>
          </section>
        );
      case "atalhos":
        return (
          <nav key={k} className="livro-atalhos" aria-label="Continue o estudo">
            {b.itens.map((i) => <Link key={i.para} to={i.para}><span><strong>{i.nome}</strong>{i.texto}</span><Icone nome="avancar" /></Link>)}
          </nav>
        );
      case "ebook":
        return <PaginasDoEbook key={k} b={b} livro={livro} abrir={abrir} />;
      case "ebook-texto":
        return <TextoDoEbook key={k} b={b} abrir={abrir} />;
      default:
        return <Fragment key={k}><BlocosDoEstudo blocos={grupo as Bloco[]} livro={livro} abrir={abrir} /></Fragment>;
    }
  });
}

export function TelaDoCapitulo() {
  const { capitulo: id } = useParams();
  const navegar = useNavigate();
  const panorama = useDadosDoPanorama();
  const dados = CAPITULOS.find((c) => c.id === id);
  const capitulo = useCapitulo(dados?.id);
  const abrir = (referencia: string) => void navegar(`/biblia?ref=${encodeURIComponent(comecoDoTrecho(referencia))}`, { state: { voltar: "ao livro" } });
  const voltar = { para: ENDERECO, nome: "Livro de estudos" };
  if (!dados) return <main className="pagina"><Topo titulo="Livro de estudos" voltar={voltar} /><p className="discreto">Este capítulo ainda não existe.</p></main>;
  return (
    <main className="pagina pagina-larga aprofundar">
      <Topo titulo={dados.titulo} voltar={voltar} acoes={capitulo && <BotaoImprimirTudo />} />
      {capitulo === undefined && <p className="discreto">Carregando…</p>}
      {capitulo === null && <p className="aviso" role="alert">O capítulo não abriu. Confira a conexão e tente de novo.</p>}
      {capitulo && (
        <>
          <FolhasDoEstudo
            nome={dados.titulo}
            endereco={`${ENDERECO}/${dados.id}`}
            paginas={capitulo.paginas}
            fontes={capitulo.fontes}
            aviso={AVISO_DAS_REFERENCIAS}
            conteudo={(i) => <BlocosDoLivro blocos={capitulo.paginas[i]!.blocos} livro={capitulo.paginas[i]!.livro} panorama={panorama} abrir={abrir} />}
          />
          <CreditoPanorama />
        </>
      )}
    </main>
  );
}

/** Sem `livro`, leva ao índice; com ele, aos capítulos daquele livro da Bíblia que já existem. */
export function ConviteDoLivro({ livro }: { livro?: string }) {
  if (!livro) return <Convite para={ENDERECO} titulo="Livro de estudos da Bíblia" texto="A Bíblia na ordem dos fatos, com tudo junto: e-book, mapas, desenhos e estudos." />;
  return CAPITULOS.filter((c) => c.livros.includes(livro)).map((c) => <Convite key={c.id} para={`${ENDERECO}/${c.id}`} titulo={`Livro de estudos: ${c.titulo}`} texto={c.resumo} />);
}
const Convite = ({ para, titulo, texto }: { para: string; titulo: string; texto: string }) => (
  <Link className="mapas-convite" to={para}>
    <img src="/estudo/cenas/GEN-luz.svg" alt="" />
    <span><strong>{titulo}</strong><span>{texto}</span></span>
    <Icone nome="avancar" />
  </Link>
);
