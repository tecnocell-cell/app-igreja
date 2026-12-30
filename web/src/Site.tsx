import { use, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { api, ErroApi, textoDoErro, type Aparencia, type ColunaDoRodape, type NoticiaResumo, type PregacaoDoSite, type PaginaPublica, type Site } from "./api";
import { Icone } from "./componentes";
import { BaseDoSite, CartoesDeNoticias, dataLonga, horaCurta, Ir, LinkDoSite, meiosDeContato, PaginaDoSite, Trilha } from "./SiteBlocos";
import { useEntradas } from "./entradas";
import { BarraDeEdicao } from "./BarraDeEdicao";
import { colunasAutomaticas, completar, linksDaColuna, menuDoSite } from "./molduraDoSite";
import { coresDoSite } from "./temas";
import { TopoDoSite } from "./TopoDoSite";
import { PaginaDePregacoes } from "./PregacoesDoSite";
import { InscricaoNoSite } from "./InscricaoNoSite";

/* O site da igreja: as páginas que visitantes veem e a marca (logotipo e nome) usada em todo o app. */

let atual: Site | undefined;
let pedido: Promise<void> | undefined;
const ouvintes = new Set<() => void>();

function buscar() {
  pedido ??= api.site().then(
    (s) => {
      // Uma cópia guardada no aparelho pode ser de antes das pregações.
      atual = { ...s, pregacoes: s.pregacoes ?? [], aparencia: completar(s.aparencia) };
      ouvintes.forEach((avisar) => avisar());
    },
    () => {
      // Sem rede ou sem igreja ainda: tenta de novo na próxima tela que pedir.
      pedido = undefined;
    },
  );
}

/** Busca de novo: depois de entrar (a igreja pode ser outra) ou de editar o site. */
export function recarregarSite() {
  pedido = undefined;
  buscar();
}

/** O nome da igreja na aba do navegador e na tela de apps abertos. */
export function useTituloDaIgreja(prefixo = "") {
  const site = useSite();
  useEffect(() => {
    if (site) document.title = prefixo ? `${prefixo} · ${site.nome}` : site.nome;
  }, [site, prefixo]);
}

export function useSite() {
  const [, setVersao] = useState(0);
  useEffect(() => {
    const avisar = () => setVersao((n) => n + 1);
    ouvintes.add(avisar);
    buscar();
    return () => void ouvintes.delete(avisar);
  }, []);
  return atual;
}

const PEQUENAS = new Set(["de", "da", "do", "das", "dos", "e", "em", "a", "o"]);
/** As duas últimas palavras dizem qual é a igreja: "Igreja Batista Central" vira BC. Assembleia de Deus é sempre AD. */
const iniciais = (nome: string) =>
  /assembl[eé]ia de deus/i.test(nome) ? "AD" : nome
    .split(/\s+/)
    .filter((p) => p && !PEQUENAS.has(p.toLowerCase()))
    .slice(-2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

/** O logotipo da igreja ou, sem ele, as iniciais do nome. */
export function Emblema({ site, nome }: { site?: Site; nome: string }) {
  if (site?.logo) return <img className="emblema" src={`/api/site/logo?v=${site.logo}`} alt="" />;
  return <span className="emblema emblema-letras" aria-hidden="true">{iniciais(nome)}</span>;
}

/** Logotipo e nome da igreja, para o topo das telas. `nome` vale enquanto o site não chega. */
export function Marca({ nome, className, de }: { nome?: string; className?: string; de?: Site }) {
  const daIgreja = useSite();
  const site = de ?? daIgreja;
  const texto = site?.nome ?? nome ?? "";
  return (
    <span className={`marca ${className ?? ""}`}>
      <Emblema site={site} nome={texto} />
      <span className="marca-nome">{texto}</span>
    </span>
  );
}

/** Um bloco do rodapé. Os de horários, contatos, notícias e eventos somem enquanto não há o que mostrar. */
function Coluna({ c, site }: { c: ColunaDoRodape; site: Site }) {
  switch (c.tipo) {
    case "links": {
      const links = linksDaColuna(c.itens, site);
      return links.length ? <nav aria-label={`Rodapé: ${c.titulo || "links"}`}>{c.titulo && <h2>{c.titulo}</h2>}<ul>{links.map((l, i) => <li key={i}><Ir para={l.para}>{l.nome}</Ir></li>)}</ul></nav> : null;
    }
    case "texto": return c.titulo || c.texto ? <div>{c.titulo && <h2>{c.titulo}</h2>}<p className="s-rodape-livre">{c.texto}</p></div> : null;
    case "horarios": return site.horarios.length ? (
      <div>
        {c.titulo && <h2>{c.titulo}</h2>}
        <ul className="s-rodape-horarios">{site.horarios.slice(0, 6).map((h, i) => <li key={i}><span>{h.dia}{h.nome && <small>{h.nome}</small>}</span><strong>{horaCurta(h.hora)}</strong></li>)}</ul>
      </div>
    ) : null;
    case "contato": {
      const contatos = meiosDeContato(site).filter((m) => !m.rede);
      return contatos.length ? (
        <div>
          {c.titulo && <h2>{c.titulo}</h2>}
          <ul className="s-rodape-contatos">{contatos.map((m) => <li key={m.nome}><a href={m.href} target="_blank" rel="noopener noreferrer"><Icone nome={m.icone} />{m.texto}</a></li>)}</ul>
        </div>
      ) : null;
    }
    case "noticias": return site.noticias.length ? (
      <div>
        {c.titulo && <h2>{c.titulo}</h2>}
        <ul>{site.noticias.slice(0, 3).map((n) => <li key={n.slug}><LinkDoSite to={`/site/noticias/${n.slug}`}>{n.titulo}</LinkDoSite><small>{dataLonga.format(new Date(n.publicado_em))}</small></li>)}</ul>
      </div>
    ) : null;
    case "eventos": return site.eventos.length ? (
      <div>
        {c.titulo && <h2>{c.titulo}</h2>}
        <ul>{site.eventos.slice(0, 3).map((e, i) => <li key={i}>{e.titulo}<small>{dataLonga.format(new Date(e.inicio))}</small></li>)}</ul>
      </div>
    ) : null;
  }
}

/** O rodapé: a marca e uma frase em cima, os blocos no meio e, embaixo, as redes e a entrada dos membros. */
function Rodape({ site, aparencia: a }: { site: Site; aparencia: Aparencia }) {
  const texto = a.rodape || site.apresentacao || "Venha nos visitar. Será uma alegria receber você.";
  const redes = a.redes_no_rodape ? meiosDeContato(site).filter((m) => m.rede) : [];
  return (
    <footer className="s-rodape">
      <div className="s-largura">
        <div className="s-rodape-topo">
          <div>
            <LinkDoSite className="s-rodape-marca" to="/site"><Marca de={site} /></LinkDoSite>
            <p className="s-rodape-texto">{texto}</p>
          </div>
          {a.frase.texto && <blockquote>“{a.frase.texto}”{a.frase.referencia && <cite>{a.frase.referencia}</cite>}</blockquote>}
        </div>
        <div className="s-rodape-colunas">{(a.colunas ?? colunasAutomaticas(site, a)).map((c, i) => <Coluna key={i} c={c} site={site} />)}</div>
        <div className="s-rodape-fim">
          <p>© {new Date().getFullYear()} {site.nome}. {a.direitos || "Todos os direitos reservados."}</p>
          {redes.length > 0 && (
            <ul className="s-redes">
              {redes.map((r) => <li key={r.nome}><a href={r.href} aria-label={r.nome} title={r.nome} target="_blank" rel="noopener noreferrer"><Icone nome={r.icone} /></a></li>)}
            </ul>
          )}
          <Link className="s-rodape-membros" to="/entrar"><Icone nome="pessoas" /> Área de membros</Link>
        </div>
      </div>
    </footer>
  );
}

/** A moldura do site: topo com o menu, rodapé, e o tema com as cores da igreja. */
export function MolduraDoSite({ site, aparencia = site.aparencia, children }: { site: Site; aparencia?: Aparencia; children: ReactNode }) {
  const base = use(BaseDoSite);
  const pathname = useLocation().pathname.replace(base, "/site").replace(/^\/$/, "/site");
  return (
    <div className="site" data-tema={aparencia.tema} style={coresDoSite(aparencia) as CSSProperties}>
      <div className="s-tudo">
        <TopoDoSite site={site} cabecalho={aparencia.cabecalho} itens={menuDoSite(site, aparencia)} atual={pathname} />
        <main>{children}</main>
        <Rodape site={site} aparencia={aparencia} />
      </div>
    </div>
  );
}

/** O que já foi aberto aparece na hora, enquanto a versão atual chega. */
const vistas = new Map<string, PaginaPublica | NoticiaResumo[] | PregacaoDoSite[]>();
function useConteudo<T extends PaginaPublica | NoticiaResumo[] | PregacaoDoSite[]>(chave: string, buscarConteudo: (signal: AbortSignal) => Promise<T>) {
  const [, setVersao] = useState(0);
  const [erro, setErro] = useState<{ status: number; texto: string }>();
  useEffect(() => {
    const controle = new AbortController();
    buscarConteudo(controle.signal).then(
      (c) => {
        vistas.set(chave, c);
        setErro(undefined);
        setVersao((n) => n + 1);
      },
      (e) => {
        if (controle.signal.aborted) return;
        const status = e instanceof ErroApi ? e.status : 0;
        if (status === 404) vistas.delete(chave);
        setErro({ status, texto: textoDoErro(e) });
      },
    );
    return () => controle.abort();
  }, [chave]);
  return { conteudo: vistas.get(chave) as T | undefined, erro };
}

/** Todas as páginas públicas: "/" e "/site", "/site/quem-somos", "/site/noticias" e "/site/noticias/batismo". */
export function SiteIgreja() {
  const site = useSite();
  const { pathname } = useLocation();
  const [, , parte = "", noticia = ""] = pathname.split("/");
  if (!site) {
    return (
      <main className="pagina vazio">
        <p className="discreto">Carregando…</p>
        <Link className="botao" to="/entrar">Entrar</Link>
      </main>
    );
  }
  return (
    <>
    <MolduraDoSite site={site}>
      {parte === "noticias" && !noticia
        ? <ListaDeNoticias />
        : parte === "pregacoes" && !noticia ? <ListaDePregacoes />
        : parte === "eventos" && noticia ? <InscricaoNoSite key={noticia} id={noticia} />
        : <PaginaAberta key={pathname} site={site} tipo={noticia ? "noticia" : parte ? "pagina" : "inicio"} slug={noticia || parte} />}
    </MolduraDoSite>
    {site.edita && !(parte === "eventos" && noticia) && <BarraDeEdicao tipo={noticia ? "noticia" : parte ? "pagina" : "inicio"} slug={noticia || parte} conta={site.conta} />}
    </>
  );
}

/** Vai ao trecho do endereço ("#contato") ou ao começo, quando a página já está na tela. */
export function useRolagem(pronta: boolean, pagina = "") {
  const { hash } = useLocation();
  useEffect(() => {
    if (!pronta) return;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash, pronta, pagina]);
}

function PaginaAberta({ site, tipo, slug }: { site: Site; tipo: PaginaPublica["tipo"]; slug: string }) {
  const { conteudo, erro } = useConteudo(`${tipo}/${slug}`, (signal) => api.paginaDoSite(tipo, slug, signal));
  useTituloDaIgreja(tipo === "inicio" ? "" : (conteudo?.titulo ?? ""));
  useRolagem(Boolean(conteudo));
  if (!conteudo) return <Recado titulo={erro ? (erro.status === 404 ? "Página não encontrada" : erro.texto) : ""} />;
  return <PaginaDoSite conteudo={conteudo} tipo={tipo} slug={slug} data={conteudo.publicado_em} site={site} />;
}

function ListaDeNoticias() {
  const { conteudo, erro } = useConteudo("noticias", (signal) => api.noticiasDoSite(signal));
  useTituloDaIgreja("Notícias");
  useEffect(() => void window.scrollTo(0, 0), []);
  if (!conteudo) return <Recado titulo={erro?.texto ?? ""} />;
  return <PaginaDeNoticias noticias={conteudo} />;
}

function ListaDePregacoes() {
  const { conteudo, erro } = useConteudo("pregacoes", (signal) => api.pregacoesDoSite(signal));
  useTituloDaIgreja("Pregações");
  if (!conteudo) return <Recado titulo={erro?.texto ?? ""} />;
  return <PaginaDePregacoes pregacoes={conteudo} />;
}

export function PaginaDeNoticias({ noticias }: { noticias: NoticiaResumo[] }) {
  const raiz = useEntradas();
  return (
    <div ref={raiz}>
      <header className="s-titulo"><div className="s-largura"><h1>Notícias</h1><Trilha titulo="Notícias" /></div></header>
      <section className="s-secao"><div className="s-largura">{noticias.length ? <CartoesDeNoticias noticias={noticias} destacar /> : <p>Ainda não há notícias.</p>}</div></section>
    </div>
  );
}

export function Recado({ titulo }: { titulo: string }) {
  return (
    <section className="s-secao">
      <div className="s-largura">{titulo ? <><h1>{titulo}</h1><div className="s-botoes"><LinkDoSite className="s-botao" to="/site">Ir para o início</LinkDoSite></div></> : <p>Carregando…</p>}</div>
    </section>
  );
}
