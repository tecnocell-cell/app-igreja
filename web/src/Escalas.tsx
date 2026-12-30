import { useCallback, useEffect, useId, useState } from "react";
import { api, type DadosEscala, type DiasFora, type Escala, type Lugar, type PessoaEscalada } from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { Confirmar } from "./Igreja";
import { usePendencias } from "./Pendencias";
import { useAosPoucos } from "./useAosPoucos";
import { dataEmTexto, diaDe, hoje, horaDe, useDados } from "./useDados";

const quando = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const RESPOSTAS = { pendente: "Aguardando", aceita: "Confirmou", recusada: "Não pode" } as const;
const TAREFAS = ["Dirigir o culto", "Pregação", "Louvor", "Leitura bíblica", "Oração", "Recepção", "Portaria", "Som", "Mídia e telão", "Crianças", "Limpeza", "Santa Ceia"];

export function TelaEscalas() {
  const eu = useConta().id;
  const [passadas, setPassadas] = useState(false);
  const buscar = useCallback((signal: AbortSignal) => api.escalas(passadas, signal), [passadas]);
  const { dados, setDados, erro, recarregar, fazer } = useDados(buscar);
  const { atualizar } = usePendencias();
  const [editando, setEditando] = useState<{ escala?: Escala; copia?: boolean }>();
  const [recusando, setRecusando] = useState<Escala>();
  const [repetidos, setRepetidos] = useState<string[]>([]);
  const mudar = async (acao: () => Promise<unknown>) => { await fazer(acao); atualizar(); };

  const [naTela, verMais] = useAosPoucos(dados?.escalas ?? [], 30);
  const minhas = passadas ? [] : dados?.escalas.filter((e) => e.pessoas.some((p) => p.usuario_id === eu)) ?? [];
  const podeCriar = !!dados?.lugares.length;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        titulo="Escalas"
        sobre="Quem serve em cada culto e reunião."
        acoes={podeCriar && <button type="button" className="botao principal" onClick={() => setEditando({})}><Icone nome="mais" /> Montar escala</button>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {repetidos.length > 0 && (
        <div className="nota" role="status">
          <p><strong>Escala salva. Confira:</strong></p>
          <ul>{repetidos.map((r) => <li key={r}>{r}</li>)}</ul>
          <button type="button" className="botao-texto" onClick={() => setRepetidos([])}>Entendi</button>
        </div>
      )}
      {minhas.length > 0 && (
        <Secao titulo="Você está na escala">
          <ul className="minhas-escalas">
            {minhas.map((e) => {
              const partes = e.pessoas.filter((p) => p.usuario_id === eu);
              const resposta = partes[0]!.resposta;
              return (
                <li key={e.id} className={resposta === "pendente" ? "esperando" : undefined}>
                  <div>
                    <strong>{partes.map((p) => p.tarefa).join(", ")}</strong>
                    <p>{e.titulo} · {quando.format(new Date(e.inicio))}</p>
                    <p className="discreto miudo">{e.onde}</p>
                  </div>
                  <div className="pessoas-acoes">
                    {resposta !== "pendente" && <span className={resposta === "recusada" ? "etiqueta alerta" : "etiqueta no-ar"}>{resposta === "aceita" ? "Você confirmou" : "Você avisou que não pode"}</span>}
                    {resposta !== "recusada" && <button type="button" className="botao" onClick={() => setRecusando(e)}>Não posso</button>}
                    {resposta !== "aceita" && <button type="button" className="botao principal" onClick={() => void mudar(() => api.responderEscala(e.id, true))}>Confirmar</button>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Secao>
      )}
      <nav className="abas-pagina" aria-label="Período">
        {[false, true].map((p) => <button key={String(p)} type="button" aria-current={p === passadas ? "page" : undefined} onClick={() => { if (p !== passadas) { setDados(undefined); setPassadas(p); } }}>{p ? "Já passaram" : "Próximas"}</button>)}
      </nav>
      {!dados ? !erro && <p className="discreto">Carregando…</p> : dados.escalas.length === 0 ? (
        <p className="discreto">{passadas ? "Nenhuma escala antiga." : podeCriar ? "Nenhuma escala marcada. Monte a primeira: cada pessoa recebe um aviso e confirma pelo app." : "Nenhuma escala marcada na sua congregação."}</p>
      ) : (
        <ul className="escalas">
          {naTela.map((e) => (
            <li key={e.id} className="escala">
              <div className="escala-topo">
                <div><h2>{e.titulo}</h2><p>{quando.format(new Date(e.inicio))}</p><p className="discreto miudo">{e.onde}</p></div>
                {e.pode_editar && (
                  <div className="pessoas-acoes">
                    {!passadas && <button type="button" className="botao" aria-label={`Mudar ${e.titulo}`} onClick={() => setEditando({ escala: e })}>Mudar</button>}
                    <button type="button" className="botao" aria-label={`Usar ${e.titulo} de novo`} onClick={() => setEditando({ escala: e, copia: true })}>Usar de novo</button>
                    <Confirmar rotulo="Apagar" pergunta={`Apagar a escala “${e.titulo}”?`} aoConfirmar={() => void mudar(() => api.excluirEscala(e.id))} />
                  </div>
                )}
              </div>
              {e.observacao && <p className="escala-obs">{e.observacao}</p>}
              <ul className="escala-pessoas">
                {e.pessoas.map((p, i) => (
                  <li key={i} className={p.usuario_id === eu ? "eu" : undefined}>
                    <span className="discreto">{p.tarefa}</span>
                    <strong>{p.nome}</strong>
                    {p.usuario_id && <span className={{ pendente: "etiqueta", aceita: "etiqueta no-ar", recusada: "etiqueta alerta" }[p.resposta]}>{RESPOSTAS[p.resposta]}</span>}
                    {p.motivo && <span className="discreto miudo motivo">{p.motivo}</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {verMais}
      <DiasEmQueNaoPosso escalas={dados?.escalas.filter((e) => e.pessoas.some((p) => p.usuario_id === eu && p.resposta !== "recusada")) ?? []} />
      {editando && dados && (
        <FormularioDaEscala {...editando} lugares={dados.lugares} aoFechar={() => setEditando(undefined)}
          aoSalvar={(r) => { setEditando(undefined); setRepetidos(r); if (passadas) { setDados(undefined); setPassadas(false); } recarregar(); atualizar(); }} />
      )}
      {recusando && <NaoPosso escala={recusando} aoFechar={() => setRecusando(undefined)} aoSalvar={() => { setRecusando(undefined); recarregar(); atualizar(); }} />}
    </main>
  );
}

/** Quem monta a escala vê o aviso ao lado do nome, antes de escolher. */
function DiasEmQueNaoPosso({ escalas }: { escalas: Escala[] }) {
  const { dados, erro, recarregar, fazer } = useDados(api.meusDiasFora);
  const [marcando, setMarcando] = useState(false);
  const [p, setP] = useState<DiasFora>({ de: "", ate: "" });
  const { enviando, erro: falha, enviar } = useEnvio();
  const choques = dados ? escalas.filter((e) => dados.some((f) => f.de <= diaDe(new Date(e.inicio)) && diaDe(new Date(e.inicio)) <= f.ate)) : [];
  return (
    <Secao titulo="Dias em que não posso" acao={<button type="button" className="botao" onClick={() => { setP({ de: "", ate: "" }); setMarcando(true); }}>Marcar dias</button>}>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {dados?.length ? (
        <ul className="linhas em-cartao">
          {dados.map((f) => (
            <li key={f.id}>
              <strong>{f.de === f.ate ? dataEmTexto(f.de) : `${dataEmTexto(f.de)} a ${dataEmTexto(f.ate)}`}</strong>
              <button type="button" className="botao-texto" aria-label={`Apagar ${dataEmTexto(f.de)}`} onClick={() => void fazer(() => api.desmarcarDiasFora(f.id))}>Apagar</button>
            </li>
          ))}
        </ul>
      ) : dados && <p className="discreto">Vai viajar ou trabalhar? Marque os dias, e quem monta a escala vê antes de escolher você.</p>}
      {choques.length > 0 && <p className="nota">Você ainda está em {choques.map((e) => `“${e.titulo}”, ${dataEmTexto(diaDe(new Date(e.inicio)))}`).join("; ")}. Toque em “Não posso” lá em cima para avisar.</p>}
      {marcando && (
        <Dialogo rotulo="Dias em que não posso" aoFechar={() => setMarcando(false)}>
          <h2>Dias em que não posso</h2>
          <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.marcarDiasFora({ de: p.de, ate: p.ate || p.de }); setMarcando(false); recarregar(); })}>
            <div className="formulario-dupla">
              <div><label htmlFor="f-de">Do dia</label><input id="f-de" type="date" required min={hoje()} value={p.de} onChange={(e) => setP({ ...p, de: e.target.value })} /></div>
              <div><label htmlFor="f-ate">Até o dia</label><input id="f-ate" type="date" min={p.de || hoje()} value={p.ate} onChange={(e) => setP({ ...p, ate: e.target.value })} /></div>
            </div>
            <p className="discreto">Para um dia só, deixe o segundo em branco. O motivo não é perguntado.</p>
            {falha && <p className="aviso" role="alert">{falha}</p>}
            <div className="dialogo-acoes"><button type="button" className="botao" onClick={() => setMarcando(false)}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
          </form>
        </Dialogo>
      )}
    </Secao>
  );
}

function NaoPosso({ escala, aoFechar, aoSalvar }: { escala: Escala; aoFechar: () => void; aoSalvar: () => void }) {
  const [motivo, setMotivo] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Avisar que não posso" aoFechar={aoFechar}>
      <h2>Avisar que não posso</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.responderEscala(escala.id, false, motivo); aoSalvar(); })}>
        <p>{escala.titulo}, {quando.format(new Date(escala.inicio))}. Quem montou a escala recebe o aviso e procura outra pessoa.</p>
        <div><label htmlFor="n-motivo">Motivo (se quiser dizer)</label><input id="n-motivo" maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Voltar</button><button className="botao principal" disabled={enviando}>Avisar</button></div>
      </form>
    </Dialogo>
  );
}

const FORA = "fora";
/** `quem`: vazio ainda não escolhido, FORA é alguém sem o app, ou o id da pessoa. */
interface Linha { chave: number; tarefa: string; quem: string; nome: string }
let chaves = 0;
const linha = (p?: PessoaEscalada): Linha => ({ chave: ++chaves, tarefa: p?.tarefa ?? "", quem: p ? p.usuario_id ?? FORA : "", nome: p?.usuario_id === null ? p.nome : "" });

/** "Usar de novo" pula semanas inteiras até cair num dia que ainda vem: o culto de domingo continua no domingo. */
export function proximaVez(inicio: Date, agora = Date.now()) {
  const d = new Date(inicio);
  // Dia a dia, e não milissegundos, para manter a hora quando o horário de verão muda.
  do d.setDate(d.getDate() + 7); while (d.getTime() <= agora);
  return d;
}

function FormularioDaEscala({ escala, copia, lugares, aoFechar, aoSalvar }: { escala?: Escala; copia?: boolean; lugares: Lugar[]; aoFechar: () => void; aoSalvar: (repetidos: string[]) => void }) {
  const minha = useConta().vinculo!.congregacao.id;
  const id = useId();
  const inicial = escala ? (copia ? proximaVez(new Date(escala.inicio)) : new Date(escala.inicio)) : undefined;
  const editando = escala && !copia;
  const [congregacao, setCongregacao] = useState(() => lugares.find((l) => l.id === (escala?.congregacao_id ?? minha))?.id ?? lugares[0]!.id);
  const lugar = lugares.find((l) => l.id === congregacao)!;
  const [departamento, setDepartamento] = useState<string | null>(() => (escala ? escala.departamento_id : lugar.geral ? null : lugar.departamentos[0]!.id));
  const [titulo, setTitulo] = useState(escala?.titulo ?? "");
  const [data, setData] = useState(inicial ? diaDe(inicial) : "");
  const [hora, setHora] = useState(inicial ? horaDe(inicial) : "19:00");
  const [observacao, setObservacao] = useState(escala?.observacao ?? "");
  const [linhas, setLinhas] = useState<Linha[]>(() => (escala ? escala.pessoas.map(linha) : [linha()]));
  const [pessoas, setPessoas] = useState<{ id: string; nome: string; fora: DiasFora[] }[]>();
  const [falha, setFalha] = useState(false);
  const { enviando, erro, enviar } = useEnvio();
  useEffect(() => {
    const controle = new AbortController();
    setPessoas(undefined);
    setFalha(false);
    api.pessoasParaEscala(congregacao, departamento, controle.signal).then(setPessoas, () => !controle.signal.aborted && setFalha(true));
    return () => controle.abort();
  }, [congregacao, departamento]);

  const mudar = (chave: number, m: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.chave === chave ? { ...x, ...m } : x)));
  // Quem já estava na escala e saiu da congregação continua aparecendo com o nome.
  const antigos = escala?.pessoas.filter((p) => p.usuario_id && pessoas && !pessoas.some((x) => x.id === p.usuario_id)) ?? [];
  // Trocar de lugar esvazia quem não é de lá.
  function mudarLugar(c: string, d: string | null) {
    setCongregacao(c);
    setDepartamento(d);
    setLinhas((l) => l.map((x) => (x.quem === FORA ? x : { ...x, quem: "" })));
  }
  const dados = (): DadosEscala => ({
    congregacao_id: congregacao, departamento_id: departamento, titulo, observacao,
    inicio: new Date(`${data}T${hora}`).toISOString(), fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
    pessoas: linhas.map((l) => ({ tarefa: l.tarefa, usuario_id: l.quem === FORA ? null : l.quem, nome: l.quem === FORA ? l.nome : "" })),
  });
  // Quem avisou que não pode continua podendo ser escolhido: às vezes a pessoa combinou por fora.
  const naoPode = (p: { fora: DiasFora[] }) => !!data && p.fora.some((f) => f.de <= data && data <= f.ate);
  const semPoder = pessoas?.filter((p) => naoPode(p) && linhas.some((l) => l.quem === p.id)) ?? [];
  const passou = !editando && !!data && new Date(`${data}T${hora}`).getTime() < Date.now();
  return (
    <Dialogo rotulo={editando ? "Mudar a escala" : "Montar escala"} classe="janela-larga" aoFechar={aoFechar}>
      <h2>{editando ? "Mudar a escala" : copia ? "Usar a escala de novo" : "Montar escala"}</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => aoSalvar((await api.salvarEscala(editando ? escala.id : undefined, dados())).repetidos))}>
        <div><label htmlFor={`${id}t`}>Culto ou reunião</label><input id={`${id}t`} required maxLength={120} placeholder="Ex.: Culto da família" value={titulo} onChange={(e) => setTitulo(e.target.value)} /></div>
        <div className="formulario-dupla">
          <div><label htmlFor={`${id}d`}>Dia</label><input id={`${id}d`} type="date" required value={data} onChange={(e) => setData(e.target.value)} /></div>
          <div><label htmlFor={`${id}h`}>Hora</label><input id={`${id}h`} type="time" required value={hora} onChange={(e) => setHora(e.target.value)} /></div>
        </div>
        {passou && <p className="nota">Este horário já passou. Ninguém recebe aviso.</p>}
        {!editando && (lugares.length > 1 || lugar.departamentos.length > 0) && (
          <div className="formulario-dupla">
            {lugares.length > 1 && (
              <div>
                <label htmlFor={`${id}c`}>Congregação</label>
                <select id={`${id}c`} value={congregacao} onChange={(e) => { const l = lugares.find((x) => x.id === e.target.value)!; mudarLugar(l.id, l.geral ? null : l.departamentos[0]!.id); }}>
                  {lugares.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
                </select>
              </div>
            )}
            <div>
              <label htmlFor={`${id}p`}>Escala de</label>
              <select id={`${id}p`} value={departamento ?? ""} onChange={(e) => mudarLugar(congregacao, e.target.value || null)}>
                {lugar.geral && <option value="">Toda a congregação</option>}
                {lugar.departamentos.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
              </select>
            </div>
          </div>
        )}
        <fieldset className="escala-linhas">
          <legend>Quem faz o quê</legend>
          {falha && <p className="aviso">Não consegui buscar os nomes. Feche e tente de novo.</p>}
          <datalist id={`${id}l`}>{TAREFAS.map((t) => <option key={t} value={t} />)}</datalist>
          {linhas.map((l, i) => (
            <div key={l.chave} className="escala-linha">
              <input aria-label={`Tarefa ${i + 1}`} list={`${id}l`} required maxLength={60} placeholder="Tarefa" value={l.tarefa} onChange={(e) => mudar(l.chave, { tarefa: e.target.value })} />
              <select aria-label={`Pessoa ${i + 1}`} required value={l.quem} onChange={(e) => mudar(l.chave, { quem: e.target.value })}>
                <option value="">{pessoas ? "Escolha a pessoa" : "Carregando…"}</option>
                {pessoas?.map((p) => <option key={p.id} value={p.id}>{p.nome}{naoPode(p) && " (não pode neste dia)"}</option>)}
                {editando && antigos.filter((p, n) => antigos.findIndex((x) => x.usuario_id === p.usuario_id) === n).map((p) => <option key={p.usuario_id} value={p.usuario_id!}>{p.nome}</option>)}
                <option value={FORA}>Alguém que não usa o app</option>
              </select>
              <button type="button" className="botao-icone" aria-label={`Tirar a linha ${i + 1}`} disabled={linhas.length === 1} onClick={() => setLinhas((x) => x.filter((y) => y.chave !== l.chave))}><Icone nome="fechar" /></button>
              {l.quem === FORA && <input className="escala-nome" aria-label={`Nome da pessoa ${i + 1}`} required maxLength={120} placeholder="Nome da pessoa" value={l.nome} onChange={(e) => mudar(l.chave, { nome: e.target.value })} />}
            </div>
          ))}
          <button type="button" className="botao" disabled={linhas.length >= 80} onClick={() => setLinhas((l) => [...l, linha()])}><Icone nome="mais" /> Outra pessoa</button>
        </fieldset>
        {semPoder.length > 0 && <p className="nota" role="status">{semPoder.map((p) => p.nome).join(", ")} {semPoder.length === 1 ? "avisou que não pode" : "avisaram que não podem"} neste dia.</p>}
        <div><label htmlFor={`${id}o`}>Recado para todos (se quiser)</label><textarea id={`${id}o`} className="com-rolagem" rows={2} maxLength={1000} placeholder="Ex.: chegar 30 minutos antes" value={observacao} onChange={(e) => setObservacao(e.target.value)} /></div>
        {editando && <p className="discreto">Se o dia ou a hora mudar, todos confirmam de novo.</p>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando || !pessoas}>{editando ? "Salvar" : "Salvar e avisar"}</button></div>
      </form>
    </Dialogo>
  );
}
