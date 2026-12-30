import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, textoDoErro, type AtaAberta, type DadosDaAta } from "./api";
import { modeloDaAta, partesDaAta } from "./ata";
import { Secao, Topo } from "./Casca";
import { AreaTexto, Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { papelDaIgreja } from "./FolhaDoDocumento";
import { Confirmar } from "./Igreja";
import { useAosPoucos } from "./useAosPoucos";
import { dataEmTexto, hoje, useDados } from "./useDados";

/* O livro de atas: escreve-se como rascunho; ao fechar, a ata ganha o número e não muda mais. */

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function TelaAtas() {
  const minha = useConta().vinculo!.congregacao.id;
  const { dados, erro } = useDados(api.atas);
  const [lugar, setLugar] = useState("");
  const [busca, setBusca] = useState("");
  const [criando, setCriando] = useState(false);
  const termo = semAcento(busca.trim());
  const vistas = dados?.atas.filter((a) => (!lugar || a.congregacao_id === lugar) && (!termo || semAcento(`${a.titulo} ${a.numero ?? ""}`).includes(termo))) ?? [];
  const [naTela, verMais] = useAosPoucos(vistas);
  const varias = (dados?.congregacoes.length ?? 0) > 1;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo="Atas" sobre="O registro das reuniões e assembleias, numerado e pronto para imprimir e assinar." acoes={dados && <button type="button" className="botao principal" onClick={() => setCriando(true)}><Icone nome="mais" /> Nova ata</button>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          {dados.atas.length > 0 && (
            <div className="busca-pessoas">
              <input type="search" aria-label="Buscar ata" placeholder="Buscar pelo título ou número" value={busca} onChange={(e) => setBusca(e.target.value)} />
              {varias && <select aria-label="Congregação" value={lugar} onChange={(e) => setLugar(e.target.value)}><option value="">Todas as congregações</option>{dados.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
            </div>
          )}
          {!vistas.length ? <p className="discreto">{dados.atas.length ? "Nenhuma ata encontrada." : "Nenhuma ata ainda. A numeração pode continuar a do livro de papel: você confirma o número ao fechar a primeira."}</p> : (
            <table className="tabela">
              <thead><tr><th>Nº</th><th>Ata</th><th>Data</th>{varias && <th>Congregação</th>}<th>Situação</th><th><span className="so-leitor">Ações</span></th></tr></thead>
              <tbody>
                {naTela.map((a) => (
                  <tr key={a.id}>
                    <td data-rotulo="Nº">{a.numero ?? ""}</td>
                    <td><Link to={`/atas/${a.id}`}>{a.titulo}</Link></td>
                    <td data-rotulo="Data">{dataEmTexto(a.data)}</td>
                    {varias && <td>{dados.congregacoes.find((c) => c.id === a.congregacao_id)?.nome}</td>}
                    <td>{a.fechada_em ? <span className="etiqueta no-ar">Fechada</span> : <span className="etiqueta alerta">Rascunho</span>}</td>
                    <td className="tabela-acoes">{a.fechada_em && <Link className="botao" to={`/atas/${a.id}/imprimir`} aria-label={`Imprimir ${a.titulo}`}>Imprimir</Link>}<Link className="botao" to={`/atas/${a.id}`} aria-label={`Abrir ${a.titulo}`}>Abrir</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {verMais}
          {criando && <NovaAta lugares={dados.congregacoes} inicial={dados.congregacoes.find((c) => c.id === (lugar || minha))?.id ?? dados.congregacoes[0]!.id} aoFechar={() => setCriando(false)} />}
        </>
      )}
    </main>
  );
}

function NovaAta({ lugares, inicial, aoFechar }: { lugares: { id: string; nome: string }[]; inicial: string; aoFechar: () => void }) {
  const id = useId();
  const ir = useNavigate();
  const [a, setA] = useState({ titulo: "", data: hoje(), congregacao_id: inicial });
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Nova ata" aoFechar={aoFechar}>
      <h2>Nova ata</h2>
      <form className="formulario" onSubmit={(e) => void enviar(e, async () => { const { id: nova } = await api.novaAta({ ...a, hora: "", local: "", presidiu: "", secretariou: "", presentes: "", texto: "" }); void ir(`/atas/${nova}`); })}>
        <div>
          <label htmlFor={`${id}t`}>Reunião</label>
          <input id={`${id}t`} required maxLength={160} list={`${id}l`} autoComplete="off" value={a.titulo} onChange={(e) => setA({ ...a, titulo: e.target.value })} />
          <datalist id={`${id}l`}>{["Assembleia geral ordinária", "Assembleia geral extraordinária", "Reunião da diretoria", "Reunião de obreiros", "Reunião do departamento"].map((n) => <option key={n} value={n} />)}</datalist>
        </div>
        <div><label htmlFor={`${id}d`}>Dia</label><input id={`${id}d`} type="date" required max={hoje()} value={a.data} onChange={(e) => setA({ ...a, data: e.target.value })} /></div>
        {lugares.length > 1 && <div><label htmlFor={`${id}c`}>Congregação</label><select id={`${id}c`} value={a.congregacao_id} onChange={(e) => setA({ ...a, congregacao_id: e.target.value })}>{lugares.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select></div>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Começar a escrever</button></div>
      </form>
    </Dialogo>
  );
}

const dadosDe = ({ congregacao_id, titulo, data, hora, local, presidiu, secretariou, presentes, texto }: AtaAberta): DadosDaAta => ({ congregacao_id, titulo, data, hora, local, presidiu, secretariou, presentes, texto });

export function TelaAta({ id }: { id: string }) {
  const buscar = useCallback(async (s: AbortSignal) => {
    const [ata, igreja] = await Promise.all([api.abrirAta(id, s), api.igreja(s)]);
    return { ata, igreja: igreja.igreja.nome };
  }, [id]);
  const { dados, erro, fazer } = useDados(buscar);
  if (!dados) return <main className="pagina pagina-larga igreja">{erro ? <p className="aviso" role="alert">{erro}</p> : <p className="discreto">Carregando…</p>}</main>;
  const { ata, igreja } = dados;
  if (!ata.fechada_em) return <Escrever key={ata.id} ata={ata} igreja={igreja} recarregar={fazer} erroDeFora={erro} />;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo voltar={{ para: "/atas", nome: "Todas as atas" }} titulo={`Ata nº ${ata.numero}`} sobre={`${ata.titulo} · ${dataEmTexto(ata.data)} · ${ata.congregacao}`}
        acoes={<>{ata.pode_reabrir && <Confirmar rotulo="Reabrir" pergunta="Reabrir esta ata para corrigir? Se ela já foi assinada, o certo é registrar a correção numa ata nova. A reabertura fica no histórico." aoConfirmar={() => void fazer(() => api.reabrirAta(id))} />}<Link className="botao principal" to={`/atas/${id}/imprimir`}>Imprimir</Link></>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <TextoDaAta ata={ata} />
    </main>
  );
}

function TextoDaAta({ ata }: { ata: AtaAberta }) {
  return <div className="ata-texto">{partesDaAta(ata.texto).map((p, i) => <p key={i}>{p}</p>)}{ata.presentes && <p><strong>Presentes:</strong> {ata.presentes}</p>}</div>;
}

/** O rascunho se salva sozinho, pouco depois de a pessoa parar de digitar, e ao sair da tela. */
function Escrever({ ata, igreja, recarregar, erroDeFora }: { ata: AtaAberta; igreja: string; recarregar: (acao: () => Promise<unknown>) => Promise<void>; erroDeFora: string }) {
  const id = useId();
  const ir = useNavigate();
  const [a, setA] = useState(() => dadosDe(ata));
  const [estado, setEstado] = useState<"salvo" | "salvando" | "erro">("salvo");
  const [erro, setErro] = useState("");
  const [fechando, setFechando] = useState(false);
  const ultimo = useRef(a);
  const pendente = useRef(false);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fila = useRef<Promise<unknown>>(Promise.resolve());

  const enviar = useCallback((keepalive = false): Promise<unknown> => {
    clearTimeout(relogio.current);
    if (!pendente.current) return fila.current;
    // Sem título o servidor não aceita: espera a pessoa escrever.
    if (!ultimo.current.titulo.trim() || !ultimo.current.data) return fila.current;
    pendente.current = false;
    const dados = ultimo.current;
    fila.current = fila.current.then(() => api.salvarAta(ata.id, dados, keepalive && dados.texto.length < 50_000)).then(
      () => { if (!pendente.current) setEstado("salvo"); setErro(""); },
      (e) => { pendente.current = true; setEstado("erro"); setErro(textoDoErro(e)); },
    );
    return fila.current;
  }, [ata.id]);
  useEffect(() => {
    const aoEsconder = () => { if (document.visibilityState === "hidden") void enviar(true); };
    const aoSair = (e: BeforeUnloadEvent) => { if (pendente.current) { void enviar(true); e.preventDefault(); } };
    document.addEventListener("visibilitychange", aoEsconder);
    window.addEventListener("beforeunload", aoSair);
    return () => { document.removeEventListener("visibilitychange", aoEsconder); window.removeEventListener("beforeunload", aoSair); void enviar(true); };
  }, [enviar]);
  function mudar(m: Partial<DadosDaAta>) {
    const nova = { ...ultimo.current, ...m };
    ultimo.current = nova;
    setA(nova);
    pendente.current = true;
    setEstado("salvando");
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => void enviar(), 1200);
  }
  const campo = (k: "titulo" | "hora" | "local" | "presidiu" | "secretariou", rotulo: string, max: number, dica = "") => (
    <div><label htmlFor={`${id}${k}`}>{rotulo}</label><input id={`${id}${k}`} maxLength={max} autoComplete="off" placeholder={dica} value={a[k]} onChange={(e) => mudar({ [k]: e.target.value })} /></div>
  );
  return (
    <main className="pagina pagina-larga igreja">
      <Topo voltar={{ para: "/atas", nome: "Todas as atas" }} titulo={ata.numero ? `Ata nº ${ata.numero}, reaberta` : "Rascunho da ata"} sobre={<span role="status">{ata.congregacao} · {estado === "salvo" ? "Tudo salvo" : estado === "salvando" ? "Salvando…" : "Ainda não salvou"}</span>}
        acoes={<><button type="button" className="botao" onClick={() => void enviar().then(() => { if (!pendente.current) void ir(`/atas/${ata.id}/imprimir`); })}>Ver como fica</button><button type="button" className="botao principal" disabled={!a.texto.trim()} onClick={() => setFechando(true)}>Fechar a ata</button></>} />
      {(erro || erroDeFora) && <p className="aviso" role="alert">{erro ? `${erro} O texto continua nesta tela.` : erroDeFora}</p>}
      <div className="formulario ata-escrita">
        <div className="formulario-dupla">
          {campo("titulo", "Reunião", 160)}
          <div><label htmlFor={`${id}data`}>Dia</label><input id={`${id}data`} type="date" max={hoje()} value={a.data} onChange={(e) => mudar({ data: e.target.value })} /></div>
          {campo("hora", "Hora", 20, "Ex.: 19h30")}
          {campo("local", "Local", 160, "Ex.: templo sede")}
          {campo("presidiu", "Quem dirigiu a reunião", 160)}
          {campo("secretariou", "Quem escreve a ata", 160)}
        </div>
        <div><label htmlFor={`${id}pr`}>Presentes</label><AreaTexto id={`${id}pr`} maxLength={6000} valor={a.presentes} aoMudar={(presentes) => mudar({ presentes })} placeholder="Os nomes, separados por vírgula. Ou deixe em branco e use a lista de assinaturas." /></div>
        <div>
          <label htmlFor={`${id}tx`}>Texto da ata</label>
          {!a.texto.trim() && <p className="dica"><button type="button" className="botao" onClick={() => mudar({ texto: modeloDaAta(a, igreja, ata.congregacao) })}>Começar com um modelo</button> <span className="discreto">Preencha antes a hora, o local e os nomes: eles entram no texto.</span></p>}
          <AreaTexto id={`${id}tx`} className="ata-campo" maxLength={60000} valor={a.texto} aoMudar={(texto) => mudar({ texto })} />
        </div>
        {!ata.numero && <div className="pessoas-acoes"><Confirmar rotulo="Apagar o rascunho" pergunta="Apagar este rascunho? Não dá para desfazer." aoConfirmar={() => { pendente.current = false; clearTimeout(relogio.current); void api.excluirAta(ata.id).then(() => ir("/atas", { replace: true }), (e) => setErro(textoDoErro(e))); }} /></div>}
      </div>
      {fechando && <FecharAta proximo={ata.proximo} fixo={ata.numero !== null} aoFechar={() => setFechando(false)} aoConfirmar={async (numero) => { await enviar(); if (pendente.current) throw new Error("O texto ainda não foi salvo. Confira a conexão e tente de novo."); await api.fecharAta(ata.id, numero); setFechando(false); await recarregar(async () => {}); }} />}
    </main>
  );
}

function FecharAta({ proximo, fixo, aoFechar, aoConfirmar }: { proximo: number; fixo: boolean; aoFechar: () => void; aoConfirmar: (numero: number) => Promise<void> }) {
  const id = useId();
  const [n, setN] = useState(String(proximo));
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Fechar a ata" aoFechar={aoFechar}>
      <h2>Fechar a ata</h2>
      <form className="formulario" onSubmit={(e) => void enviar(e, () => aoConfirmar(Number(n)))}>
        <p>Depois de fechada, a ata não muda mais. Só quem dirige a congregação pode reabrir.</p>
        <div><label htmlFor={id}>Número da ata</label><input id={id} inputMode="numeric" required maxLength={6} readOnly={fixo} value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, ""))} />{!fixo && <p className="dica discreto">Se vocês já têm um livro, ponha o número seguinte ao da última ata dele. As próximas continuam daí.</p>}</div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando || !Number(n)}>Fechar a ata</button></div>
      </form>
    </Dialogo>
  );
}

/** Papel A4 com quantas páginas o texto precisar, e a lista de assinaturas no fim. */
export function TelaImprimirAta({ id }: { id: string }) {
  const [lista, setLista] = useState(false);
  const buscar = useCallback(async (s: AbortSignal) => {
    const [ata, igreja, site] = await Promise.all([api.abrirAta(id, s), api.igreja(s), api.site(s).catch(() => undefined)]);
    return { ata, papel: papelDaIgreja(site?.nome || igreja.igreja.nome, site) };
  }, [id]);
  const { dados, erro } = useDados(buscar);
  useEffect(() => {
    if (!dados) return;
    const antes = document.title;
    document.title = dados.ata.numero ? `Ata ${dados.ata.numero} - ${dados.ata.titulo}` : `Rascunho - ${dados.ata.titulo}`;
    return () => { document.title = antes; };
  }, [dados]);
  return (
    <main className="pagina pagina-larga igreja ata-pagina">
      <div className="nao-imprime">
        <Topo voltar={{ para: `/atas/${id}`, nome: "Voltar para a ata" }} titulo="Imprimir a ata" sobre="Na janela da impressão também dá para salvar em PDF." acoes={dados && <button type="button" className="botao principal" onClick={() => window.print()}>Imprimir</button>} />
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {!dados && !erro && <p className="discreto">Carregando…</p>}
        {dados && <Secao titulo="Opções"><label className="marcar"><input type="checkbox" checked={lista} onChange={(e) => setLista(e.target.checked)} /> <span>Juntar uma folha para os presentes assinarem</span></label></Secao>}
      </div>
      {dados && (
        <article className="ata-papel" style={dados.papel.cores}>
          <header>
            {dados.papel.logo && <img src={`/api/site/logo?v=${dados.papel.logo}`} alt="" />}
            <div><p className="ata-igreja">{dados.papel.igreja}</p><p>{dados.ata.congregacao}</p></div>
          </header>
          <h2>{dados.ata.numero ? `Ata nº ${dados.ata.numero}` : "Ata (rascunho, sem número)"}</h2>
          <p className="ata-sobre">{[dados.ata.titulo, dataEmTexto(dados.ata.data), dados.ata.hora, dados.ata.local].filter(Boolean).join(" · ")}</p>
          <TextoDaAta ata={dados.ata} />
          <div className="ata-assinaturas">
            <p><strong>{dados.ata.presidiu}</strong><span>Dirigiu a reunião</span></p>
            <p><strong>{dados.ata.secretariou}</strong><span>Escreveu a ata</span></p>
          </div>
          {lista && (
            <section className="ata-lista">
              <h3>Assinatura dos presentes</h3>
              <table><thead><tr><th>Nome</th><th>Assinatura</th></tr></thead><tbody>{Array.from({ length: 22 }, (_, i) => <tr key={i}><td /><td /></tr>)}</tbody></table>
            </section>
          )}
        </article>
      )}
    </main>
  );
}
