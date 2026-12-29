import { createContext, use, useState, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router";
import type { BlocoDo, BlocoDoSite, BotaoDoSite, ConteudoDoSite, ImagemUsada, NoticiaResumo, Site } from "./api";
import { Dialogo, Icone } from "./componentes";
import { useEntradas } from "./entradas";
import { SiteTexto } from "./SiteTexto";

/* Os blocos das páginas do site. O mesmo desenho serve para o visitante e para a prévia do editor. */

/** Na prévia, um bloco ainda sem conteúdo diz o que falta; no site, some ou avisa o visitante. */
export const Previa = createContext(false);

/** Onde o site está: o de exemplo tem as mesmas páginas em outro endereço. */
export const BaseDoSite = createContext("/site");
/** Um link do site. O endereço se escreve sempre com "/site". */
export function LinkDoSite({ to, ...resto }: Omit<ComponentProps<typeof Link>, "to"> & { to: string }) {
  const base = use(BaseDoSite);
  return <Link to={to.replace(/^\/site(?=[/#]|$)/, base)} {...resto} />;
}

export const horaCurta = (h: string) => h.replace(/^0(\d)/, "$1").replace(/:00$/, "h").replace(":", "h");
const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric" });
const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" });
const diaPorExtenso = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
export const dataLonga = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const horaDoEvento = (d: Date) => horaCurta(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
const linkMapa = (endereco: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
function linkWhatsapp(numero: string) {
  const digitos = numero.replace(/\D/g, "");
  return `https://wa.me/${digitos.length <= 11 ? `55${digitos}` : digitos}`;
}
/** As imagens da igreja vêm do banco; as que vêm com o app já têm o endereço. */
export const enderecoDaImagem = (id: string) => (id.startsWith("/") ? id : `/api/site/imagens/${id}`);
export const videoDoYoutube = (url: string) => /(?:[?&]v=|\/live\/|\/shorts\/|\/embed\/|youtu\.be\/)([\w-]{11})(?![\w-])/.exec(url)?.[1];

/** Os trechos que o menu e os botões podem apontar. */
const ANCORAS = { horarios: "cultos", eventos: "agenda", contato: "contato", contribuicao: "contribua" } as const;
export const NOMES_DAS_SECOES = { cultos: "Cultos", agenda: "Agenda", contribua: "Contribua", contato: "Contato" } as const;

/** Para onde o link leva; undefined quando falta o dado (sem endereço, "Como chegar" some) ou a página não está no ar. */
function destino(link: string, site: Site) {
  if (link === "mapa") return site.endereco ? linkMapa(site.endereco) : undefined;
  if (link === "whatsapp") return site.whatsapp ? linkWhatsapp(site.whatsapp) : undefined;
  if (link === "/site/noticias" && !site.noticias.length) return undefined;
  const pagina = /^\/site\/([a-z0-9-]+)$/.exec(link)?.[1];
  if (pagina && pagina !== "noticias" && !site.no_ar.includes(pagina)) return undefined;
  return link || undefined;
}
function Ir({ para, className, children }: { para: string; className?: string; children: ReactNode }) {
  return para.startsWith("/")
    ? <LinkDoSite className={className} to={para}>{children}</LinkDoSite>
    : <a className={className} href={para} target="_blank" rel="noopener noreferrer">{children}</a>;
}
function Botoes({ botoes, site }: { botoes: BotaoDoSite[]; site: Site }) {
  const prontos = botoes.flatMap((b) => {
    const para = destino(b.link, site);
    return b.texto && para ? [{ texto: b.texto, para }] : [];
  });
  if (!prontos.length) return null;
  return <div className="s-botoes">{prontos.map((b, i) => <Ir key={i} para={b.para} className={i ? "s-botao" : "s-botao s-botao-forte"}>{b.texto}</Ir>)}</div>;
}
/** Quantas colunas a grade usa quando há espaço: a última linha fica cheia ou quase. */
const colunas = (n: number) => (n <= 2 ? n : n === 4 || n === 7 || n === 8 ? 4 : 3);
export function Foto({ imagem, className }: { imagem: ImagemUsada; className?: string }) {
  return <img className={className} src={enderecoDaImagem(imagem.id)} alt={imagem.descricao} loading="lazy" />;
}
/** `visitante`: o que o site mostra enquanto a igreja não preenche. Sem ele, não aparece nada. */
function Falta({ children, visitante }: { children: ReactNode; visitante?: string }) {
  if (use(Previa)) return <p className="s-falta">{children}</p>;
  return visitante ? <p className="s-suave">{visitante}</p> : null;
}

function Capa({ b, site }: { b: BlocoDo<"capa">; site: Site }) {
  const texto = b.texto || site.apresentacao;
  // Sem foto, o logotipo da igreja ocupa o outro lado.
  const comLogo = !b.imagem && site.logo && b.alinhamento === "esquerda";
  return (
    <div className={`s-capa s-capa-${b.alinhamento}${b.imagem ? " com-foto" : ""}${comLogo ? " com-logo" : ""}`}>
      {b.imagem && <img className="s-capa-foto" src={enderecoDaImagem(b.imagem.id)} alt={b.imagem.descricao} />}
      <div className="s-largura">
        <div>
          {b.rotulo && <p className="s-rotulo">{b.rotulo}</p>}
          <h1>{(b.titulo || site.nome).split(/\*([^*]+)\*/).map((t, i) => (i % 2 ? <em key={i}>{t}</em> : t))}</h1>
          {texto && <p className="s-capa-texto">{texto}</p>}
          <Botoes botoes={b.botoes} site={site} />
        </div>
        {comLogo && <img className="s-capa-logo" src={`/api/site/logo?v=${site.logo}`} alt="" />}
      </div>
    </div>
  );
}

function Horarios({ site }: { site: Site }) {
  if (!site.horarios.length) return <Falta visitante="Os horários serão publicados aqui em breve.">Os horários aparecem aqui quando você preencher "Horários e contatos".</Falta>;
  return (
    <ul className={`s-horarios${site.horarios.length > 4 ? " s-tres" : ""}`}>
      {site.horarios.map((h, i) => (
        <li key={i}><span className="s-dia">{h.dia}</span><strong>{horaCurta(h.hora)}</strong>{h.nome && <span className="s-suave">{h.nome}</span>}</li>
      ))}
    </ul>
  );
}

function Eventos({ site, quantidade }: { site: Site; quantidade: number }) {
  if (!site.eventos.length) return <Falta visitante="Nenhum evento marcado por enquanto.">Os próximos eventos marcados "Mostrar no site" aparecem aqui.</Falta>;
  return (
    <ul className="s-eventos">
      {site.eventos.slice(0, quantidade).map((e, i) => {
        const d = new Date(e.inicio);
        return (
          <li key={i}>
            <p className="s-data" aria-hidden="true"><strong>{dia.format(d)}</strong>{mes.format(d).replace(".", "")}</p>
            <div>
              <h3>{e.titulo}</h3>
              <p className="s-quando"><span>{diaPorExtenso.format(d)}</span>, {horaDoEvento(d)}{[e.local, e.onde].filter(Boolean).map((x) => ` · ${x}`)}</p>
              {e.texto && <p className="s-evento-texto">{e.texto}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Uma notícia sozinha, ou a primeira da lista completa, sai grande, com a foto ao lado do texto. */
export function CartoesDeNoticias({ noticias, destacar = noticias.length === 1 }: { noticias: NoticiaResumo[]; destacar?: boolean }) {
  const resto = noticias.length - (destacar ? 1 : 0);
  return (
    <ul className={`s-cartoes s-colunas-${colunas(resto)}${destacar ? " s-com-destaque" : ""}`}>
      {noticias.map((n) => (
        <li key={n.slug}>
          <LinkDoSite className={n.capa ? "s-cartao com-foto" : "s-cartao"} to={`/site/noticias/${n.slug}`}>
            {n.capa && <Foto imagem={n.capa} />}
            <span className="s-cartao-textos">
              <span className="s-dia">{dataLonga.format(new Date(n.publicado_em))}</span>
              <strong>{n.titulo}</strong>
              {n.resumo && <span className="s-suave">{n.resumo}</span>}
            </span>
          </LinkDoSite>
        </li>
      ))}
    </ul>
  );
}

/** Os meios de contato preenchidos; os que são redes sociais vêm marcados. */
export function meiosDeContato({ endereco, whatsapp, instagram, youtube, facebook, email }: Site) {
  return [
    endereco && { href: linkMapa(endereco), icone: "local", nome: "Endereço", texto: endereco },
    whatsapp && { href: linkWhatsapp(whatsapp), icone: "conversa", nome: "WhatsApp", texto: whatsapp },
    email && { href: `mailto:${email}`, icone: "email", nome: "E-mail", texto: email },
    instagram && { href: instagram, icone: "camera", nome: "Instagram", texto: instagram.replace(/^https:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, ""), rede: true },
    youtube && { href: youtube, icone: "video", nome: "YouTube", texto: "Cultos e mensagens", rede: true },
    facebook && { href: facebook, icone: "facebook", nome: "Facebook", texto: "Página da igreja", rede: true },
  ].filter((m) => !!m) as { href: string; icone: Parameters<typeof Icone>[0]["nome"]; nome: string; texto: string; rede?: boolean }[];
}

function Contato({ site, mapa }: { site: Site; mapa: boolean }) {
  const meios = meiosDeContato(site);
  const comMapa = mapa && site.endereco;
  if (!meios.length) return <Falta visitante="O endereço e os contatos serão publicados aqui em breve.">O endereço e as redes aparecem aqui quando você preencher "Horários e contatos".</Falta>;
  return (
    <div className={comMapa ? "s-contato com-mapa" : "s-contato"}>
      <ul className="s-contatos">
        {meios.map((m) => (
          <li key={m.nome}>
            <a href={m.href} target="_blank" rel="noopener noreferrer"><Icone nome={m.icone} /><span><strong>{m.nome}</strong><span>{m.texto}</span></span></a>
          </li>
        ))}
      </ul>
      {comMapa && <iframe className="s-mapa" title="Mapa da igreja" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(site.endereco)}&output=embed`} />}
    </div>
  );
}

function Galeria({ imagens }: { imagens: ImagemUsada[] }) {
  const [aberta, setAberta] = useState<number>();
  if (!imagens.length) return <Falta>Escolha as fotos da galeria.</Falta>;
  const foto = aberta === undefined ? undefined : imagens[aberta];
  const passar = (n: number) => setAberta((a) => ((a ?? 0) + n + imagens.length) % imagens.length);
  return (
    <>
      <ul className={`s-galeria ${imagens.length >= 5 ? "s-mosaico" : `s-colunas-${imagens.length}`}`}>
        {imagens.map((f, i) => (
          <li key={i}><button type="button" aria-label={`Ampliar ${f.descricao || `foto ${i + 1}`}`} onClick={() => setAberta(i)}><Foto imagem={f} /></button></li>
        ))}
      </ul>
      {foto && (
        <Dialogo rotulo={foto.descricao || "Foto"} classe="s-ampliada" aoFechar={() => setAberta(undefined)}>
          <img src={enderecoDaImagem(foto.id)} alt={foto.descricao} />
          <div>
            {imagens.length > 1 && <button type="button" className="botao-icone" aria-label="Foto anterior" onClick={() => passar(-1)}><Icone nome="voltar" /></button>}
            <p>{foto.descricao}</p>
            {imagens.length > 1 && <button type="button" className="botao-icone" aria-label="Próxima foto" onClick={() => passar(1)}><Icone nome="avancar" /></button>}
            <button type="button" className="botao-icone" aria-label="Fechar" onClick={() => setAberta(undefined)}><Icone nome="fechar" /></button>
          </div>
        </Dialogo>
      )}
    </>
  );
}

function Contribuicao({ b }: { b: BlocoDo<"contribuicao"> }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <>
      {b.texto && <SiteTexto texto={b.texto} />}
      {b.chave ? (
        <div className="s-pix">
          <p><span className="s-dia">Chave PIX</span><strong>{b.chave}</strong>{b.favorecido && <span className="s-suave">{b.favorecido}</span>}</p>
          {/* Sem HTTPS o navegador não deixa copiar; a chave continua à vista. */}
          {"clipboard" in navigator && (
            <button type="button" className="s-botao" onClick={() => void navigator.clipboard.writeText(b.chave).then(() => setCopiado(true), () => {})}>
              <Icone nome={copiado ? "feito" : "copiar"} /> {copiado ? "Copiada" : "Copiar"}
            </button>
          )}
        </div>
      ) : <Falta visitante="A chave PIX será publicada aqui em breve. Por enquanto, entregue a sua oferta no culto.">Preencha a chave PIX.</Falta>}
    </>
  );
}

function Miolo({ b, site }: { b: Exclude<BlocoDoSite, { tipo: "capa" }>; site: Site }) {
  switch (b.tipo) {
    case "texto": return b.texto ? <SiteTexto texto={b.texto} /> : <Falta>Escreva o texto deste bloco.</Falta>;
    case "imagem_texto": return (
      <div className={`s-dupla s-lado-${b.lado}`}>
        <div>
          <Cabeca b={b} />
          {b.texto && <SiteTexto texto={b.texto} />}
          <Botoes botoes={b.botoes} site={site} />
        </div>
        {b.imagem ? <Foto imagem={b.imagem} /> : <Falta>Escolha a imagem.</Falta>}
      </div>
    );
    case "cartoes": return (
      <>
        {b.texto && <SiteTexto texto={b.texto} />}
        {b.itens.length ? (
          <ul className={`s-cartoes s-colunas-${colunas(b.itens.length)}`}>
            {b.itens.map((c, i) => {
              const para = destino(c.link, site);
              const classe = c.imagem ? "s-cartao com-foto" : "s-cartao";
              const dentro = (
                <>
                  {c.imagem && <Foto imagem={c.imagem} />}
                  <span className="s-cartao-textos"><strong>{c.titulo}</strong>{c.texto && <span className="s-suave">{c.texto}</span>}</span>
                </>
              );
              return <li key={i}>{para ? <Ir className={classe} para={para}>{dentro}</Ir> : <div className={classe}>{dentro}</div>}</li>;
            })}
          </ul>
        ) : <Falta>Adicione o primeiro cartão.</Falta>}
      </>
    );
    case "galeria": return <Galeria imagens={b.imagens} />;
    case "video": {
      const video = videoDoYoutube(b.url);
      return (
        <>
          {b.texto && <SiteTexto texto={b.texto} />}
          {video ? (
            // O YouTube recusa o vídeo quando não sabe de que site veio o pedido.
            <iframe className="s-video" title={b.titulo || "Vídeo"} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
              allow="encrypted-media; picture-in-picture; fullscreen" src={`https://www.youtube-nocookie.com/embed/${video}`} />
          ) : <Falta>Cole o link de um vídeo do YouTube.</Falta>}
        </>
      );
    }
    case "versiculo": return b.texto
      ? <blockquote className="s-versiculo"><p>{b.texto}</p>{b.referencia && <cite>{b.referencia}</cite>}</blockquote>
      : <Falta>Escreva o versículo.</Falta>;
    case "horarios": return <Horarios site={site} />;
    case "eventos": return <Eventos site={site} quantidade={b.quantidade} />;
    case "noticias": return site.noticias.length ? <CartoesDeNoticias noticias={site.noticias.slice(0, b.quantidade)} /> : <Falta>As notícias publicadas aparecem aqui.</Falta>;
    case "chamada": return <>{b.texto && <SiteTexto texto={b.texto} />}<Botoes botoes={b.botoes} site={site} /></>;
    case "contato": return <Contato site={site} mapa={b.mapa} />;
    case "contribuicao": return <Contribuicao b={b} />;
  }
}

/** Nestes blocos, em telas largas, o título fica numa coluna e o conteúdo na outra. */
const AO_LADO = new Set<BlocoDoSite["tipo"]>(["texto", "horarios", "eventos", "contato", "contribuicao", "chamada"]);

function Cabeca({ b, children }: { b: Pick<BlocoDoSite, "rotulo" | "titulo">; children?: ReactNode }) {
  if (!b.rotulo && !b.titulo && !children) return null;
  return (
    <header className="s-cabeca">
      <div>{b.rotulo && <p className="s-rotulo">{b.rotulo}</p>}{b.titulo && <h2>{b.titulo}</h2>}</div>
      {children}
    </header>
  );
}

/** O bloco ainda não foi preenchido: no site, a seção inteira some. Cultos, agenda e contato ficam sempre, com um aviso. */
export function semConteudo(b: BlocoDoSite, s: Site) {
  switch (b.tipo) {
    case "noticias": return !s.noticias.length;
    case "galeria": return !b.imagens.length;
    case "video": return !videoDoYoutube(b.url);
    case "texto": case "versiculo": return !b.texto;
    case "imagem_texto": return !b.texto && !b.imagem && !b.botoes.length;
    case "cartoes": return !b.texto && !b.itens.some((i) => i.titulo || i.texto || i.imagem);
    case "contribuicao": return !b.chave && !b.texto;
    default: return false;
  }
}

export function Blocos({ blocos, site }: { blocos: BlocoDoSite[]; site: Site }) {
  const previa = use(Previa);
  const usadas = new Set<string>();
  return blocos.map((b) => {
    if (!previa && semConteudo(b, site)) return null;
    let ancora: string | undefined = b.tipo in ANCORAS ? ANCORAS[b.tipo as keyof typeof ANCORAS] : undefined;
    if (ancora && usadas.has(ancora)) ancora = undefined;
    if (ancora) usadas.add(ancora);
    if (b.tipo === "capa") return <section key={b.id} data-bloco={b.id}><Capa b={b} site={site} /></section>;
    return (
      <section key={b.id} id={ancora} data-bloco={b.id} className={`s-secao s-fundo-${b.fundo} s-tipo-${b.tipo}${b.titulo && AO_LADO.has(b.tipo) ? " s-ao-lado" : ""}`}>
        <div className="s-largura">
          {b.tipo !== "imagem_texto" && (
            <Cabeca b={b}>{b.tipo === "noticias" && site.noticias.length > 0 && <LinkDoSite className="s-mais" to="/site/noticias">Todas as notícias</LinkDoSite>}</Cabeca>
          )}
          <div className="s-miolo"><Miolo b={b} site={site} /></div>
        </div>
      </section>
    );
  });
}

/** O fim da notícia: compartilhar e as outras mais recentes. */
function FimDaNoticia({ titulo, slug, site }: { titulo: string; slug?: string; site: Site }) {
  const outras = site.noticias.filter((n) => n.slug !== slug).slice(0, 3);
  const recado = `${titulo}\n${window.location.href.split("#")[0]}`;
  return (
    <>
      <div className="s-largura s-compartilhar">
        <a className="s-botao" href={`https://wa.me/?text=${encodeURIComponent(recado)}`} target="_blank" rel="noopener noreferrer"><Icone nome="conversa" /> Compartilhar no WhatsApp</a>
      </div>
      {outras.length > 0 && (
        <aside className="s-secao s-fundo-alternado s-tipo-noticias">
          <div className="s-largura">
            <Cabeca b={{ rotulo: "", titulo: "Outras notícias" }}><LinkDoSite className="s-mais" to="/site/noticias">Todas as notícias</LinkDoSite></Cabeca>
            <CartoesDeNoticias noticias={outras} />
          </div>
        </aside>
      )}
    </>
  );
}

/** "Início · Quem somos", embaixo do título. Só aparece nos temas que usam. */
export function Trilha({ titulo }: { titulo: string }) {
  return <nav className="s-trilha" aria-label="Você está em"><LinkDoSite to="/site">Início</LinkDoSite><span aria-current="page">{titulo}</span></nav>;
}

/** Uma página inteira: o título em cima, a não ser que ela comece com uma capa. */
export function PaginaDoSite({ conteudo, tipo, slug, data, site }: { conteudo: ConteudoDoSite; tipo: "inicio" | "pagina" | "noticia"; slug?: string; data?: string | null; site: Site }) {
  const comTitulo = tipo !== "inicio" && conteudo.blocos[0]?.tipo !== "capa";
  // Nas páginas, a foto fica atrás do título; nas notícias, embaixo, inteira.
  const fundo = tipo === "pagina" ? conteudo.capa : null;
  const raiz = useEntradas();
  return (
    <div ref={raiz} className={`s-pagina-${tipo}`}>
      {comTitulo && (
        <header className={fundo ? "s-titulo com-foto" : "s-titulo"} data-bloco="">
          {fundo && <img className="s-capa-foto" src={enderecoDaImagem(fundo.id)} alt={fundo.descricao} />}
          <div className="s-largura">
            {tipo === "noticia" && <p className="s-rotulo">{data ? dataLonga.format(new Date(data)) : "Notícia"}</p>}
            <h1>{conteudo.titulo || "Sem título"}</h1>
            {conteudo.resumo && <p className="s-capa-texto">{conteudo.resumo}</p>}
            {tipo === "pagina" && <Trilha titulo={conteudo.titulo} />}
          </div>
        </header>
      )}
      {comTitulo && !fundo && conteudo.capa && <div className="s-largura s-foto-do-topo"><Foto imagem={conteudo.capa} /></div>}
      <Blocos blocos={conteudo.blocos} site={site} />
      {tipo === "noticia" && <FimDaNoticia titulo={conteudo.titulo} slug={slug} site={site} />}
    </div>
  );
}
