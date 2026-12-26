import { Fragment, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { Bloco } from "./aprofundar";
import { CreditoPanorama, QuadroDoPanorama } from "./BlocosPanorama";
import { nomeDoLivro } from "./biblia";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { ComReferencias } from "./ComReferencias";
import { CAPITULOS, useCapitulo, type BlocoDoLivro } from "./livroDeEstudos";
import { carregarPanorama, comecoDoTrecho, type Panorama } from "./panorama";
import { AVISO_DAS_REFERENCIAS, BlocosDoEstudo, BotaoImprimirTudo, FolhasDoEstudo } from "./TelaAprofundar";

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

/** O índice: os períodos na ordem dos fatos, cada um com os seus capítulos. */
export function TelaDoLivro() {
  const dados = useDadosDoPanorama();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Livro de estudos da Bíblia" voltar={{ para: "/panorama", nome: "Panorama" }} />
      <p>A Bíblia contada na ordem em que os fatos aconteceram. Cada capítulo junta os quadros, os mapas, os desenhos e os estudos do app.</p>
      {dados === undefined && <p className="discreto">Carregando…</p>}
      {dados === null && <p className="aviso" role="alert">O livro não abriu. Confira a conexão e tente de novo.</p>}
      {dados && (
        <ol className="livro-periodos">
          {dados.ordens.fatos.map((parte) => (
            <li key={parte.titulo}>
              <h2>{parte.titulo}{parte.quando && <span className="discreto">{parte.quando}</span>}</h2>
              <ul className="livro-capitulos">
                {CAPITULOS.map((c, i) => c.parte === parte.titulo && (
                  <li key={c.id}>
                    <Link to={`${ENDERECO}/${c.id}`}><b>{i + 1}</b><span><strong>{c.titulo}</strong>{c.resumo}</span><Icone nome="avancar" /></Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}

function VisaoDoLivro({ livro, dados, abrir }: { livro: string; dados: Panorama["livros"][string]; abrir: Abrir }) {
  const linhas = [["Autor", dados.autor], ["Data aproximada", dados.data], ["Resumo", dados.resumo], ["Contexto", dados.contexto], ["Jesus neste livro", dados.cristo]] as const;
  return (
    <section className="livro-visao">
      <h3>{nomeDoLivro(livro)} em poucas palavras</h3>
      <p><strong>{dados.tema}</strong></p>
      {linhas.map(([nome, texto]) => <p key={nome}><strong>{nome}: </strong><ComReferencias texto={texto} livro={livro} abrir={abrir} /></p>)}
    </section>
  );
}

/** As etapas 1 a 5 da ordem da Bíblia são as partes do Antigo Testamento. */
const CristoLivroALivro = ({ panorama, abrir }: { panorama: Panorama; abrir: Abrir }) => (
  <section className="livro-visao">
    <h3>Jesus em cada livro do Antigo Testamento</h3>
    {panorama.ordens.biblia.slice(1, 6).flatMap((p) => p.etapas).map((l) => (
      <p key={l}><strong>{nomeDoLivro(l)}: </strong><ComReferencias texto={panorama.livros[l]!.cristo} livro={l} abrir={abrir} /></p>
    ))}
  </section>
);

const DO_LIVRO: ReadonlySet<string> = new Set(["visao", "cristo", "leitura", "quadro", "dias", "atalhos"]);

function BlocosDoLivro({ blocos, livro, panorama, abrir }: { blocos: BlocoDoLivro[]; livro: string; panorama?: Panorama | null; abrir: Abrir }) {
  // Os blocos comuns vão juntos, para que os de leitura fiquem lado a lado.
  const botao = (r: string) => <button key={r} type="button" className="botao" onClick={() => abrir(r)}><Icone nome="biblia" /> {r}</button>;
  const grupos: BlocoDoLivro[][] = [];
  const livroDe = (b: BlocoDoLivro) => ("livro" in b && b.livro) || livro;
  for (const b of blocos) {
    const ultimo = grupos.at(-1);
    if (ultimo && !DO_LIVRO.has(b.tipo) && !DO_LIVRO.has(ultimo[0]!.tipo) && livroDe(b) === livroDe(ultimo[0]!)) ultimo.push(b);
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
      case "visao": {
        const dados = panorama?.livros[b.livro];
        return dados ? <VisaoDoLivro key={k} livro={b.livro} dados={dados} abrir={abrir} /> : null;
      }
      case "cristo":
        return panorama ? <CristoLivroALivro key={k} panorama={panorama} abrir={abrir} /> : null;
      default:
        return <Fragment key={k}><BlocosDoEstudo blocos={grupo as Bloco[]} livro={livroDe(b)} abrir={abrir} /></Fragment>;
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
  if (!livro) return <Convite para={ENDERECO} titulo="Livro de estudos da Bíblia" texto="A Bíblia na ordem dos fatos, com tudo junto: quadros, mapas, desenhos e estudos." />;
  return CAPITULOS.filter((c) => c.livros.includes(livro)).map((c) => <Convite key={c.id} para={`${ENDERECO}/${c.id}`} titulo={`Livro de estudos: ${c.titulo}`} texto={c.resumo} />);
}
const Convite = ({ para, titulo, texto }: { para: string; titulo: string; texto: string }) => (
  <Link className="mapas-convite" to={para}>
    <img src="/estudo/cenas/GEN-luz.svg" alt="" />
    <span><strong>{titulo}</strong><span>{texto}</span></span>
    <Icone nome="avancar" />
  </Link>
);
