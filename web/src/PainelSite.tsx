import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, textoDoErro, type Aparencia, type ImagemDoSite, type PaginaNaLista, type PaginaPublica, type Tema } from "./api";
import { Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { FormularioDados } from "./FormularioDados";
import { Confirmar } from "./Igreja";
import { BotaoEnviarImagem } from "./ImagensSite";
import { MODELOS, noticiaVazia, type ImagemParaPor, type LugarDaImagem } from "./modelosDoSite";
import { PreviaDoSite } from "./PreviaDoSite";
import { MolduraDoSite, recarregarSite, useSite } from "./Site";
import { enderecoDaImagem, PaginaDoSite } from "./SiteBlocos";
import { TEMAS } from "./temas";

/* O painel do site: páginas, notícias, imagens, aparência e os dados da igreja. Só para o pastor presidente. */

const data = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

/** Uma lista do servidor que se lê de novo depois de cada mudança. */
function useLista<T>(buscar: (signal: AbortSignal) => Promise<T[]>) {
  const [lista, setLista] = useState<T[]>();
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    buscar(controle.signal).then(setLista, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, [versao]);
  const fazer = useCallback(async (acao: () => Promise<unknown>) => {
    setErro("");
    try {
      await acao();
      // O menu e as notícias do site podem ter mudado.
      recarregarSite();
    } catch (e) {
      setErro(textoDoErro(e));
    }
    setVersao((n) => n + 1);
  }, []);
  return { lista, erro, setErro, fazer };
}

export const enderecoDaPagina = (p: Pick<PaginaNaLista, "tipo" | "slug">) =>
  p.tipo === "inicio" ? "/site" : p.tipo === "noticia" ? `/site/noticias/${p.slug}` : `/site/${p.slug}`;

function Situacao({ p }: { p: PaginaNaLista }) {
  if (!p.no_ar) return <span className="etiqueta">Rascunho</span>;
  return <><span className="etiqueta no-ar">No ar</span>{p.alterada && <span className="etiqueta alerta">Mudanças por publicar</span>}</>;
}

type NomeDeIcone = Parameters<typeof Icone>[0]["nome"];
const PARTES: { para: string; nome: string; sobre: string; icone: NomeDeIcone }[] = [
  { para: "/administracao/site/cabecalho", nome: "Cabeçalho e menu", sobre: "Logotipo, menu, botão e aviso", icone: "menu" },
  { para: "/administracao/site/rodape", nome: "Rodapé", sobre: "Textos, blocos e links do fim", icone: "ajustes" },
  { para: "/administracao/site/pregacoes", nome: "Pregações", sobre: "Vídeos e áudios das mensagens", icone: "video" },
  { para: "/administracao/site/dados", nome: "Horários e contatos", sobre: "Cultos, endereço e redes", icone: "relogio" },
  { para: "/administracao/site/imagens", nome: "Imagens", sobre: "Enviar fotos e ver onde estão", icone: "imagem" },
  { para: "/administracao/site/aparencia", nome: "Tema e cores", sobre: "O desenho do site inteiro", icone: "pincel" },
];
/** A cópia nasce como rascunho, fora do menu. */
async function duplicar(id: string) {
  const { rascunho } = await api.abrirPagina(id);
  await api.novaPagina({ tipo: "pagina", conteudo: { ...rascunho, titulo: `${rascunho.titulo.slice(0, 150)} (cópia)` }, no_menu: false });
}

export function TelaPaginas() {
  const { lista, erro, fazer } = useLista(api.paginas);
  const [nova, setNova] = useState(false);
  const paginas = lista?.filter((p) => p.tipo !== "noticia") ?? [];
  const menu = useSite()?.aparencia.menu;
  const noMenu = menu && new Set(menu.flatMap((i) => [i.link, ...i.itens.map((x) => x.link)]));
  const soltas = paginas.filter((p) => p.tipo === "pagina");
  function mover(p: PaginaNaLista, passo: 1 | -1) {
    const ids = soltas.map((x) => x.id);
    const i = ids.indexOf(p.id);
    ids.splice(i + passo, 0, ...ids.splice(i, 1));
    void fazer(() => api.ordenarPaginas(ids));
  }
  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo="Páginas"
        sobre="Toque em Editar para mudar os textos, as fotos e os blocos de cada página."
        acoes={<><Link className="botao" to="/exemplo">Ver um exemplo</Link><Link className="botao" to="/site">Ver o site</Link><button type="button" className="botao principal" onClick={() => setNova(true)}><Icone nome="mais" /> Nova página</button></>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <nav aria-label="Outras partes do site">
        <ul className="onde-mudar">
          {PARTES.map((p) => <li key={p.para}><Link to={p.para}><Icone nome={p.icone} /><span><strong>{p.nome}</strong><span className="discreto">{p.sobre}</span></span></Link></li>)}
        </ul>
      </nav>
      {!lista ? !erro && <p className="discreto">Carregando…</p> : (
        <table className="tabela">
          <thead><tr><th>Página</th><th>Situação</th><th>Menu</th><th><span className="so-leitor">Ações</span></th></tr></thead>
          <tbody>
            {paginas.map((p) => (
              <tr key={p.id}>
                <td><Link to={`/administracao/site/editar/${p.id}`}>{p.tipo === "inicio" ? "Página inicial" : p.titulo}</Link><br /><span className="discreto miudo">{enderecoDaPagina(p)}</span></td>
                <td><Situacao p={p} /></td>
                <td data-rotulo="Menu">{p.tipo === "inicio" ? "" : (noMenu ? noMenu.has(`/site/${p.slug}`) : p.no_menu) ? "Sim" : "Não"}</td>
                <td className="tabela-acoes">
                  <span className="acoes-em-linha">
                    {/* Com o menu montado à mão, a ordem das páginas não muda nada no site. */}
                    {p.tipo === "pagina" && !noMenu && (
                      <>
                        <button type="button" className="botao-icone" aria-label={`Subir ${p.titulo}`} disabled={soltas[0] === p} onClick={() => mover(p, -1)}><Icone nome="subir" /></button>
                        <button type="button" className="botao-icone" aria-label={`Descer ${p.titulo}`} disabled={soltas.at(-1) === p} onClick={() => mover(p, 1)}><Icone nome="descer" /></button>
                      </>
                    )}
                    {p.no_ar && <Link className="botao" to={enderecoDaPagina(p)} aria-label={`Ver ${p.titulo} no site`}>Ver</Link>}
                    {p.tipo === "pagina" && (
                      <>
                        <button type="button" className="botao" aria-label={`Duplicar ${p.titulo}`} onClick={() => void fazer(() => duplicar(p.id))}>Duplicar</button>
                        <Confirmar rotulo="Excluir" pergunta={`Excluir a página "${p.titulo}"? Não dá para desfazer.`} aoConfirmar={() => void fazer(() => api.excluirPagina(p.id))} />
                      </>
                    )}
                    <Link className="botao principal" to={`/administracao/site/editar/${p.id}`} aria-label={`Editar ${p.titulo}`}>Editar</Link>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {lista && !soltas.length && (
        <section className="paginas-prontas">
          <h2>Comece com o site pronto</h2>
          <p>Cria as páginas Quem somos, Ministérios, Sua primeira visita, Liderança, Contribua e Fotos. Depois é só trocar os textos e as fotos.</p>
          <button type="button" className="botao principal" onClick={() => void fazer(api.criarPaginasProntas)}>Criar as páginas</button>
        </section>
      )}
      {nova && <NovaPagina aoFechar={() => setNova(false)} />}
    </main>
  );
}

function NovaPagina({ aoFechar }: { aoFechar: () => void }) {
  const id = useId();
  const ir = useNavigate();
  const [titulo, setTitulo] = useState("");
  const [modelo, setModelo] = useState(1);
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);
  async function criar(evento: FormEvent) {
    evento.preventDefault();
    setCriando(true);
    try {
      const escolhido = MODELOS[modelo]!;
      const nova = await api.novaPagina({ tipo: "pagina", conteudo: escolhido.criar(titulo.trim() || (modelo ? "" : "Nova página")), no_menu: true });
      void ir(`/administracao/site/editar/${nova.id}`);
    } catch (e) {
      setErro(textoDoErro(e));
      setCriando(false);
    }
  }
  return (
    <Dialogo rotulo="Nova página" classe="dialogo-largo" aoFechar={aoFechar}>
      <h2>Nova página</h2>
      <form className="formulario" onSubmit={(e) => void criar(e)}>
        <div>
          <label htmlFor={`${id}-titulo`}>Título</label>
          <input id={`${id}-titulo`} maxLength={160} autoComplete="off" placeholder={modelo ? MODELOS[modelo]!.nome : "Nova página"} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <fieldset className="modelos">
          <legend>Comece por um modelo</legend>
          {MODELOS.map((m, i) => (
            <label key={m.nome}><input type="radio" name="modelo" checked={modelo === i} onChange={() => setModelo(i)} /><span><strong>{m.nome}</strong><span className="discreto">{m.sobre}</span></span></label>
          ))}
        </fieldset>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={criando}>Criar rascunho</button>
        </div>
      </form>
    </Dialogo>
  );
}

export function TelaNoticias() {
  const { lista, erro, setErro, fazer } = useLista(api.paginas);
  const ir = useNavigate();
  const noticias = lista?.filter((p) => p.tipo === "noticia");
  const nova = () =>
    api.novaPagina({ tipo: "noticia", conteudo: noticiaVazia("Nova notícia"), no_menu: false }).then((n) => ir(`/administracao/site/editar/${n.id}`), (e) => setErro(textoDoErro(e)));
  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo="Notícias"
        sobre="Novidades com data, da mais recente para a mais antiga. O site mostra a lista sozinho quando há alguma no ar."
        acoes={<button type="button" className="botao principal" onClick={() => void nova()}><Icone nome="mais" /> Nova notícia</button>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!noticias ? !erro && <p className="discreto">Carregando…</p> : !noticias.length ? <p className="discreto">Ainda não há notícias. A primeira pode contar o que aconteceu no último culto ou evento.</p> : (
        <table className="tabela">
          <thead><tr><th>Notícia</th><th>Situação</th><th>Publicada em</th><th><span className="so-leitor">Ações</span></th></tr></thead>
          <tbody>
            {noticias.map((p) => (
              <tr key={p.id}>
                <td><Link to={`/administracao/site/editar/${p.id}`}>{p.titulo}</Link></td>
                <td><Situacao p={p} /></td>
                <td data-rotulo="Publicada em">{p.no_ar && p.publicado_em ? data.format(new Date(p.publicado_em)) : ""}</td>
                <td className="tabela-acoes"><span className="acoes-em-linha">{p.no_ar && <Link className="botao" to={enderecoDaPagina(p)} aria-label={`Ver ${p.titulo} no site`}>Ver</Link>}<Confirmar rotulo="Excluir" pergunta={`Excluir a notícia "${p.titulo}"? Não dá para desfazer.`} aoConfirmar={() => void fazer(() => api.excluirPagina(p.id))} /><Link className="botao principal" to={`/administracao/site/editar/${p.id}`} aria-label={`Editar ${p.titulo}`}>Editar</Link></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

const tamanho = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} kB` : `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`);

export function TelaImagens() {
  const { lista, erro, setErro, fazer } = useLista<ImagemDoSite>(api.imagensDoSite);
  const [usar, setUsar] = useState<ImagemDoSite>();
  const [nomear, setNomear] = useState<ImagemDoSite>();
  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo="Imagens"
        sobre="As fotos enviadas ficam guardadas aqui. Para aparecer no site, toque em Usar em uma página. Peça autorização de quem aparece, e dos pais, no caso de crianças."
        acoes={<BotaoEnviarImagem principal aoEnviar={() => void fazer(async () => {})} aoErrar={setErro} />}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!lista ? !erro && <p className="discreto">Carregando…</p> : !lista.length ? <p className="discreto">Nenhuma imagem ainda.</p> : (
        <ul className="biblioteca">
          {lista.map((i) => (
            <li key={i.id}>
              <img src={enderecoDaImagem(i.id)} alt="" loading="lazy" />
              <p><strong>{i.nome}</strong><span className="discreto miudo">{tamanho(i.tamanho)} · {data.format(new Date(i.criado_em))}</span></p>
              {i.paginas.length > 0
                ? <p className="miudo"><span>Aparece em {i.paginas.map((p, n) => <span key={p.id}>{n > 0 && ", "}<Link to={`/administracao/site/editar/${p.id}`}>{p.titulo}</Link></span>)}</span></p>
                : <p className="discreto miudo">Ainda fora do site</p>}
              <div className="biblioteca-acoes">
                <button type="button" className="botao" onClick={() => setUsar(i)}>Usar em uma página</button>
                <button type="button" className="botao" onClick={() => setNomear(i)}>Mudar o nome</button>
                {!i.paginas.length && <Confirmar rotulo="Excluir" pergunta={`Excluir a imagem "${i.nome}"?`} aoConfirmar={() => void fazer(() => api.excluirImagem(i.id))} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {usar && <UsarImagem imagem={usar} aoFechar={() => setUsar(undefined)} />}
      {nomear && <NomeDaImagem imagem={nomear} aoFechar={() => setNomear(undefined)} aoSalvar={(nome) => { setNomear(undefined); void fazer(() => api.renomearImagem(nomear.id, nome)); }} />}
    </main>
  );
}

function NomeDaImagem({ imagem, aoFechar, aoSalvar }: { imagem: ImagemDoSite; aoFechar: () => void; aoSalvar: (nome: string) => void }) {
  const id = useId();
  const [nome, setNome] = useState(imagem.nome);
  return (
    <Dialogo rotulo="Mudar o nome da imagem" aoFechar={aoFechar}>
      <h2>Mudar o nome</h2>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); aoSalvar(nome); }}>
        <div><label htmlFor={id}>Nome da imagem</label><input id={id} required maxLength={120} autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={!nome.trim()}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}

const LUGARES: Record<LugarDaImagem, { nome: string; sobre: string }> = {
  imagem_texto: { nome: "Ao lado de um texto", sobre: "Cria um bloco novo no fim da página" },
  galeria: { nome: "Em uma galeria de fotos", sobre: "Entra na galeria da página ou cria uma" },
  capa: { nome: "No topo da página", sobre: "Troca a foto da capa ou atrás do título" },
};
/** Escolhe a página e o lugar; o editor abre com a foto já posta, para conferir e publicar. */
function UsarImagem({ imagem, aoFechar }: { imagem: ImagemDoSite; aoFechar: () => void }) {
  const id = useId();
  const ir = useNavigate();
  const { lista, erro } = useLista(api.paginas);
  const [pagina, setPagina] = useState("");
  const [lugar, setLugar] = useState<LugarDaImagem>("imagem_texto");
  const escolhida = pagina || lista?.[0]?.id;
  return (
    <Dialogo rotulo="Usar em uma página" classe="dialogo-largo" aoFechar={aoFechar}>
      <h2>Usar em uma página</h2>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); void ir(`/administracao/site/editar/${escolhida}`, { state: { imagem: { id: imagem.id, lugar } satisfies ImagemParaPor } }); }}>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div>
          <label htmlFor={id}>Página</label>
          <select id={id} value={escolhida ?? ""} onChange={(e) => setPagina(e.target.value)}>
            {lista?.map((p) => <option key={p.id} value={p.id}>{p.tipo === "inicio" ? "Página inicial" : p.tipo === "noticia" ? `Notícia: ${p.titulo}` : p.titulo}</option>)}
          </select>
        </div>
        <fieldset className="modelos">
          <legend>Onde pôr</legend>
          {(Object.keys(LUGARES) as LugarDaImagem[]).map((l) => (
            <label key={l}><input type="radio" name="lugar" checked={lugar === l} onChange={() => setLugar(l)} /><span><strong>{LUGARES[l].nome}</strong><span className="discreto">{LUGARES[l].sobre}</span></span></label>
          ))}
        </fieldset>
        <p className="discreto miudo">A página abre no editor com a foto no lugar. Ela só vai ao ar quando você tocar em Publicar.</p>
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={!escolhida}>Abrir no editor</button></div>
      </form>
    </Dialogo>
  );
}

export function TelaAparencia() {
  const site = useSite();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Tema e cores" sobre="Escolha um tema pronto. Ele muda as cores e o desenho do site inteiro; os textos e as fotos continuam os mesmos." />
      {site ? <EditarAparencia inicial={site.aparencia} /> : <p className="discreto">Carregando…</p>}
    </main>
  );
}

function EditarAparencia({ inicial }: { inicial: Aparencia }) {
  const site = useSite()!;
  const [aparencia, setAparencia] = useState({ ...inicial, cor: "", destaque: "" });
  const [inicio, setInicio] = useState<PaginaPublica>();
  const [recado, setRecado] = useState<{ erro: boolean; texto: string }>();
  useEffect(() => {
    const controle = new AbortController();
    api.paginaDoSite("inicio", "", controle.signal).then(setInicio, (e) => !controle.signal.aborted && setRecado({ erro: true, texto: textoDoErro(e) }));
    return () => controle.abort();
  }, []);
  const mudar = (campos: Partial<Aparencia>) => {
    setAparencia({ ...aparencia, ...campos });
    setRecado(undefined);
  };
  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    try {
      await api.salvarAparencia({ tema: aparencia.tema, cor: "", destaque: "" });
      recarregarSite();
      setRecado({ erro: false, texto: "Salvo. O site já está assim." });
    } catch (e) {
      setRecado({ erro: true, texto: textoDoErro(e) });
    }
  }
  return (
    <div className="aparencia">
      <form className="formulario" onSubmit={(e) => void salvar(e)}>
        <fieldset className="modelos temas">
          <legend>Tema</legend>
          {(Object.keys(TEMAS) as Tema[]).map((chave) => (
            <label key={chave}>
              <input type="radio" name="tema" checked={aparencia.tema === chave} onChange={() => mudar({ tema: chave })} />
              <span className="tema-amostra" aria-hidden="true" style={{ background: TEMAS[chave].cor }}><i style={{ background: TEMAS[chave].destaque }} /><i style={{ background: TEMAS[chave].papel }} /></span>
              <span><strong>{TEMAS[chave].nome}</strong><span className="discreto">{TEMAS[chave].sobre}</span></span>
            </label>
          ))}
        </fieldset>
        <p className="discreto miudo">O topo e o fim das páginas se editam em <Link to="/administracao/site/cabecalho">Cabeçalho e menu</Link> e <Link to="/administracao/site/rodape">Rodapé</Link>.</p>
        <div className="dialogo-acoes inicio"><button className="botao principal">Salvar tema</button></div>
        {recado && <p className={recado.erro ? "aviso" : "discreto"} role={recado.erro ? "alert" : "status"}>{recado.texto}</p>}
      </form>
      <PreviaDoSite>
        <MolduraDoSite site={site} aparencia={aparencia}>{inicio && <PaginaDoSite conteudo={inicio} tipo="inicio" site={site} />}</MolduraDoSite>
      </PreviaDoSite>
    </div>
  );
}

export function TelaDadosDoSite() {
  const site = useSite();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Horários e contatos" sobre="Escreva uma vez: os blocos de capa, horários e contato usam estes dados em todas as páginas." />
      {site ? <FormularioDados site={site} /> : <p className="discreto">Carregando…</p>}
    </main>
  );
}
