import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { api, textoDoErro, type CamposHino, type Hinario, type HinarioCompleto, type Hino } from "./api";
import { Topo } from "./Casca";
import { Confirmar, Dialogo, Icone } from "./componentes";
import { podePreparar, useConta } from "./Conta";
import { acessoDe } from "./acessos";
import { lerLinhas } from "./arquivos";
import { Pareamento, useTelao } from "./ControleTelao";
import { ConteudoDoSlide } from "./SlideTela";
import { buscarHinos, conferirHinario, faixas, nomeDoHino, ordemDeCantar, partesDoHino, primeiraLinha, separarHinario, type HinoSeparado, type Parte } from "./letras";

// O hinário fica guardado enquanto o app está aberto: andar de um hino para outro não espera a rede.
const guardados = new Map<string, HinarioCompleto>();

function useHinario(id: string) {
  const [hinario, setHinario] = useState(guardados.get(id));
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    api.hinario(id, controle.signal).then(
      (h) => {
        guardados.set(id, h);
        setHinario(h);
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [id, tentativa]);
  const recarregar = useCallback(() => setTentativa((t) => t + 1), []);
  return { hinario: hinario?.id === id ? hinario : undefined, erro, recarregar };
}

const useEdita = () => acessoDe(useConta()).cuidaDosHinos;

function Falha({ erro, aoTentar }: { erro: string; aoTentar: () => void }) {
  return (
    <div className="aviso" role="alert">
      <span>{erro}</span>
      <button type="button" className="botao" onClick={aoTentar}>Tentar de novo</button>
    </div>
  );
}

const SUGESTOES = ["Harpa Cristã", "Cantor Cristão", "Corinhos", "Louvores e ensaios"];

export function TelaHinos() {
  const [lista, setLista] = useState<Hinario[]>();
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [criando, setCriando] = useState(false);
  const edita = useEdita();
  const navegar = useNavigate();
  useEffect(() => {
    const controle = new AbortController();
    api.hinarios(controle.signal).then(
      (r) => {
        setLista(r.hinarios);
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [tentativa]);

  return (
    <main className="pagina pagina-larga hinos-tela">
      <header className="hinos-capa">
        <span className="hinos-selo"><Icone nome="hinos" /></span>
        <h1><span>Hinos</span> da igreja</h1>
        <p>Abra o hinário e busque pelo número, pelo título ou por um trecho da letra.</p>
        {edita && !!lista?.length && <button type="button" className="botao" onClick={() => setCriando(true)}><Icone nome="mais" /> Novo hinário</button>}
      </header>
      {erro && <Falha erro={erro} aoTentar={() => setTentativa((t) => t + 1)} />}
      {!lista && !erro && <p className="discreto">Carregando…</p>}
      {lista && lista.length > 0 && (
        <ul className="hinarios">
          {lista.map((h) => (
            <li key={h.id}>
              <Link to={`/hinos/${h.id}`}>
                <span className="hinos-selo"><Icone nome="hinos" /></span>
                <span className="hinario-nome"><strong>{h.nome}</strong><span>{h.total === 1 ? "1 hino" : `${h.total} hinos`}</span></span>
                <Icone nome="avancar" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {lista?.length === 0 && !edita && <p className="discreto">A igreja ainda não cadastrou hinos.</p>}
      {lista?.length === 0 && edita && (
        <section className="andamento">
          <p>Comece criando o hinário que a igreja usa. Depois, cadastre os hinos que vocês cantam: é só colar a letra.</p>
          <div className="andamento-acoes"><button type="button" className="botao principal" onClick={() => setCriando(true)}>Criar hinário</button></div>
        </section>
      )}
      {edita && (
        <p className="discreto miudo">As letras dos hinários têm direitos autorais. Cadastre aqui os hinos que a igreja canta nos cultos.</p>
      )}
      {criando && (
        <JanelaNome
          titulo="Novo hinário"
          inicial=""
          sugestoes={SUGESTOES.filter((s) => !lista?.some((h) => h.nome === s))}
          aoFechar={() => setCriando(false)}
          aoSalvar={async (nome) => {
            const h = await api.criarHinario(nome);
            navegar(`/hinos/${h.id}`);
          }}
        />
      )}
    </main>
  );
}

function JanelaNome({ titulo, inicial, sugestoes = [], aoFechar, aoSalvar, aoExcluir }: {
  titulo: string;
  inicial: string;
  sugestoes?: string[];
  aoFechar: () => void;
  aoSalvar: (nome: string) => Promise<void>;
  aoExcluir?: () => void;
}) {
  const [nome, setNome] = useState(inicial);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      await aoSalvar(nome.trim());
    } catch (falha) {
      setErro(textoDoErro(falha));
      setSalvando(false);
    }
  }
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <form className="formulario" onSubmit={salvar}>
        <label>
          Nome do hinário
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} required autoFocus />
        </label>
        {sugestoes.length > 0 && (
          <div className="licao-leituras">
            {sugestoes.map((s) => <button key={s} type="button" className="botao" onClick={() => setNome(s)}>{s}</button>)}
          </div>
        )}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          {aoExcluir && <button type="button" className="botao perigo afastado" onClick={aoExcluir}>Excluir</button>}
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={salvando || !nome.trim()}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

export function TelaHinario() {
  const id = useParams().hinario!;
  const { hinario, erro, recarregar } = useHinario(id);
  const [parametros, setParametros] = useSearchParams();
  const busca = parametros.get("busca") ?? "";
  const [janela, setJanela] = useState<"editar" | "excluir">();
  const edita = useEdita();
  const navegar = useNavigate();
  const achados = hinario ? buscarHinos(hinario.hinos, busca) : [];

  return (
    <main className="pagina pagina-larga hinos-tela">
      <Topo
        titulo={hinario?.nome ?? "Hinário"}
        voltar={{ para: "/hinos", nome: "Hinos" }}
        acoes={edita && hinario && (
          <>
            <button type="button" className="botao" onClick={() => setJanela("editar")}>Renomear</button>
            <Link className="botao" to={`/hinos/${id}/colar`}>Colar o hinário inteiro</Link>
            <Link className="botao principal" to={`/hinos/${id}/novo`}><Icone nome="mais" /> Novo hino</Link>
          </>
        )}
      />
      {erro && <Falha erro={erro} aoTentar={recarregar} />}
      {!hinario && !erro && <p className="discreto">Carregando…</p>}
      {hinario && (
        <div className="hinario-busca">
          <input
            className="busca"
            type="search"
            inputMode="search"
            value={busca}
            onChange={(e) => setParametros(e.target.value ? { busca: e.target.value } : {}, { replace: true })}
            maxLength={100}
            placeholder="Número, título ou trecho da letra"
            aria-label="Buscar hino"
          />
          <p className="discreto" role="status">
            {!hinario.hinos.length
              ? edita ? "Nenhum hino ainda. Toque em Novo hino para cadastrar o primeiro." : "Nenhum hino cadastrado ainda."
              : busca.trim()
                ? achados.length ? `${achados.length} ${achados.length === 1 ? "hino" : "hinos"}` : `Nada encontrado para “${busca}”.`
                : `${hinario.hinos.length} ${hinario.hinos.length === 1 ? "hino" : "hinos"}`}
          </p>
        </div>
      )}
      {hinario && (
          <ul className="lista-hinos">
            {achados.slice(0, 300).map((h) => (
              <li key={h.id}>
                <Link to={`/hinos/${id}/${h.id}`}>
                  <strong>{h.numero ?? "·"}</strong>
                  <strong>{h.titulo}</strong>
                  <span>{primeiraLinha(h.letra)}</span>
                </Link>
              </li>
            ))}
          </ul>
      )}
      {hinario && janela === "editar" && (
        <JanelaNome
          titulo="Renomear o hinário"
          inicial={hinario.nome}
          aoFechar={() => setJanela(undefined)}
          aoExcluir={() => setJanela("excluir")}
          aoSalvar={async (nome) => {
            await api.renomearHinario(id, nome);
            setJanela(undefined);
            recarregar();
          }}
        />
      )}
      {hinario && janela === "excluir" && (
        <Confirmar
          titulo="Excluir o hinário?"
          acao="Excluir"
          aoFechar={() => setJanela(undefined)}
          aoConfirmar={() => void api.excluirHinario(id).then(() => {
            guardados.delete(id);
            navegar("/hinos", { replace: true });
          })}
        >
          <p>{hinario.hinos.length ? `Os ${hinario.hinos.length} hinos cadastrados em “${hinario.nome}” também serão apagados.` : `“${hinario.nome}” será apagado.`} Não dá para desfazer.</p>
        </Confirmar>
      )}
    </main>
  );
}

export function Letra({ partes }: { partes: Parte[] }) {
  return (
    <div className="letra">
      {partes.map((p, i) => <p key={i} className={p.coro ? "coro" : undefined}>{p.texto}</p>)}
    </div>
  );
}

export function TelaHino() {
  const { hinario: hinarioId, hino: hinoId } = useParams() as { hinario: string; hino: string };
  const { hinario, erro, recarregar } = useHinario(hinarioId);
  const [editando, setEditando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const edita = useEdita();
  const prepara = podePreparar(useConta());
  // Aberto pelo botão do alto; continua aberto ao passar para o hino seguinte.
  const [telaoAberto, setTelaoAberto] = useState(false);
  const [apresentando, setApresentando] = useState(false);
  const navegar = useNavigate();
  const voltar = { para: `/hinos/${hinarioId}`, nome: hinario?.nome ?? "Hinário" };

  const aoSalvar = (h: Hino, outro: boolean) => {
    guardados.delete(hinarioId);
    recarregar();
    setEditando(false);
    if (!outro) navegar(`/hinos/${hinarioId}/${h.id}`, { replace: hinoId === "novo" });
  };

  if (hinoId === "colar") {
    return (
      <main className="pagina pagina-larga hinos-tela">
        <Topo titulo="Colar o hinário inteiro" voltar={voltar} />
        {erro && <Falha erro={erro} aoTentar={recarregar} />}
        {!edita ? <p className="discreto">Os hinos são cadastrados por pastores, pregadores e pela secretaria.</p>
          : hinario ? <ColarHinario hinario={hinario} aoTerminar={() => { guardados.delete(hinarioId); navegar(voltar.para, { replace: true }); }} />
          : !erro && <p className="discreto">Carregando…</p>}
      </main>
    );
  }

  if (hinoId === "novo") {
    return (
      <main className="pagina pagina-larga hinos-tela">
        <Topo titulo="Novo hino" voltar={voltar} />
        {erro && <Falha erro={erro} aoTentar={recarregar} />}
        {!edita ? <p className="discreto">Os hinos são cadastrados por pastores, pregadores e pela secretaria.</p>
          : hinario ? <FormHino key="novo" hinarioId={hinarioId} hinos={hinario.hinos} aoSalvar={aoSalvar} aoCancelar={() => navegar(voltar.para)} />
          : !erro && <p className="discreto">Carregando…</p>}
      </main>
    );
  }

  const indice = hinario?.hinos.findIndex((h) => h.id === hinoId) ?? -1;
  const hino = hinario?.hinos[indice];
  const [anterior, proximo] = [hinario?.hinos[indice - 1], hinario?.hinos[indice + 1]];
  const partes = hino ? partesDoHino(hino.letra) : [];

  return (
    <main className="pagina pagina-larga hinos-tela">
      <Topo
        titulo={hino ? nomeDoHino(hino) : "Hino"}
        voltar={voltar}
        acoes={hino && !editando && (
          <>
            {partesDoHino(hino.letra).length > 0 && (
              <button type="button" className="botao" onClick={() => setApresentando(true)}><Icone nome="telaCheia" /> Apresentar</button>
            )}
            {prepara && !telaoAberto && partesDoHino(hino.letra).length > 0 && (
              <button type="button" className="botao" onClick={() => setTelaoAberto(true)}><Icone nome="telao" /> Mostrar no telão</button>
            )}
            {edita && <button type="button" className="botao" onClick={() => setEditando(true)}>Editar</button>}
          </>
        )}
      />
      {erro && <Falha erro={erro} aoTentar={recarregar} />}
      {!hinario && !erro && <p className="discreto">Carregando…</p>}
      {hinario && !hino && <p className="discreto">Este hino não existe mais neste hinário. <Link to={voltar.para}>Voltar ao hinário</Link></p>}
      {hino && editando && (
        <FormHino key={hino.id} hinarioId={hinarioId} hinos={hinario!.hinos} hino={hino} aoSalvar={aoSalvar} aoCancelar={() => setEditando(false)} aoExcluir={() => setExcluindo(true)} />
      )}
      {hino && !editando && (
        <>
          {apresentando && partes.length > 0 && (
            <ApresentacaoDoHino titulo={nomeDoHino(hino)} partes={ordemDeCantar(partes)} aoFechar={() => setApresentando(false)} />
          )}
          {prepara && telaoAberto && partes.length > 0 && (
            <TelaoDoHino key={hino.id} titulo={`${hinario!.nome}${hino.numero ? ` ${hino.numero}` : ""} · ${hino.titulo}`} partes={ordemDeCantar(partes)} aoFechar={() => setTelaoAberto(false)} />
          )}
          {partes.length ? (
            <article className="folha-hino">
              <p className="folha-hino-cabeca"><Icone nome="hinos" /> {hinario!.nome}{hino.numero ? <strong>{hino.numero}</strong> : null}</p>
              <Letra partes={partes} />
            </article>
          ) : <p className="discreto">Este hino ainda está sem letra.</p>}
          <nav className="navegar-hinos" aria-label="Outros hinos">
            {anterior ? <Link className="botao" to={`/hinos/${hinarioId}/${anterior.id}`}><Icone nome="voltar" /> {anterior.numero ?? anterior.titulo}</Link> : <span />}
            {proximo && <Link className="botao" to={`/hinos/${hinarioId}/${proximo.id}`}>{proximo.numero ?? proximo.titulo} <Icone nome="avancar" /></Link>}
          </nav>
        </>
      )}
      {hino && excluindo && (
        <Confirmar
          titulo="Excluir o hino?"
          acao="Excluir"
          aoFechar={() => setExcluindo(false)}
          aoConfirmar={() => void api.excluirHino(hino.id).then(() => {
            guardados.delete(hinarioId);
            navegar(voltar.para, { replace: true });
          })}
        >
          <p>“{nomeDoHino(hino)}” sai do hinário. Não dá para desfazer.</p>
        </Confirmar>
      )}
    </main>
  );
}

function FormHino({ hinarioId, hinos, hino, aoSalvar, aoCancelar, aoExcluir }: {
  hinarioId: string;
  hinos: Hino[];
  hino?: Hino;
  aoSalvar: (hino: Hino, outro: boolean) => void;
  aoCancelar: () => void;
  aoExcluir?: () => void;
}) {
  const proximoNumero = () => {
    const maior = Math.max(0, ...hinos.map((h) => h.numero ?? 0));
    return maior ? String(maior + 1) : "";
  };
  const [numero, setNumero] = useState(hino ? String(hino.numero ?? "") : proximoNumero());
  const [titulo, setTitulo] = useState(hino?.titulo ?? "");
  const [letra, setLetra] = useState(hino?.letra ?? "");
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [lendo, setLendo] = useState(false);
  const partes = partesDoHino(letra);

  // A letra de um arquivo, como um louvor para ensaiar. Sem título ainda, a primeira linha vira o título, para conferir.
  async function trazer(arquivo: File | undefined) {
    if (!arquivo) return;
    setLendo(true);
    setErro("");
    try {
      const lido = (await lerLinhas(arquivo)).replace(/\n{3,}/g, "\n\n").trim().slice(0, 20_000);
      setLetra(lido);
      if (!titulo.trim()) setTitulo(primeiraLinha(lido).replace(/[.,;:!?]+$/, "").slice(0, 200));
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setLendo(false);
    }
  }

  async function salvar(outro: boolean) {
    setSalvando(true);
    setErro("");
    try {
      const campos: CamposHino = { numero: numero.trim() ? Number(numero) : null, titulo: titulo.trim(), letra: letra.trim() };
      const salvoAgora = hino ? await api.editarHino(hino.id, campos) : await api.criarHino(hinarioId, campos);
      aoSalvar(salvoAgora, outro);
      if (outro) {
        setSalvo(`“${nomeDoHino(salvoAgora)}” foi salvo.`);
        setNumero(salvoAgora.numero ? String(salvoAgora.numero + 1) : "");
        setTitulo("");
        setLetra("");
        document.getElementById("hino-numero")?.focus();
      }
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void salvar(false); }}>
      {salvo && <p className="nota" role="status">{salvo}</p>}
      <div className="formulario-dupla">
        <label htmlFor="hino-titulo">
          Título
          <input id="hino-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} required />
        </label>
        <label htmlFor="hino-numero">
          Número
          <input id="hino-numero" inputMode="numeric" pattern="[0-9]*" value={numero} onChange={(e) => setNumero(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="Sem número" />
        </label>
      </div>
      <label htmlFor="hino-letra">
        Letra
        <textarea id="hino-letra" rows={14} value={letra} onChange={(e) => setLetra(e.target.value)} maxLength={20_000} />
        <span className="dica discreto">Cole a letra, ou traga de um arquivo. Deixe uma linha em branco entre as estrofes e comece o coro com a palavra “Coro”. Os números das estrofes saem sozinhos.</span>
      </label>
      <label className="botao" style={{ justifySelf: "start" }}>
        {lendo ? "Lendo o arquivo…" : "Trazer a letra de um arquivo (PDF, Word ou texto)"}
        <input type="file" accept=".pdf,.docx,.txt,application/pdf,text/plain" hidden disabled={lendo} onChange={(e) => { void trazer(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {partes.length > 0 && (
        <section>
          <h2 className="miudo">Como vai ficar</h2>
          <div className="previa-letra"><Letra partes={partes} /></div>
          <p className="discreto miudo">
            {partes.filter((p) => !p.coro).length} estrofes{partes.some((p) => p.coro) ? " e coro" : ", sem coro"}. No telão, cada estrofe e cada coro aparecem numa tela.
          </p>
        </section>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="dialogo-acoes">
        {aoExcluir && <button type="button" className="botao perigo afastado" onClick={aoExcluir}>Excluir</button>}
        <button type="button" className="botao" onClick={aoCancelar}>Cancelar</button>
        {!hino && <button type="button" className="botao" disabled={salvando || !titulo.trim()} onClick={() => void salvar(true)}>Salvar e cadastrar outro</button>}
        <button className="botao principal" disabled={salvando || !titulo.trim()}>Salvar</button>
      </div>
    </form>
  );
}

/** Em partes de até 100 hinos ou uns 150 mil caracteres, para caber no limite de cada pedido. */
function emLotes(hinos: HinoSeparado[]) {
  const lotes: HinoSeparado[][] = [[]];
  let tamanho = 0;
  for (const h of hinos) {
    const peso = h.titulo.length + h.letra.length + 60;
    if (lotes.at(-1)!.length >= 100 || (tamanho + peso > 150_000 && lotes.at(-1)!.length)) {
      lotes.push([]);
      tamanho = 0;
    }
    lotes.at(-1)!.push(h);
    tamanho += peso;
  }
  return lotes;
}

function ColarHinario({ hinario, aoTerminar }: { hinario: HinarioCompleto; aoTerminar: () => void }) {
  const [texto, setTexto] = useState("");
  const [achados, setAchados] = useState<HinoSeparado[]>();
  const [substituir, setSubstituir] = useState(false);
  const [salvando, setSalvando] = useState("");
  const [erro, setErro] = useState("");
  const existentes = new Set(hinario.hinos.map((h) => h.numero));
  const repetidos = achados?.filter((h) => existentes.has(h.numero)).length ?? 0;
  const conferencia = achados?.length ? conferirHinario(achados) : undefined;

  const [lendo, setLendo] = useState(false);
  async function abrir(arquivo: File | undefined) {
    if (!arquivo) return;
    setLendo(true);
    setErro("");
    try {
      const lido = await lerLinhas(arquivo);
      setTexto(lido);
      separar(lido);
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setLendo(false);
    }
  }

  function separar(origem = texto) {
    setErro("");
    setAchados(separarHinario(origem).map((h) => ({ ...h, titulo: h.titulo.slice(0, 200), letra: h.letra.slice(0, 20_000) })));
  }

  async function salvar() {
    if (!achados?.length) return;
    setErro("");
    let feitos = 0;
    let novos = 0;
    try {
      for (const lote of emLotes(achados)) {
        setSalvando(`Salvando ${feitos} de ${achados.length}…`);
        novos += (await api.juntarHinos(hinario.id, lote.map(({ numero, titulo, letra }) => ({ numero, titulo, letra })), substituir)).novos;
        feitos += lote.length;
      }
      aoTerminar();
    } catch (e) {
      setErro(`${textoDoErro(e)}${feitos ? ` Os primeiros ${feitos} hinos já foram salvos (${novos} novos); salve de novo para completar.` : ""}`);
      setSalvando("");
    }
  }

  return (
    <div className="formulario">
      <p>
        Escolha o PDF do hinário, ou copie os hinos de onde estiverem e cole aqui. Cada hino precisa começar com o número e o
        título na mesma linha, como <strong>“15. CONVERSÃO”</strong> ou <strong>“Hino 15 – Conversão”</strong>. Para um hino só,
        como um louvor para ensaiar, use <Link to={`/hinos/${hinario.id}/novo`}>Novo hino</Link>. O arquivo é lido neste
        aparelho; só os hinos vão para o servidor.
      </p>
      <label className="botao" style={{ justifySelf: "start" }}>
        {lendo ? "Lendo o arquivo…" : "Escolher o arquivo (PDF, Word ou texto)"}
        <input type="file" accept=".pdf,.docx,.txt,application/pdf,text/plain" hidden disabled={lendo} onChange={(e) => { void abrir(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <label htmlFor="hinario-texto">
        Texto do hinário
        <textarea id="hinario-texto" rows={12} value={texto} onChange={(e) => { setTexto(e.target.value); setAchados(undefined); }} />
      </label>
      <div><button type="button" className="botao principal" disabled={!texto.trim()} onClick={() => separar()}>Separar os hinos</button></div>

      {erro && !achados?.length && <p className="aviso" role="alert">{erro}</p>}
      {achados?.length === 0 && (
        <p className="aviso" role="alert">
          Não achei nenhum hino. Confira se cada um começa com o número e o título na mesma linha. Se for a letra de um hino só,
          use <Link to={`/hinos/${hinario.id}/novo`}>Novo hino</Link>.
        </p>
      )}
      {achados && achados.length > 0 && conferencia && (
        <section className="formulario">
          <p role="status">
            <strong>{achados.length === 1 ? "Achei 1 hino" : `Achei ${achados.length} hinos`}</strong>, do {achados[0]!.numero} ao {achados.at(-1)!.numero}.
          </p>
          {(conferencia.faltando.length > 0 || conferencia.semLetra.length > 0 || conferencia.compridos.length > 0 || conferencia.corrigidos.length > 0) && (
            <div className="nota">
              <p><strong>Vale conferir:</strong></p>
              <ul>
                {conferencia.faltando.length > 0 && <li>Faltam os números {faixas(conferencia.faltando)}. Talvez o título deles esteja numa linha separada do número.</li>}
                {conferencia.corrigidos.length > 0 && <li>Número escrito errado no texto, já acertado pela ordem: {conferencia.corrigidos.join(", ")}.</li>}
                {conferencia.semLetra.length > 0 && <li>Sem letra: {faixas(conferencia.semLetra)}.</li>}
                {conferencia.compridos.length > 0 && <li>Muito compridos, talvez com outro hino junto: {faixas(conferencia.compridos)}.</li>}
              </ul>
              <p className="discreto">Dá para corrigir no texto acima e separar de novo, ou salvar assim e acertar depois, hino por hino.</p>
            </div>
          )}
          {repetidos > 0 && (
            <label className="marcar">
              <input type="checkbox" checked={substituir} onChange={(e) => setSubstituir(e.target.checked)} />
              Substituir {repetidos === 1 ? "o hino que já está cadastrado" : `os ${repetidos} hinos que já estão cadastrados`} com o mesmo número
            </label>
          )}
          <ul className="lista-hinos">
            {achados.map((h) => (
              <li key={h.numero}>
                <details>
                  <summary>
                    <strong>{h.numero}</strong>
                    <strong>{h.titulo}{existentes.has(h.numero) && <small className="discreto"> · já cadastrado</small>}</strong>
                    <span>{primeiraLinha(h.letra) || "Sem letra"}</span>
                  </summary>
                  <Letra partes={partesDoHino(h.letra)} />
                </details>
              </li>
            ))}
          </ul>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes">
            <button type="button" className="botao principal" disabled={!!salvando} onClick={() => void salvar()}>
              {salvando || `Salvar ${achados.length === 1 ? "1 hino" : `${achados.length} hinos`}`}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/** Estrofe por estrofe no telão. Se a pregação já está no telão, o hino entra na mesma projeção. */
/**
 * O hino na tela do próprio computador, uma estrofe por vez e do maior tamanho que cabe:
 * para quando a igreja projeta a tela, sem o telão conectado. Setas, espaço e o passador de slides avançam.
 */
function ApresentacaoDoHino({ titulo, partes, aoFechar }: { titulo: string; partes: Parte[]; aoFechar: () => void }) {
  const [i, setI] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  const ir = useCallback((passo: number) => setI((atual) => Math.min(partes.length - 1, Math.max(0, atual + passo))), [partes.length]);

  // Tela cheia ao abrir; sair dela (Esc) fecha a apresentação.
  useEffect(() => {
    const el = caixa.current;
    void el?.requestFullscreen?.().catch(() => undefined);
    const aoMudar = () => { if (!document.fullscreenElement) fechar.current(); };
    document.addEventListener("fullscreenchange", aoMudar);
    return () => {
      document.removeEventListener("fullscreenchange", aoMudar);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      // Espaço e Enter num botão já são o clique dele.
      if ((e.key === " " || e.key === "Enter") && e.target instanceof HTMLButtonElement) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) ir(1);
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) ir(-1);
      else if (e.key === "Home") setI(0);
      else if (e.key === "Escape") fechar.current();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [ir]);

  const parte = partes[i]!;
  return createPortal(
    <div
      ref={caixa}
      className="telao apresentacao"
      role="dialog"
      aria-modal="true"
      aria-label={`${titulo}: apresentação`}
      // Tocar à esquerda volta; no resto da tela, avança.
      onClick={(e) => ir(e.clientX < window.innerWidth / 3 ? -1 : 1)}
    >
      <ConteudoDoSlide key={i} slide={{ tipo: "hino", titulo, coro: parte.coro, texto: parte.texto }} />
      <p className="apresentacao-posicao">{i + 1} de {partes.length}</p>
      <div className="telao-controles" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="botao" disabled={i === 0} onClick={() => ir(-1)}><Icone nome="voltar" /> Anterior</button>
        <button type="button" className="botao principal" disabled={i === partes.length - 1} onClick={() => ir(1)}>Próxima <Icone nome="avancar" /></button>
        <button type="button" className="botao" onClick={aoFechar}><Icone nome="fechar" /> Sair</button>
      </div>
    </div>,
    document.body,
  );
}

function TelaoDoHino({ titulo, partes, aoFechar }: { titulo: string; partes: Parte[]; aoFechar: () => void }) {
  const telao = useTelao(null, []);
  const [atual, setAtual] = useState<number>();
  // Aberto pelo botão "Mostrar no telão": já liga a projeção e mostra a primeira estrofe.
  const [comecar, setComecar] = useState(true);
  // Uma vez só, ao abrir: o iniciar muda a cada desenho da tela.
  const iniciar = useRef(telao.iniciar);
  useEffect(() => {
    void iniciar.current();
  }, []);
  const { ativo, apagado, conteudo, mostrarHino } = telao;
  const naTela = (i: number) =>
    !apagado && i === atual && conteudo?.tipo === "hino" && conteudo.titulo === titulo && conteudo.texto === partes[i]?.texto;

  const mostrar = useCallback((i: number) => {
    const p = partes[i];
    if (!p) return;
    setAtual(i);
    mostrarHino(titulo, p.coro, p.texto);
  }, [partes, titulo, mostrarHino]);

  useEffect(() => {
    if (ativo && comecar) {
      setComecar(false);
      mostrar(0);
    }
  }, [ativo, comecar, mostrar]);

  // O passador de slides manda setas e Page Up/Down.
  useEffect(() => {
    if (!ativo) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, dialog")) return;
      const passo = ["ArrowRight", "PageDown"].includes(e.key) ? 1 : ["ArrowLeft", "PageUp"].includes(e.key) ? -1 : 0;
      if (!passo) return;
      e.preventDefault();
      mostrar(Math.min(partes.length - 1, Math.max(0, (atual ?? -1) + passo)));
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [ativo, atual, mostrar, partes.length]);

  if (!ativo) {
    return (
      <section className="telao-hino">
        <h2>Telão</h2>
        {telao.erro ? <p className="aviso" role="alert">{telao.erro}</p> : <p className="discreto">Ligando o telão…</p>}
        <div className="licao-leituras">
          {telao.erro && <button type="button" className="botao" disabled={telao.ocupado} onClick={() => { setComecar(true); void telao.iniciar(); }}>Tentar de novo</button>}
          <button type="button" className="botao" onClick={aoFechar}>Fechar</button>
        </div>
      </section>
    );
  }
  return (
    <section className="telao-hino">
      <h2>Telão</h2>
      <details open={telao.telas === 0}>
        <summary>Conectar o telão</summary>
        <Pareamento telao={telao} />
      </details>
      {telao.erro && <p className="aviso" role="alert">{telao.erro}</p>}
      <ol className="partes-telao" aria-label="Mostrar no telão">
        {partes.map((p, i) => (
          <li key={i}>
            <button type="button" aria-pressed={naTela(i)} onClick={() => mostrar(i)}>
              <small>{p.coro ? "Coro" : `Estrofe ${partes.slice(0, i + 1).filter((x) => !x.coro).length}`}</small>
              <span>{p.texto.split("\n")[0]}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="licao-leituras">
        <button type="button" className="botao" disabled={!atual} onClick={() => mostrar((atual ?? 1) - 1)}><Icone nome="voltar" /> Anterior</button>
        <button type="button" className="botao principal" disabled={atual === partes.length - 1} onClick={() => mostrar((atual ?? -1) + 1)}>Próxima <Icone nome="avancar" /></button>
        <button type="button" className="botao" aria-pressed={apagado} onClick={() => telao.apagar(!apagado)}>Tela preta</button>
        <button type="button" className="botao" disabled={telao.ocupado} onClick={() => void Promise.resolve(telao.encerrar()).then(aoFechar)}>Encerrar projeção</button>
      </div>
    </section>
  );
}
