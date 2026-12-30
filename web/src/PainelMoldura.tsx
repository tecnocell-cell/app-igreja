import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { api, textoDoErro, type Aparencia, type ColunaDoRodape, type ItemDoMenuDoSite, type PaginaNaLista, type PaginaPublica, type Site } from "./api";
import { CampoLink, Itens, Linha, PaginasDoSite, Texto } from "./CamposDoBloco";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { CampoLogo } from "./FormularioDados";
import { Confirmar } from "./Igreja";
import { colunasAutomaticas, menuAutomatico } from "./molduraDoSite";
import { PreviaDoSite } from "./PreviaDoSite";
import { MolduraDoSite, recarregarSite, useSite } from "./Site";
import { PaginaDoSite } from "./SiteBlocos";

/* O que fica em volta de todas as páginas: o cabeçalho com o menu e o rodapé. */

type Mudar = (campos: Partial<Aparencia>) => void;

/** O formulário de um lado e o site do outro. Só salva os campos desta tela. */
function EditarMoldura({ site, chaves, comPagina, children }: { site: Site; chaves: (keyof Aparencia)[]; comPagina?: boolean; children: (a: Aparencia, mudar: Mudar) => ReactNode }) {
  const [salva, setSalva] = useState(site.aparencia);
  const [aparencia, setAparencia] = useState(site.aparencia);
  const [paginas, setPaginas] = useState<PaginaNaLista[]>([]);
  const [inicio, setInicio] = useState<PaginaPublica>();
  const [recado, setRecado] = useState<{ erro: boolean; texto: string }>();
  const [salvando, setSalvando] = useState(false);
  const mudou = chaves.some((c) => JSON.stringify(aparencia[c]) !== JSON.stringify(salva[c]));
  useEffect(() => {
    const controle = new AbortController();
    const falhou = (e: unknown) => !controle.signal.aborted && setRecado({ erro: true, texto: textoDoErro(e) });
    api.paginas(controle.signal).then(setPaginas, falhou);
    if (comPagina) api.paginaDoSite("inicio", "", controle.signal).then(setInicio, falhou);
    return () => controle.abort();
  }, []);
  useEffect(() => {
    if (!mudou) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", segurar);
    return () => window.removeEventListener("beforeunload", segurar);
  }, [mudou]);
  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setSalvando(true);
    try {
      await api.salvarAparencia(Object.fromEntries(chaves.map((c) => [c, aparencia[c]])));
      setSalva(aparencia);
      recarregarSite();
      setRecado({ erro: false, texto: "Salvo. O site já está assim." });
    } catch (e) {
      setRecado({ erro: true, texto: textoDoErro(e) });
    }
    setSalvando(false);
  }
  return (
    <PaginasDoSite value={paginas}>
      <div className="aparencia moldura">
        <form className="formulario" onSubmit={(e) => void salvar(e)}>
          {children(aparencia, (campos) => { setAparencia({ ...aparencia, ...campos }); setRecado(undefined); })}
          <div className="moldura-salvar">
            <button className="botao principal" disabled={salvando || !mudou}>{salvando ? "Salvando…" : "Salvar e pôr no ar"}</button>
            {recado ? <p className={recado.erro ? "estado-erro" : "discreto"} role={recado.erro ? "alert" : "status"}>{recado.texto}</p> : mudou && <p className="discreto">Mudanças ainda não salvas.</p>}
          </div>
        </form>
        <PreviaDoSite>
          <MolduraDoSite site={site} aparencia={aparencia}>{inicio && <PaginaDoSite conteudo={inicio} tipo="inicio" site={site} />}</MolduraDoSite>
        </PreviaDoSite>
      </div>
    </PaginasDoSite>
  );
}

const Marcar = ({ valor, aoMudar, children }: { valor: boolean; aoMudar: (v: boolean) => void; children: ReactNode }) =>
  <label className="marcar"><input type="checkbox" checked={valor} onChange={(e) => aoMudar(e.target.checked)} /> <span>{children}</span></label>;

/** Uma lista de cartões que abrem para editar, com setas para mudar a ordem. */
function Cartoes<T>({ itens, nome, sobre, aberto, aoAbrir, aoMudar, children }: {
  itens: T[]; nome: (item: T) => string; sobre: (item: T) => string; aberto?: number; aoAbrir: (i?: number) => void; aoMudar: (itens: T[]) => void;
  children: (item: T, mudar: (campos: Partial<T>) => void) => ReactNode;
}) {
  const mover = (i: number, passo: 1 | -1) => {
    aoMudar(itens.with(i, itens[i + passo]!).with(i + passo, itens[i]!));
    if (aberto !== undefined) aoAbrir(aberto === i ? i + passo : aberto === i + passo ? i : aberto);
  };
  return (
    <ol className="editor-blocos">
      {itens.map((item, i) => (
        <li key={i} className="topico">
          <div className="topico-topo">
            <button type="button" className="topico-resumo" aria-expanded={aberto === i} onClick={() => aoAbrir(aberto === i ? undefined : i)}>
              <span className="topico-textos"><strong>{nome(item)}</strong><span className="discreto miudo">{sobre(item)}</span></span>
            </button>
            <button type="button" className="botao-icone" aria-label={`Subir ${nome(item)}`} disabled={!i} onClick={() => mover(i, -1)}><Icone nome="subir" /></button>
            <button type="button" className="botao-icone" aria-label={`Descer ${nome(item)}`} disabled={i === itens.length - 1} onClick={() => mover(i, 1)}><Icone nome="descer" /></button>
            <button type="button" className="botao-icone" aria-label={`Tirar ${nome(item)}`} onClick={() => { aoAbrir(undefined); aoMudar(itens.toSpliced(i, 1)); }}><Icone nome="lixeira" /></button>
          </div>
          {aberto === i && <div className="topico-campos">{children(item, (campos) => aoMudar(itens.with(i, { ...item, ...campos })))}</div>}
        </li>
      ))}
    </ol>
  );
}

const DO_SITE: Record<string, string> = { "/site": "Início", "/site#cultos": "Cultos", "/site#agenda": "Agenda", "/site#contato": "Contato", "/site/noticias": "Notícias", "/site/pregacoes": "Pregações" };

function EditarMenu({ a, mudar, site }: { a: Aparencia; mudar: Mudar; site: Site }) {
  const id = useId();
  const [aberto, setAberto] = useState<number>();
  const automatico = menuAutomatico(site, a.secoes_no_menu);
  if (!a.menu) {
    return (
      <fieldset className="grupo">
        <legend>Menu</legend>
        <p>O menu se monta sozinho, com as páginas marcadas "Mostrar no menu"{automatico.length ? <>: <strong>{automatico.map((i) => i.texto).join(", ")}</strong>.</> : "."}</p>
        <Marcar valor={a.secoes_no_menu} aoMudar={(secoes_no_menu) => mudar({ secoes_no_menu })}>Incluir os trechos da página inicial (Cultos, Agenda, Contato)</Marcar>
        <div className="dialogo-acoes inicio"><button type="button" className="botao" onClick={() => mudar({ menu: automatico })}><Icone nome="pincel" /> Montar o menu do meu jeito</button></div>
      </fieldset>
    );
  }
  const { menu } = a;
  const usados = new Set(menu.flatMap((i) => [i.link, ...i.itens.map((x) => x.link)]));
  function adicionar(novo: Pick<ItemDoMenuDoSite, "texto" | "link">) {
    mudar({ menu: [...menu, { ...novo, itens: [] }] });
    setAberto(menu.length);
  }
  return (
    <fieldset className="grupo">
      <legend>Menu</legend>
      <p className="discreto miudo">Toque em um item para mudar o nome, o destino ou criar um submenu. As setas mudam a ordem. O que não couber na linha vai para "Mais".</p>
      <Cartoes itens={menu} aberto={aberto} aoAbrir={setAberto} aoMudar={(novo) => mudar({ menu: novo })}
        nome={(i) => i.texto || "Sem nome"} sobre={(i) => (i.itens.length ? `Submenu: ${i.itens.map((x) => x.texto || "sem nome").join(", ")}` : i.link || "Sem destino: não aparece")}>
        {(item, um) => (
          <>
            <Linha rotulo="Nome no menu" valor={item.texto} max={40} aoMudar={(texto) => um({ texto })} />
            <CampoLink valor={item.link} aoMudar={(link) => um({ link })} />
            <div className="moldura-submenu">
              <span className="rotulo">Submenu</span>
              <Itens nome="Item do submenu" itens={item.itens} max={12} novo={{ texto: "", link: "" }} aoMudar={(itens) => um({ itens })}>
                {(x, dentro) => <><Linha rotulo="Nome" valor={x.texto} max={40} aoMudar={(texto) => dentro({ texto })} /><CampoLink valor={x.link} aoMudar={(link) => dentro({ link })} /></>}
              </Itens>
            </div>
          </>
        )}
      </Cartoes>
      {menu.length < 14 && (
        <div>
          <label htmlFor={`${id}-novo`}>Adicionar ao menu</label>
          <NovoItem id={`${id}-novo`} usados={usados} aoEscolher={adicionar} />
        </div>
      )}
      <div className="dialogo-acoes inicio"><Confirmar rotulo="Voltar ao menu automático" pergunta="O menu volta a se montar sozinho, com as páginas marcadas 'Mostrar no menu'. Os nomes, a ordem e os submenus que você montou somem ao salvar." aoConfirmar={() => { setAberto(undefined); mudar({ menu: null }); }} /></div>
    </fieldset>
  );
}

function NovoItem({ id, usados, aoEscolher }: { id: string; usados: Set<string>; aoEscolher: (novo: { texto: string; link: string }) => void }) {
  return (
    <PaginasDoSite.Consumer>
      {(paginas) => {
        const livres = paginas.filter((p) => p.tipo === "pagina" && !usados.has(`/site/${p.slug}`));
        return (
          <select id={id} value="" onChange={(e) => {
            const link = e.target.value;
            const pagina = livres.find((p) => link === `/site/${p.slug}`);
            aoEscolher(link === "vazio" ? { texto: "", link: "" } : { texto: (pagina?.titulo ?? DO_SITE[link]!).slice(0, 40), link });
          }}>
            <option value="" disabled>Escolha uma página ou um link…</option>
            {livres.length > 0 && <optgroup label="Páginas fora do menu">{livres.map((p) => <option key={p.id} value={`/site/${p.slug}`}>{p.titulo}{p.no_ar ? "" : " (rascunho)"}</option>)}</optgroup>}
            <optgroup label="Do site">{Object.entries(DO_SITE).filter(([l]) => !usados.has(l)).map(([l, nome]) => <option key={l} value={l}>{nome}</option>)}</optgroup>
            <option value="vazio">Outro link ou item com submenu…</option>
          </select>
        );
      }}
    </PaginasDoSite.Consumer>
  );
}

export function TelaCabecalho() {
  const site = useSite();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Cabeçalho e menu" sobre="O topo que aparece em todas as páginas do site. O que você salvar aqui vai ao ar na hora." acoes={<Link className="botao" to="/site">Ver o site</Link>} />
      {!site ? <p className="discreto">Carregando…</p> : (
        <EditarMoldura site={site} chaves={["cabecalho", "menu", "secoes_no_menu"]} comPagina>
          {(a, mudar) => {
            const cabecalho = (campos: Partial<Aparencia["cabecalho"]>) => mudar({ cabecalho: { ...a.cabecalho, ...campos } });
            return (
              <>
                <CampoLogo site={site} />
                <EditarMenu a={a} mudar={mudar} site={site} />
                <fieldset className="grupo">
                  <legend>Botão em destaque</legend>
                  <Linha rotulo="Texto" valor={a.cabecalho.botao.texto} max={24} dica="Vazio, o botão some" aoMudar={(texto) => cabecalho({ botao: { ...a.cabecalho.botao, texto } })} />
                  <CampoLink valor={a.cabecalho.botao.link} aoMudar={(link) => cabecalho({ botao: { ...a.cabecalho.botao, link } })} />
                  <p className="discreto miudo">Se trocar o "Entrar", os membros continuam entrando pelo link "Área de membros", no rodapé.</p>
                </fieldset>
                <fieldset className="grupo">
                  <legend>Faixa acima do menu</legend>
                  <Marcar valor={a.cabecalho.faixa} aoMudar={(faixa) => cabecalho({ faixa })}>Mostrar a faixa</Marcar>
                  {a.cabecalho.faixa && (
                    <>
                      <Linha rotulo="Aviso" valor={a.cabecalho.aviso} max={120} dica="Vazio, mostra o próximo culto" aoMudar={(aviso) => cabecalho({ aviso })} />
                      {a.cabecalho.aviso && <CampoLink valor={a.cabecalho.aviso_link} aoMudar={(aviso_link) => cabecalho({ aviso_link })} />}
                    </>
                  )}
                </fieldset>
              </>
            );
          }}
        </EditarMoldura>
      )}
    </main>
  );
}

const BLOCOS_DO_RODAPE: Record<ColunaDoRodape["tipo"], { nome: string; sobre: string; novo: ColunaDoRodape }> = {
  links: { nome: "Lista de links", sobre: "Páginas do site ou endereços de fora", novo: { tipo: "links", titulo: "Links", itens: [{ texto: "", link: "" }] } },
  texto: { nome: "Texto", sobre: "Um recado, os dados da igreja…", novo: { tipo: "texto", titulo: "", texto: "" } },
  horarios: { nome: "Horários dos cultos", sobre: "Vêm de Horários e contatos", novo: { tipo: "horarios", titulo: "Horários" } },
  contato: { nome: "Contato", sobre: "Vem de Horários e contatos", novo: { tipo: "contato", titulo: "Contato" } },
  noticias: { nome: "Últimas notícias", sobre: "As três mais recentes", novo: { tipo: "noticias", titulo: "Notícias" } },
  eventos: { nome: "Próximos eventos", sobre: "Os três próximos da agenda", novo: { tipo: "eventos", titulo: "Agenda" } },
};
/** O bloco está certo, mas ainda não há o que mostrar. */
const vazio = (c: ColunaDoRodape, site: Site) =>
  (c.tipo === "horarios" && !site.horarios.length) || (c.tipo === "contato" && !site.endereco && !site.whatsapp && !site.email) || (c.tipo === "noticias" && !site.noticias.length) || (c.tipo === "eventos" && !site.eventos.length);

function EditarColunas({ a, mudar, site }: { a: Aparencia; mudar: Mudar; site: Site }) {
  const id = useId();
  const [aberto, setAberto] = useState<number>();
  const dados = <Link to="/administracao/site/dados">Horários e contatos</Link>;
  if (!a.colunas) {
    return (
      <fieldset className="grupo">
        <legend>Blocos do rodapé</legend>
        <p>Eles se montam sozinhos: os links do menu, os horários e os contatos. Horários e contatos só aparecem depois de preenchidos em {dados}.</p>
        <div className="dialogo-acoes inicio"><button type="button" className="botao" onClick={() => mudar({ colunas: colunasAutomaticas(site, a) })}><Icone nome="pincel" /> Montar os blocos do meu jeito</button></div>
      </fieldset>
    );
  }
  const { colunas } = a;
  return (
    <fieldset className="grupo">
      <legend>Blocos do rodapé</legend>
      <p className="discreto miudo">Toque em um bloco para editar. As setas mudam a ordem.</p>
      <Cartoes itens={colunas} aberto={aberto} aoAbrir={setAberto} aoMudar={(novas) => mudar({ colunas: novas })}
        nome={(c) => c.titulo || BLOCOS_DO_RODAPE[c.tipo].nome} sobre={(c) => (vazio(c, site) ? "Ainda sem dados: não aparece" : BLOCOS_DO_RODAPE[c.tipo].nome)}>
        {(c, um) => (
          <>
            <Linha rotulo="Título" valor={c.titulo} max={40} aoMudar={(titulo) => um({ titulo })} />
            {c.tipo === "links" && (
              <Itens nome="Link" itens={c.itens} max={14} novo={{ texto: "", link: "" }} aoMudar={(itens) => um({ itens } as Partial<ColunaDoRodape>)}>
                {(x, dentro) => <><Linha rotulo="Nome" valor={x.texto} max={40} aoMudar={(texto) => dentro({ texto })} /><CampoLink valor={x.link} aoMudar={(link) => dentro({ link })} /></>}
              </Itens>
            )}
            {c.tipo === "texto" && <Texto rotulo="Texto" valor={c.texto} max={600} linhas={5} aoMudar={(texto) => um({ texto } as Partial<ColunaDoRodape>)} />}
            {(c.tipo === "horarios" || c.tipo === "contato") && <p className="discreto miudo">Os dados vêm de {dados}.</p>}
            {c.tipo === "eventos" && <p className="discreto miudo">Vêm da agenda: os eventos marcados "Mostrar no site".</p>}
          </>
        )}
      </Cartoes>
      {colunas.length < 6 && (
        <div>
          <label htmlFor={`${id}-novo`}>Adicionar bloco</label>
          <select id={`${id}-novo`} value="" onChange={(e) => { mudar({ colunas: [...colunas, structuredClone(BLOCOS_DO_RODAPE[e.target.value as ColunaDoRodape["tipo"]].novo)] }); setAberto(colunas.length); }}>
            <option value="" disabled>Escolha o tipo…</option>
            {Object.entries(BLOCOS_DO_RODAPE).map(([tipo, b]) => <option key={tipo} value={tipo}>{b.nome}: {b.sobre}</option>)}
          </select>
        </div>
      )}
      <div className="dialogo-acoes inicio"><Confirmar rotulo="Voltar aos blocos automáticos" pergunta="Os blocos voltam a se montar sozinhos. Os que você montou somem ao salvar." aoConfirmar={() => { setAberto(undefined); mudar({ colunas: null }); }} /></div>
    </fieldset>
  );
}

export function TelaRodape() {
  const site = useSite();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Rodapé" sobre="O fim de todas as páginas do site. O que você salvar aqui vai ao ar na hora." acoes={<Link className="botao" to="/site">Ver o site</Link>} />
      {!site ? <p className="discreto">Carregando…</p> : (
        <EditarMoldura site={site} chaves={["rodape", "frase", "colunas", "redes_no_rodape", "direitos"]}>
          {(a, mudar) => (
            <>
              <fieldset className="grupo">
                <legend>Parte de cima</legend>
                <Texto rotulo="Texto embaixo do nome da igreja" valor={a.rodape} max={300} dica="Vazio, mostra a apresentação da igreja" aoMudar={(rodape) => mudar({ rodape })} />
                <Texto rotulo="Frase ou versículo" valor={a.frase.texto} max={300} dica="Vazio, não aparece" aoMudar={(texto) => mudar({ frase: { ...a.frase, texto } })} />
                <Linha rotulo="Referência" valor={a.frase.referencia} max={80} dica="Salmos 122:1" aoMudar={(referencia) => mudar({ frase: { ...a.frase, referencia } })} />
              </fieldset>
              <EditarColunas a={a} mudar={mudar} site={site} />
              <fieldset className="grupo">
                <legend>Última linha</legend>
                <Linha rotulo="Depois do ano e do nome da igreja" valor={a.direitos} max={160} dica="Todos os direitos reservados." aoMudar={(direitos) => mudar({ direitos })} />
                <Marcar valor={a.redes_no_rodape} aoMudar={(redes_no_rodape) => mudar({ redes_no_rodape })}>Mostrar as redes sociais</Marcar>
                <p className="discreto miudo">As redes vêm de <Link to="/administracao/site/dados">Horários e contatos</Link>.</p>
              </fieldset>
            </>
          )}
        </EditarMoldura>
      )}
    </main>
  );
}
