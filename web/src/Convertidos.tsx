import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, ETAPAS, textoDoErro, type ContatoComVisitante, type Convertido, type Etapa } from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { formatarCelular } from "./Ficha";
import { baixarCsv, Confirmar } from "./Igreja";
import { usePendencias } from "./Pendencias";
import { useAosPoucos } from "./useAosPoucos";
import { dataEmTexto, hoje, useDados } from "./useDados";

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const momento = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const CAMINHO: Etapa[] = ["decisao", "discipulado", "batismo", "membro"];
const andando = (c: Pick<Convertido, "etapa">) => c.etapa !== "membro" && c.etapa !== "encerrado";
/** O mesmo prazo do servidor: sem nenhuma anotação por este tempo, a pessoa aparece em destaque. */
export const DIAS_SEM_CONTATO = 14;
/** O que está parado neste acompanhamento, ou vazio. */
export const oQueFalta = (c: Pick<Convertido, "etapa" | "responsavel_id" | "parado_ha">) =>
  !andando(c) ? "" : !c.responsavel_id ? "Sem ninguém acompanhando" : c.parado_ha >= DIAS_SEM_CONTATO ? `Sem notícia há ${c.parado_ha} dias` : "";

/** O caminho de quem decidiu seguir a Jesus. A secretaria vê todos da congregação; o responsável, só os que acompanha. */
export function TelaConvertidos() {
  const { dados, erro, recarregar } = useDados(api.convertidos);
  const { atualizar } = usePendencias();
  // A janela do visitante manda para cá, com o nome e o celular já escritos.
  const [parametros, setParametros] = useSearchParams();
  const visitante = parametros.get("visitante") ?? undefined;
  const [criando, setCriando] = useState(!!visitante);
  const [aberto, setAberto] = useState<string>();
  const [filtro, setFiltro] = useState<"" | "todos" | Etapa>("");
  const [onde, setOnde] = useState("");
  const [busca, setBusca] = useState("");
  const mudou = useCallback(() => { recarregar(); atualizar(); }, [recarregar, atualizar]);
  const fechar = () => { setCriando(false); if (visitante) setParametros({}, { replace: true }); };

  const equipe = !!dados?.congregacoes.length;
  const varias = (dados?.congregacoes.length ?? 0) > 1;
  const nomeDe = (id: string) => dados?.congregacoes.find((c) => c.id === id)?.nome ?? "";
  const termo = semAcento(busca.trim());
  const vistos = dados?.convertidos.filter((c) => (!onde || c.congregacao_id === onde) && (filtro === "todos" || (filtro ? c.etapa === filtro : andando(c))) && (!termo || semAcento(c.nome).includes(termo))) ?? [];
  const [naTela, verMais] = useAosPoucos(vistos);
  const escolhido = dados?.convertidos.find((c) => c.id === aberto);
  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        titulo="Novos convertidos"
        sobre="Quem decidiu seguir a Jesus, do primeiro dia até ser recebido como membro."
        acoes={equipe && <button type="button" className="botao principal" onClick={() => setCriando(true)}><Icone nome="mais" /> Novo convertido</button>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          {dados.convertidos.length > 0 && (
            <dl className="numeros">
              {CAMINHO.map((e) => <div key={e}><dt>{ETAPAS[e]}</dt><dd>{dados.convertidos.filter((c) => c.etapa === e).length}</dd></div>)}
            </dl>
          )}
          {!dados.convertidos.length ? (
            <div className="secao"><p>{equipe ? "Ninguém cadastrado ainda. Quando alguém aceitar a Jesus, anote aqui e escolha quem vai acompanhar: assim ninguém fica esquecido." : "Você não está acompanhando ninguém no momento."}</p></div>
          ) : (
            <>
              <div className="busca-pessoas">
                <input type="search" aria-label="Buscar pelo nome" placeholder="Buscar pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
                <select aria-label="Etapa" value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)}>
                  <option value="">Em acompanhamento</option>
                  {Object.entries(ETAPAS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                  <option value="todos">Todos</option>
                </select>
                {varias && <select aria-label="Congregação" value={onde} onChange={(e) => setOnde(e.target.value)}><option value="">Todas as congregações</option>{dados.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
              </div>
              {!vistos.length ? <p className="discreto">Ninguém encontrado.</p> : (
                <table className="tabela">
                  <thead><tr><th>Nome</th><th>Decisão</th><th>Etapa</th><th>Quem acompanha</th><th><span className="so-leitor">Ações</span></th></tr></thead>
                  <tbody>
                    {naTela.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.nome}</strong>{varias && <><br /><span className="discreto">{nomeDe(c.congregacao_id)}</span></>}</td>
                        <td data-rotulo="Decisão">{dataEmTexto(c.decidiu_em)}</td>
                        <td><span className={c.etapa === "membro" ? "etiqueta no-ar" : "etiqueta"}>{ETAPAS[c.etapa]}</span></td>
                        <td data-rotulo="Quem acompanha">{c.responsavel}{oQueFalta(c) && <>{c.responsavel && <br />}<span className="etiqueta alerta">{oQueFalta(c)}</span></>}</td>
                        <td className="tabela-acoes"><button type="button" className="botao" aria-label={`Abrir ${c.nome}`} onClick={() => setAberto(c.id)}>Abrir</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {verMais}
              {equipe && vistos.length > 0 && (
                <div className="pessoas-acoes">
                  <button type="button" className="botao" onClick={() => baixarCsv(
                    "novos-convertidos.csv", ["Nome", "Celular", "Decisão", "Etapa", "Quem acompanha", "Batismo", "Congregação"],
                    vistos.map((c) => [c.nome, formatarCelular(c.celular), c.decidiu_em, ETAPAS[c.etapa], c.responsavel ?? "", c.batizado_em ?? "", nomeDe(c.congregacao_id)]),
                  )}>Baixar planilha</button>
                </div>
              )}
            </>
          )}
          {criando && equipe && <NovoConvertido visitante={visitante} congregacoes={dados.congregacoes} aoFechar={fechar} aoSalvar={() => { fechar(); mudou(); }} />}
          {escolhido && <JanelaDoConvertido key={escolhido.id} c={escolhido} equipe={dados.congregacoes.some((x) => x.id === escolhido.congregacao_id)} aoMudar={mudou} aoFechar={() => setAberto(undefined)} />}
        </>
      )}
    </main>
  );
}

interface Campos { nome: string; celular: string; decidiu_em: string; usuario_id: string | null; responsavel_id: string | null; observacao: string }
function usePessoas(congregacao: string, ativo = true) {
  const [pessoas, setPessoas] = useState<{ id: string; nome: string }[]>();
  useEffect(() => {
    if (!ativo) return;
    const controle = new AbortController();
    setPessoas(undefined);
    api.pessoasParaAcompanhar(congregacao, controle.signal).then(setPessoas, () => !controle.signal.aborted && setPessoas([]));
    return () => controle.abort();
  }, [congregacao, ativo]);
  return pessoas;
}
function CamposDoConvertido({ c, pessoas, mudar }: { c: Campos; pessoas?: { id: string; nome: string }[]; mudar: (m: Partial<Campos>) => void }) {
  const escolher = (id: string, campo: "responsavel_id" | "usuario_id", vazio: string) => (
    <select id={id} value={pessoas ? c[campo] ?? "" : ""} disabled={!pessoas} onChange={(e) => mudar({ [campo]: e.target.value || null })}>
      <option value="">{pessoas ? vazio : "Carregando…"}</option>
      {pessoas?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
    </select>
  );
  return (
    <>
      <div className="formulario-dupla">
        <div><label htmlFor="nc-nome">Nome</label><input id="nc-nome" required minLength={2} maxLength={120} autoComplete="off" value={c.nome} onChange={(e) => mudar({ nome: e.target.value })} /></div>
        <div><label htmlFor="nc-celular">Celular com DDD</label><input id="nc-celular" type="tel" autoComplete="off" placeholder="(00) 00000-0000" value={c.celular} onChange={(e) => mudar({ celular: formatarCelular(e.target.value) })} /></div>
      </div>
      <div className="formulario-dupla">
        <div><label htmlFor="nc-dia">Dia da decisão</label><input id="nc-dia" type="date" required max={hoje()} value={c.decidiu_em} onChange={(e) => mudar({ decidiu_em: e.target.value })} /></div>
        <div><label htmlFor="nc-quem">Quem vai acompanhar</label>{escolher("nc-quem", "responsavel_id", "Escolher depois")}</div>
      </div>
      <div><label htmlFor="nc-cadastro">Cadastro na igreja, se já tiver</label>{escolher("nc-cadastro", "usuario_id", "Ainda não tem")}</div>
      <div><label htmlFor="nc-obs">Observação</label><textarea id="nc-obs" className="com-rolagem" rows={2} maxLength={1000} placeholder="Ex.: pode receber visita à noite" value={c.observacao} onChange={(e) => mudar({ observacao: e.target.value })} /></div>
    </>
  );
}

function NovoConvertido({ visitante, congregacoes, aoFechar, aoSalvar }: { visitante?: string; congregacoes: { id: string; nome: string }[]; aoFechar: () => void; aoSalvar: () => void }) {
  const minha = useConta().vinculo!.congregacao.id;
  const [onde, setOnde] = useState(congregacoes.find((c) => c.id === minha)?.id ?? congregacoes[0]!.id);
  const [c, setC] = useState<Campos>({ nome: "", celular: "", decidiu_em: hoje(), usuario_id: null, responsavel_id: null, observacao: "" });
  const pessoas = usePessoas(onde);
  const { enviando, erro, enviar } = useEnvio();
  const mudar = (m: Partial<Campos>) => setC((x) => ({ ...x, ...m }));
  useEffect(() => {
    if (!visitante) return;
    const controle = new AbortController();
    api.visitantes(controle.signal).then(({ visitantes }) => {
      const v = visitantes.find((x) => x.id === visitante);
      if (!v) return;
      setOnde(v.congregacao_id);
      setC((x) => ({ ...x, nome: v.nome, celular: formatarCelular(v.celular), decidiu_em: v.ultima_visita }));
    }, () => {});
    return () => controle.abort();
  }, [visitante]);
  return (
    <Dialogo rotulo="Novo convertido" aoFechar={aoFechar}>
      <h2>Novo convertido</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.novoConvertido({ ...c, congregacao_id: onde, visitante_id: visitante ?? null }); aoSalvar(); })}>
        <p className="discreto">Diga à pessoa que a igreja vai guardar estes dados para acompanhá-la.</p>
        {!visitante && congregacoes.length > 1 && (
          <div><label htmlFor="nc-onde">Congregação</label><select id="nc-onde" value={onde} onChange={(e) => { setOnde(e.target.value); mudar({ usuario_id: null, responsavel_id: null }); }}>{congregacoes.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
        )}
        <CamposDoConvertido c={c} pessoas={pessoas} mudar={mudar} />
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}

function JanelaDoConvertido({ c, equipe, aoMudar, aoFechar }: { c: Convertido; equipe: boolean; aoMudar: () => void; aoFechar: () => void }) {
  const conta = useConta();
  const [passos, setPassos] = useState<ContatoComVisitante[]>();
  const [versao, setVersao] = useState(0);
  const [texto, setTexto] = useState("");
  const [corrigindo, setCorrigindo] = useState<Campos>();
  const [falha, setFalha] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  const pessoas = usePessoas(c.congregacao_id, equipe);
  useEffect(() => {
    const controle = new AbortController();
    api.passosDoConvertido(c.id, controle.signal).then(setPassos, (e) => !controle.signal.aborted && setFalha(textoDoErro(e)));
    return () => controle.abort();
  }, [c.id, versao]);
  const fazer = async (acao: () => Promise<unknown>) => {
    try {
      await acao();
      setFalha("");
    } catch (e) {
      setFalha(textoDoErro(e));
    }
    setVersao((n) => n + 1);
    aoMudar();
  };
  const passo = CAMINHO.indexOf(c.etapa);
  const recado = `A paz do Senhor, ${c.nome.split(/\s+/)[0]}! Aqui é ${conta.nome || "da igreja"}, da ${conta.vinculo!.igreja.nome}. Como você está?`;

  if (corrigindo) {
    return (
      <Dialogo rotulo={`Corrigir ${c.nome}`} aoFechar={() => setCorrigindo(undefined)}>
        <h2>Corrigir o cadastro</h2>
        <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.editarConvertido(c.id, corrigindo); setCorrigindo(undefined); aoMudar(); })}>
          <CamposDoConvertido c={corrigindo} pessoas={pessoas} mudar={(m) => setCorrigindo({ ...corrigindo, ...m })} />
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes"><button type="button" className="botao" onClick={() => setCorrigindo(undefined)}>Cancelar</button><button className="botao principal" disabled={enviando || !pessoas}>Salvar</button></div>
        </form>
      </Dialogo>
    );
  }
  return (
    <Dialogo rotulo={c.nome} classe="janela-larga" aoFechar={aoFechar}>
      <div className="janela-topo">
        <div><h2>{c.nome}</h2><p className="discreto">Decidiu seguir a Jesus em {dataEmTexto(c.decidiu_em)}</p></div>
        <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}><Icone nome="fechar" /></button>
      </div>
      {falha && <p className="aviso" role="alert">{falha}</p>}
      <ol className="caminho" aria-label="O caminho">
        {CAMINHO.map((e, i) => <li key={e} className={i < passo ? "feito" : i === passo ? "atual" : undefined} aria-current={i === passo ? "step" : undefined}><span aria-hidden="true">{i < passo ? "✓" : i + 1}</span>{ETAPAS[e]}</li>)}
      </ol>
      <div className="formulario-dupla">
        <div>
          <label htmlFor="nc-etapa">Etapa</label>
          <select id="nc-etapa" value={c.etapa} onChange={(e) => void fazer(() => api.editarConvertido(c.id, { etapa: e.target.value as Etapa }))}>{Object.entries(ETAPAS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        </div>
        {(c.etapa === "batismo" || c.etapa === "membro") && (
          <div><label htmlFor="nc-batismo">Dia do batismo</label><DiaDoBatismo valor={c.batizado_em} aoMudar={(v) => void fazer(() => api.editarConvertido(c.id, { batizado_em: v }))} /></div>
        )}
      </div>
      <dl className="ficha-curta">
        <div><dt>Quem acompanha</dt><dd>{c.responsavel ?? "Ninguém ainda"}</dd></div>
        <div><dt>Celular</dt><dd>{c.celular ? formatarCelular(c.celular) : "Não informou"}</dd></div>
        {c.observacao && <div><dt>Observação</dt><dd>{c.observacao}</dd></div>}
      </dl>
      <div className="pessoas-acoes">
        {c.celular && <a className="botao principal" href={`https://wa.me/55${c.celular}?text=${encodeURIComponent(recado)}`} target="_blank" rel="noreferrer">Chamar no WhatsApp</a>}
        {equipe && c.usuario_id && <Link className="botao" to={`/pessoas/${c.usuario_id}`}>Abrir o cadastro na igreja</Link>}
      </div>
      {equipe && c.etapa === "membro" && !c.usuario_id && <p className="nota">Falta pôr no rol de membros: envie o convite em <Link to="/pessoas/pedidos">Pedidos e convites</Link>, ou cadastre sem conta em <Link to="/pessoas">Pessoas</Link>. Depois, ligue os dois em “Corrigir o cadastro”.</p>}
      <Secao titulo="Conversas e passos">
        <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.anotarPasso(c.id, texto); setTexto(""); setVersao((n) => n + 1); aoMudar(); })}>
          <div><label htmlFor="nc-passo">O que aconteceu</label><textarea id="nc-passo" className="com-rolagem" rows={2} required maxLength={1000} placeholder="Ex.: primeira lição do discipulado feita" value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes inicio"><button className="botao" disabled={enviando || !texto.trim()}>Anotar</button></div>
        </form>
        {passos?.length ? (
          <ul className="linha-do-tempo">{passos.map((p) => <li key={p.id}><p>{p.texto}</p><p className="discreto miudo">{momento.format(new Date(p.em))}{p.autor && ` · ${p.autor}`}</p></li>)}</ul>
        ) : passos && <p className="discreto">Nada anotado ainda. Depois de {DIAS_SEM_CONTATO} dias sem notícia, o app lembra quem acompanha.</p>}
      </Secao>
      {equipe && (
        <div className="dialogo-acoes">
          <Confirmar rotulo="Apagar" pergunta={`Apagar o acompanhamento de ${c.nome}? As anotações somem junto.`} aoConfirmar={() => void (async () => { await fazer(() => api.excluirConvertido(c.id)); aoFechar(); })()} />
          <button type="button" className="botao" onClick={() => setCorrigindo({ nome: c.nome, celular: formatarCelular(c.celular), decidiu_em: c.decidiu_em, usuario_id: c.usuario_id, responsavel_id: c.responsavel_id, observacao: c.observacao })}>Corrigir o cadastro</button>
        </div>
      )}
    </Dialogo>
  );
}

/** Só salva quando a pessoa sai do campo: ao digitar, a data passa por valores incompletos. */
function DiaDoBatismo({ valor, aoMudar }: { valor: string | null; aoMudar: (v: string | null) => void }) {
  const [texto, setTexto] = useState(valor ?? "");
  useEffect(() => setTexto(valor ?? ""), [valor]);
  return <input id="nc-batismo" type="date" max={hoje()} value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={() => { if (texto !== (valor ?? "")) aoMudar(texto || null); }} />;
}
