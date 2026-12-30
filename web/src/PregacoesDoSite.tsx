import { use, useEffect } from "react";
import { useLocation } from "react-router";
import type { PregacaoDoSite } from "./api";
import { Icone } from "./componentes";
import { useEntradas } from "./entradas";
import { dataLonga, LinkDoSite, Previa, Trilha, videoDoYoutube } from "./SiteBlocos";

/* As pregações no site: a escolhida abre em cima, com o vídeo ou o áudio, e as outras ficam na lista. */

const dia = (d: string) => dataLonga.format(new Date(`${d}T12:00`));
const ehAudio = (url: string) => /\.(mp3|m4a|ogg|oga|wav|aac)(\?|$)/i.test(url);
const doYoutube = (url: string) => (/^https:\/\/([\w-]+\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(url) ? videoDoYoutube(url) : undefined);
export const oQueE = (url: string) => (doYoutube(url) ? "video" : ehAudio(url) ? "audio" : "link");
const sobre = (p: PregacaoDoSite) => [p.pregador, dia(p.data)].filter(Boolean).join(" · ");

function Tocador({ p }: { p: PregacaoDoSite }) {
  const video = doYoutube(p.url);
  if (video) {
    // O YouTube recusa o vídeo quando não sabe de que site veio o pedido.
    return <iframe className="s-video" title={p.titulo} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" src={`https://www.youtube-nocookie.com/embed/${video}`} />;
  }
  if (ehAudio(p.url)) return <audio className="s-audio" controls preload="none" src={p.url}>O seu navegador não toca este áudio.</audio>;
  return <div className="s-botoes"><a className="s-botao s-botao-forte" href={p.url} target="_blank" rel="noopener noreferrer">Assistir ou ouvir</a></div>;
}

export function CartoesDePregacoes({ pregacoes }: { pregacoes: PregacaoDoSite[] }) {
  const previa = use(Previa);
  if (!pregacoes.length) return previa ? <p className="s-falta">As pregações que você puser em Site da igreja, Pregações, aparecem aqui.</p> : null;
  return (
    <ul className="s-pregacoes">
      {pregacoes.map((p) => (
        <li key={p.id}>
          <LinkDoSite to={`/site/pregacoes?p=${p.id}`}>
            <span className="s-tocar" aria-hidden="true"><Icone nome="iniciar" /></span>
            <span><strong>{p.titulo}</strong><span className="s-suave">{sobre(p)}</span>{p.referencia && <span className="s-dia">{p.referencia}</span>}</span>
          </LinkDoSite>
        </li>
      ))}
    </ul>
  );
}

export function PaginaDePregacoes({ pregacoes }: { pregacoes: PregacaoDoSite[] }) {
  const raiz = useEntradas();
  const { search } = useLocation();
  const pedida = new URLSearchParams(search).get("p");
  const aberta = pregacoes.find((p) => p.id === pedida) ?? pregacoes[0];
  useEffect(() => void window.scrollTo(0, 0), [pedida]);
  return (
    <div ref={raiz}>
      <header className="s-titulo"><div className="s-largura"><h1>Pregações</h1><Trilha titulo="Pregações" /></div></header>
      <section className="s-secao">
        <div className="s-largura">
          {!aberta ? <p>Ainda não há pregações.</p> : (
            <>
              <article key={aberta.id} className="s-pregacao">
                <div><Tocador p={aberta} /></div>
                <div className="s-pregacao-textos">
                  {aberta.referencia && <p className="s-rotulo">{aberta.referencia}</p>}
                  <h2>{aberta.titulo}</h2>
                  <p className="s-suave">{sobre(aberta)}</p>
                  {aberta.resumo && <p>{aberta.resumo}</p>}
                </div>
              </article>
              {pregacoes.length > 1 && <><h2 className="s-outras">Outras pregações</h2><CartoesDePregacoes pregacoes={pregacoes.filter((p) => p !== aberta)} /></>}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
