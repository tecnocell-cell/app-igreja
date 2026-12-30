import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { api, textoDoErro, type Departamento, type Escopo, type Publicacao } from "./api";
import { formatarCelular } from "./Ficha";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { CamposDaInscricao, lerRegras, regrasEmBranco } from "./CamposDaInscricao";
import { useConta } from "./Conta";
import { Confirmar } from "./Igreja";
import { datasQueRepetem, LIMITE_DE_DATAS, opcoesDeRepeticao, type Repeticao } from "./repeticao";
import { diaDe } from "./useDados";

const quando = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const diaDoAviso = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

function useMural(departamento?: string) {
  const [dados, setDados] = useState<{ publicacoes: Publicacao[]; escopos: Escopo[] }>();
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    api.mural(departamento, controle.signal).then(
      (d) => {
        setDados(d);
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [departamento, versao]);
  return { dados, erro, recarregar: useCallback(() => setVersao((n) => n + 1), []) };
}

/** Avisos e agenda da igreja, de uma congregação ou de um departamento. */
export function Mural({ departamento, resumo = false }: { departamento?: string; resumo?: boolean }) {
  const { dados, erro, recarregar } = useMural(departamento);
  // A agenda manda para cá quem quer marcar um evento.
  const [parametros, setParametros] = useSearchParams();
  const pedido = !resumo && parametros.get("publicar") === "evento";
  const [escrevendo, setEscrevendo] = useState(pedido);
  const fechar = () => { setEscrevendo(false); if (pedido) setParametros({}, { replace: true }); };
  const [falha, setFalha] = useState("");
  if (!dados) return erro ? <p className="aviso" role="alert">{erro}</p> : <p className="discreto">Carregando…</p>;

  const avisos = dados.publicacoes.filter((p) => p.tipo === "aviso");
  const eventos = dados.publicacoes.filter((p) => p.tipo === "evento");
  const limite = resumo ? 3 : Infinity;
  const apagar = async (ids: string[], asOutras = false) => {
    try {
      for (const id of ids) await api.apagarPublicacao(id, asOutras);
      setFalha("");
    } catch (e) {
      setFalha(textoDoErro(e));
    }
    recarregar();
  };
  const publicar = dados.escopos.length > 0 && !resumo && (
    <button type="button" className="botao" onClick={() => setEscrevendo(true)}><Icone nome="mais" /> Publicar</button>
  );

  return (
    <>
      {falha && <p className="aviso" role="alert">{falha}</p>}
      <Secao titulo={resumo || departamento ? "Avisos" : "Publicados"} acao={publicar || (resumo && <Link to="/mural">Ver todos</Link>) || undefined}>
        {avisos.length ? (
          <ul className="mural">
            {avisos.slice(0, limite).map((p) => <ItemDoMural key={p.id} p={p} resumo={resumo} aoApagar={apagar} />)}
          </ul>
        ) : (
          <p className="discreto">Nenhum aviso por enquanto.</p>
        )}
      </Secao>
      <Secao titulo={departamento ? "Eventos do departamento" : "Próximos eventos"} acao={!departamento && <Link to="/calendario">Ver a agenda</Link>}>
        {eventos.length ? (
          <ul className="mural">
            {eventos.slice(0, limite).map((p) => <ItemDoMural key={p.id} p={p} resumo={resumo} aoApagar={apagar} />)}
          </ul>
        ) : (
          <p className="discreto">Nada marcado por enquanto.</p>
        )}
      </Secao>
      {escrevendo && dados.escopos.length > 0 && (
        <NovaPublicacao
          escopos={dados.escopos}
          departamento={departamento}
          comecar={pedido ? "evento" : "aviso"}
          aoFechar={fechar}
          aoPublicar={() => {
            fechar();
            recarregar();
          }}
        />
      )}
    </>
  );
}

function ItemDoMural({ p, resumo, aoApagar }: { p: Publicacao; resumo: boolean; aoApagar: (ids: string[], asOutras?: boolean) => Promise<void> }) {
  const evento = p.tipo === "evento";
  const [escolhendo, setEscolhendo] = useState(false);
  const outras = p.outras_datas;
  return (
    <li className={p.fixado ? "fixado" : undefined}>
      {evento ? (
        <p className="mural-data">{quando.format(new Date(p.inicio!))}{p.local && ` · ${p.local}`}{p.publica && " · No site"}</p>
      ) : (
        <p className="mural-data">{p.fixado ? "Fixado · " : ""}{diaDoAviso.format(new Date(p.criado_em))}</p>
      )}
      <h3>{p.titulo}</h3>
      {outras.length > 0 && <p className="discreto miudo">Repete em {outras.slice(0, 3).map((x) => diaDoAviso.format(new Date(x.inicio))).join(", ")}{outras.length > 3 && ` e mais ${outras.length - 3} ${outras.length === 4 ? "data" : "datas"}`}</p>}
      {p.texto && !resumo && <p className="mural-texto">{p.texto}</p>}
      {p.inscricao && <Link className="botao" to={`/eventos/${p.id}`}>{p.pode_apagar && !resumo ? "Ver as inscrições" : "Inscrever-se"}</Link>}
      <p className="discreto miudo">{[p.onde, p.autor].filter(Boolean).join(" · ")}</p>
      {p.pode_apagar && !resumo && outras.length > 0 && <button type="button" className="botao" onClick={() => setEscolhendo(true)}>Apagar datas</button>}
      {escolhendo && <ApagarDatas p={p} aoFechar={() => setEscolhendo(false)} aoApagar={(ids, todas) => { setEscolhendo(false); void aoApagar(ids, todas); }} />}
      {p.pode_apagar && !resumo && !outras.length && (
        <Confirmar rotulo="Apagar" pergunta={p.inscricao ? `Apagar "${p.titulo}"? A lista de inscritos é apagada junto, e não dá para desfazer.` : `Apagar "${p.titulo}"? Ninguém mais vai ver.`} aoConfirmar={() => void aoApagar([p.id])} />
      )}
    </li>
  );
}

/** De um evento que se repete, a pessoa escolhe quais datas saem. */
function ApagarDatas({ p, aoFechar, aoApagar }: { p: Publicacao; aoFechar: () => void; aoApagar: (ids: string[], todas: boolean) => void }) {
  const datas = [{ id: p.id, inicio: p.inicio! }, ...p.outras_datas];
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const todas = marcadas.size === datas.length;
  const alternar = (id: string) => setMarcadas((antes) => { const novo = new Set(antes); if (!novo.delete(id)) novo.add(id); return novo; });
  return (
    <Dialogo rotulo="Apagar datas" aoFechar={aoFechar}>
      <h2>Apagar datas</h2>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); aoApagar(todas ? [p.id] : [...marcadas], todas); }}>
        <p>Marque as datas de “{p.titulo}” que não vão acontecer. As outras continuam na agenda.</p>
        <label className="marcar"><input type="checkbox" checked={todas} onChange={() => setMarcadas(new Set(todas ? [] : datas.map((d) => d.id)))} /> <strong>Todas as datas</strong></label>
        <div className="datas-da-serie">
          {datas.map((d) => <label key={d.id} className="marcar"><input type="checkbox" checked={marcadas.has(d.id)} onChange={() => alternar(d.id)} /> {quando.format(new Date(d.inicio))}</label>)}
        </div>
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={!marcadas.size}>Apagar{marcadas.size > 0 && ` ${marcadas.size} ${marcadas.size === 1 ? "data" : "datas"}`}</button></div>
      </form>
    </Dialogo>
  );
}

/** Data e hora do campo do navegador, no fuso do aparelho. */
const paraIso = (local: string) => new Date(local).toISOString();

export function NovaPublicacao({ escopos, departamento, soEvento = false, comecar = "aviso", aoFechar, aoPublicar }: {
  escopos: Escopo[];
  departamento?: string;
  /** Na página de eventos: já começa como evento com inscrição. */
  soEvento?: boolean;
  comecar?: "aviso" | "evento";
  aoFechar: () => void;
  aoPublicar: (id: string) => void;
}) {
  const opcoes = departamento ? escopos.filter((e) => e.departamento_id === departamento) : escopos;
  const [tipo, setTipo] = useState<"aviso" | "evento">(soEvento ? "evento" : comecar);
  const [onde, setOnde] = useState(0);
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [inicio, setInicio] = useState("");
  const [local, setLocal] = useState("");
  const [fixado, setFixado] = useState(false);
  const [publica, setPublica] = useState(false);
  const [comInscricao, setComInscricao] = useState(soEvento);
  const [regras, setRegras] = useState(regrasEmBranco);
  const [lembrar, setLembrar] = useState(true);
  const [modo, setModo] = useState<"" | Repeticao>("");
  const [ate, setAte] = useState("");
  const dia = tipo === "evento" && inicio && !Number.isNaN(Date.parse(inicio)) ? new Date(inicio) : undefined;
  const opcoesDaData = dia ? opcoesDeRepeticao(dia) : [];
  // Ao trocar a data, "todo primeiro domingo" pode deixar de existir.
  const repete = !comInscricao && opcoesDaData.some((o) => o.valor === modo) ? (modo as Repeticao) : "";
  const fim = ate || (dia ? diaDe(new Date(dia.getFullYear(), dia.getMonth() + 6, dia.getDate())) : "");
  const datas = dia && repete ? datasQueRepetem(dia, repete, fim) : [];
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const escopo = opcoes[onde] ?? opcoes[0];

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!escopo) return;
    setEnviando(true);
    setErro("");
    try {
      const { id } = await api.publicar({
        tipo,
        titulo,
        texto,
        inicio: tipo === "evento" ? paraIso(inicio) : null,
        local: tipo === "evento" ? local : "",
        fixado: tipo === "aviso" && fixado,
        publica: tipo === "evento" && publica,
        inscricao: tipo === "evento" && comInscricao ? lerRegras({ ...regras, no_site: regras.no_site && publica }) : null,
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
        lembrar: tipo === "evento" && !comInscricao && lembrar,
        repetir: tipo === "evento" ? datas.map((d) => d.toISOString()) : [],
        congregacao_id: escopo.congregacao_id,
        departamento_id: escopo.departamento_id,
      });
      aoPublicar(id);
    } catch (e) {
      setErro(textoDoErro(e));
      setEnviando(false);
    }
  }

  return (
    <Dialogo rotulo={soEvento ? "Novo evento" : "Publicar"} aoFechar={aoFechar}>
      <h2>{soEvento ? "Novo evento" : "Publicar"}</h2>
      <form className="formulario" onSubmit={(e) => void enviar(e)}>
        {!soEvento && <fieldset className="escolha-tipo">
          <legend>O que é</legend>
          <label><input type="radio" name="tipo" checked={tipo === "aviso"} onChange={() => setTipo("aviso")} /> Aviso</label>
          <label><input type="radio" name="tipo" checked={tipo === "evento"} onChange={() => setTipo("evento")} /> Evento com data</label>
        </fieldset>}
        {opcoes.length > 1 && (
          <div>
            <label htmlFor="pub-onde">Para quem</label>
            <select id="pub-onde" value={onde} onChange={(e) => setOnde(Number(e.target.value))}>
              {opcoes.map((e, i) => <option key={i} value={i}>{e.nome}</option>)}
            </select>
          </div>
        )}
        {opcoes.length === 1 && <p className="discreto">Para: {escopo!.nome}</p>}
        <div>
          <label htmlFor="pub-titulo">Título</label>
          <input id="pub-titulo" value={titulo} maxLength={150} required autoComplete="off" onChange={(e) => setTitulo(e.target.value)} />
        </div>
        {tipo === "evento" && (
          <>
            <div>
              <label htmlFor="pub-inicio">Data e hora</label>
              <input id="pub-inicio" type="datetime-local" value={inicio} required onChange={(e) => setInicio(e.target.value)} />
            </div>
            <div>
              <label htmlFor="pub-local">Local</label>
              <input id="pub-local" value={local} maxLength={150} autoComplete="off" onChange={(e) => setLocal(e.target.value)} />
            </div>
          </>
        )}
        <div>
          <label htmlFor="pub-texto">Texto</label>
          <textarea id="pub-texto" value={texto} maxLength={5000} rows={5} onChange={(e) => setTexto(e.target.value)} />
        </div>
        {tipo === "aviso" && (
          <label className="marcar">
            <input type="checkbox" checked={fixado} onChange={(e) => setFixado(e.target.checked)} /> Fixar no alto
          </label>
        )}
        {tipo === "evento" && (
          <label className="marcar">
            <input type="checkbox" checked={publica} onChange={(e) => setPublica(e.target.checked)} /> Mostrar também no site, para visitantes
          </label>
        )}
        {tipo === "evento" && !soEvento && (
          <label className="marcar">
            <input type="checkbox" checked={comInscricao} onChange={(e) => setComInscricao(e.target.checked)} /> As pessoas precisam se inscrever
          </label>
        )}
        {tipo === "evento" && comInscricao && <p className="discreto">Os inscritos recebem o lembrete na véspera.</p>}
        {tipo === "evento" && !comInscricao && (
          <>
            <label className="marcar">
              <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} /> Lembrar todos na véspera
            </label>
            {dia && (
              <div className="formulario-dupla">
                <div>
                  <label htmlFor="pub-repete">Repetir</label>
                  <select id="pub-repete" value={repete} onChange={(e) => setModo(e.target.value as typeof modo)}>
                    <option value="">Não repete</option>
                    {opcoesDaData.map((o) => <option key={o.valor} value={o.valor}>{o.nome}</option>)}
                  </select>
                </div>
                {repete && <div><label htmlFor="pub-ate">Repetir até</label><input id="pub-ate" type="date" required min={diaDe(dia)} value={fim} onChange={(e) => setAte(e.target.value)} /></div>}
              </div>
            )}
            {repete && (
              <p className={datas.length > LIMITE_DE_DATAS ? "aviso" : "nota"} role="status">
                {datas.length > LIMITE_DE_DATAS ? `São datas demais de uma vez. Escolha um dia mais perto: cabem ${LIMITE_DE_DATAS}.`
                  : datas.length === 0 ? "Até este dia não há outra data." : `Marca ${datas.length + 1} datas: ${[dia!, ...datas].slice(0, 4).map((d) => diaDoAviso.format(d)).join(", ")}${datas.length > 3 ? `, … ${diaDoAviso.format(datas.at(-1)!)}` : ""} As pessoas recebem um aviso só.`}
              </p>
            )}
          </>
        )}
        {tipo === "evento" && comInscricao && <CamposDaInscricao r={regras} mudar={(m) => setRegras({ ...regras, ...m })} noSite={publica} />}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando || !titulo.trim() || datas.length > LIMITE_DE_DATAS}>Publicar</button>
        </div>
      </form>
    </Dialogo>
  );
}

/** A página de um departamento: os avisos e a agenda dele e, para a liderança, quem participa. */
export function TelaDepartamento() {
  const { id } = useParams();
  const conta = useConta();
  const [dep, setDep] = useState<Departamento>();
  const [erro, setErro] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    api.departamento(id!, controle.signal).then(setDep, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, [id]);

  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        voltar={{ para: "/departamentos", nome: "Departamentos" }}
        titulo={dep?.nome ?? "Departamento"}
        sobre={dep && (dep.lider ? "Você é líder deste departamento" : conta.vinculo!.congregacao.nome)}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {dep && (
        <>
          <Mural departamento={dep.id} />
          {dep.pessoas && (
            <Secao titulo={`Quem participa (${dep.pessoas.length})`}>
              {dep.pessoas.length ? (
                <ul className="pessoas">
                  {dep.pessoas.map((p, i) => (
                    <li key={`${p.nome}-${i}`}>
                      <div>
                        <strong>{p.nome || "Sem nome"}{p.lider && " · líder"}</strong>
                        <span className="discreto">
                          {p.celular && <><a href={`https://wa.me/55${p.celular}`} target="_blank" rel="noreferrer">{formatarCelular(p.celular)}</a> · </>}
                          {p.congregacao}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="discreto">Ninguém ainda. A secretaria inclui as pessoas em Pessoas.</p>
              )}
            </Secao>
          )}
        </>
      )}
    </main>
  );
}

/** Para quem entrou antes de o app pedir o nome. */
export function PedirNome() {
  const conta = useConta();
  const [nome, setNome] = useState("");
  const [feito, setFeito] = useState(false);
  const [erro, setErro] = useState("");
  if (conta.nome || feito) return null;
  return (
    <form
      className="nota pedir-nome"
      onSubmit={(e) => {
        e.preventDefault();
        api.mudarNome(nome).then(
          () => {
            conta.nome = nome.trim();
            setFeito(true);
          },
          (x) => setErro(textoDoErro(x)),
        );
      }}
    >
      <label htmlFor="pedir-nome">Como a igreja chama você?</label>
      <div className="campo-senha">
        <input id="pedir-nome" value={nome} maxLength={100} required autoComplete="name" onChange={(e) => setNome(e.target.value)} />
        <button className="botao principal" disabled={!nome.trim()}>Salvar</button>
      </div>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </form>
  );
}
