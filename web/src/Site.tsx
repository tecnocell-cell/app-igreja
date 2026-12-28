import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { api, ErroApi, textoDoErro, type Aparencia, type NoticiaResumo, type PaginaPublica, type Site } from "./api";
import { Icone } from "./componentes";
import { CartoesDeNoticias, NOMES_DAS_SECOES, PaginaDoSite } from "./SiteBlocos";
import { coresDoSite } from "./temas";

/* O site da igreja: as páginas que visitantes veem e a marca (logotipo e nome) usada em todo o app. */

let atual: Site | undefined;
let pedido: Promise<void> | undefined;
const ouvintes = new Set<() => void>();

function buscar() {
  pedido ??= api.site().then(
    (s) => {
      atual = s;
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
/** As duas últimas palavras dizem qual é a igreja: "Igreja Batista Central" vira BC. */
const iniciais = (nome: string) =>
  nome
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
export function Marca({ nome, className }: { nome?: string; className?: string }) {
  const site = useSite();
  const texto = site?.nome ?? nome ?? "";
  return (
    <span className={`marca ${className ?? ""}`}>
      <Emblema site={site} nome={texto} />
      <span className="marca-nome">{texto}</span>
    </span>
  );
}

/** A moldura do site: topo com o menu, rodapé, e o tema com as cores da igreja. */
export function MolduraDoSite({ site, aparencia = site.aparencia, children }: { site: Site; aparencia?: Aparencia; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();
  const itens = [
    ...(aparencia.secoes_no_menu ? site.secoes.map((s) => ({ para: `/site#${s}`, nome: NOMES_DAS_SECOES[s] as string })) : []),
    ...site.menu.map((p) => ({ para: `/site/${p.slug}`, nome: p.titulo })),
    ...(site.noticias.length ? [{ para: "/site/noticias", nome: "Notícias" }] : []),
  ];
  return (
    <div className="site" data-tema={aparencia.tema} style={coresDoSite(aparencia) as CSSProperties}>
      <div className="s-tudo">
        <header className={aberto ? "s-topo aberto" : "s-topo"}>
          <Link className="s-marca" to="/site"><Marca /></Link>
          {itens.length > 0 && (
            <>
              <button type="button" className="s-menu" aria-expanded={aberto} aria-label="Menu" onClick={() => setAberto(!aberto)}><Icone nome={aberto ? "fechar" : "menu"} /></button>
              <nav aria-label="Páginas do site">
                {itens.map((i) => <Link key={i.para} to={i.para} aria-current={pathname === i.para ? "page" : undefined} onClick={() => setAberto(false)}>{i.nome}</Link>)}
              </nav>
            </>
          )}
          <Link className="s-botao s-entrar" to="/entrar">Entrar</Link>
        </header>
        <main>{children}</main>
        <footer className="s-rodape">
          <div className="s-largura">
            <Marca />
            {aparencia.rodape && <p className="s-rodape-texto">{aparencia.rodape}</p>}
            <p>© {new Date().getFullYear()} {site.nome}</p>
            <Link to="/entrar">Área de membros</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

/** O que já foi aberto aparece na hora, enquanto a versão atual chega. */
const vistas = new Map<string, PaginaPublica | NoticiaResumo[]>();
function useConteudo<T extends PaginaPublica | NoticiaResumo[]>(chave: string, buscarConteudo: (signal: AbortSignal) => Promise<T>) {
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
    <MolduraDoSite site={site}>
      {parte === "noticias" && !noticia
        ? <ListaDeNoticias />
        : <PaginaAberta key={pathname} site={site} tipo={noticia ? "noticia" : parte ? "pagina" : "inicio"} slug={noticia || parte} />}
    </MolduraDoSite>
  );
}

function PaginaAberta({ site, tipo, slug }: { site: Site; tipo: PaginaPublica["tipo"]; slug: string }) {
  const { conteudo, erro } = useConteudo(`${tipo}/${slug}`, (signal) => api.paginaDoSite(tipo, slug, signal));
  useTituloDaIgreja(tipo === "inicio" ? "" : (conteudo?.titulo ?? ""));
  const { hash } = useLocation();
  const pronta = Boolean(conteudo);
  useEffect(() => {
    if (!pronta) return;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash, pronta]);
  if (!conteudo) return <Recado titulo={erro ? (erro.status === 404 ? "Página não encontrada" : erro.texto) : ""} />;
  return <PaginaDoSite conteudo={conteudo} tipo={tipo} data={conteudo.publicado_em} site={site} />;
}

function ListaDeNoticias() {
  const { conteudo, erro } = useConteudo("noticias", (signal) => api.noticiasDoSite(signal));
  useTituloDaIgreja("Notícias");
  useEffect(() => void window.scrollTo(0, 0), []);
  if (!conteudo) return <Recado titulo={erro?.texto ?? ""} />;
  return (
    <>
      <header className="s-titulo"><div className="s-largura"><h1>Notícias</h1></div></header>
      <section className="s-secao"><div className="s-largura">{conteudo.length ? <CartoesDeNoticias noticias={conteudo} /> : <p>Ainda não há notícias.</p>}</div></section>
    </>
  );
}

function Recado({ titulo }: { titulo: string }) {
  return (
    <section className="s-secao">
      <div className="s-largura">{titulo ? <><h1>{titulo}</h1><div className="s-botoes"><Link className="s-botao" to="/site">Ir para o início</Link></div></> : <p>Carregando…</p>}</div>
    </section>
  );
}
