import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { nomeDoLivro } from "./biblia";
import { Icone } from "./componentes";
import { podePreparar, useConta } from "./Conta";
import { Pareamento, useTelao, type ControleTelao } from "./ControleTelao";
import { ConteudoDoMapa } from "./MapaDoLivro";
import { useMapas } from "./mapas";
import { enderecoDaImagem, type ImagemDoPdf, type LivroDoPdf, type PanoramaDoPdf, type TextoComTitulo } from "./panoramaDoPdf";
import { separarTrechos } from "./referenciasDoPanorama";

/** Recebe a referência por extenso, como "Gênesis 12-25". */
type Abrir = (referencia: string) => void;

/** O texto do e-book com as referências virando botões que abrem a Bíblia. */
export function ComReferencias({ texto, livro, abrir }: { texto: string; livro?: string; abrir: Abrir }) {
  return (
    <>
      {separarTrechos(texto, livro).map((t, k) =>
        t.referencia ? (
          <button key={k} type="button" className="referencia-texto" onClick={() => abrir(t.referencia!)} title={`Abrir ${t.referencia}`}>
            {t.texto}
          </button>
        ) : (
          t.texto
        ),
      )}
    </>
  );
}

// O telão, quando quem estuda pode projetar: as páginas ganham o botão "No telão".
const TelaoDoEstudo = createContext<ControleTelao | undefined>(undefined);

function ComTelao({ children }: { children: ReactNode }) {
  const telao = useTelao(null, []);
  return <TelaoDoEstudo.Provider value={telao}>{children}</TelaoDoEstudo.Provider>;
}

/** Só quem prepara a aula abre o telão; para os outros, nem se pergunta ao servidor. */
export function TelaoSepuder({ children }: { children: ReactNode }) {
  return podePreparar(useConta()) ? <ComTelao>{children}</ComTelao> : <>{children}</>;
}

function PainelDoTelao() {
  const telao = useContext(TelaoDoEstudo);
  if (!telao) return null;
  if (!telao.ativo) {
    return (
      <div className="telao-hino">
        <p className="discreto">Dando aula? Mostre estas páginas no telão da igreja. Se a pregação já está no telão, ele continua conectado.</p>
        {telao.erro && <p className="aviso" role="alert">{telao.erro}</p>}
        <div><button type="button" className="botao" disabled={telao.ocupado} onClick={() => void telao.iniciar()}><Icone nome="telao" /> Usar o telão</button></div>
      </div>
    );
  }
  return (
    <div className="telao-hino">
      <details open={telao.telas === 0}>
        <summary>Conectar o telão</summary>
        <Pareamento telao={telao} />
      </details>
      {telao.erro && <p className="aviso" role="alert">{telao.erro}</p>}
      <p className="discreto">Toque em “No telão” embaixo da página que quer mostrar.</p>
      <div className="licao-leituras">
        <button type="button" className="botao" aria-pressed={telao.apagado} onClick={() => telao.apagar(!telao.apagado)}>Tela preta</button>
        <button type="button" className="botao" disabled={telao.ocupado} onClick={telao.encerrar}>Encerrar projeção</button>
      </div>
    </div>
  );
}

/** Uma página do e-book. Tocar amplia, para ler as letras pequenas; a imagem fica rolando para o lado. */
export function ImagemDoEbook({ imagem, rotulo }: { imagem: ImagemDoPdf; rotulo: string }) {
  const [grande, setGrande] = useState(false);
  const telao = useContext(TelaoDoEstudo);
  const naTela = !!telao && !telao.apagado && telao.conteudo?.tipo === "imagem" && telao.conteudo.imagem === imagem.imagem;
  return (
    <figure className={grande ? "pagina-ebook ampliada" : "pagina-ebook"}>
      <button type="button" onClick={() => setGrande(!grande)} aria-pressed={grande} aria-label={`${rotulo}. ${grande ? "Diminuir" : "Ampliar"}`}>
        <img src={enderecoDaImagem(imagem.imagem)} alt="" width={imagem.largura} height={imagem.altura} loading="lazy" />
      </button>
      {telao?.ativo && (
        <figcaption>
          <button type="button" className={naTela ? "botao principal" : "botao"} aria-pressed={naTela} onClick={() => telao.mostrarImagem(imagem.imagem, rotulo)}>
            <Icone nome="telao" /> {naTela ? "No telão agora" : "No telão"}
          </button>
        </figcaption>
      )}
    </figure>
  );
}

function Paginas({ paginas }: { paginas: (ImagemDoPdf & { pagina: number })[] }) {
  return <>{paginas.map((p) => <ImagemDoEbook key={p.imagem} imagem={p} rotulo={`Página ${p.pagina} do Panorama Bíblico`} />)}</>;
}

function Lista({ itens, livro, abrir }: { itens: TextoComTitulo[]; livro: string; abrir: Abrir }) {
  return (
    <>
      {itens.map((i, k) => (
        <p key={k}>
          {i.titulo && <strong><ComReferencias texto={i.titulo} livro={livro} abrir={abrir} />: </strong>}
          <ComReferencias texto={i.texto} livro={livro} abrir={abrir} />
        </p>
      ))}
    </>
  );
}

/** Autor, resumo e época: o começo de todo livro, aqui e no painel da Bíblia. */
export function DadosDoLivro({ livro, dados, abrir }: { livro: string; dados: LivroDoPdf; abrir: Abrir }) {
  return (
    <>
      {dados.cabecalho && <ImagemDoEbook imagem={dados.cabecalho} rotulo={`${nomeDoLivro(livro)}: números do livro e linha do tempo`} />}
      <div className="ficha-ebook">
        <p><strong>Autor:</strong> <ComReferencias texto={dados.autor} livro={livro} abrir={abrir} /></p>
        <p><strong>Resumo:</strong> <ComReferencias texto={dados.resumo} livro={livro} abrir={abrir} /></p>
        <p><strong>Período histórico:</strong> <ComReferencias texto={dados.periodo} livro={livro} abrir={abrir} /></p>
      </div>
    </>
  );
}

export function HistoriaDoLivro({ livro, dados, abrir }: { livro: string; dados: LivroDoPdf; abrir: Abrir }) {
  return (
    <>
      <div className="explicacao">{dados.explicacao.map((p, k) => <p key={k}><ComReferencias texto={p} livro={livro} abrir={abrir} /></p>)}</div>
      {dados.jesus && (
        <div className="em-foco">
          <h3>{dados.jesus_titulo ?? `Jesus em ${nomeDoLivro(livro)}`}</h3>
          <p><ComReferencias texto={dados.jesus} livro={livro} abrir={abrir} /></p>
        </div>
      )}
    </>
  );
}

export function TemasDoLivro({ livro, dados, abrir }: { livro: string; dados: LivroDoPdf; abrir: Abrir }) {
  return (
    <>
      {dados.temas.length > 0 && <div className="lista-ebook"><h3>Temas centrais</h3><Lista itens={dados.temas} livro={livro} abrir={abrir} /></div>}
      {dados.personagens.length > 0 && <div className="lista-ebook"><h3>Principais personagens</h3><Lista itens={dados.personagens} livro={livro} abrir={abrir} /></div>}
    </>
  );
}

interface Passo {
  chave: string;
  titulo: string;
  dica: string;
  conteudo: ReactNode;
}

/**
 * Uma etapa do panorama com o e-book, em passos numerados, para quem estuda saber sempre o que fazer agora:
 * conhecer o livro, entender a história, ver as ilustrações, ler na Bíblia e revisar.
 */
export function EtapaGuiada({ id, livro, pdf, abrir, extra, aprofundar }: {
  id: string;
  livro?: string;
  pdf: PanoramaDoPdf;
  abrir: Abrir;
  /** O que só esta etapa tem, como a lista de "Cristo no Antigo Testamento". */
  extra?: { titulo: string; dica: string; conteudo: ReactNode };
  /** Os quadros escritos para o app, quando o e-book não tem ilustração aqui. */
  aprofundar?: ReactNode;
}) {
  const mapas = useMapas();
  const dados = livro ? pdf.livros[livro] : undefined;
  const primeira = dados?.paginas[0];
  const todas = pdf.paginas[id] ?? [];
  const antes = primeira === undefined ? [] : todas.filter((p) => p.pagina < primeira);
  const depois = primeira === undefined ? todas : todas.filter((p) => p.pagina > primeira);
  const nome = livro ? nomeDoLivro(livro) : "";

  const passos: Passo[] = [];
  if (antes.length) passos.push({ chave: "introducao", titulo: "Introdução", dica: "Antes do livro, o e-book apresenta esta parte da Bíblia.", conteudo: <Paginas paginas={antes} /> });
  if (dados && livro) {
    passos.push({ chave: "conheca", titulo: `Conheça ${nome}`, dica: "Quem escreveu, quando e do que o livro trata. Toque na imagem para ampliar a linha do tempo.", conteudo: <DadosDoLivro livro={livro} dados={dados} abrir={abrir} /> });
    passos.push({ chave: "entenda", titulo: "Entenda a história", dica: "Leia com calma: é o livro explicado do começo ao fim.", conteudo: <HistoriaDoLivro livro={livro} dados={dados} abrir={abrir} /> });
  }
  if (depois.length) {
    passos.push({
      chave: "ilustracoes",
      titulo: dados ? "Veja as ilustrações" : "Leia as páginas",
      dica: "Toque numa página para ampliar e ler os detalhes.",
      conteudo: <><PainelDoTelao /><Paginas paginas={depois} /></>,
    });
  }
  if (extra) passos.push({ chave: "extra", ...extra });
  if (dados && livro && (dados.temas.length || dados.personagens.length)) {
    passos.push({ chave: "biblia", titulo: "Leia na Bíblia", dica: "Cada tema mostra onde está no livro. Toque na referência sublinhada para abrir o trecho e ler.", conteudo: <TemasDoLivro livro={livro} dados={dados} abrir={abrir} /> });
  }
  if (livro && mapas?.livros[livro]) {
    passos.push({ chave: "revise", titulo: "Revise com o mapa", dica: "O mapa resume o livro numa página e traz perguntas para pensar ou conversar em grupo.", conteudo: <ConteudoDoMapa mapas={mapas} livro={livro} nome={nome} abrir={abrir} /> });
  }
  if (aprofundar) passos.push({ chave: "aprofundar", titulo: "Para aprofundar", dica: "Estes quadros foram escritos para o app; não estão no e-book.", conteudo: aprofundar });

  const chaves = passos.map((p) => p.chave).join(" ");
  const [atual, setAtual] = useState(passos[0]?.chave);
  // No computador, a lista de passos fica parada ao lado e marca o passo que está na tela.
  useEffect(() => {
    const secoes = chaves.split(" ").map((c) => document.getElementById(`passo-${c}`)).filter((s): s is HTMLElement => !!s);
    const observador = new IntersectionObserver(
      () => {
        const acima = secoes.filter((s) => s.getBoundingClientRect().top < window.innerHeight * 0.35);
        setAtual((acima.at(-1) ?? secoes[0])?.id.replace("passo-", ""));
      },
      { rootMargin: "0px 0px -60% 0px", threshold: [0, 1] },
    );
    secoes.forEach((s) => observador.observe(s));
    return () => observador.disconnect();
  }, [chaves]);

  const irPara = (chave: string) => document.getElementById(`passo-${chave}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <div className="etapa-guiada">
      <nav className="guia-etapa" aria-label="Passos desta etapa">
        <p>Nesta etapa, siga os passos em ordem:</p>
        <ol>
          {passos.map((p) => (
            <li key={p.chave}>
              <button type="button" aria-current={atual === p.chave ? "step" : undefined} onClick={() => irPara(p.chave)}>{p.titulo}</button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="etapa-passos">
        {passos.map((p, i) => (
          <section key={p.chave} id={`passo-${p.chave}`} className="passo">
            <h2><span className="passo-numero" aria-hidden="true">{i + 1}</span> <span className="so-leitor">Passo {i + 1}: </span>{p.titulo}</h2>
            <p className="passo-dica">{p.dica}</p>
            {p.conteudo}
          </section>
        ))}
      </div>
    </div>
  );
}
