import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { lerAgenda, listarMensagens } from "./acervo";
import { api, textoDoErro, type Compromisso, type MensagemResumo } from "./api";
import { Topo } from "./Casca";
import { Confirmar, Dialogo, Icone } from "./componentes";
import { jaPassou, jaPregadaEm, montarHistorico, pregacoesDe, semRepetir } from "./historico";
import { Notificacoes } from "./Notificacoes";

const diaEHora = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const comAno = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

const ANTECEDENCIAS: [number, string][] = [
  [30, "30 minutos antes"],
  [60, "1 hora antes"],
  [180, "3 horas antes"],
  [1440, "1 dia antes"],
  [2880, "2 dias antes"],
  [10080, "1 semana antes"],
];

type Formulario = { compromisso?: Compromisso; mensagemId?: string; dia?: Date };

export function Agenda() {
  const [parametros, setParametros] = useSearchParams();
  const [compromissos, setCompromissos] = useState<Compromisso[]>();
  const [doAparelho, setDoAparelho] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [vendoHistorico, setVendoHistorico] = useState(parametros.has("historico"));
  const [formulario, setFormulario] = useState<Formulario | undefined>(() => {
    const mensagemId = parametros.get("mensagem");
    return mensagemId ? { mensagemId } : parametros.has("nova") ? {} : undefined;
  });

  useEffect(() => {
    const controle = new AbortController();
    lerAgenda(controle.signal).then(
      (r) => {
        if (controle.signal.aborted) return;
        setCompromissos(r.dados);
        setDoAparelho(r.doAparelho);
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [tentativa]);

  const recarregar = useCallback(() => setTentativa((n) => n + 1), []);
  useEffect(() => {
    window.addEventListener("online", recarregar);
    return () => window.removeEventListener("online", recarregar);
  }, [recarregar]);

  function fechar(mudou: boolean) {
    setFormulario(undefined);
    if (parametros.size) setParametros({}, { replace: true });
    if (mudou) recarregar();
  }

  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const marcados = new Map<string, number>();
  for (const c of compromissos ?? []) {
    const dia = paraData(new Date(c.inicio));
    marcados.set(dia, (marcados.get(dia) ?? 0) + 1);
  }
  const proximos = compromissos?.filter((c) => !jaPassou(c)) ?? [];
  const pregadas = compromissos?.filter((c) => jaPassou(c)).length ?? 0;

  return (
    <>
      <main className="pagina pagina-larga">
        <Topo
          titulo="Minhas pregações"
          sobre="Onde e quando você vai pregar, com lembrete, e o histórico do que já pregou."
          acoes={(
            <button type="button" className="botao principal" onClick={() => setFormulario(vendoHistorico ? { dia: ultimoDomingo() } : {})}>
              <Icone nome="mais" /> {vendoHistorico ? "Registrar" : "Marcar"}
            </button>
          )}
        />

        {erro && (
          <div className="aviso" role="alert">
            <span>{erro}</span>
            <button type="button" className="botao" onClick={recarregar}>Tentar de novo</button>
          </div>
        )}
        {doAparelho && !erro && (
          <div className="nota" role="status">
            <span>Sem conexão. Esta é a agenda guardada neste aparelho.</span>
            <button type="button" className="botao" onClick={recarregar}>Tentar de novo</button>
          </div>
        )}
        {!compromissos && !erro && <p className="discreto">Carregando…</p>}
        <div className="agenda-colunas">
        <Calendario mes={mes} marcados={marcados} rotulo="Marcar em" aoMudarMes={setMes} aoEscolher={(dia) => setFormulario({ dia })} />
        <div className="agenda-lista">
        <div className="abas" role="group" aria-label="O que mostrar">
          <button type="button" aria-pressed={!vendoHistorico} onClick={() => setVendoHistorico(false)}>Próximos</button>
          <button type="button" aria-pressed={vendoHistorico} onClick={() => setVendoHistorico(true)}>
            Histórico{pregadas > 0 && ` (${pregadas})`}
          </button>
        </div>
        {vendoHistorico && compromissos && (
          <Historico compromissos={compromissos} aoEditar={(compromisso) => setFormulario({ compromisso })} />
        )}
        {!vendoHistorico && <>
        {compromissos && proximos.length === 0 && (
          <p className="discreto">Nada marcado. Anote aqui onde e quando você vai pregar.</p>
        )}

        <Lista itens={proximos} aoEditar={(compromisso) => setFormulario({ compromisso })} />
        <Notificacoes />
        </>}
        </div>
        </div>
      </main>
      {formulario && <FormularioCompromisso {...formulario} agenda={compromissos ?? []} aoFechar={fechar} />}
    </>
  );
}

function Historico({ compromissos, aoEditar }: { compromissos: Compromisso[]; aoEditar: (c: Compromisso) => void }) {
  const [busca, setBusca] = useState("");
  const { anos, total, lugares } = montarHistorico(compromissos, busca);
  if (!total && !busca) {
    return (
      <p className="discreto">
        Depois da data, o que estava marcado aparece aqui. Para guardar uma pregação antiga, toque em Registrar.
      </p>
    );
  }
  return (
    <>
      <input
        className="busca"
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        maxLength={200}
        placeholder="Buscar por mensagem ou lugar"
        aria-label="Buscar no histórico"
      />
      <p className="discreto" role="status">
        {total === 0
          ? `Nada encontrado para “${busca}”.`
          : `${total} ${total === 1 ? "pregação" : "pregações"}${lugares ? ` em ${lugares} ${lugares === 1 ? "lugar" : "lugares"}` : ""}`}
      </p>
      {anos.map(({ ano, itens }) => (
        <section key={ano}>
          <h2>{ano}</h2>
          <Lista itens={itens} aoEditar={aoEditar} />
        </section>
      ))}
    </>
  );
}

function Lista({ itens, aoEditar }: { itens: Compromisso[]; aoEditar: (c: Compromisso) => void }) {
  return (
    <ul className="cartoes compromissos">
      {itens.map((c) => <ItemDaAgenda key={c.id} compromisso={c} aoEditar={() => aoEditar(c)} />)}
    </ul>
  );
}

const mesCurto = new Intl.DateTimeFormat("pt-BR", { month: "short" });
const semanaEHora = new Intl.DateTimeFormat("pt-BR", { weekday: "long", hour: "2-digit", minute: "2-digit" });

export function ItemDaAgenda({ compromisso: c, aoEditar }: { compromisso: Compromisso; aoEditar?: () => void }) {
  const inicio = new Date(c.inicio);
  const textos = (
    <>
      <strong>{c.titulo}</strong>
      <time dateTime={c.inicio}>{semanaEHora.format(inicio)}{c.local && `, ${c.local}`}</time>
    </>
  );
  return (
    <li className="compromisso">
      <span className="data-bloco" aria-hidden="true">
        <strong>{inicio.getDate()}</strong> {mesCurto.format(inicio).replace(".", "")}
      </span>
      <div>
        {aoEditar ? <button type="button" className="agenda-item" onClick={aoEditar}>{textos}</button> : <div className="agenda-item">{textos}</div>}
        {c.mensagem_id ? (
          <Link to={`/mensagens/${c.mensagem_id}`}>{c.mensagem_titulo}</Link>
        ) : (
          <span className="discreto">Sem mensagem escolhida</span>
        )}
      </div>
    </li>
  );
}

const mesEAno = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
const diaInteiro = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });

/** Mês com os dias marcados: serve a "Minhas pregações" e à agenda da igreja. */
export function Calendario({ mes, marcados, escolhido, rotulo, aoMudarMes, aoEscolher }: {
  /** O primeiro dia do mês. */
  mes: Date;
  /** Quantos itens há em cada dia. */
  marcados: Map<string, number>;
  escolhido?: string;
  /** O que tocar num dia faz, para o leitor de tela. */
  rotulo: string;
  aoMudarMes: (mes: Date) => void;
  aoEscolher: (dia: Date) => void;
}) {
  const andar = (passo: number) => aoMudarMes(new Date(mes.getFullYear(), mes.getMonth() + passo, 1));
  const hoje = paraData(new Date());
  const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  return (
    <section className="calendario" aria-label="Calendário">
      <header>
        <h2>{mesEAno.format(mes)}</h2>
        <button type="button" className="botao-icone" onClick={() => andar(-1)} aria-label="Mês anterior"><Icone nome="voltar" /></button>
        <button type="button" className="botao-icone" onClick={() => andar(1)} aria-label="Próximo mês"><Icone nome="avancar" /></button>
      </header>
      <div className="calendario-dias">
        {["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map((d) => <span key={d} aria-hidden="true">{d}</span>)}
        {Array.from({ length: dias }, (_, i) => {
          const dia = new Date(mes.getFullYear(), mes.getMonth(), i + 1, 19);
          const chave = paraData(dia);
          const total = marcados.get(chave) ?? 0;
          return (
            <button
              key={chave}
              type="button"
              className={total ? "marcado" : undefined}
              style={i === 0 ? { gridColumnStart: mes.getDay() + 1 } : undefined}
              aria-current={chave === hoje ? "date" : undefined}
              aria-pressed={escolhido === undefined ? undefined : escolhido === chave}
              aria-label={`${rotulo} ${diaInteiro.format(dia)}${total ? `, ${total} já ${total === 1 ? "marcado" : "marcados"}` : ""}`}
              onClick={() => aoEscolher(dia)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </section>
  );
}

const dois = (n: number) => String(n).padStart(2, "0");
export const paraData = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const paraHora = (d: Date) => `${dois(d.getHours())}:${dois(d.getMinutes())}`;

/** O próximo domingo às 19h é o palpite mais provável. */
function proximoDomingo() {
  const d = new Date();
  d.setDate(d.getDate() + (7 - d.getDay()));
  d.setHours(19, 0, 0, 0);
  return d;
}

function ultimoDomingo() {
  const d = proximoDomingo();
  d.setDate(d.getDate() - 7);
  return d;
}

function FormularioCompromisso({ compromisso, mensagemId, dia, agenda, aoFechar }: Formulario & {
  agenda: Compromisso[];
  aoFechar: (mudou: boolean) => void;
}) {
  const [inicial] = useState(() => (compromisso ? new Date(compromisso.inicio) : dia ?? proximoDomingo()));
  const [titulo, setTitulo] = useState(compromisso?.titulo ?? "");
  const [local, setLocal] = useState(compromisso?.local ?? "");
  const [data, setData] = useState(paraData(inicial));
  const [hora, setHora] = useState(paraHora(inicial));
  const [mensagem, setMensagem] = useState(compromisso?.mensagem_id ?? mensagemId ?? "");
  const [lembrete, setLembrete] = useState(compromisso ? compromisso.lembrete_minutos : 1440);
  const [mensagens, setMensagens] = useState<MensagemResumo[]>([]);
  const [excluindo, setExcluindo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    listarMensagens("").then(
      (r) => setMensagens(r.dados),
      () => {
        // Sem a lista, o compromisso ainda pode ser marcado e a mensagem escolhida depois.
      },
    );
  }, []);

  async function executar(acao: () => Promise<unknown>) {
    if (enviando) return;
    setEnviando(true);
    setErro("");
    try {
      await acao();
      aoFechar(true);
    } catch (e) {
      setErro(textoDoErro(e));
      setEnviando(false);
    }
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    const campos = {
      titulo,
      local,
      mensagem_id: mensagem || null,
      inicio: new Date(`${data}T${hora}`).toISOString(),
      fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
      lembrete_minutos: lembrete,
    };
    void executar(() => (compromisso ? api.editarCompromisso(compromisso.id, campos) : api.marcarCompromisso(campos)));
  }

  if (excluindo && compromisso) {
    return (
      <Confirmar
        titulo="Excluir da agenda?"
        acao="Excluir"
        aoFechar={() => setExcluindo(false)}
        aoConfirmar={() => {
          setExcluindo(false);
          void executar(() => api.excluirCompromisso(compromisso.id));
        }}
      >
        “{compromisso.titulo}” sai da agenda e o lembrete não será enviado. A mensagem continua guardada.
      </Confirmar>
    );
  }

  const momento = Date.parse(`${data}T${hora}`);
  const passada = jaPassou({ inicio: `${data}T${hora}` });
  const rotulo = compromisso ? "Editar compromisso" : passada ? "Registrar pregação" : "Marcar na agenda";
  const repetida = jaPregadaEm(agenda, { mensagemId: mensagem, local, antesDe: momento, exceto: compromisso?.id });
  // A lista pode não ter chegado, ou a mensagem pode ter saído dela.
  const falta = mensagem && !mensagens.some((m) => m.id === mensagem);
  return (
    <Dialogo rotulo={rotulo} aoFechar={() => aoFechar(false)}>
      <h2>{rotulo}</h2>
      <form className="formulario" onSubmit={salvar}>
        <div>
          <label htmlFor="c-titulo">Título</label>
          <input id="c-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} required autoComplete="off" placeholder="Ex.: Culto de domingo" />
        </div>
        <div className="formulario-dupla">
          <div>
            <label htmlFor="c-data">Data</label>
            <input id="c-data" type="date" value={data} onChange={(e) => setData(e.target.value)} max="2100-12-31" required />
          </div>
          <div>
            <label htmlFor="c-hora">Hora</label>
            <input id="c-hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} required />
          </div>
        </div>
        <div>
          <label htmlFor="c-local">Local</label>
          <input id="c-local" value={local} onChange={(e) => setLocal(e.target.value)} maxLength={200} autoComplete="off" list="c-locais" placeholder="Ex.: Igreja Central" />
          <datalist id="c-locais">{semRepetir(agenda.map((c) => c.local)).map((l) => <option key={l} value={l} />)}</datalist>
        </div>
        <div>
          <label htmlFor="c-mensagem">Mensagem</label>
          <select id="c-mensagem" value={mensagem} onChange={(e) => setMensagem(e.target.value)}>
            <option value="">Escolher depois</option>
            {falta && <option value={mensagem}>{compromisso?.mensagem_titulo ?? "Mensagem atual"}</option>}
            {mensagens.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
          </select>
        </div>
        {repetida && (
          <p className="nota" role="status">
            Você já pregou esta mensagem em {repetida.local}, no dia {comAno.format(new Date(repetida.inicio))}.
          </p>
        )}
        {!passada && <div>
          <label htmlFor="c-lembrete">Lembrete</label>
          <select id="c-lembrete" value={lembrete ?? ""} onChange={(e) => setLembrete(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Sem lembrete</option>
            {ANTECEDENCIAS.map(([minutos, nome]) => <option key={minutos} value={minutos}>{nome}</option>)}
          </select>
        </div>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          {compromisso && (
            <button type="button" className="botao perigo-leve afastado" disabled={enviando} onClick={() => setExcluindo(true)}>Excluir</button>
          )}
          <button type="button" className="botao" onClick={() => aoFechar(false)}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

/** No editor: quando esta mensagem será ou foi pregada. */
export function DatasDaMensagem({ id }: { id: string }) {
  const [datas, setDatas] = useState<Compromisso[]>([]);
  useEffect(() => {
    const controle = new AbortController();
    lerAgenda(controle.signal).then(
      (r) => !controle.signal.aborted && setDatas(r.dados.filter((c) => c.mensagem_id === id)),
      () => {
        // A agenda é um complemento: sem ela, o editor segue normal.
      },
    );
    return () => controle.abort();
  }, [id]);

  const proxima = datas.find((c) => !jaPassou(c));
  const feitas = pregacoesDe(datas, id).reverse();
  return (
    <div className="datas">
      {proxima && <span>Será pregada {diaEHora.format(new Date(proxima.inicio))}, {proxima.titulo}</span>}
      {feitas.length > 0 && (
        <details>
          <summary>{feitas.length === 1 ? "Pregada 1 vez" : `Pregada ${feitas.length} vezes`}</summary>
          <ul>
            {feitas.map((c) => <li key={c.id}>{comAno.format(new Date(c.inicio))}, {[c.titulo, c.local].filter(Boolean).join(", ")}</li>)}
          </ul>
        </details>
      )}
      <Link className="botao" to={`/agenda?mensagem=${id}`}>Marcar data</Link>
    </div>
  );
}
