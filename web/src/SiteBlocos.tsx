import { createContext, use, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { BlocoDo, BlocoDoSite, BotaoDoSite, ConteudoDoSite, ImagemUsada, NoticiaResumo, Site } from "./api";
import { Dialogo, Icone } from "./componentes";
import { SiteTexto } from "./SiteTexto";

/* Os blocos das páginas do site. O mesmo desenho serve para o visitante e para a prévia do editor. */

/** Na prévia, um bloco ainda sem conteúdo diz o que falta; no site, ele não aparece. */
export const Previa = createContext(false);

const hora = (h: string) => h.replace(/^0(\d)/, "$1").replace(/:00$/, "h").replace(":", "h");
const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric" });
const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" });
const diaPorExtenso = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
export const dataLonga = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const horaDoEvento = (d: Date) => hora(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
const linkMapa = (endereco: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
function linkWhatsapp(numero: string) {
  const digitos = numero.replace(/\D/g, "");
  return `https://wa.me/${digitos.length <= 11 ? `55${digitos}` : digitos}`;
}
export const enderecoDaImagem = (id: string) => `/api/site/imagens/${id}`;
export const videoDoYoutube = (url: string) => /(?:[?&]v=|\/live\/|\/shorts\/|\/embed\/|youtu\.be\/)([\w-]{11})(?![\w-])/.exec(url)?.[1];

/** Os trechos que o menu e os botões podem apontar. */
const ANCORAS = { horarios: "cultos", eventos: "agenda", contato: "contato", contribuicao: "contribua" } as const;
export const NOMES_DAS_SECOES = { cultos: "Cultos", agenda: "Agenda", contribua: "Contribua", contato: "Contato" } as const;

/** Para onde o link leva; undefined quando falta o dado (sem endereço, "Como chegar" some). */
function destino(link: string, site: Site) {
  if (link === "mapa") return site.endereco ? linkMapa(site.endereco) : undefined;
  if (link === "whatsapp") return site.whatsapp ? linkWhatsapp(site.whatsapp) : undefined;
  if (link === "/site#cultos" && !site.horarios.length) return undefined;
  if (link === "/site#agenda" && !site.eventos.length) return undefined;
  return link || undefined;
}
function Ir({ para, className, children }: { para: string; className?: string; children: ReactNode }) {
  return para.startsWith("/")
    ? <Link className={className} to={para}>{children}</Link>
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
export function Foto({ imagem, className }: { imagem: ImagemUsada; className?: string }) {
  return <img className={className} src={enderecoDaImagem(imagem.id)} alt={imagem.descricao} loading="lazy" />;
}
function Falta({ children }: { children: ReactNode }) {
  return use(Previa) ? <p className="s-falta">{children}</p> : null;
}

function Capa({ b, site }: { b: BlocoDo<"capa">; site: Site }) {
  const texto = b.texto || site.apresentacao;
  return (
    <div className={`s-capa s-capa-${b.alinhamento}${b.imagem ? " com-foto" : ""}`}>
      {b.imagem && <img className="s-capa-foto" src={enderecoDaImagem(b.imagem.id)} alt={b.imagem.descricao} />}
      <div className="s-largura">
        {b.rotulo && <p className="s-rotulo">{b.rotulo}</p>}
        <h1>{b.titulo || site.nome}</h1>
        {texto && <p className="s-capa-texto">{texto}</p>}
        <Botoes botoes={b.botoes} site={site} />
      </div>
    </div>
  );
}

function Horarios({ site }: { site: Site }) {
  if (!site.horarios.length) return <Falta>Os horários aparecem aqui quando você preencher "Horários e contatos".</Falta>;
  return (
    <ul className="s-horarios">
      {site.horarios.map((h, i) => (
        <li key={i}><span className="s-dia">{h.dia}</span><strong>{hora(h.hora)}</strong>{h.nome && <span className="s-suave">{h.nome}</span>}</li>
      ))}
    </ul>
  );
}

function Eventos({ site, quantidade }: { site: Site; quantidade: number }) {
  if (!site.eventos.length) return <Falta>Os próximos eventos marcados "Mostrar no site" aparecem aqui.</Falta>;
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

export function CartoesDeNoticias({ noticias }: { noticias: NoticiaResumo[] }) {
  return (
    <ul className="s-cartoes">
      {noticias.map((n) => (
        <li key={n.slug}>
          <Link className="s-cartao" to={`/site/noticias/${n.slug}`}>
            {n.capa && <Foto imagem={n.capa} />}
            <span className="s-cartao-textos">
              <span className="s-dia">{dataLonga.format(new Date(n.publicado_em))}</span>
              <strong>{n.titulo}</strong>
              {n.resumo && <span className="s-suave">{n.resumo}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Contato({ site, mapa }: { site: Site; mapa: boolean }) {
  const { endereco, whatsapp, instagram, youtube, facebook, email } = site;
  const meios = [
    endereco && { href: linkMapa(endereco), icone: "local", nome: "Endereço", texto: endereco },
    whatsapp && { href: linkWhatsapp(whatsapp), icone: "conversa", nome: "WhatsApp", texto: whatsapp },
    instagram && { href: instagram, icone: "camera", nome: "Instagram", texto: instagram.replace(/^https:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "") },
    youtube && { href: youtube, icone: "video", nome: "YouTube", texto: "Cultos e mensagens" },
    facebook && { href: facebook, icone: "facebook", nome: "Facebook", texto: "Página da igreja" },
    email && { href: `mailto:${email}`, icone: "email", nome: "E-mail", texto: email },
  ].filter((m) => !!m) as { href: string; icone: Parameters<typeof Icone>[0]["nome"]; nome: string; texto: string }[];
  if (!meios.length) return <Falta>O endereço e as redes aparecem aqui quando você preencher "Horários e contatos".</Falta>;
  return (
    <>
      <ul className="s-contatos">
        {meios.map((m) => (
          <li key={m.nome}>
            <a href={m.href} target="_blank" rel="noopener noreferrer"><Icone nome={m.icone} /><span><strong>{m.nome}</strong><span>{m.texto}</span></span></a>
          </li>
        ))}
      </ul>
      {mapa && endereco && <iframe className="s-mapa" title="Mapa da igreja" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(endereco)}&output=embed`} />}
    </>
  );
}

function Galeria({ imagens }: { imagens: ImagemUsada[] }) {
  const [aberta, setAberta] = useState<number>();
  if (!imagens.length) return <Falta>Escolha as fotos da galeria.</Falta>;
  const foto = aberta === undefined ? undefined : imagens[aberta];
  const passar = (n: number) => setAberta((a) => ((a ?? 0) + n + imagens.length) % imagens.length);
  return (
    <>
      <ul className="s-galeria">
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
      ) : <Falta>Preencha a chave PIX.</Falta>}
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
          <ul className="s-cartoes">
            {b.itens.map((c, i) => {
              const para = destino(c.link, site);
              const dentro = (
                <>
                  {c.imagem && <Foto imagem={c.imagem} />}
                  <span className="s-cartao-textos"><strong>{c.titulo}</strong>{c.texto && <span className="s-suave">{c.texto}</span>}</span>
                </>
              );
              return <li key={i}>{para ? <Ir className="s-cartao" para={para}>{dentro}</Ir> : <div className="s-cartao">{dentro}</div>}</li>;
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
    case "noticias": return site.noticias.length ? (
      <>
        <CartoesDeNoticias noticias={site.noticias.slice(0, b.quantidade)} />
        <div className="s-botoes"><Link className="s-botao" to="/site/noticias">Todas as notícias</Link></div>
      </>
    ) : <Falta>As notícias publicadas aparecem aqui.</Falta>;
    case "chamada": return <>{b.texto && <SiteTexto texto={b.texto} />}<Botoes botoes={b.botoes} site={site} /></>;
    case "contato": return <Contato site={site} mapa={b.mapa} />;
    case "contribuicao": return <Contribuicao b={b} />;
  }
}

function Cabeca({ b }: { b: Pick<BlocoDoSite, "rotulo" | "titulo"> }) {
  return <>{b.rotulo && <p className="s-rotulo">{b.rotulo}</p>}{b.titulo && <h2>{b.titulo}</h2>}</>;
}

/** O bloco ainda não foi preenchido, ou depende de algo que a igreja não tem: no site, a seção inteira some, com título e tudo. */
export function semConteudo(b: BlocoDoSite, s: Site) {
  switch (b.tipo) {
    case "horarios": return !s.horarios.length;
    case "eventos": return !s.eventos.length;
    case "noticias": return !s.noticias.length;
    case "contato": return !(s.endereco || s.whatsapp || s.instagram || s.youtube || s.facebook || s.email);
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
      <section key={b.id} id={ancora} data-bloco={b.id} className={`s-secao s-fundo-${b.fundo} s-tipo-${b.tipo}`}>
        <div className="s-largura">
          {b.tipo !== "imagem_texto" && <Cabeca b={b} />}
          <Miolo b={b} site={site} />
        </div>
      </section>
    );
  });
}

/** Uma página inteira: o título em cima, a não ser que ela comece com uma capa. */
export function PaginaDoSite({ conteudo, tipo, data, site }: { conteudo: ConteudoDoSite; tipo: "inicio" | "pagina" | "noticia"; data?: string | null; site: Site }) {
  const comCapa = conteudo.blocos[0]?.tipo === "capa";
  return (
    <>
      {tipo !== "inicio" && !comCapa && (
        <header className="s-titulo" data-bloco="">
          <div className="s-largura">
            {tipo === "noticia" && <p className="s-rotulo">{data ? dataLonga.format(new Date(data)) : "Notícia"}</p>}
            <h1>{conteudo.titulo || "Sem título"}</h1>
            {conteudo.resumo && <p className="s-capa-texto">{conteudo.resumo}</p>}
          </div>
        </header>
      )}
      {tipo !== "inicio" && !comCapa && conteudo.capa && <div className="s-largura s-foto-do-topo"><Foto imagem={conteudo.capa} /></div>}
      <Blocos blocos={conteudo.blocos} site={site} />
    </>
  );
}
