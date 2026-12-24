import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { DEUTEROCANONICOS, NOME_DA_MARCA, SO_PARA_ESTUDO, emDuplas, temEstudo, useEstudo, type Bloco, type PassoDoEstudo } from "./aprofundar";
import { carregarLivro, nomeDoLivro } from "./biblia";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { ComReferencias } from "./EtapaGuiada";
import { Gravura } from "./gravuras";
import { MapaAntigo } from "./MapaDoEstudo";
import { comecoDoTrecho, localDoTrecho } from "./panorama";

type Abrir = (referencia: string) => void;

const nomeDoEstudo = (id: string) => DEUTEROCANONICOS[id]?.nome ?? nomeDoLivro(id);

/** Referência do livro estudado. A de um deuterocanônico não abre: a Bíblia do app não tem o texto. */
function RefDoLivro({ livro, numeros, abrir }: { livro: string; numeros: string; abrir: Abrir }) {
  const nome = nomeDoEstudo(livro);
  const escrita = `${nome} ${numeros.replace(/-/g, "–")}`;
  if (DEUTEROCANONICOS[livro]) return <span className="aprofundar-ref-fechada">{escrita}</span>;
  return <button type="button" className="referencia-texto" onClick={() => abrir(`${nome} ${numeros}`)}>{escrita}</button>;
}

/** O versículo sai da Bíblia do app: aqui só se guarda a referência. */
function Verso({ referencia, abrir }: { referencia: string; abrir: Abrir }) {
  const [texto, setTexto] = useState("");
  useEffect(() => {
    let atual = true;
    const local = localDoTrecho(referencia);
    if (local?.de) {
      const { livro, capitulo, de, ate = de } = local;
      carregarLivro(livro).then((c) => atual && setTexto(c[capitulo - 1]!.slice(de - 1, ate).join(" ")), () => {});
    }
    return () => void (atual = false);
  }, [referencia]);
  return (
    <blockquote className="mapa-verso">
      {texto && <p>{texto}</p>}
      <button type="button" onClick={() => abrir(referencia)}>{referencia}, Bíblia Livre</button>
    </blockquote>
  );
}

function Passos({ itens, livro, abrir }: { itens: PassoDoEstudo[]; livro: string; abrir: Abrir }) {
  return (
    <ol className="aprofundar-passos">
      {itens.map((p) => (
        <li key={p.titulo}>
          <div>
            <h4>{p.titulo}</h4>
            {p.ref && <RefDoLivro livro={livro} numeros={p.ref} abrir={abrir} />}
          </div>
          <p><ComReferencias texto={p.texto} livro={DEUTEROCANONICOS[livro] ? undefined : livro} abrir={abrir} /></p>
        </li>
      ))}
    </ol>
  );
}

function Barras({ b }: { b: Extract<Bloco, { tipo: "barras" }> }) {
  const fim = Math.max(...b.itens.map((i) => i.ate));
  const [esquerda, util, linha] = [96, 470, 30];
  const x = (ano: number) => esquerda + (ano / fim) * util;
  const altura = b.itens.length * linha + 34;
  return (
    <figure className="aprofundar-barras">
      <svg viewBox={`0 0 640 ${altura}`} role="img" aria-label={`${b.titulo}. ${b.itens.map((i) => `${i.nome}, ${i.ate - i.de} anos`).join("; ")}`}>
        {b.itens.map((i, k) => (
          <g key={i.nome}>
            <text x={esquerda - 8} y={k * linha + 20} textAnchor="end">{i.nome}</text>
            <rect x={x(i.de)} y={k * linha + 5} width={x(i.ate) - x(i.de)} height="20" rx="4" />
            <text x={x(i.ate) + 6} y={k * linha + 20}>{i.ate - i.de}</text>
          </g>
        ))}
        {b.marca && (
          <g>
            <path className="aprofundar-marca" d={`M${x(b.marca.em)} 0V${altura - 22}`} />
            <text x={x(b.marca.em)} y={altura - 6} textAnchor="middle">{b.marca.nome} ({b.marca.em})</text>
          </g>
        )}
      </svg>
      <figcaption className="discreto miudo">O número ao lado de cada barra é quantos anos a pessoa viveu. Da esquerda para a direita: {b.unidade}.</figcaption>
    </figure>
  );
}

function ConteudoDoBloco({ b, livro, abrir }: { b: Bloco; livro: string; abrir: Abrir }) {
  const refs = (texto: string) => <ComReferencias texto={texto} livro={DEUTEROCANONICOS[livro] ? undefined : livro} abrir={abrir} />;
  switch (b.tipo) {
    case "texto":
      return <section><h3>{b.titulo}</h3>{b.paragrafos.map((p) => <p key={p}>{refs(p)}</p>)}</section>;
    case "verso":
      return <Verso referencia={b.ref} abrir={abrir} />;
    case "gravura":
      return <Gravura de={b.de} />;
    case "cena":
      return (
        <figure className="aprofundar-cena">
          <img src={`/estudo/cenas/${b.de}.svg`} alt="" width="960" height="540" />
          <figcaption>{b.legenda} <RefDoLivro livro={livro} numeros={b.ref} abrir={abrir} /></figcaption>
        </figure>
      );
    case "passos":
      return <section><h3>{b.titulo}</h3><Passos itens={b.itens} livro={livro} abrir={abrir} /></section>;
    case "tabela":
      return (
        <section>
          <h3>{refs(b.titulo)}</h3>
          <div className="aprofundar-tabela" tabIndex={0} role="region" aria-label={b.titulo}>
            <table>
              <thead><tr>{b.colunas.map((c, i) => (c ? <th key={i} scope="col">{c}</th> : <td key={i} />))}</tr></thead>
              <tbody>{b.linhas.map((l) => <tr key={l[0]}>{l.map((c, i) => (i ? <td key={i}>{refs(c)}</td> : <th key={i} scope="row">{refs(c)}</th>))}</tr>)}</tbody>
            </table>
          </div>
        </section>
      );
    case "linha":
      return (
        <section>
          <h3>{b.titulo}</h3>
          <ol className="aprofundar-linha">
            {b.itens.map((i) => (
              <li key={i.nome}><strong>{i.quando}</strong><span>{i.nome} {i.ref && (DEUTEROCANONICOS[livro] ? <RefDoLivro livro={livro} numeros={i.ref} abrir={abrir} /> : refs(`(${i.ref})`))}</span></li>
            ))}
          </ol>
          {b.nota && <p className="discreto miudo">{refs(b.nota)}</p>}
        </section>
      );
    case "barras":
      return <section><h3>{b.titulo}</h3><Barras b={b} />{b.nota && <p className="discreto miudo">{refs(b.nota)}</p>}</section>;
    case "mapa":
      return <MapaAntigo mapa={b} />;
    case "nota":
      return (
        <aside className={`aprofundar-nota ${b.marca}`}>
          <p className="aprofundar-marcador">{DEUTEROCANONICOS[livro] && b.marca === "historia" ? "Fora do livro" : NOME_DA_MARCA[b.marca]}</p>
          <h3>{b.titulo}</h3>
          <p>{refs(b.texto)}</p>
          {b.fontes && <p className="discreto miudo">{b.fontes.length > 1 ? "Fontes" : "Fonte"} {b.fontes.join(" e ")}, no fim da última página.</p>}
        </aside>
      );
    case "perguntas":
      return (
        <section>
          <h3>Confira o que aprendeu</h3>
          <div className="aprofundar-perguntas">
            {b.itens.map((i) => <details key={i.pergunta}><summary>{i.pergunta}</summary><p>{refs(i.resposta)}</p></details>)}
          </div>
        </section>
      );
  }
}

/** O estudo aprofundado de um livro, uma página por vez. Ao imprimir, saem todas. */
export function TelaAprofundar({ id }: { id: string }) {
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const existe = temEstudo(id);
  const aParte = DEUTEROCANONICOS[id];
  const estudo = useEstudo(id);
  const total = estudo?.paginas.length ?? 0;
  const atual = Math.min(Math.max(1, Math.trunc(Number(parametros.get("p"))) || 1), total || 1);
  useEffect(() => void window.scrollTo(0, 0), [atual]);
  // No celular, os botões das páginas ficam numa fila que rola: a página aberta tem de aparecer.
  const fila = useRef<HTMLElement>(null);
  useEffect(() => {
    const aberta = fila.current?.querySelector<HTMLElement>("[aria-current]");
    if (fila.current && aberta) fila.current.scrollLeft += aberta.getBoundingClientRect().left - fila.current.getBoundingClientRect().left - 40;
  }, [atual, total]);

  if (!existe) return <main className="pagina"><Topo titulo="Estudo aprofundado" voltar={{ para: "/panorama", nome: "Panorama" }} /><p className="discreto">Este livro ainda não tem o estudo aprofundado.</p></main>;

  const nome = nomeDoEstudo(id);
  const endereco = (p: number) => `/panorama/aprofundar/${id}?p=${p}`;
  const abrir = (referencia: string) => void navegar(`/biblia?ref=${encodeURIComponent(comecoDoTrecho(referencia))}`, { state: { voltar: "ao estudo" } });
  // As respostas ficam fechadas na tela, e no papel ninguém consegue abrir.
  const imprimir = () => {
    const fechadas = [...document.querySelectorAll<HTMLDetailsElement>(".aprofundar details:not([open])")];
    fechadas.forEach((d) => (d.open = true));
    window.addEventListener("afterprint", () => fechadas.forEach((d) => (d.open = false)), { once: true });
    window.print();
  };

  return (
    <main className="pagina pagina-larga aprofundar">
      <Topo
        titulo={`${nome}, estudo aprofundado`}
        voltar={{ para: `/panorama/mapas/${id}`, nome: `Mapa de ${nome}` }}
        acoes={estudo && <button type="button" className="botao" onClick={imprimir}><Icone nome="exportar" /> Imprimir tudo</button>}
      />
      {estudo === undefined && <p className="discreto">Carregando…</p>}
      {estudo === null && <p className="aviso" role="alert">O estudo não abriu. Confira a conexão e tente de novo.</p>}
      {estudo && (
        <>
          <nav ref={fila} className="aprofundar-paginas" aria-label="Páginas do estudo">
            {estudo.paginas.map((p, i) => (
              <Link key={p.titulo} to={endereco(i + 1)} aria-current={i + 1 === atual ? "page" : undefined}><strong>{i + 1}</strong><span>{p.titulo}</span></Link>
            ))}
          </nav>
          {estudo.paginas.map((p, i) => (
            <article key={p.titulo} className={i + 1 === atual ? "aprofundar-folha" : "aprofundar-folha fora-da-tela"}>
              <header>
                <p>{aParte ? `Livro ${aParte.doNome}` : nome} · Página {i + 1} de {total}</p>
                {aParte && <p className="aprofundar-a-parte"><strong>{SO_PARA_ESTUDO}.</strong> O livro {aParte.doNome} é deuterocanônico e não faz parte dos 66 livros da Bíblia deste app.</p>}
                <h2>{p.titulo}</h2>
                <p><strong>Nesta página:</strong> {p.objetivo}</p>
              </header>
              {i === 0 && aParte && (
                <p className="aprofundar-aviso">
                  Estas páginas apresentam o livro {aParte.doNome} com palavras do app, para conhecer o livro e a sua época. Elas não servem como base de doutrina. O livro está nas Bíblias católicas e ortodoxas, e as igrejas evangélicas não o recebem como Escritura. As referências indicam só o capítulo, porque os versículos mudam de número entre as edições, e não abrem no app. As dos 66 livros abrem. O que vem de fora do livro tem uma etiqueta: <strong>Tradição</strong>, <strong>Em debate</strong> ou <strong>Fora do livro</strong>. As ilustrações são desenhos do app: rostos, roupas e cenários são imaginados.
                </p>
              )}
              {i === 0 && !aParte && (
                <p className="aprofundar-aviso">
                  Os números entre parênteses abrem o texto na Bíblia. O que não está escrito nela vem separado, com uma etiqueta: <strong>Tradição</strong>, <strong>Em debate</strong> ou <strong>Fora da Bíblia</strong>. As ilustrações são desenhos do app: rostos, roupas e cenários são imaginados.
                </p>
              )}
              {emDuplas(p.blocos).map((grupo, k) => {
                const conteudo = grupo.map((b, n) => <ConteudoDoBloco key={n} b={b} livro={id} abrir={abrir} />);
                return grupo.length > 1 ? <div key={k} className="aprofundar-dupla">{conteudo}</div> : <Fragment key={k}>{conteudo}</Fragment>;
              })}
              {i + 1 === total && (
                <section className="aprofundar-fontes">
                  <h3>Fontes</h3>
                  <ol>{estudo.fontes.map((f) => <li key={f.url}><a href={f.url} target="_blank" rel="noreferrer">{f.nome}</a></li>)}</ol>
                  <p className="discreto miudo">Texto escrito para este app com ajuda de inteligência artificial. Peça a um pastor ou professor da igreja que revise antes de usar em aula.</p>
                </section>
              )}
            </article>
          ))}
          <nav className="etapa-vizinhas" aria-label="Página anterior e seguinte">
            {atual > 1 && <Link className="botao" to={endereco(atual - 1)}><Icone nome="voltar" /> {estudo.paginas[atual - 2]!.titulo}</Link>}
            {atual < total && <Link className="botao principal seguinte" to={endereco(atual + 1)}>{estudo.paginas[atual]!.titulo} <Icone nome="avancar" /></Link>}
          </nav>
        </>
      )}
    </main>
  );
}
