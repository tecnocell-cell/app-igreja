import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, textoDoErro, type Aparencia, type ImagemDoSite, type PaginaNaLista, type PaginaPublica, type Tema } from "./api";
import { Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { FormularioDados } from "./FormularioDados";
import { Confirmar } from "./Igreja";
import { BotaoEnviarImagem } from "./ImagensSite";
import { MODELOS, noticiaVazia } from "./modelosDoSite";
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

export function TelaPaginas() {
  const { lista, erro, fazer } = useLista(api.paginas);
  const [nova, setNova] = useState(false);
  const paginas = lista?.filter((p) => p.tipo !== "noticia") ?? [];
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
        sobre="As páginas do site público. A ordem aqui é a ordem no menu do site."
        acoes={<><Link className="botao" to="/exemplo">Ver um exemplo</Link><Link className="botao" to="/site">Ver o site</Link><button type="button" className="botao principal" onClick={() => setNova(true)}><Icone nome="mais" /> Nova página</button></>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!lista ? !erro && <p className="discreto">Carregando…</p> : (
        <table className="tabela">
          <thead><tr><th>Página</th><th>Situação</th><th>Menu</th><th><span className="so-leitor">Ações</span></th></tr></thead>
          <tbody>
            {paginas.map((p) => (
              <tr key={p.id}>
                <td><Link to={`/administracao/site/editar/${p.id}`}>{p.tipo === "inicio" ? "Página inicial" : p.titulo}</Link><br /><span className="discreto miudo">{enderecoDaPagina(p)}</span></td>
                <td><Situacao p={p} /></td>
                <td data-rotulo="Menu">{p.tipo === "inicio" ? "" : p.no_menu ? "Sim" : "Não"}</td>
                <td className="tabela-acoes">
                  {p.tipo === "pagina" && (
                    <span className="acoes-em-linha">
                      <button type="button" className="botao-icone" aria-label={`Subir ${p.titulo}`} disabled={soltas[0] === p} onClick={() => mover(p, -1)}><Icone nome="subir" /></button>
                      <button type="button" className="botao-icone" aria-label={`Descer ${p.titulo}`} disabled={soltas.at(-1) === p} onClick={() => mover(p, 1)}><Icone nome="descer" /></button>
                      <Confirmar rotulo="Excluir" pergunta={`Excluir a página "${p.titulo}"? Não dá para desfazer.`} aoConfirmar={() => void fazer(() => api.excluirPagina(p.id))} />
                    </span>
                  )}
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
                <td className="tabela-acoes"><Confirmar rotulo="Excluir" pergunta={`Excluir a notícia "${p.titulo}"? Não dá para desfazer.`} aoConfirmar={() => void fazer(() => api.excluirPagina(p.id))} /></td>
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
  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo="Imagens"
        sobre="As fotos usadas nas páginas. São reduzidas no aparelho antes do envio. Peça autorização de quem aparece, e dos pais, no caso de crianças."
        acoes={<BotaoEnviarImagem principal aoEnviar={() => void fazer(async () => {})} aoErrar={setErro} />}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!lista ? !erro && <p className="discreto">Carregando…</p> : !lista.length ? <p className="discreto">Nenhuma imagem ainda.</p> : (
        <ul className="biblioteca">
          {lista.map((i) => (
            <li key={i.id}>
              <img src={enderecoDaImagem(i.id)} alt="" loading="lazy" />
              <p><strong>{i.nome}</strong><span className="discreto miudo">{tamanho(i.tamanho)} · {data.format(new Date(i.criado_em))}</span></p>
              {i.em_uso ? <span className="etiqueta">Em uso</span> : <Confirmar rotulo="Excluir" pergunta={`Excluir a imagem "${i.nome}"?`} aoConfirmar={() => void fazer(() => api.excluirImagem(i.id))} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export function TelaAparencia() {
  const site = useSite();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Aparência" sobre="O tema muda o desenho do site inteiro. Os textos e as fotos continuam os mesmos." />
      {site ? <EditarAparencia inicial={site.aparencia} /> : <p className="discreto">Carregando…</p>}
    </main>
  );
}

function EditarAparencia({ inicial }: { inicial: Aparencia }) {
  const id = useId();
  const site = useSite()!;
  const [aparencia, setAparencia] = useState(inicial);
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
      await api.salvarAparencia(aparencia);
      recarregarSite();
      setRecado({ erro: false, texto: "Salvo. O site já está assim." });
    } catch (e) {
      setRecado({ erro: true, texto: textoDoErro(e) });
    }
  }
  const t = TEMAS[aparencia.tema];
  const cores = [["cor", "Cor principal"], ["destaque", "Cor de destaque"]] as const;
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
        <fieldset className="grupo">
          <legend>Cores da igreja</legend>
          {cores.map(([campo, nome]) => (
            <div key={campo} className="campo-cor">
              <input id={`${id}-${campo}`} type="color" value={aparencia[campo] || t[campo]} onChange={(e) => mudar({ [campo]: e.target.value })} />
              <label htmlFor={`${id}-${campo}`}>{nome}</label>
              {aparencia[campo] && <button type="button" className="botao-texto" onClick={() => mudar({ [campo]: "" })}>Usar a do tema</button>}
            </div>
          ))}
          <p className="discreto miudo">Se a cor for clara ou escura demais, o site ajusta os textos para continuarem legíveis.</p>
        </fieldset>
        <label className="marcar"><input type="checkbox" checked={aparencia.secoes_no_menu} onChange={(e) => mudar({ secoes_no_menu: e.target.checked })} /> <span>Mostrar no menu os trechos da página inicial (Cultos, Agenda, Contato)</span></label>
        <div>
          <label htmlFor={`${id}-rodape`}>Texto do rodapé</label>
          <textarea id={`${id}-rodape`} rows={3} maxLength={300} value={aparencia.rodape} onChange={(e) => mudar({ rodape: e.target.value })} />
        </div>
        <div className="dialogo-acoes inicio"><button className="botao principal">Salvar aparência</button></div>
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
