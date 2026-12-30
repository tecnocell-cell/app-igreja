import { useCallback, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, textoDoErro, type Aula, type TurmaAberta, type TurmaNaLista, type TurmaNoRelatorio } from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { frequencia, porcento, trimestres, ultimoDomingo } from "./trimestre";
import { CampoValor, dinheiro, paraCentavos, valorParaCampo } from "./Financas";
import { baixarCsv, Confirmar } from "./Igreja";
import { dataEmTexto, hoje, useDados } from "./useDados";

/* As turmas da Escola Bíblica: quem estuda em cada uma, quem dá aula, a chamada e o relatório do trimestre. */

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const alunosEmTexto = (n: number) => (n === 1 ? "1 aluno" : `${n} alunos`);
const nomes = (l: { nome: string }[]) => l.map((p) => p.nome).join(", ");

export function TelaTurmas() {
  const minha = useConta().vinculo!.congregacao.id;
  const { dados, erro, recarregar } = useDados(api.turmas);
  const [escolhido, setEscolhido] = useState<string>();
  const [editando, setEditando] = useState<TurmaNaLista | "nova">();
  const [chamada, setChamada] = useState<TurmaNaLista>();
  const lugares = dados?.lugares ?? [];
  const lugar = escolhido ?? (lugares.some((l) => l.id === minha) ? minha : lugares[0]?.id);
  // O professor que não monta turmas vê só as dele, sem escolher congregação.
  const turmas = dados?.turmas.filter((t) => !lugares.length || t.congregacao_id === lugar || !lugares.some((l) => l.id === t.congregacao_id)) ?? [];
  const ativas = turmas.filter((t) => t.ativa);
  const encerradas = turmas.filter((t) => !t.ativa);
  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        titulo="Turmas e chamada"
        sobre="As classes da Escola Bíblica, os alunos e a presença de cada domingo."
        acoes={lugares.length > 0 && (
          <>
            <Link className="botao" to={`/ebd/relatorio?congregacao=${lugar}`}>Relatório do trimestre</Link>
            <button type="button" className="botao principal" onClick={() => setEditando("nova")}><Icone nome="mais" /> Nova turma</button>
          </>
        )}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          {lugares.length > 1 && (
            <div className="busca-pessoas">
              <select aria-label="Congregação" value={lugar} onChange={(e) => setEscolhido(e.target.value)}>{lugares.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select>
            </div>
          )}
          {!ativas.length ? (
            <p className="discreto">{lugares.length ? "Ainda não há turmas aqui. Comece por uma: dê o nome, escolha o professor e depois ponha os alunos." : "Você não tem turmas agora."}</p>
          ) : (
            <ul className="turmas">
              {ativas.map((t) => (
                <li key={t.id}>
                  <div>
                    <h2><Link to={`/ebd/turmas/${t.id}`}>{t.nome}</Link></h2>
                    {t.publico && <p className="discreto">{t.publico}</p>}
                    <p>{t.professores.length ? <><span className="discreto">{t.professores.length > 1 ? "Professores:" : "Professor(a):"}</span> {nomes(t.professores)}</> : <span className="etiqueta alerta">Sem professor</span>}</p>
                    <p className="discreto">{alunosEmTexto(t.alunos)}{t.ultima ? ` · última chamada em ${dataEmTexto(t.ultima)}` : " · nenhuma chamada ainda"}</p>
                  </div>
                  <div className="pessoas-acoes">
                    <Link className="botao" to={`/ebd/turmas/${t.id}`}>Alunos e aulas</Link>
                    <button type="button" className="botao principal" onClick={() => setChamada(t)}>Fazer a chamada</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {encerradas.length > 0 && (
            <Secao titulo="Turmas encerradas">
              <ul className="itens-igreja">{encerradas.map((t) => <li key={t.id}><span><strong>{t.nome}</strong> <span className="discreto">{alunosEmTexto(t.alunos)}</span></span><Link className="botao" to={`/ebd/turmas/${t.id}`} aria-label={`Abrir ${t.nome}`}>Abrir</Link></li>)}</ul>
            </Secao>
          )}
          {editando === "nova" && lugar && <EditarTurma lugares={lugares} congregacao={lugar} aoFechar={() => setEditando(undefined)} aoSalvar={() => { setEditando(undefined); recarregar(); }} />}
          {chamada && <AbrirChamada turma={chamada} aoFechar={() => setChamada(undefined)} />}
        </>
      )}
    </main>
  );
}

function EditarTurma({ turma, lugares, congregacao, aoFechar, aoSalvar }: { turma?: TurmaAberta["turma"]; lugares: { id: string; nome: string }[]; congregacao: string; aoFechar: () => void; aoSalvar: () => void }) {
  const id = useId();
  const [t, setT] = useState({ nome: turma?.nome ?? "", publico: turma?.publico ?? "", ativa: turma?.ativa ?? true, congregacao_id: congregacao });
  const [professores, setProfessores] = useState(turma?.professores ?? []);
  const buscar = useCallback((s: AbortSignal) => api.pessoasDaEscola(t.congregacao_id, s), [t.congregacao_id]);
  const { dados } = useDados(buscar);
  const { enviando, erro, enviar } = useEnvio();
  const livres = dados?.membros.filter((m) => !professores.some((p) => p.id === m.id)) ?? [];
  return (
    <Dialogo rotulo={turma ? "Editar a turma" : "Nova turma"} aoFechar={aoFechar}>
      <h2>{turma ? "Editar a turma" : "Nova turma"}</h2>
      <form className="formulario" onSubmit={(e) => void enviar(e, async () => { await api.salvarTurma(turma?.id, { ...t, professores: professores.map((p) => p.id) }); aoSalvar(); })}>
        <div>
          <label htmlFor={`${id}n`}>Nome</label>
          <input id={`${id}n`} required maxLength={80} list={`${id}l`} autoComplete="off" placeholder="Ex.: Jovens" value={t.nome} onChange={(e) => setT({ ...t, nome: e.target.value })} />
          <datalist id={`${id}l`}>{["Berçário", "Maternal", "Jardim de infância", "Primários", "Juniores", "Pré-adolescentes", "Adolescentes", "Juvenis", "Jovens", "Adultos", "Senhoras", "Novos convertidos"].map((n) => <option key={n} value={n} />)}</datalist>
        </div>
        <div><label htmlFor={`${id}p`}>Para quem</label><input id={`${id}p`} maxLength={80} autoComplete="off" placeholder="Ex.: 18 a 30 anos. Pode ficar em branco" value={t.publico} onChange={(e) => setT({ ...t, publico: e.target.value })} /></div>
        {!turma && lugares.length > 1 && <div><label htmlFor={`${id}c`}>Congregação</label><select id={`${id}c`} value={t.congregacao_id} onChange={(e) => { setT({ ...t, congregacao_id: e.target.value }); setProfessores([]); }}>{lugares.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select></div>}
        <div>
          <label htmlFor={`${id}f`}>Professores</label>
          {professores.length > 0 && <ul className="escolhidos">{professores.map((p) => <li key={p.id}><span>{p.nome}</span><button type="button" className="botao-icone" aria-label={`Tirar ${p.nome}`} onClick={() => setProfessores((l) => l.filter((x) => x !== p))}><Icone nome="fechar" /></button></li>)}</ul>}
          <select id={`${id}f`} value="" onChange={(e) => { const m = livres.find((x) => x.id === e.target.value); if (m) setProfessores((l) => [...l, m]); }}>
            <option value="">{professores.length ? "Juntar mais um professor" : "Escolha quem dá aula"}</option>
            {livres.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
          <p className="dica discreto">O professor passa a ver esta turma no menu e faz a chamada dela.</p>
        </div>
        {turma && <label className="marcar"><input type="checkbox" checked={!t.ativa} onChange={(e) => setT({ ...t, ativa: !e.target.checked })} /> <span>Turma encerrada (guarda o histórico e sai da lista)</span></label>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}

function AbrirChamada({ turma, aoFechar }: { turma: { id: string; nome: string }; aoFechar: () => void }) {
  const id = useId();
  const ir = useNavigate();
  const [data, setData] = useState(ultimoDomingo(hoje()));
  const [licao, setLicao] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Fazer a chamada" aoFechar={aoFechar}>
      <h2>Chamada: {turma.nome}</h2>
      <form className="formulario" onSubmit={(e) => void enviar(e, async () => { const a = await api.novaAula(turma.id, data, licao); void ir(`/ebd/aulas/${a.id}`); })}>
        <div><label htmlFor={`${id}d`}>Dia da aula</label><input id={`${id}d`} type="date" required max={hoje()} value={data} onChange={(e) => setData(e.target.value)} /></div>
        <div><label htmlFor={`${id}l`}>Lição</label><input id={`${id}l`} maxLength={160} autoComplete="off" placeholder="Pode ficar em branco" value={licao} onChange={(e) => setLicao(e.target.value)} /></div>
        <p className="discreto">Se a chamada deste dia já existe, ela abre de novo, com o que foi marcado.</p>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Abrir a chamada</button></div>
      </form>
    </Dialogo>
  );
}

export function TelaTurma({ id }: { id: string }) {
  const ir = useNavigate();
  const buscar = useCallback((s: AbortSignal) => api.abrirTurma(id, s), [id]);
  const { dados, erro, setErro, recarregar, fazer } = useDados(buscar);
  const [janela, setJanela] = useState<"editar" | "alunos" | "chamada">();
  if (!dados) return <main className="pagina pagina-larga igreja">{erro ? <p className="aviso" role="alert">{erro}</p> : <p className="discreto">Carregando…</p>}</main>;
  const { turma, alunos, aulas } = dados;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        voltar={{ para: "/ebd", nome: "Todas as turmas" }}
        titulo={turma.nome}
        sobre={[turma.publico, turma.professores.length ? nomes(turma.professores) : "Sem professor", turma.onde, !turma.ativa && "Encerrada"].filter(Boolean).join(" · ")}
        acoes={(
          <>
            {turma.monta && <button type="button" className="botao" onClick={() => setJanela("editar")}>Editar a turma</button>}
            {turma.ativa && <button type="button" className="botao principal" onClick={() => setJanela("chamada")}>Fazer a chamada</button>}
          </>
        )}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <Secao titulo={`Alunos (${alunos.length})`} acao={turma.monta && <button type="button" className="botao" onClick={() => setJanela("alunos")}><Icone nome="mais" /> Pôr alunos</button>}>
        {!alunos.length ? <p className="discreto">Ainda não há alunos nesta turma.</p> : (
          <table className="tabela">
            <thead><tr><th>Aluno</th><th>Presenças</th><th>Frequência</th>{turma.monta && <th><span className="so-leitor">Ações</span></th>}</tr></thead>
            <tbody>
              {alunos.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.nome}</strong></td>
                  <td data-rotulo="Presenças">{a.aulas ? `${a.presencas} de ${a.aulas}` : "Sem aulas ainda"}</td>
                  <td data-rotulo="Frequência">{porcento(frequencia(a.presencas, a.aulas))}</td>
                  {turma.monta && <td className="tabela-acoes"><Confirmar rotulo="Tirar" pergunta={`Tirar ${a.nome} da turma? As presenças que já teve continuam nos relatórios.`} aoConfirmar={() => void fazer(() => api.tirarAluno(a.id))} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Secao>
      <Secao titulo="Aulas">
        {!aulas.length ? <p className="discreto">Nenhuma chamada ainda.</p> : (
          <ul className="reunioes">
            {aulas.map((a) => (
              <li key={a.id}><Link to={`/ebd/aulas/${a.id}`}>
                <span className="reuniao-nome"><strong>{dataEmTexto(a.data)}</strong><span className="discreto">{a.licao || "Sem o nome da lição"}</span></span>
                <span className="reuniao-barra" aria-hidden="true"><span style={{ width: `${(a.presentes / Math.max(1, ...aulas.map((x) => x.presentes))) * 100}%` }} /></span>
                <span className="reuniao-total"><strong>{a.presentes}</strong> {a.visitantes > 0 && <span className="discreto miudo">{a.visitantes === 1 ? "1 visitante" : `${a.visitantes} visitantes`}</span>}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </Secao>
      {turma.monta && !aulas.length && <div className="pessoas-acoes"><Confirmar rotulo="Apagar a turma" pergunta={`Apagar a turma ${turma.nome}? Não dá para desfazer.`} aoConfirmar={() => void api.excluirTurma(id).then(() => ir("/ebd", { replace: true }), (e) => setErro(textoDoErro(e)))} /></div>}
      {janela === "editar" && <EditarTurma turma={turma} lugares={[]} congregacao={turma.congregacao_id} aoFechar={() => setJanela(undefined)} aoSalvar={() => { setJanela(undefined); recarregar(); }} />}
      {janela === "alunos" && <PorAlunos turma={turma} alunos={alunos} aoFechar={() => setJanela(undefined)} aoSalvar={() => { setJanela(undefined); recarregar(); }} />}
      {janela === "chamada" && <AbrirChamada turma={turma} aoFechar={() => setJanela(undefined)} />}
    </main>
  );
}

function PorAlunos({ turma, alunos, aoFechar, aoSalvar }: { turma: TurmaAberta["turma"]; alunos: TurmaAberta["alunos"]; aoFechar: () => void; aoSalvar: () => void }) {
  const id = useId();
  const buscar = useCallback((s: AbortSignal) => api.pessoasDaEscola(turma.congregacao_id, s), [turma.congregacao_id]);
  const { dados, erro: erroAoLer } = useDados(buscar);
  const [escolhidos, setEscolhidos] = useState<{ usuario_id: string | null; nome: string }[]>([]);
  const [busca, setBusca] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  const termo = semAcento(busca.trim());
  const jaTem = new Set([...alunos, ...escolhidos].map((a) => a.usuario_id ?? semAcento(a.nome)));
  const candidatos = [...(dados?.membros.map((m) => ({ usuario_id: m.id as string | null, nome: m.nome })) ?? []), ...(dados?.criancas.map((nome) => ({ usuario_id: null, nome })) ?? [])]
    .filter((c) => !jaTem.has(c.usuario_id ?? semAcento(c.nome)) && (!termo || semAcento(c.nome).includes(termo)))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const juntar = (a: { usuario_id: string | null; nome: string }) => { setEscolhidos((l) => [...l, a]); setBusca(""); };
  const escrito = busca.trim();
  const podeEscrever = escrito.length > 1 && !jaTem.has(semAcento(escrito)) && !candidatos.some((c) => semAcento(c.nome) === termo);
  return (
    <Dialogo rotulo="Pôr alunos" classe="dialogo-ficha" aoFechar={aoFechar}>
      <h2>Pôr alunos em {turma.nome}</h2>
      {(erro || erroAoLer) && <p className="aviso" role="alert">{erro || erroAoLer}</p>}
      <form className="formulario" onSubmit={(e) => void enviar(e, async () => { await api.matricular(turma.id, escolhidos); aoSalvar(); })}>
        {escolhidos.length > 0 && <ul className="escolhidos" aria-label="Alunos escolhidos">{escolhidos.map((a) => <li key={a.usuario_id ?? a.nome}><span>{a.nome}</span><button type="button" className="botao-icone" aria-label={`Tirar ${a.nome}`} onClick={() => setEscolhidos((l) => l.filter((x) => x !== a))}><Icone nome="fechar" /></button></li>)}</ul>}
        <div>
          <label htmlFor={`${id}b`}>Nome do aluno</label>
          <input id={`${id}b`} type="search" autoComplete="off" maxLength={120} placeholder="Busque ou escreva" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); if (termo && candidatos[0]) juntar(candidatos[0]); else if (podeEscrever) juntar({ usuario_id: null, nome: escrito }); }} />
          <ul className="candidatos">
            {candidatos.slice(0, 12).map((c) => <li key={c.usuario_id ?? c.nome}><button type="button" onClick={() => juntar(c)}><Icone nome="mais" /> {c.nome}{!c.usuario_id && <span className="discreto miudo"> da família</span>}</button></li>)}
            {podeEscrever && <li><button type="button" onClick={() => juntar({ usuario_id: null, nome: escrito })}><Icone nome="mais" /> Pôr “{escrito}”, sem cadastro</button></li>}
          </ul>
          {candidatos.length > 12 && <p className="discreto">E mais {candidatos.length - 12}. Escreva parte do nome.</p>}
        </div>
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando || !escolhidos.length}>{escolhidos.length > 1 ? `Pôr ${escolhidos.length} alunos` : "Pôr na turma"}</button></div>
      </form>
    </Dialogo>
  );
}

export function TelaAula({ id }: { id: string }) {
  const ir = useNavigate();
  const buscar = useCallback((s: AbortSignal) => api.abrirAula(id, s), [id]);
  const { dados, setDados, erro, setErro } = useDados(buscar);
  const [corrigindo, setCorrigindo] = useState(false);
  // Um toque atrás do outro no mesmo aluno vai em ordem: o último é o que fica.
  const filas = useRef(new Map<string, Promise<unknown>>());
  if (!dados) return <main className="pagina pagina-larga igreja">{erro ? <p className="aviso" role="alert">{erro}</p> : <p className="discreto">Carregando…</p>}</main>;
  const { aula, turma, alunos } = dados;
  const presentes = alunos.filter((a) => a.presente).length;

  function marcar(aluno: string, veio: boolean) {
    const pintar = (v: boolean) => setDados((d) => d && { ...d, alunos: d.alunos.map((a) => (a.id === aluno ? { ...a, presente: v } : a)) });
    pintar(veio);
    filas.current.set(aluno, (filas.current.get(aluno) ?? Promise.resolve()).then(() => api.marcarAluno(id, aluno, veio)).then(
      () => setErro(""),
      (e) => { pintar(!veio); setErro(textoDoErro(e)); },
    ));
  }
  async function salvar(m: Partial<Omit<Aula, "id" | "turma_id">>) {
    try {
      await api.editarAula(id, m);
      setDados((d) => d && { ...d, aula: { ...d.aula, ...m } });
      setErro("");
      return true;
    } catch (e) {
      setErro(textoDoErro(e));
      return false;
    }
  }
  return (
    <main className="pagina pagina-larga igreja">
      <Topo voltar={{ para: `/ebd/turmas/${turma.id}`, nome: turma.nome }} titulo={`Chamada de ${dataEmTexto(aula.data)}`} sobre={[aula.licao, turma.onde].filter(Boolean).join(" · ")} acoes={<button type="button" className="botao" onClick={() => setCorrigindo(true)}>Corrigir dia ou lição</button>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="contagem">
        <p className="contagem-total" role="status"><strong>{presentes}</strong> de {alunos.length} presentes</p>
        <Numero nome="Visitantes" valor={aula.visitantes} aoSalvar={(visitantes) => salvar({ visitantes })} />
        <Numero nome="Bíblias" valor={aula.biblias} aoSalvar={(biblias) => salvar({ biblias })} />
        <Numero nome="Revistas" valor={aula.revistas} aoSalvar={(revistas) => salvar({ revistas })} />
        <Oferta valor={aula.oferta} aoSalvar={(oferta) => salvar({ oferta })} />
      </div>
      {!alunos.length ? <p className="discreto">Esta turma ainda não tem alunos. Quem cuida da Escola Bíblica põe os alunos na página da turma.</p> : (
        <>
          <p className="discreto">Toque no nome de quem veio. Fica salvo na hora.</p>
          <ul className="chamada">{alunos.map((a) => <li key={a.id}><button type="button" aria-pressed={a.presente} onClick={() => marcar(a.id, !a.presente)}><span className="chamada-marca" aria-hidden="true">{a.presente && <Icone nome="certo" />}</span>{a.nome}</button></li>)}</ul>
        </>
      )}
      <p className="discreto">A oferta aqui é só para o relatório da Escola Bíblica. Para entrar no caixa, o tesoureiro lança em Finanças.</p>
      {corrigindo && (
        <CorrigirAula aula={aula} aoFechar={() => setCorrigindo(false)} aoSalvar={async (m) => { await salvar(m); setCorrigindo(false); }}
          aoApagar={() => void api.excluirAula(id).then(() => ir(`/ebd/turmas/${turma.id}`, { replace: true }), (e) => { setCorrigindo(false); setErro(textoDoErro(e)); })} />
      )}
    </main>
  );
}

/** Um número que se digita: salva ao sair do campo. */
function Numero({ nome, valor, aoSalvar }: { nome: string; valor: number; aoSalvar: (n: number) => Promise<boolean> }) {
  const id = useId();
  const [t, setT] = useState(String(valor || ""));
  return (
    <div className="contador-campo">
      <label htmlFor={id}>{nome}</label>
      <input id={id} inputMode="numeric" maxLength={5} placeholder="0" value={t} onChange={(e) => setT(e.target.value.replace(/\D/g, ""))} onBlur={() => { if (Number(t) !== valor) void aoSalvar(Number(t)).then((ok) => { if (!ok) setT(String(valor || "")); }); }} />
    </div>
  );
}
function Oferta({ valor, aoSalvar }: { valor: number; aoSalvar: (n: number) => Promise<boolean> }) {
  const id = useId();
  const [t, setT] = useState(valorParaCampo(valor));
  return (
    <div className="contador-campo" onBlur={() => { const n = t.trim() ? paraCentavos(t) : 0; if (Number.isNaN(n)) setT(valorParaCampo(valor)); else if (n !== valor) void aoSalvar(n).then((ok) => { if (!ok) setT(valorParaCampo(valor)); }); }}>
      <label htmlFor={id}>Oferta</label>
      <CampoValor livre id={id} valor={t} aoMudar={setT} />
    </div>
  );
}

function CorrigirAula({ aula, aoFechar, aoSalvar, aoApagar }: { aula: Aula; aoFechar: () => void; aoSalvar: (m: { data: string; licao: string }) => Promise<void>; aoApagar: () => void }) {
  const id = useId();
  const [data, setData] = useState(aula.data);
  const [licao, setLicao] = useState(aula.licao);
  return (
    <Dialogo rotulo="Corrigir a aula" aoFechar={aoFechar}>
      <h2>Corrigir a aula</h2>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); void aoSalvar({ data, licao }); }}>
        <div><label htmlFor={`${id}d`}>Dia</label><input id={`${id}d`} type="date" required max={hoje()} value={data} onChange={(e) => setData(e.target.value)} /></div>
        <div><label htmlFor={`${id}l`}>Lição</label><input id={`${id}l`} maxLength={160} value={licao} onChange={(e) => setLicao(e.target.value)} /></div>
        <div className="dialogo-acoes">
          <Confirmar rotulo="Apagar" pergunta="Apagar esta aula e a chamada dela? Não dá para desfazer." aoConfirmar={aoApagar} />
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal">Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

export function TelaRelatorioDaEscola({ inicial }: { inicial?: string }) {
  const minha = useConta().vinculo!.congregacao.id;
  const opcoes = trimestres(hoje());
  const { dados: lista, erro: erroDaLista } = useDados(api.turmas);
  const [escolhida, setEscolhida] = useState(inicial);
  const [n, setN] = useState(0);
  const lugares = lista?.lugares ?? [];
  const lugar = (lugares.find((l) => l.id === escolhida) ?? lugares.find((l) => l.id === minha) ?? lugares[0]);
  return (
    <main className="pagina pagina-larga igreja relatorio-ebd">
      <Topo voltar={{ para: "/ebd", nome: "Todas as turmas" }} titulo="Relatório da Escola Bíblica" sobre={lugar && `${lugar.nome} · ${opcoes[n]!.nome}`} acoes={<button type="button" className="botao principal" onClick={() => window.print()}>Imprimir</button>} />
      {erroDaLista && <p className="aviso" role="alert">{erroDaLista}</p>}
      <div className="busca-pessoas nao-imprime">
        <select aria-label="Trimestre" value={n} onChange={(e) => setN(Number(e.target.value))}>{opcoes.map((t, i) => <option key={t.de} value={i}>{t.nome}</option>)}</select>
        {lugares.length > 1 && <select aria-label="Congregação" value={lugar?.id} onChange={(e) => setEscolhida(e.target.value)}>{lugares.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select>}
      </div>
      {lugar && <Numeros key={`${lugar.id}${n}`} congregacao={lugar.id} de={opcoes[n]!.de} ate={opcoes[n]!.ate} nome={opcoes[n]!.nome} />}
    </main>
  );
}

function Numeros({ congregacao, de, ate, nome }: { congregacao: string; de: string; ate: string; nome: string }) {
  const buscar = useCallback((s: AbortSignal) => api.relatorioDaEscola(congregacao, de, ate, s), [congregacao, de, ate]);
  const { dados, erro } = useDados(buscar);
  if (erro) return <p className="aviso" role="alert">{erro}</p>;
  if (!dados) return <p className="discreto">Carregando…</p>;
  const soma = (c: "presencas" | "esperados" | "visitantes" | "biblias" | "revistas" | "oferta" | "matriculados") => dados.reduce((t, x) => t + x[c], 0);
  const geral = frequencia(soma("presencas"), soma("esperados"));
  const planilha = () => baixarCsv(`escola-biblica-${de}.csv`, ["Turma", "Aluno", "Aulas", "Presenças", "Frequência (%)"], dados.flatMap((t) => t.alunos.map((a) => [t.nome, a.nome, String(a.aulas), String(a.presencas), String(frequencia(a.presencas, a.aulas) ?? "")])));
  const linha = (t: TurmaNoRelatorio) => (
    <tr key={t.id}>
      <td><strong>{t.nome}</strong></td><td data-rotulo="Matriculados">{t.matriculados}</td><td data-rotulo="Aulas">{t.aulas}</td><td data-rotulo="Frequência">{porcento(frequencia(t.presencas, t.esperados))}</td>
      <td data-rotulo="Visitantes">{t.visitantes}</td><td data-rotulo="Bíblias">{t.biblias}</td><td data-rotulo="Revistas">{t.revistas}</td><td data-rotulo="Oferta">{dinheiro(t.oferta)}</td>
    </tr>
  );
  if (!dados.some((t) => t.aulas)) return <p className="discreto">Nenhuma chamada em {nome.toLowerCase()}.</p>;
  return (
    <>
      <dl className="numeros">
        <div><dt>Alunos matriculados</dt><dd>{soma("matriculados")}</dd></div>
        <div><dt>Frequência</dt><dd>{porcento(geral)}</dd></div>
        <div><dt>Visitantes</dt><dd>{soma("visitantes")}</dd></div>
        <div><dt>Ofertas anotadas</dt><dd>{dinheiro(soma("oferta"))}</dd></div>
      </dl>
      <Secao titulo="Por turma">
        <table className="tabela">
          <thead><tr><th>Turma</th><th>Matriculados</th><th>Aulas</th><th>Frequência</th><th>Visitantes</th><th>Bíblias</th><th>Revistas</th><th>Oferta</th></tr></thead>
          <tbody>{dados.map(linha)}</tbody>
        </table>
      </Secao>
      <Secao titulo="Por aluno" acao={<button type="button" className="botao nao-imprime" onClick={planilha}>Baixar para planilha</button>}>
        <div className="alunos-por-turma">
          {dados.filter((t) => t.alunos.length).map((t) => (
            <section key={t.id}>
              <h3>{t.nome}</h3>
              <ol>{t.alunos.map((a, i) => <li key={i}><span>{a.nome}</span><span className="discreto">{a.presencas} de {a.aulas}</span></li>)}</ol>
            </section>
          ))}
        </div>
      </Secao>
    </>
  );
}
