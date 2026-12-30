import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, type Escopo, type Evento, type EventoSemInscricao, type Inscrito, type RegrasDeInscricao } from "./api";
import { CamposDaInscricao, escreverRegras, lerRegras, regrasEmBranco } from "./CamposDaInscricao";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useEnvio } from "./Conta";
import { copiar } from "./copiar";
import { formatarCelular } from "./Ficha";
import { dinheiro } from "./Financas";
import { baixarCsv, Confirmar, imprimir } from "./Igreja";
import { NovaPublicacao } from "./Mural";
import { useDados } from "./useDados";

const quando = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const curto = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Dá para se inscrever agora? O servidor confere de novo. */
export const recebendo = (e: Pick<Evento, "encerrada" | "ate" | "inicio">, agora = Date.now()) =>
  !e.encerrada && new Date(e.inicio).getTime() > agora && (!e.ate || new Date(e.ate).getTime() > agora);
/** "12 inscritos", "12 de 30 vagas", "Lotado, 3 na espera". */
export function lotacao({ vagas, confirmados, espera }: Pick<Evento, "vagas" | "confirmados" | "espera">) {
  const fila = espera ? `, ${espera} na espera` : "";
  if (vagas === null) return `${confirmados} ${confirmados === 1 ? "inscrito" : "inscritos"}${fila}`;
  return confirmados >= vagas ? `Lotado${fila}` : `${confirmados} de ${vagas} vagas ocupadas${fila}`;
}

export function TelaEventos() {
  const buscar = useCallback(async (signal: AbortSignal) => {
    const [eventos, mural] = await Promise.all([api.eventos(signal), api.mural(undefined, signal)]);
    return { ...eventos, escopos: mural.escopos };
  }, []);
  const { dados, erro, recarregar } = useDados(buscar);
  const [criando, setCriando] = useState(false);
  const [abrindo, setAbrindo] = useState<EventoSemInscricao>();
  const ir = useNavigate();
  const proximos = dados?.eventos.filter((e) => !e.passou) ?? [];
  const passados = dados?.eventos.filter((e) => e.passou).reverse() ?? [];
  const escopos: Escopo[] = dados?.escopos ?? [];
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo="Eventos e inscrições" sobre="Retiros, conferências, cursos e tudo o que precisa de inscrição." acoes={escopos.length > 0 && <button type="button" className="botao principal" onClick={() => setCriando(true)}><Icone nome="mais" /> Novo evento</button>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          {proximos.length ? (
            <ul className="eventos">
              {proximos.map((e) => (
                <li key={e.id}>
                  <Link to={`/eventos/${e.id}`}>
                    <div>
                      <h2>{e.titulo}</h2>
                      <p className="evento-quando">{quando.format(new Date(e.inicio))}</p>
                      <p className="discreto">{[e.local, e.onde, e.valor && dinheiro(e.valor)].filter(Boolean).join(" · ")}</p>
                    </div>
                    <div className="evento-situacao">
                      {e.minha ? <span className={e.minha.situacao === "confirmada" ? "etiqueta no-ar" : "etiqueta alerta"}>{e.minha.situacao === "confirmada" ? "Você está inscrito" : "Você está na espera"}</span>
                        : <span className="etiqueta">{recebendo(e) ? "Inscrições abertas" : "Inscrições encerradas"}</span>}
                      <span className="discreto">{lotacao(e)}</span>
                    </div>
                    <Icone nome="avancar" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="discreto">Nenhum evento com inscrição por enquanto. Os outros eventos estão em <Link to="/mural">Avisos e agenda</Link>.</p>}
          {dados.sem_inscricao.length > 0 && (
            <Secao titulo="Já marcados, sem inscrição">
              <ul className="itens-igreja">
                {dados.sem_inscricao.map((e) => (
                  <li key={e.id}><span><strong>{e.titulo}</strong> <span className="discreto">{curto.format(new Date(e.inicio))} · {e.onde}</span></span><button type="button" className="botao" aria-label={`Abrir inscrições para ${e.titulo}`} onClick={() => setAbrindo(e)}>Abrir inscrições</button></li>
                ))}
              </ul>
            </Secao>
          )}
          {passados.length > 0 && (
            <Secao titulo="Já aconteceram">
              <ul className="itens-igreja">{passados.map((e) => <li key={e.id}><span><strong>{e.titulo}</strong> <span className="discreto">{curto.format(new Date(e.inicio))} · {lotacao(e)}</span></span><Link className="botao" to={`/eventos/${e.id}`}>Ver a lista</Link></li>)}</ul>
              <p className="discreto">A lista de cada evento fica aqui por 90 dias.</p>
            </Secao>
          )}
          {criando && <NovaPublicacao soEvento escopos={escopos} aoFechar={() => setCriando(false)} aoPublicar={(id) => void ir(`/eventos/${id}`)} />}
          {abrindo && <JanelaDasRegras titulo={`Inscrições: ${abrindo.titulo}`} id={abrindo.id} publica={abrindo.publica} aoFechar={() => setAbrindo(undefined)} aoSalvar={() => { setAbrindo(undefined); recarregar(); }} />}
        </>
      )}
    </main>
  );
}

function JanelaDasRegras({ titulo, id, regras, publica, aoFechar, aoSalvar }: { titulo: string; id: string; regras?: RegrasDeInscricao; publica: boolean; aoFechar: () => void; aoSalvar: () => void }) {
  const [r, setR] = useState(() => (regras ? escreverRegras(regras) : regrasEmBranco));
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.regrasDoEvento(id, lerRegras({ ...r, no_site: r.no_site && publica })); aoSalvar(); })}>
        <CamposDaInscricao r={r} mudar={(m) => setR({ ...r, ...m })} noSite={publica} />
        {regras && <p className="discreto">Com mais vagas, quem está na espera entra sozinho, por ordem de chegada.</p>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}

export function TelaEvento({ id }: { id: string }) {
  const buscar = useCallback((signal: AbortSignal) => api.evento(id, signal), [id]);
  const { dados, erro, fazer, recarregar } = useDados(buscar);
  const [janela, setJanela] = useState<"regras" | "outro">();
  const [aviso, setAviso] = useState("");
  const e = dados?.evento;
  const link = `${location.origin}/site/eventos/${id}`;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo voltar={{ para: "/eventos", nome: "Eventos e inscrições" }} titulo={e?.titulo ?? "Evento"} sobre={e && <><span className="evento-quando">{quando.format(new Date(e.inicio))}</span>{[e.local, e.onde].filter(Boolean).map((x) => ` · ${x}`)}</>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!e ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          {e.texto && <p className="mural-texto">{e.texto}</p>}
          {(!e.passou || e.minha) && <MinhaInscricao e={e} fazer={fazer} recarregar={recarregar} />}
          {e.cuido && dados.inscritos && (
            <>
              <Secao titulo="Quem se inscreveu">
                <dl className="numeros">
                  <div><dt>{e.vagas ? `De ${e.vagas} vagas` : "Confirmados"}</dt><dd>{e.confirmados}</dd></div>
                  <div><dt>Na espera</dt><dd>{e.espera}</dd></div>
                  {e.valor && <div><dt>Já pagos</dt><dd>{dinheiro(dados.inscritos.filter((i) => i.pago).reduce((t, i) => t + i.pessoas * e.valor!, 0))}</dd></div>}
                  <div><dt>Chegaram</dt><dd>{dados.inscritos.filter((i) => i.presente).reduce((t, i) => t + i.pessoas, 0)}</dd></div>
                </dl>
                <div className="pessoas-acoes">
                  <button type="button" className="botao principal" onClick={() => setJanela("outro")}><Icone nome="mais" /> Inscrever alguém</button>
                  {!e.passou && <button type="button" className="botao" onClick={() => setJanela("regras")}>Vagas, prazo e valor</button>}
                  {!e.passou && <button type="button" className="botao" onClick={() => void fazer(() => api.regrasDoEvento(id, { vagas: e.vagas, ate: e.ate, valor: e.valor, no_site: e.no_site, encerrada: !e.encerrada }))}>{e.encerrada ? "Reabrir as inscrições" : "Encerrar as inscrições"}</button>}
                  {e.no_site && e.publica && recebendo(e) && <button type="button" className="botao" onClick={() => void copiar(link).then((deu) => setAviso(deu ? "Link copiado. Mande para quem não tem conta no app." : `Copie este link: ${link}`))}>Copiar o link do site</button>}
                </div>
                {aviso && <p className="discreto" role="status">{aviso}</p>}
              </Secao>
              <ListaDeInscritos e={e} inscritos={dados.inscritos} fazer={fazer} />
            </>
          )}
          {janela === "regras" && <JanelaDasRegras titulo="Vagas, prazo e valor" id={id} regras={e} publica={e.publica} aoFechar={() => setJanela(undefined)} aoSalvar={() => { setJanela(undefined); recarregar(); }} />}
          {janela === "outro" && <InscreverOutro id={id} aoFechar={() => setJanela(undefined)} aoSalvar={() => { setJanela(undefined); recarregar(); }} />}
        </>
      )}
    </main>
  );
}
type Fazer = (acao: () => Promise<unknown>) => Promise<void>;

function MinhaInscricao({ e, fazer, recarregar }: { e: Evento; fazer: Fazer; recarregar: () => void }) {
  const [pessoas, setPessoas] = useState(1);
  const [observacao, setObservacao] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  const valor = e.valor ? `${dinheiro(e.valor)} por pessoa` : "De graça";
  if (e.minha) {
    const { situacao, pessoas: n, pago, id } = e.minha;
    return (
      <section className="minha-inscricao feita" aria-label="Sua inscrição">
        <div>
          <h2>{situacao === "confirmada" ? "Você está inscrito" : "Você está na lista de espera"}</h2>
          <p>{situacao === "espera" ? "Se alguém desistir, a vaga passa para você e o app avisa." : [n > 1 ? `Para ${n} pessoas` : "Para 1 pessoa", e.valor && (pago ? "Pagamento recebido" : `Total: ${dinheiro(e.valor * n)}, ainda não pago`)].filter(Boolean).join(". ") + "."}</p>
          {e.minha.observacao && <p className="discreto">{e.minha.observacao}</p>}
        </div>
        {!e.passou && <Confirmar rotulo="Cancelar inscrição" pergunta={`Cancelar a sua inscrição em “${e.titulo}”? A vaga passa para outra pessoa.`} aoConfirmar={() => void fazer(() => api.cancelarInscricao(id))} />}
      </section>
    );
  }
  if (!recebendo(e)) return <section className="minha-inscricao" aria-label="Sua inscrição"><div><h2>Inscrições encerradas</h2><p className="discreto">Se ainda quer participar, fale com quem cuida do evento.</p></div></section>;
  const lotado = e.vagas !== null && e.confirmados >= e.vagas;
  return (
    <section className="minha-inscricao" aria-label="Sua inscrição">
      <form className="formulario" onSubmit={(x) => enviar(x, async () => { await api.inscreverSe(e.id, { pessoas, observacao }); recarregar(); })}>
        <div><h2>Inscreva-se</h2><p className="discreto">{[valor, lotacao(e), e.ate && `Até ${curto.format(new Date(e.ate))}`].filter(Boolean).join(" · ")}</p></div>
        <div className="formulario-dupla">
          <div><label htmlFor="i-obs">Quer avisar alguma coisa?</label><input id="i-obs" maxLength={300} autoComplete="off" placeholder="Ex.: levo duas crianças" value={observacao} onChange={(x) => setObservacao(x.target.value)} /></div>
          <div><label htmlFor="i-pessoas">Quantas pessoas, contando você</label><select id="i-pessoas" value={pessoas} onChange={(x) => setPessoas(Number(x.target.value))}>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></div>
        </div>
        {lotado && <p>As vagas acabaram. Você entra na lista de espera.</p>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes inicio"><button className="botao principal" disabled={enviando}>{lotado ? "Entrar na lista de espera" : "Fazer inscrição"}</button></div>
      </form>
    </section>
  );
}

function InscreverOutro({ id, aoFechar, aoSalvar }: { id: string; aoFechar: () => void; aoSalvar: () => void }) {
  const [c, setC] = useState({ nome: "", celular: "", pessoas: 1, observacao: "" });
  const { enviando, erro, enviar } = useEnvio();
  const mudar = (m: Partial<typeof c>) => setC({ ...c, ...m });
  return (
    <Dialogo rotulo="Inscrever alguém" aoFechar={aoFechar}>
      <h2>Inscrever alguém</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.inscreverOutro(id, c); aoSalvar(); })}>
        <p className="discreto">Para quem pediu pessoalmente. Quem tem o app pode se inscrever sozinho.</p>
        <div><label htmlFor="o-nome">Nome</label><input id="o-nome" required minLength={2} maxLength={120} autoComplete="off" value={c.nome} onChange={(e) => mudar({ nome: e.target.value })} /></div>
        <div className="formulario-dupla">
          <div><label htmlFor="o-celular">Celular com DDD</label><input id="o-celular" type="tel" autoComplete="off" placeholder="(00) 00000-0000" value={c.celular} onChange={(e) => mudar({ celular: formatarCelular(e.target.value) })} /></div>
          <div><label htmlFor="o-pessoas">Quantas pessoas</label><input id="o-pessoas" type="number" min={1} max={10} required value={c.pessoas} onChange={(e) => mudar({ pessoas: Number(e.target.value) })} /></div>
        </div>
        <div><label htmlFor="o-obs">Observação</label><input id="o-obs" maxLength={300} autoComplete="off" value={c.observacao} onChange={(e) => mudar({ observacao: e.target.value })} /></div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Inscrever</button></div>
      </form>
    </Dialogo>
  );
}

function ListaDeInscritos({ e, inscritos, fazer }: { e: Evento; inscritos: Inscrito[]; fazer: Fazer }) {
  if (!inscritos.length) return <p className="discreto">Ninguém se inscreveu ainda.</p>;
  const sim = (v: boolean) => (v ? "Sim" : "");
  return (
    <>
      <table className="tabela">
        <thead><tr><th>Nome</th><th>Pessoas</th>{e.valor && <th>Pagou</th>}<th>Chegou</th><th><span className="so-leitor">Ações</span></th></tr></thead>
        <tbody>
          {inscritos.map((i) => (
            <tr key={i.id}>
              <td>
                <strong>{i.nome}</strong> {i.situacao === "espera" && <span className="etiqueta alerta">Na espera</span>}{i.do_site && <span className="etiqueta">Pelo site</span>}
                {i.celular && <><br /><a href={`https://wa.me/55${i.celular}`} target="_blank" rel="noreferrer">{formatarCelular(i.celular)}</a></>}
                {i.observacao && <><br /><span className="discreto">{i.observacao}</span></>}
              </td>
              <td data-rotulo="Pessoas">{i.pessoas}</td>
              {e.valor && <td data-rotulo="Pagou"><input type="checkbox" className="caixinha" aria-label={`${i.nome} pagou`} checked={i.pago} onChange={(x) => void fazer(() => api.mudarInscricao(i.id, { pago: x.target.checked }))} /></td>}
              <td data-rotulo="Chegou">{i.situacao === "confirmada" && <input type="checkbox" className="caixinha" aria-label={`${i.nome} chegou`} checked={i.presente} onChange={(x) => void fazer(() => api.mudarInscricao(i.id, { presente: x.target.checked }))} />}</td>
              <td className="tabela-acoes">
                {i.situacao === "espera" && <button type="button" className="botao" aria-label={`Confirmar ${i.nome}`} onClick={() => void fazer(() => api.mudarInscricao(i.id, { situacao: "confirmada" }))}>Confirmar</button>}
                <Confirmar rotulo="Tirar" pergunta={`Tirar ${i.nome} da lista? A vaga passa para quem está na espera.`} aoConfirmar={() => void fazer(() => api.cancelarInscricao(i.id))} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pessoas-acoes">
        <button type="button" className="botao" onClick={() => imprimir(e.titulo, `${quando.format(new Date(e.inicio))} · ${lotacao(e)}`, ["Nome", "Pessoas", ...(e.valor ? ["Pagou"] : []), "Assinatura"], inscritos.filter((i) => i.situacao === "confirmada").map((i) => [i.nome, String(i.pessoas), ...(e.valor ? [sim(i.pago)] : []), ""]))}>Imprimir a lista</button>
        <button type="button" className="botao" onClick={() => baixarCsv("inscritos.csv", ["Nome", "Celular", "Pessoas", "Situação", "Pagou", "Chegou", "Observação"], inscritos.map((i) => [i.nome, formatarCelular(i.celular), String(i.pessoas), i.situacao === "confirmada" ? "Confirmado" : "Na espera", sim(i.pago), sim(i.presente), i.observacao]))}>Baixar planilha</button>
      </div>
    </>
  );
}
