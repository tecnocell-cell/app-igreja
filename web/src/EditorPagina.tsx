import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { api, textoDoErro, type BlocoDoSite, type ConteudoDoSite, type PaginaAberta, type PaginaNaLista, type TipoDeBloco } from "./api";
import { CamposDoBloco, PaginasDoSite } from "./CamposDoBloco";
import { AreaTexto, Dialogo, Icone } from "./componentes";
import { Confirmar } from "./Igreja";
import { CampoImagem } from "./ImagensSite";
import { novoBloco, porImagem, TIPOS_DE_BLOCO, type ImagemParaPor } from "./modelosDoSite";
import { enderecoDaPagina } from "./PainelSite";
import { PreviaDoSite } from "./PreviaDoSite";
import { VersoesDaPagina } from "./VersoesDaPagina";
import { MolduraDoSite, recarregarSite, useSite } from "./Site";
import { PaginaDoSite } from "./SiteBlocos";

interface Edicao { conteudo: ConteudoDoSite; slug: string; no_menu: boolean }
const edicaoDe = (p: PaginaAberta): Edicao => ({ conteudo: p.rascunho, slug: p.slug, no_menu: p.no_menu });

/** O editor de uma página do site: os blocos de um lado, a prévia do outro. */
export function EditorPagina({ id }: { id: string }) {
  const ir = useNavigate();
  const { state } = useLocation();
  const site = useSite();
  const [pagina, setPagina] = useState<PaginaAberta>();
  const [paginas, setPaginas] = useState<PaginaNaLista[]>([]);
  const [edicao, setEdicao] = useState<Edicao>();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [recado, setRecado] = useState("");
  const [parte, setParte] = useState<"blocos" | "pagina" | "versoes">("blocos");
  const [aberto, setAberto] = useState<string>();
  const [vendo, setVendo] = useState(false);
  /** A versão antiga que está no editor, até salvar. */
  const [versaoAberta, setVersaoAberta] = useState("");
  const [adicionando, setAdicionando] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const painel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controle = new AbortController();
    api.abrirPagina(id, controle.signal).then(
      (p) => {
        setPagina(p);
        const pedida = (state as { imagem?: ImagemParaPor } | null)?.imagem;
        if (!pedida) return setEdicao(edicaoDe(p));
        const { conteudo, bloco } = porImagem(p.rascunho, p.tipo === "inicio", pedida);
        setEdicao({ ...edicaoDe(p), conteudo });
        if (bloco) setAberto(bloco);
        else setParte("pagina");
        // Recarregar a página não pode pôr a foto outra vez.
        void ir(".", { replace: true, state: null });
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    api.paginas(controle.signal).then(setPaginas, () => {
      // Só alimenta a lista de destinos dos botões; ainda dá para digitar o endereço.
    });
    return () => controle.abort();
  }, [id]);

  const mudou = useMemo(() => !!pagina && !!edicao && JSON.stringify(edicao) !== JSON.stringify(edicaoDe(pagina)), [pagina, edicao]);
  useEffect(() => {
    if (!mudou) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", segurar);
    return () => window.removeEventListener("beforeunload", segurar);
  }, [mudou]);
  useEffect(() => {
    if (aberto) painel.current?.querySelector(`[data-editar="${aberto}"]`)?.scrollIntoView({ block: "nearest" });
    // A prévia acompanha o bloco aberto. No celular ela está escondida, e nada rola.
    if (aberto) document.querySelector(`.previa-folha [data-bloco="${aberto}"]`)?.scrollIntoView({ block: "nearest" });
  }, [aberto]);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!pagina || !edicao || !site) {
    return (
      <main className="pagina vazio">
        {erro ? <><h1>{erro}</h1><Link className="botao" to="/administracao/site">Ver as páginas</Link></> : <p className="discreto">Carregando…</p>}
      </main>
    );
  }

  const { conteudo } = edicao;
  const lista = pagina.tipo === "noticia" ? { para: "/administracao/site/noticias", nome: "Notícias" } : { para: "/administracao/site", nome: "Páginas" };
  const mudarConteudo = (campos: Partial<ConteudoDoSite>) => {
    setEdicao({ ...edicao, conteudo: { ...conteudo, ...campos } });
    setRecado("");
  };
  const mudarBlocos = (blocos: BlocoDoSite[]) => mudarConteudo({ blocos });
  const mover = (de: number, para: number) => mudarBlocos(arrayMove(conteudo.blocos, de, para));

  async function salvar(publicar: boolean) {
    setSalvando(true);
    setErro("");
    try {
      const nova = await api.salvarPagina(id, { conteudo, publicar, ...(pagina!.tipo !== "inicio" && { slug: edicao!.slug, no_menu: edicao!.no_menu }) });
      setPagina(nova);
      setEdicao(edicaoDe(nova));
      setRecado(publicar ? "Publicado" : "Rascunho salvo");
      setVersaoAberta("");
      recarregarSite();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setSalvando(false);
    }
  }
  async function tirarDoAr() {
    setErro("");
    try {
      await api.tirarPaginaDoAr(id);
      setPagina({ ...pagina!, no_ar: false, alterada: false, publicado: null });
      setRecado("Fora do ar");
      recarregarSite();
    } catch (e) {
      setErro(textoDoErro(e));
    }
  }
  function adicionar(tipo: TipoDeBloco) {
    const novo = novoBloco(tipo);
    // Entra depois do bloco que está aberto ou no fim.
    const i = conteudo.blocos.findIndex((b) => b.id === aberto);
    mudarBlocos(conteudo.blocos.toSpliced(i < 0 ? conteudo.blocos.length : i + 1, 0, novo));
    setAberto(novo.id);
    setAdicionando(false);
  }
  function soltar({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const onde = (x: unknown) => conteudo.blocos.findIndex((b) => b.id === x);
    mover(onde(active.id), onde(over.id));
  }
  const estado = salvando ? "Salvando…" : mudou ? "Mudanças não salvas" : recado || (!pagina.no_ar ? "Rascunho" : pagina.alterada ? "Há mudanças por publicar" : "No ar");

  return (
    <div className="editor-site">
      <header className="barra">
        <Link className="voltar" to={lista.para} onClick={(e) => { if (mudou) { e.preventDefault(); setSaindo(true); } }}><Icone nome="voltar" /> {lista.nome}</Link>
        <span className="estado" role="status">{estado}</span>
        {pagina.no_ar && <Link className="botao so-largo" to={enderecoDaPagina(pagina)} target="_blank">Ver no site</Link>}
        <button type="button" className="botao" disabled={salvando || !mudou} onClick={() => void salvar(false)}><span className="so-largo">Salvar rascunho</span><span className="so-estreito">Salvar</span></button>
        <button type="button" className="botao principal" disabled={salvando || (pagina.no_ar && !pagina.alterada && !mudou)} onClick={() => void salvar(true)}>Publicar</button>
      </header>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {versaoAberta && mudou && <p className="aviso versao-aberta" role="status">Você está vendo a versão de {versaoAberta}. Toque em Publicar para ela voltar ao ar.</p>}
      <div className="editor-alternar abas">
        <button type="button" aria-pressed={!vendo} onClick={() => setVendo(false)}>Editar</button>
        <button type="button" aria-pressed={vendo} onClick={() => setVendo(true)}>Ver como fica</button>
      </div>
      <main className={vendo ? "editor-corpo vendo" : "editor-corpo"}>
        <div className="editor-painel" ref={painel}>
          <h1>{pagina.tipo === "inicio" ? "Página inicial" : conteudo.titulo || "Sem título"}</h1>
          <div className="abas-pagina" role="group" aria-label="O que editar">
            <button type="button" aria-current={parte === "blocos" ? "true" : undefined} onClick={() => setParte("blocos")}>Blocos</button>
            <button type="button" aria-current={parte === "pagina" ? "true" : undefined} onClick={() => setParte("pagina")}>{pagina.tipo === "noticia" ? "Notícia" : "Página"}</button>
            <button type="button" aria-current={parte === "versoes" ? "true" : undefined} onClick={() => setParte("versoes")}>Versões</button>
          </div>
          <PaginasDoSite value={paginas}>
            {parte === "versoes" ? (
              <VersoesDaPagina id={id} versaoAtual={pagina.atualizado_em} mudou={mudou}
                aoAbrir={(versao, nome) => { mudarConteudo(versao); setAberto(undefined); setErro(""); setRecado(""); setVersaoAberta(nome); }} />
            ) : parte === "blocos" ? (
              <>
                <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={soltar}
                  accessibility={{ screenReaderInstructions: { draggable: "Pressione espaço para pegar o bloco, setas para mover, espaço para soltar e Esc para cancelar." } }}>
                  <SortableContext items={conteudo.blocos.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                    <ol className="editor-blocos">
                      {conteudo.blocos.map((b, i) => (
                        <CartaoDoBloco key={b.id} b={b} posicao={i} total={conteudo.blocos.length} aberto={aberto === b.id}
                          aoAlternar={() => setAberto(aberto === b.id ? undefined : b.id)}
                          aoMudar={(novo) => mudarBlocos(conteudo.blocos.map((x) => (x.id === b.id ? novo : x)))}
                          aoMover={(para) => mover(i, para)}
                          aoExcluir={() => mudarBlocos(conteudo.blocos.filter((x) => x.id !== b.id))} />
                      ))}
                    </ol>
                  </SortableContext>
                </DndContext>
                <button type="button" className="botao" disabled={conteudo.blocos.length >= 40} onClick={() => setAdicionando(true)}><Icone nome="mais" /> Adicionar bloco</button>
                <p className="discreto miudo">O topo e o fim são iguais em todas as páginas. Mude em <Link to="/administracao/site/cabecalho" target="_blank">Cabeçalho e menu</Link> ou <Link to="/administracao/site/rodape" target="_blank">Rodapé</Link>.</p>
              </>
            ) : (
              <div className="formulario">
                {pagina.tipo !== "inicio" && (
                  <>
                    <div>
                      <label htmlFor="p-titulo">Título</label>
                      <input id="p-titulo" maxLength={160} value={conteudo.titulo} onChange={(e) => mudarConteudo({ titulo: e.target.value })} />
                    </div>
                    <div>
                      <label htmlFor="p-slug">Endereço</label>
                      <input id="p-slug" maxLength={80} autoComplete="off" autoCapitalize="none" spellCheck={false} value={edicao.slug}
                        onChange={(e) => setEdicao({ ...edicao, slug: e.target.value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-") })}
                        onBlur={() => setEdicao({ ...edicao, slug: edicao.slug.replace(/^-+|-+$/g, "") || pagina.slug })} />
                      <p className="discreto miudo">{enderecoDaPagina({ tipo: pagina.tipo, slug: edicao.slug })}{pagina.no_ar && ". Ao salvar um endereço novo, os links antigos para esta página deixam de abrir."}</p>
                    </div>
                  </>
                )}
                <div>
                  <label htmlFor="p-resumo">Resumo</label>
                  <AreaTexto id="p-resumo" maxLength={300} valor={conteudo.resumo} aoMudar={(resumo) => mudarConteudo({ resumo })} />
                  <p className="discreto miudo">Aparece {pagina.tipo !== "inicio" && "embaixo do título e "}quando alguém compartilha o link no WhatsApp.</p>
                </div>
                <CampoImagem rotulo={pagina.tipo === "inicio" ? "Imagem ao compartilhar o link" : pagina.tipo === "pagina" ? "Foto atrás do título" : "Imagem do topo"} valor={conteudo.capa} aoMudar={(capa) => mudarConteudo({ capa })} />
                {pagina.tipo === "pagina" && site.aparencia.menu && <p className="discreto miudo">O menu foi montado à mão. Para pôr ou tirar esta página, abra <Link to="/administracao/site/cabecalho" target="_blank">Cabeçalho e menu</Link>.</p>}
                {pagina.tipo === "pagina" && !site.aparencia.menu && (
                  <label className="marcar"><input type="checkbox" checked={edicao.no_menu} onChange={(e) => setEdicao({ ...edicao, no_menu: e.target.checked })} /> <span>Mostrar no menu do site</span></label>
                )}
                {pagina.publicado && (pagina.alterada || mudou) && (
                  <div className="dialogo-acoes inicio"><Confirmar rotulo="Voltar ao que está no ar" pergunta="Descartar as mudanças e voltar ao texto publicado? Depois é só salvar." aoConfirmar={() => mudarConteudo(pagina.publicado!)} /></div>
                )}
                {pagina.no_ar && pagina.tipo !== "inicio" && (
                  <div className="dialogo-acoes inicio"><Confirmar rotulo="Tirar do ar" pergunta="Os visitantes deixam de ver esta página. O rascunho continua guardado." aoConfirmar={() => void tirarDoAr()} /></div>
                )}
              </div>
            )}
          </PaginasDoSite>
        </div>
        <PreviaDoSite aoEscolher={(bloco) => { setParte("blocos"); setAberto(bloco); setVendo(false); }}>
          <MolduraDoSite site={site}><PaginaDoSite conteudo={conteudo} tipo={pagina.tipo} slug={pagina.slug} data={pagina.publicado_em} site={site} /></MolduraDoSite>
        </PreviaDoSite>
      </main>

      {adicionando && (
        <Dialogo rotulo="Adicionar bloco" classe="dialogo-largo" aoFechar={() => setAdicionando(false)}>
          <h2>Adicionar bloco</h2>
          <ul className="escolher-bloco">
            {(Object.keys(TIPOS_DE_BLOCO) as TipoDeBloco[]).map((t) => (
              <li key={t}><button type="button" onClick={() => adicionar(t)}><Icone nome={TIPOS_DE_BLOCO[t].icone} /><span><strong>{TIPOS_DE_BLOCO[t].nome}</strong><span className="discreto">{TIPOS_DE_BLOCO[t].sobre}</span></span></button></li>
            ))}
          </ul>
          <div className="dialogo-acoes"><button type="button" className="botao" onClick={() => setAdicionando(false)}>Cancelar</button></div>
        </Dialogo>
      )}
      {saindo && (
        <Dialogo rotulo="Mudanças não salvas" aoFechar={() => setSaindo(false)}>
          <h2>Sair sem salvar?</h2>
          <p>As últimas mudanças desta página ainda não foram salvas.</p>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setSaindo(false)}>Continuar editando</button>
            <button type="button" className="botao perigo" onClick={() => void ir(lista.para)}>Sair sem salvar</button>
          </div>
        </Dialogo>
      )}
    </div>
  );
}

function CartaoDoBloco({ b, posicao, total, aberto, aoAlternar, aoMudar, aoMover, aoExcluir }: {
  b: BlocoDoSite; posicao: number; total: number; aberto: boolean;
  aoAlternar: () => void; aoMudar: (b: BlocoDoSite) => void; aoMover: (para: number) => void; aoExcluir: () => void;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: b.id });
  const tipo = TIPOS_DE_BLOCO[b.tipo];
  const nome = b.titulo ? `${tipo.nome}: ${b.titulo}` : tipo.nome;
  return (
    <li ref={setNodeRef} data-editar={b.id} className={`topico${isDragging ? " arrastando" : ""}`} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <div className="topico-topo">
        <button type="button" ref={setActivatorNodeRef} className="botao-icone alca" {...attributes} {...listeners} aria-label={`Arrastar ${nome}`}><Icone nome="arrastar" /></button>
        <button type="button" className="topico-resumo" aria-expanded={aberto} onClick={aoAlternar}>
          <Icone nome={tipo.icone} />
          <span className="topico-textos"><strong>{tipo.nome}</strong>{b.titulo && <span className="discreto">{b.titulo}</span>}</span>
        </button>
        <Icone nome={aberto ? "descer" : "avancar"} />
      </div>
      {aberto && (
        <div className="topico-campos">
          <CamposDoBloco b={b} aoMudar={aoMudar} />
          <div className="bloco-acoes">
            <button type="button" className="botao-icone" disabled={posicao === 0} aria-label={`Subir ${nome}`} onClick={() => aoMover(posicao - 1)}><Icone nome="subir" /></button>
            <button type="button" className="botao-icone" disabled={posicao === total - 1} aria-label={`Descer ${nome}`} onClick={() => aoMover(posicao + 1)}><Icone nome="descer" /></button>
            <Confirmar rotulo="Tirar bloco" pergunta={`Tirar o bloco "${nome}" da página?`} aoConfirmar={aoExcluir} />
          </div>
        </div>
      )}
    </li>
  );
}
