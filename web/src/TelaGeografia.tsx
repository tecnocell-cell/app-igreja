import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { textoDoErro } from "./api";
import { carregarArquivo } from "./biblia";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import {
  aulasLiberadas, buscarNosLivros, capaDoLivro, capaDoVideo, duracao, LISTA_DE_LIVROS, LISTA_DE_VIDEOS, miniatura, paginaDoLivro, paginaValida, pdfDoLivro, semAcento,
  type EpisodioDeGeografia, type LivroDeGeografia,
} from "./geografia";
import { local } from "./local";

const VOLTAR = { para: "/geografia", nome: "Geografia Bíblica 3D" };
const plural = (n: number) => `${n} ${n === 1 ? "página" : "páginas"}`;

function useArquivo<T>(caminho: string) {
  const [dados, setDados] = useState<T>();
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vale = true;
    carregarArquivo<T>(caminho).then(
      (d) => vale && (setDados(d), setErro("")),
      (e) => vale && setErro(textoDoErro(e)),
    );
    return () => void (vale = false);
  }, [caminho, tentativa]);
  return { dados, erro, tentar: () => setTentativa((t) => t + 1) };
}
function useLivros() {
  const { dados, ...resto } = useArquivo<{ livros: LivroDeGeografia[] }>(LISTA_DE_LIVROS);
  return { livros: dados?.livros, ...resto };
}

const Partes = ({ em }: { em: "livros" | "videos" }) => (
  <nav className="geo-partes" aria-label="Geografia Bíblica 3D">
    <Link to="/geografia" aria-current={em === "livros" ? "page" : undefined}><Icone nome="biblia" /> Livros</Link>
    <Link to="/geografia/videos" aria-current={em === "videos" ? "page" : undefined}><Icone nome="video" /> Vídeos</Link>
  </nav>
);

function Carga({ erro, tentar, oque = "Os livros" }: { erro: string; tentar: () => void; oque?: string }) {
  if (!erro) return <p className="discreto" role="status">Carregando…</p>;
  return (
    <div className="aviso" role="alert">
      <p>{oque} não abriram. Confira a internet. Se continuar, falta copiar o arquivo para este servidor.</p>
      <button type="button" className="botao" onClick={tentar}>Tentar de novo</button>
    </div>
  );
}

const SOBRE = "Livros e aulas da Editora Cristã Ravi, comprados para o seu estudo. Só a sua conta vê esta página.";

export function TelaVideosDeGeografia() {
  const { dados, erro, tentar } = useArquivo<{ episodios: EpisodioDeGeografia[] }>(LISTA_DE_VIDEOS);
  const [parametros] = useSearchParams();
  const topo = useRef<HTMLElement>(null);
  const liberadas = dados ? aulasLiberadas(dados.episodios) : [];
  const n = liberadas.findIndex((a) => a.video === parametros.get("aula"));
  const [aula, proxima] = [liberadas[n], n < 0 ? undefined : liberadas[n + 1]];
  const video = aula?.video;
  useEffect(() => { if (video) topo.current?.scrollIntoView({ block: "start" }); }, [video]);
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Geografia Bíblica 3D" sobre={SOBRE} />
      <Partes em="videos" />
      {!dados && <Carga erro={erro} tentar={tentar} oque="Os vídeos" />}
      {aula && (
        <section className="geo-video" ref={topo} aria-label="Aula aberta">
          <iframe
            key={aula.video} title={aula.nome} allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" src={`https://www.youtube-nocookie.com/embed/${aula.video}?autoplay=1&rel=0`}
          />
          <div>
            <p><strong>{aula.nome}</strong><span className="discreto">{aula.episodio}</span></p>
            {proxima && <Link className="botao" replace to={`?aula=${proxima.video}`}>Próxima: {proxima.nome} <Icone nome="avancar" /></Link>}
          </div>
        </section>
      )}
      {dados && (
        <>
          <p className="discreto">{liberadas.length} aulas para assistir. Os vídeos tocam pelo YouTube e precisam de internet.</p>
          <div className="geo-episodios">
            {dados.episodios.map((e, i) => (
              <section key={e.titulo}>
                <img src={capaDoVideo(`e${String(i + 1).padStart(2, "0")}`)} alt="" loading="lazy" width={800} height={450} />
                <h2>{e.titulo}</h2>
                <ul>
                  {e.aulas.map((a) => (
                    <li key={a.nome}>
                      {a.video
                        ? <Link to={`?aula=${a.video}`} replace={Boolean(aula)} aria-current={a.video === video ? "true" : undefined}><img src={capaDoVideo(a.video)} alt="" loading="lazy" width={480} height={270} /> <span>{a.nome}</span> <small>{duracao(a.segundos ?? 0)}</small></Link>
                        : <p><span>{a.nome}</span> <small>ainda não liberada</small></p>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export function TelaGeografia() {
  const { livros, erro, tentar } = useLivros();
  const [busca, setBusca] = useState("");
  const achados = livros && buscarNosLivros(livros, busca, window.matchMedia("(max-width: 40rem)").matches);
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Geografia Bíblica 3D" sobre={SOBRE} />
      <Partes em="livros" />
      {!achados ? <Carga erro={erro} tentar={tentar} /> : (
        <>
          <div className="busca">
            <input type="search" maxLength={80} aria-label="Buscar livro ou lugar" placeholder="Buscar livro ou lugar, como Jericó" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          {achados.lugares.length > 0 && (
            <section className="geo-lugares">
              <h2>Lugares</h2>
              <ul>
                {achados.lugares.slice(0, 40).map((l) => (
                  <li key={`${l.nome}${l.pagina}`}><Link to={`/geografia/${l.livro}?p=${l.pagina}`}><span>{l.nome}</span> <small>página {l.pagina}</small></Link></li>
                ))}
              </ul>
              {achados.lugares.length > 40 && <p className="discreto">Há mais {achados.lugares.length - 40}. Escreva mais letras para achar o lugar.</p>}
            </section>
          )}
          {achados.livros.length > 0 && (
            <ul className="geo-estante">
              {achados.livros.map((l) => (
                <li key={l.id}>
                  <Link to={`/geografia/${l.id}`}>
                    <span className="geo-capa"><img src={capaDoLivro(l.id)} alt="" loading="lazy" /></span>
                    <strong>{l.titulo}</strong>
                    <small>{plural(l.paginas)}</small>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!achados.livros.length && !achados.lugares.length && <p className="discreto" role="status">Nada foi achado com “{busca.trim()}”.</p>}
        </>
      )}
    </main>
  );
}

export function TelaLivroDeGeografia() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const { livros, erro, tentar } = useLivros();
  const livro = livros?.find((l) => l.id === id);
  if (livro && parametros.has("p")) return <Leitor key={livro.id} livro={livro} pagina={paginaValida(parametros.get("p"), livro.paginas)} />;
  return (
    <main className="pagina pagina-larga">
      <Topo titulo={livro?.titulo ?? "Livro"} voltar={VOLTAR} sobre={livro && plural(livro.paginas)} />
      {!livros && <Carga erro={erro} tentar={tentar} />}
      {livros && !livro && <p className="discreto">Este livro não existe.</p>}
      {livro && <Indice key={livro.id} livro={livro} />}
    </main>
  );
}

/** Abre em outra aba, no leitor de PDF do aparelho. Livro sem PDF copiado para o servidor não mostra o botão. */
const VerPdf = ({ livro, pagina }: { livro: LivroDeGeografia; pagina?: number }) =>
  livro.pdf ? <a className="botao" href={pdfDoLivro(livro.id, pagina)} target="_blank" rel="noopener"><Icone nome="documento" /> Ver PDF</a> : null;

const chaveDaPagina = (id: string) => `geografia-pagina-${id}`;

function Indice({ livro }: { livro: LivroDeGeografia }) {
  const [parou, setParou] = useState<number>();
  const [busca, setBusca] = useState("");
  useEffect(() => {
    let vale = true;
    window.scrollTo(0, 0);
    void local.lerValor<number>(chaveDaPagina(livro.id)).then((p) => vale && p && p > 1 && setParou(Math.min(p, livro.paginas)));
    return () => void (vale = false);
  }, [livro]);
  const termo = semAcento(busca.trim());
  const sumario = livro.sumario.filter((s) => !termo || semAcento(s.nome).includes(termo));
  return (
    <>
      <p className="geo-comecar">
        {parou && <Link className="botao principal" to={`?p=${parou}`}>Continuar na página {parou}</Link>}
        <Link className={parou ? "botao" : "botao principal"} to="?p=1">{parou ? "Ler do começo" : "Ler"}</Link>
        <VerPdf livro={livro} />
        {livro.pdf && <a className="botao" href={pdfDoLivro(livro.id)} download={`${livro.titulo}.pdf`}>Baixar PDF ({livro.pdf} MB)</a>}
      </p>
      {livro.sumario.length > 0 && (
        <section className="geo-lugares">
          <h2>Sumário</h2>
          <div className="busca"><input type="search" maxLength={80} aria-label="Buscar no sumário" placeholder="Buscar no sumário" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
          {sumario.length ? (
            <ul className="geo-sumario">
              {sumario.map((s) => <li key={`${s.nome}${s.pagina}`} className={s.dentro ? undefined : "geo-parte"}><Link to={`?p=${s.pagina}`}><span>{s.nome}</span> <small>{s.pagina}</small></Link></li>)}
            </ul>
          ) : <p className="discreto" role="status">Nada foi achado no sumário.</p>}
        </section>
      )}
      <section>
        <h2>Páginas</h2>
        <ol className={livro.deitado ? "geo-paginas geo-deitadas" : "geo-paginas"}>
          {Array.from({ length: livro.paginas }, (_, i) => i + 1).map((p) => (
            <li key={p}><Link to={`?p=${p}`} aria-label={`Página ${p}`}><img src={miniatura(livro.id, p)} alt="" loading="lazy" /><small>{p}</small></Link></li>
          ))}
        </ol>
      </section>
    </>
  );
}

/** Quantas vezes a página é maior do que a que cabe inteira na tela. */
const TAMANHOS = [1, 1.4, 2, 3];

function Leitor({ livro, pagina }: { livro: LivroDeGeografia; pagina: number }) {
  const [, setParametros] = useSearchParams();
  const [tamanho, setTamanho] = useState(0);
  const [razao, setRazao] = useState(livro.deitado ? 4 / 3 : 1 / 1.414);
  const ampliada = tamanho > 0;
  const [falhou, setFalhou] = useState(0);
  const [tentativa, setTentativa] = useState(0);
  const folha = useRef<HTMLDivElement>(null);
  // Troca o endereço em vez de somar: "voltar" sai do livro, e não folheia tudo de novo.
  const ir = (p: number) => p >= 1 && p <= livro.paginas && setParametros({ p: String(p) }, { replace: true });

  useEffect(() => {
    void local.guardarValor(chaveDaPagina(livro.id), pagina);
    folha.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
    if (pagina < livro.paginas) new Image().src = paginaDoLivro(livro.id, pagina + 1);
  }, [livro, pagina]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input, select, textarea, dialog")) return;
      // Com a página ampliada, as setas servem para andar por ela.
      if (ampliada) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") ir(pagina + 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") ir(pagina - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  const passar = (onde: string) => (
    <nav className="geo-passar" aria-label={`Mudar de página, ${onde}`}>
      <button type="button" className="botao" disabled={pagina === 1} onClick={() => ir(pagina - 1)}><Icone nome="voltar" /> Anterior</button>
      <label>
        <span className="so-leitor">Ir para a página</span>
        <select value={pagina} onChange={(e) => ir(Number(e.target.value))}>
          {Array.from({ length: livro.paginas }, (_, i) => <option key={i} value={i + 1}>{i + 1} de {livro.paginas}</option>)}
        </select>
      </label>
      <button type="button" className="botao" disabled={pagina === livro.paginas} onClick={() => ir(pagina + 1)}>Próxima <Icone nome="avancar" /></button>
    </nav>
  );

  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo={livro.titulo}
        voltar={{ para: `/geografia/${livro.id}`, nome: "Páginas do livro" }}
        acoes={
          <>
            <div className="geo-tamanho" role="group" aria-label="Tamanho da página">
              <button type="button" className="botao" aria-label="Diminuir a página" disabled={!ampliada} onClick={() => setTamanho(tamanho - 1)}>−</button>
              <span aria-live="polite">{Math.round(TAMANHOS[tamanho]! * 100)}%</span>
              <button type="button" className="botao" aria-label="Aumentar a página" disabled={tamanho === TAMANHOS.length - 1} onClick={() => setTamanho(tamanho + 1)}>+</button>
            </div>
            <VerPdf livro={livro} pagina={pagina} />
          </>
        }
      />
      {passar("em cima")}
      <div ref={folha} className={ampliada ? "geo-folha geo-ampliada" : "geo-folha"} style={{ "--razao": razao, "--vezes": TAMANHOS[tamanho] } as CSSProperties} {...(ampliada && { tabIndex: 0, role: "region", "aria-label": "Página ampliada" })}>
        {falhou === pagina ? (
          <div className="aviso" role="alert">
            <p>Esta página não abriu. Confira a internet.</p>
            <button type="button" className="botao" onClick={() => { setFalhou(0); setTentativa((t) => t + 1); }}>Tentar de novo</button>
          </div>
        ) : <img key={`${pagina}-${tentativa}`} src={paginaDoLivro(livro.id, pagina)} alt={`Página ${pagina} de ${livro.titulo}`} onLoad={(e) => setRazao(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} onError={() => setFalhou(pagina)} />}
      </div>
      {passar("embaixo")}
    </main>
  );
}
