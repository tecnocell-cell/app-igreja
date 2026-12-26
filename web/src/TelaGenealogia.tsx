import { Fragment } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import type { Bloco } from "./aprofundar";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { ComReferencias, ImagemDoEbook } from "./EtapaGuiada";
import { emGrupos, LIVROS_DA_ARVORE, RAMOS, useGenealogia, type BlocoDaArvore, type Genealogia, type PessoaDaArvore, type Ramo } from "./genealogia";
import { comecoDoTrecho } from "./panorama";
import { usePanoramaDoPdf } from "./panoramaDoPdf";
import { AVISO_DAS_REFERENCIAS, BlocosDoEstudo, BotaoImprimirTudo, ConteudoDoBloco, FolhasDoEstudo } from "./TelaAprofundar";

const ENDERECO = "/panorama/genealogia";
type Abrir = (referencia: string) => void;
/** O que está escrito vem primeiro; o que é explicação vem depois, com esse nome. */
const DOIS_NOMES_IGUAIS = [
  { titulo: "O que está escrito", itens: [
    "Mateus: Jeconias gerou Salatiel, Salatiel gerou Zorobabel, e Zorobabel gerou Abiúde (Mateus 1:12-13). Este ramo vem de Salomão (Mateus 1:6).",
    "Lucas: Neri, Salatiel, Zorobabel e Ressa (Lucas 3:27). Este ramo vem de Natã (Lucas 3:31).",
    "Os nomes são iguais, mas o pai de Salatiel e o filho de Zorobabel são outros.",
  ] },
  { titulo: "O que a Bíblia não diz", itens: [
    "Se são pessoas diferentes com o mesmo nome. Nesse caso, os dois ramos não se juntam depois de Davi.",
    "Ou se são as mesmas pessoas, ligadas às duas famílias. Nesse caso, os ramos se juntam em Salatiel e se separam depois de Zorobabel.",
    "Também não diz que a lista de Lucas é de Maria. O texto traz “filho de José, [filho] de Eli” (Lucas 3:23). Ler ali a família de Maria é uma explicação. Veja a página 8.",
  ] },
];

function Nomes({ arvore, ramo }: { arvore: Genealogia; ramo: Ramo }) {
  const pessoas = arvore.ramos[ramo];
  return (
    <ol className="arvore-nomes">
      {pessoas.map((p) => (
        <li key={p.id}>
          <Link to={`${ENDERECO}?p=${RAMOS[ramo].pagina}#${p.id}`} className={[p.chave && "na-luz", p.etiqueta && "so-em-uma"].filter(Boolean).join(" ") || undefined}>
            <span className="arvore-numero">{p.n}</span>
            <span>{p.nome}{p.com && <small> e {p.com}</small>}{p.filiacao && <small className="filiacao">{p.filiacao}</small>}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function ArvoreInteira({ arvore, abrir }: { arvore: Genealogia; abrir: Abrir }) {
  return (
    <section className="arvore" aria-label="A árvore inteira">
      <p className="arvore-legenda"><span className="na-luz">Nome em destaque</span> tem mais história. <span className="so-em-uma">Tracejado</span> falta em uma das listas: toque para ver.</p>
      <div className="arvore-tronco">
        {(["adao", "sem", "isaque"] as const).map((r) => <section key={r}><h3>{RAMOS[r].nome}</h3><Nomes arvore={arvore} ramo={r} /></section>)}
      </div>
      <p className="arvore-divisa">De Davi saem dois ramos</p>
      <div className="arvore-ramos">
        <section className="de-jose">
          <h3>Família de José <span>Mateus 1, pelo filho Salomão</span></h3>
          <h4>Os reis, até o exílio</h4>
          <Nomes arvore={arvore} ramo="jose-reis" />
          <h4>Do exílio a José</h4>
          <Nomes arvore={arvore} ramo="jose-exilio" />
        </section>
        <section className="de-maria">
          <h3>Família de Maria <span>Lucas 3, pelo filho Natã. Lucas não escreve o nome dela</span></h3>
          <h4>Até o exílio</h4>
          <Nomes arvore={arvore} ramo="maria-reis" />
          <h4>Do exílio a Maria</h4>
          <Nomes arvore={arvore} ramo="maria-exilio" />
        </section>
      </div>
      <section className="arvore-aviso">
        <h3>Salatiel e Zorobabel: os mesmos nomes nos dois ramos</h3>
        {DOIS_NOMES_IGUAIS.map((d) => (
          <div key={d.titulo}>
            <h4>{d.titulo}</h4>
            <ul>{d.itens.map((x) => <li key={x}><ComReferencias texto={x} abrir={abrir} /></li>)}</ul>
          </div>
        ))}
      </section>
      <Link className="arvore-jesus" to={`${ENDERECO}?p=6#jesus`}><strong>Jesus</strong><span>Filho de Deus, Filho de Davi, Filho de Abraão</span></Link>
    </section>
  );
}

function Pessoa({ p, abrir, procurada }: { p: PessoaDaArvore; abrir: Abrir; procurada: boolean }) {
  return (
    <li id={p.id} className={p.chave ? "pessoa-arvore na-luz" : "pessoa-arvore"} aria-current={procurada || undefined}>
      <span className="arvore-numero">{p.n}</span>
      <div>
        <h4>{p.nome}{p.com && <> e {p.com}</>}</h4>
        <p className="pessoa-arvore-linha">
          <ComReferencias texto={p.ref} abrir={abrir} />
          {p.tambem && <span>Também: {p.tambem}</span>}
          {p.rei && <span>{["Davi", "Salomão"].includes(p.nome) ? "Rei de Israel" : "Rei de Judá"}</span>}
          {p.etiqueta && <span className="so-em-uma">{p.etiqueta}</span>}
        </p>
        <p><ComReferencias texto={p.texto!} abrir={abrir} /></p>
        {p.dados && <dl>{p.dados.map((d) => <div key={d.nome}><dt>{d.nome}:</dt> <dd><ComReferencias texto={d.valor} abrir={abrir} /></dd></div>)}</dl>}
      </div>
    </li>
  );
}

function Pessoas({ arvore, ramo, abrir }: { arvore: Genealogia; ramo: Ramo; abrir: Abrir }) {
  const { hash } = useLocation();
  const procurada = (p: PessoaDaArvore) => hash === `#${p.id}`;
  return (
    <section className={ramo.startsWith("maria") ? "pessoas-ramo de-maria" : "pessoas-ramo"}>
      <h3>{RAMOS[ramo].nome}</h3>
      {emGrupos(arvore.ramos[ramo]).map((g) => {
        const [primeira, ultima] = [g.pessoas[0]!, g.pessoas.at(-1)!];
        if (!g.soNomes) return <ol key={primeira.id} className="pessoas-arvore">{g.pessoas.map((p) => <Pessoa key={p.id} p={p} abrir={abrir} procurada={procurada(p)} />)}</ol>;
        return (
          <Fragment key={primeira.id}>
            <p>De {primeira.nome} a {ultima.nome}, a Bíblia dá só os nomes. Nomes repetidos são de pessoas diferentes.</p>
            <ol className="pessoas-nomes">
              {g.pessoas.map((p) => <li key={p.id} id={p.id} aria-current={procurada(p) || undefined}><span className="arvore-numero">{p.n}</span><strong>{p.nome}</strong><span><ComReferencias texto={p.ref} abrir={abrir} /></span></li>)}
            </ol>
          </Fragment>
        );
      })}
    </section>
  );
}

/** Páginas do material da igreja; sem ele no servidor, o bloco some. */
export function PaginasDoEbook({ b, livro, abrir }: { b: Extract<BlocoDaArvore, { tipo: "ebook" }>; livro?: string; abrir: Abrir }) {
  const pdf = usePanoramaDoPdf();
  const todas = pdf ? Object.values(pdf.paginas).flat() : [];
  const paginas = b.paginas.flatMap((nome) => todas.find((p) => p.imagem === nome) ?? []);
  if (!paginas.length) return null;
  return (
    <section>
      <h3>{b.titulo}</h3>
      <p><ComReferencias texto={b.texto} livro={livro} abrir={abrir} /></p>
      <div className="arvore-ebook">{paginas.map((p) => <ImagemDoEbook key={p.imagem} imagem={p} rotulo={`Página ${p.pagina} do Panorama Bíblico`} />)}</div>
    </section>
  );
}

const DA_ARVORE: ReadonlySet<string> = new Set(["arvore", "pessoas", "jesus", "ebook", "cena"]);

function BlocosDaArvore({ blocos, arvore, abrir }: { blocos: BlocoDaArvore[]; arvore: Genealogia; abrir: Abrir }) {
  // Os blocos comuns vão juntos, para que os de leitura fiquem lado a lado.
  const grupos: BlocoDaArvore[][] = [];
  for (const b of blocos) {
    const ultimo = grupos.at(-1);
    if (ultimo && !DA_ARVORE.has(b.tipo) && !DA_ARVORE.has(ultimo[0]!.tipo)) ultimo.push(b);
    else grupos.push([b]);
  }
  const cena = ({ de, ref, legenda }: { de: string; ref: string; legenda: string }) => {
    const [livro, numeros] = ref.split(" ");
    return <ConteudoDoBloco b={{ tipo: "cena", de, legenda, ref: numeros! }} livro={livro!} abrir={abrir} />;
  };
  return grupos.map((grupo, k) => {
    const b = grupo[0]!;
    switch (b.tipo) {
      case "arvore":
        return <ArvoreInteira key={k} arvore={arvore} abrir={abrir} />;
      case "pessoas":
        if (!b.ao_lado) return <Pessoas key={k} arvore={arvore} ramo={b.ramo} abrir={abrir} />;
        return <div key={k} className="aprofundar-dupla pessoas-dupla"><Pessoas arvore={arvore} ramo={b.ramo} abrir={abrir} /><Pessoas arvore={arvore} ramo={b.ao_lado} abrir={abrir} /></div>;
      case "jesus":
        return (
          <section key={k} id="jesus" className="jesus-arvore">
            <h3>{b.nome}</h3>
            {cena(b.cena)}
            {b.paragrafos.map((p) => <p key={p}><ComReferencias texto={p} abrir={abrir} /></p>)}
            <ul>{b.titulos.map((t) => <li key={t.nome}><h4>{t.nome}</h4><p><ComReferencias texto={t.texto} abrir={abrir} /></p></li>)}</ul>
          </section>
        );
      case "ebook":
        return <PaginasDoEbook key={k} b={b} abrir={abrir} />;
      case "cena":
        return <Fragment key={k}>{cena(b)}</Fragment>;
      default:
        return <Fragment key={k}><BlocosDoEstudo blocos={grupo as Bloco[]} livro="" abrir={abrir} /></Fragment>;
    }
  });
}

export function TelaGenealogia() {
  const navegar = useNavigate();
  const arvore = useGenealogia();
  const abrir = (referencia: string) => void navegar(`/biblia?ref=${encodeURIComponent(comecoDoTrecho(referencia))}`, { state: { voltar: "à árvore" } });
  return (
    <main className="pagina pagina-larga aprofundar">
      <Topo titulo="Árvore genealógica de Jesus" voltar={{ para: "/panorama/mapas", nome: "Mapas da Bíblia" }} acoes={arvore && <BotaoImprimirTudo />} />
      {arvore === undefined && <p className="discreto">Carregando…</p>}
      {arvore === null && <p className="aviso" role="alert">A árvore não abriu. Confira a conexão e tente de novo.</p>}
      {arvore && (
        <FolhasDoEstudo
          nome="A família de Jesus"
          endereco={ENDERECO}
          paginas={arvore.paginas}
          fontes={arvore.fontes}
          aviso={AVISO_DAS_REFERENCIAS}
          conteudo={(i) => <BlocosDaArvore blocos={arvore.paginas[i]!.blocos} arvore={arvore} abrir={abrir} />}
        />
      )}
    </main>
  );
}

/** Sem `livro`, aparece sempre; com ele, só nos livros que trazem as listas. */
export function ConviteDaArvore({ livro }: { livro?: string }) {
  if (livro && !LIVROS_DA_ARVORE.includes(livro)) return null;
  return (
    <Link className="mapas-convite" to={ENDERECO}>
      <img src="/estudo/cenas/GENEALOGIA-tronco.svg" alt="" />
      <span><strong>Árvore genealógica de Jesus</strong><span>De Adão até Jesus, nome por nome, pela família de José e pela de Maria.</span></span>
      <Icone nome="avancar" />
    </Link>
  );
}
