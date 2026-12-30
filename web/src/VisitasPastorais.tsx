import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { api, MOTIVOS_DE_VISITA, type DadosDaVisita, type VisitaPastoral } from "./api";
import { Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { formatarCelular } from "./Ficha";
import { Confirmar } from "./Igreja";
import { usePendencias } from "./Pendencias";
import { useAosPoucos } from "./useAosPoucos";
import { dataEmTexto, hoje, useDados } from "./useDados";

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const mapa = (endereco: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
type Aberta = { visita?: VisitaPastoral; registrar?: boolean; pessoa?: string; em?: string };

/** Só o pastor presidente e quem dirige a congregação abrem esta página. */
export function TelaVisitasPastorais() {
  const { dados, erro, recarregar, fazer } = useDados(api.visitasPastorais);
  const { atualizar } = usePendencias();
  // A página da pessoa manda para cá quem quer marcar a visita dela.
  const [parametros, setParametros] = useSearchParams();
  const pedida = parametros.get("pessoa") ?? undefined;
  const [aberta, setAberta] = useState<Aberta | undefined>(pedida ? { pessoa: pedida, em: parametros.get("em") ?? undefined } : undefined);
  const [feitas, setFeitas] = useState(false);
  const [onde, setOnde] = useState("");
  const [busca, setBusca] = useState("");
  const fechar = () => { setAberta(undefined); if (pedida) setParametros({}, { replace: true }); };
  const mudou = useCallback(() => { recarregar(); atualizar(); }, [recarregar, atualizar]);

  const hj = hoje();
  const varias = (dados?.congregacoes.length ?? 0) > 1;
  const termo = semAcento(busca.trim());
  const abertas = dados?.visitas.filter((v) => !v.feita_em) ?? [];
  const vistas = dados?.visitas.filter((v) => !!v.feita_em === feitas && (!onde || v.congregacao_id === onde) && (!termo || semAcento(v.nome).includes(termo))) ?? [];
  const [naTela, verMais] = useAosPoucos(vistas);
  const trintaDias = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        titulo="Visitas pastorais"
        sobre="Quem precisa de uma visita e quando voltar. Só o pastor presidente e o dirigente da congregação veem."
        acoes={dados && <>
          <button type="button" className="botao" onClick={() => setAberta({ registrar: true })}>Registrar visita feita</button>
          <button type="button" className="botao principal" onClick={() => setAberta({})}><Icone nome="mais" /> Marcar visita</button>
        </>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          <dl className="numeros">
            <div><dt>Esperando visita</dt><dd>{abertas.length}</dd></div>
            <div><dt>Já passaram do dia</dt><dd>{abertas.filter((v) => v.prevista && v.prevista < hj).length}</dd></div>
            <div><dt>Feitas em 30 dias</dt><dd>{dados.visitas.filter((v) => v.feita_em && v.feita_em >= trintaDias).length}</dd></div>
          </dl>
          <nav className="abas-pagina" aria-label="Visitas">
            {[false, true].map((f) => <button key={String(f)} type="button" aria-current={f === feitas ? "page" : undefined} onClick={() => setFeitas(f)}>{f ? "Já feitas" : "Por fazer"}</button>)}
          </nav>
          {(varias || dados.visitas.length > 8) && (
            <div className="busca-pessoas">
              <input type="search" aria-label="Buscar pelo nome" placeholder="Buscar pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
              {varias && <select aria-label="Congregação" value={onde} onChange={(e) => setOnde(e.target.value)}><option value="">Todas as congregações</option>{dados.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
            </div>
          )}
          {!vistas.length ? <p className="discreto">{busca || onde ? "Nenhuma visita encontrada." : feitas ? "Nenhuma visita registrada ainda." : "Ninguém esperando uma visita. Marque quem está enfermo, de luto ou ausente, para não esquecer."}</p> : (
            <ul className="minhas-escalas">
              {naTela.map((v) => (
                <li key={v.id} className={!v.feita_em && v.prevista && v.prevista < hj ? "esperando" : undefined}>
                  <div className="visita-texto">
                    <strong>{v.nome}</strong> <span className="etiqueta">{MOTIVOS_DE_VISITA[v.motivo]}</span>
                    <p>{v.feita_em ? `Visita em ${dataEmTexto(v.feita_em)}${v.visitou ? `, por ${v.visitou}` : ""}` : !v.prevista ? "Sem dia marcado" : v.prevista === hj ? "Hoje" : `${v.prevista < hj ? "Era para" : "Marcada para"} ${dataEmTexto(v.prevista)}`}</p>
                    {!v.feita_em && v.endereco && <p className="miudo"><a href={mapa(v.endereco)} target="_blank" rel="noreferrer">{v.endereco}</a></p>}
                    {v.anotacao && <p className="visita-anotacao">{v.anotacao}</p>}
                    {varias && <p className="discreto miudo">{dados.congregacoes.find((c) => c.id === v.congregacao_id)?.nome}</p>}
                  </div>
                  <div className="pessoas-acoes">
                    {!v.feita_em && v.celular && <a className="botao" href={`https://wa.me/55${v.celular}`} target="_blank" rel="noreferrer">WhatsApp</a>}
                    <button type="button" className="botao" aria-label={`Mudar a visita de ${v.nome}`} onClick={() => setAberta({ visita: v })}>Mudar</button>
                    {!v.feita_em && <button type="button" className="botao principal" aria-label={`Registrar a visita de ${v.nome}`} onClick={() => setAberta({ visita: v, registrar: true })}>Já visitei</button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {verMais}
          {aberta && dados.congregacoes.length > 0 && (
            <JanelaDaVisita {...aberta} congregacoes={dados.congregacoes} aoFechar={fechar} aoSalvar={() => { fechar(); mudou(); }}
              aoApagar={(id) => { fechar(); void fazer(() => api.excluirVisitaPastoral(id)).then(atualizar); }} />
          )}
        </>
      )}
    </main>
  );
}

const SEM_CADASTRO = "fora";
function JanelaDaVisita({ visita, registrar, pessoa, em, congregacoes, aoFechar, aoSalvar, aoApagar }: Aberta & {
  congregacoes: { id: string; nome: string }[]; aoFechar: () => void; aoSalvar: () => void; aoApagar: (id: string) => void;
}) {
  const conta = useConta();
  const minha = conta.vinculo!.congregacao.id;
  const feita = !!registrar || !!visita?.feita_em;
  const [onde, setOnde] = useState(visita?.congregacao_id ?? congregacoes.find((c) => c.id === (em ?? minha))?.id ?? congregacoes[0]!.id);
  const [quem, setQuem] = useState(visita ? visita.usuario_id ?? SEM_CADASTRO : pessoa ?? "");
  const [d, setD] = useState<DadosDaVisita>({
    usuario_id: null, nome: visita?.usuario_id ? "" : visita?.nome ?? "", celular: visita?.usuario_id ? "" : formatarCelular(visita?.celular ?? ""), endereco: visita?.usuario_id ? "" : visita?.endereco ?? "",
    motivo: visita?.motivo ?? "acompanhamento", prevista: visita?.prevista ?? null, feita_em: visita?.feita_em ?? (registrar ? hoje() : null),
    visitou: visita?.visitou || (feita ? conta.nome : ""), anotacao: visita?.anotacao ?? "", voltar_em: null,
  });
  const [pessoas, setPessoas] = useState<{ id: string; nome: string }[]>();
  const { enviando, erro, enviar } = useEnvio();
  const mudar = (m: Partial<DadosDaVisita>) => setD((x) => ({ ...x, ...m }));
  useEffect(() => {
    const controle = new AbortController();
    setPessoas(undefined);
    api.pessoasParaVisita(onde, controle.signal).then(setPessoas, () => !controle.signal.aborted && setPessoas([]));
    return () => controle.abort();
  }, [onde]);
  // Quem saiu da congregação depois da visita continua aparecendo com o nome.
  const lista = visita?.usuario_id && pessoas && !pessoas.some((p) => p.id === visita.usuario_id) ? [{ id: visita.usuario_id, nome: visita.nome }, ...pessoas] : pessoas;
  const titulo = registrar ? "Registrar visita" : visita ? "Mudar a visita" : "Marcar visita";
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => {
        const dados = { ...d, usuario_id: quem === SEM_CADASTRO ? null : quem, nome: quem === SEM_CADASTRO ? d.nome : "" };
        await (visita ? api.editarVisitaPastoral(visita.id, dados) : api.novaVisitaPastoral(onde, dados));
        aoSalvar();
      })}>
        {!visita && congregacoes.length > 1 && (
          <div><label htmlFor="vp-onde">Congregação</label><select id="vp-onde" value={onde} onChange={(e) => { setOnde(e.target.value); setQuem(""); }}>{congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
        )}
        <div className="formulario-dupla">
          <div>
            <label htmlFor="vp-quem">Quem recebe a visita</label>
            <select id="vp-quem" required value={lista || quem === SEM_CADASTRO ? quem : ""} onChange={(e) => setQuem(e.target.value)}>
              <option value="">{lista ? "Escolha a pessoa" : "Carregando…"}</option>
              <option value={SEM_CADASTRO}>Alguém que não está no cadastro</option>
              {lista?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          <div><label htmlFor="vp-motivo">Motivo</label><select id="vp-motivo" value={d.motivo} onChange={(e) => mudar({ motivo: e.target.value as DadosDaVisita["motivo"] })}>{Object.entries(MOTIVOS_DE_VISITA).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>
        </div>
        {quem === SEM_CADASTRO && (
          <>
            <div className="formulario-dupla">
              <div><label htmlFor="vp-nome">Nome</label><input id="vp-nome" required maxLength={120} autoComplete="off" value={d.nome} onChange={(e) => mudar({ nome: e.target.value })} /></div>
              <div><label htmlFor="vp-celular">Celular com DDD</label><input id="vp-celular" type="tel" autoComplete="off" placeholder="(00) 00000-0000" value={d.celular} onChange={(e) => mudar({ celular: formatarCelular(e.target.value) })} /></div>
            </div>
            <div><label htmlFor="vp-endereco">Endereço</label><input id="vp-endereco" maxLength={200} autoComplete="off" value={d.endereco} onChange={(e) => mudar({ endereco: e.target.value })} /></div>
          </>
        )}
        {feita ? (
          <>
            <div className="formulario-dupla">
              <div><label htmlFor="vp-dia">Dia da visita</label><input id="vp-dia" type="date" required max={hoje()} value={d.feita_em ?? ""} onChange={(e) => mudar({ feita_em: e.target.value || null })} /></div>
              <div><label htmlFor="vp-visitou">Quem visitou</label><input id="vp-visitou" maxLength={160} autoComplete="off" value={d.visitou} onChange={(e) => mudar({ visitou: e.target.value })} /></div>
            </div>
          </>
        ) : (
          <div><label htmlFor="vp-prevista">Dia da visita (se já souber)</label><input id="vp-prevista" type="date" value={d.prevista ?? ""} onChange={(e) => mudar({ prevista: e.target.value || null })} /></div>
        )}
        <div>
          <label htmlFor="vp-nota">Anotação</label>
          <textarea id="vp-nota" className="com-rolagem" rows={3} maxLength={2000} value={d.anotacao} onChange={(e) => mudar({ anotacao: e.target.value })} aria-describedby="vp-cuidado" />
          <p className="discreto miudo" id="vp-cuidado">Anote só o necessário para continuar o cuidado, como “está em casa, se recuperando”. O que foi confiado em conversa não se escreve aqui. Quem tem cadastro pode pedir uma cópia do que está guardado sobre si.</p>
        </div>
        {registrar && <div><label htmlFor="vp-voltar">Voltar em (se quiser)</label><input id="vp-voltar" type="date" min={d.feita_em ?? undefined} value={d.voltar_em ?? ""} onChange={(e) => mudar({ voltar_em: e.target.value || null })} /><p className="discreto miudo">A próxima visita já fica marcada.</p></div>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          {visita && !registrar && <Confirmar rotulo="Apagar" pergunta={`Apagar esta visita de ${visita.nome}? Não dá para desfazer.`} aoConfirmar={() => aoApagar(visita.id)} />}
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando || !quem}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}
