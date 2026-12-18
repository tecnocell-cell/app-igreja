import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { api, FORMAS, nomeDaCategoria, textoDoErro, type Consolidado, type ExtratoDoMes, type TipoLancamento, type TotaisDoMes } from "./api";
import { Secao } from "./Casca";
import { Icone } from "./componentes";
import { useConta } from "./Conta";
import { diaCurto, dinheiro, hojeNoBrasil, nomeDoMes, outroMes } from "./Financas";

/**
 * A soma dos caixas de uma congregação ou da igreja toda, e os documentos de prestação de contas.
 * Todos os totais vêm prontos do servidor.
 */

const SITUACOES = { aprovado: "Aprovado", fechado: "Espera aprovação", aberto: "Aberto", sem_movimento: "Sem movimento" } as const;
type CaixaSomado = Consolidado["congregacoes"][number]["caixas"][number];
/** Caixas que nunca tiveram nada não precisam de uma linha. */
const temAlgo = (c: CaixaSomado) => c.situacao !== "sem_movimento" || c.saldo_anterior !== 0;
const pendentes = (c: Consolidado) =>
  c.congregacoes.flatMap((g) => g.caixas.filter((x) => x.situacao === "aberto" || x.situacao === "fechado").map((x) => ({ ...x, congregacao: g.nome })));
const contar = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

function useConsolidado() {
  const [busca, setBusca] = useSearchParams();
  const mes = busca.get("mes") ?? hojeNoBrasil().slice(0, 7);
  const congregacao = busca.get("congregacao") ?? "";
  const [dados, setDados] = useState<Consolidado>();
  const [erro, setErro] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    setErro("");
    setDados(undefined);
    api.consolidado(mes, congregacao, controle.signal).then(setDados, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, [mes, congregacao]);
  const endereco = (m: string, c: string) => ({ mes: m, ...(c && { congregacao: c }) });
  return { mes, congregacao, dados, erro, ir: (m: string, c = congregacao) => setBusca(endereco(m, c)), busca: new URLSearchParams(endereco(mes, congregacao)).toString() };
}

// ── Na tela ─────────────────────────────────────────────────────────────────

export function TelaConsolidado() {
  const { mes, congregacao, dados, erro, ir, busca } = useConsolidado();
  // A lista de congregações não some da tela enquanto o outro mês carrega.
  const [escolha, setEscolha] = useState<Pick<Consolidado, "opcoes" | "ve_igreja_toda">>();
  useEffect(() => void (dados && setEscolha(dados)), [dados]);
  const atual = hojeNoBrasil().slice(0, 7);
  const meses = Array.from({ length: 24 }, (_, i) => outroMes(atual, -i));
  const faltam = dados ? pendentes(dados) : [];

  return (
    <main className="pagina pagina-larga igreja financas">
      <header>
        <Link className="voltar" to="/financas"><Icone nome="voltar" /> Finanças</Link>
        <h1>Consolidado</h1>
        <p className="discreto">{dados ? dados.congregacao?.nome ?? `${dados.igreja}, todas as congregações` : "A soma dos caixas no mês."}</p>
      </header>
      {escolha && escolha.opcoes.length > 1 && (
        <label className="escolha-congregacao">
          Congregação
          <select value={congregacao || (escolha.ve_igreja_toda ? "" : dados?.congregacao?.id)} onChange={(e) => ir(mes, e.target.value)}>
            {escolha.ve_igreja_toda && <option value="">Igreja toda</option>}
            {escolha.opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        </label>
      )}
      <nav className="meses" aria-label="Mês">
        <button type="button" className="botao" onClick={() => ir(outroMes(mes, -1))} aria-label="Mês anterior">‹</button>
        <select aria-label="Escolher o mês" value={mes} onChange={(e) => ir(e.target.value)}>
          {[...new Set([mes, ...meses])].sort().reverse().map((m) => <option key={m} value={m}>{nomeDoMes(m)}</option>)}
        </select>
        <button type="button" className="botao" onClick={() => ir(outroMes(mes, 1))} disabled={mes >= atual} aria-label="Próximo mês">›</button>
      </nav>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados && !erro && <p className="discreto">Carregando…</p>}
      {dados && (
        <>
          <dl className="totais">
            <div><dt>Saldo anterior</dt><dd>{dinheiro(dados.total.saldo_anterior)}</dd></div>
            <div><dt>Entradas</dt><dd className="entrada">{dinheiro(dados.total.entradas)}</dd></div>
            <div><dt>Saídas</dt><dd className="saida">{dinheiro(dados.total.saidas)}</dd></div>
            <div className="total-final"><dt>Saldo do mês</dt><dd>{dinheiro(dados.total.saldo_final)}</dd></div>
          </dl>
          {faltam.length > 0 && (
            <p className="aviso">
              Os valores ainda podem mudar: {contar(faltam.length, "caixa não foi aprovado", "caixas não foram aprovados")} em {nomeDoMes(mes)}.
            </p>
          )}
          <div className="acoes-caixa">
            <Link className="botao principal" to={`/financas/consolidado/prestacao?${busca}`}>Prestação de contas</Link>
          </div>
          {dados.congregacoes.map((g) => {
            const linhas = g.caixas.filter(temAlgo);
            return (
              <Secao key={g.id} titulo={g.nome}>
                {linhas.length ? (
                  <>
                    <ul className="caixas">
                      {linhas.map((c) => (
                        <li key={c.id}>
                          <Link to={`/financas/${c.id}?mes=${mes}`}>
                            <span>
                              <strong>{c.departamento}</strong>
                              <span className="discreto">Entradas {dinheiro(c.entradas)} · Saídas {dinheiro(c.saidas)} · {SITUACOES[c.situacao]}</span>
                            </span>
                            <span className="caixa-saldo">{dinheiro(c.saldo_final)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <p className="soma-congregacao">
                      Total: entradas {dinheiro(g.entradas)}, saídas {dinheiro(g.saidas)}, saldo <strong>{dinheiro(g.saldo_final)}</strong>.
                      {g.repasses !== 0 && <span className="discreto"> Repasses entre estes caixas ({dinheiro(g.repasses)}) não contam no total.</span>}
                    </p>
                  </>
                ) : (
                  <p className="discreto">Nenhum caixa com saldo ou movimento até {nomeDoMes(mes)}.</p>
                )}
              </Secao>
            );
          })}
          {!dados.congregacao && dados.total.repasses !== 0 && (
            <p className="discreto">Repasses entre congregações ({dinheiro(dados.total.repasses)}) não contam no total da igreja: o dinheiro só mudou de caixa.</p>
          )}
          {dados.categorias.length > 0 && (
            <Secao titulo="Por categoria">
              <div className="categorias"><Categorias lista={dados.categorias} /></div>
            </Secao>
          )}
        </>
      )}
    </main>
  );
}

function Categorias({ lista }: { lista: { tipo: TipoLancamento; categoria: string; total: number }[] }) {
  return (["entrada", "saida"] as const).map((tipo) => {
    const daqui = lista.filter((c) => c.tipo === tipo);
    return daqui.length ? (
      <div key={tipo}>
        <h3>{tipo === "entrada" ? "Entradas" : "Saídas"}</h3>
        <ul>
          {daqui.map((c) => <li key={c.categoria}><span>{nomeDaCategoria(tipo, c.categoria)}</span> <strong className={tipo}>{dinheiro(c.total)}</strong></li>)}
        </ul>
      </div>
    ) : null;
  });
}

// ── No papel ────────────────────────────────────────────────────────────────

const dataPorExtenso = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

/** A página do documento: na tela mostra como sai no papel; o PDF sai pela janela de impressão do aparelho. */
export function Documento({ titulo = "Prestação de contas", voltar, rotuloVoltar, arquivo, erro, escolhas, opcoes, botoes, children }: {
  titulo?: string;
  /** O que define o documento: fica na tela mesmo enquanto ele carrega. */
  escolhas?: ReactNode;
  botoes?: ReactNode;
  voltar: string;
  rotuloVoltar: string;
  arquivo?: string;
  erro: string;
  opcoes?: ReactNode;
  children?: ReactNode;
}) {
  // O navegador usa o título da página como nome do PDF.
  useEffect(() => {
    if (!arquivo) return;
    const antes = document.title;
    document.title = arquivo;
    return () => void (document.title = antes);
  }, [arquivo]);
  return (
    <>
      <header className="barra">
        <Link className="voltar" to={voltar}><Icone nome="voltar" /> {rotuloVoltar}</Link>
      </header>
      <main className="pagina exportar">
        <div className="exportar-opcoes">
          <h1>{titulo}</h1>
          {escolhas}
          {erro && <p className="aviso" role="alert">{erro}</p>}
          {!arquivo && !erro && <p className="discreto">Carregando…</p>}
          {arquivo && (
            <section>
              {opcoes}
              <div className="exportar-botoes">
                <button type="button" className="botao principal" onClick={() => window.print()}>Imprimir ou salvar em PDF</button>
                {botoes}
              </div>
              <p className="discreto">Para o PDF, escolha “Salvar como PDF” na janela de impressão.</p>
            </section>
          )}
        </div>
        {/* Papel é sempre claro, mesmo com o aparelho no tema escuro. */}
        {arquivo && <article className="folha contas tema-claro" aria-label="Como vai ficar no papel">{children}</article>}
      </main>
    </>
  );
}

function Cabecalho({ igreja, onde, mes }: { igreja: string; onde: string; mes: string }) {
  return (
    <header>
      <p className="contas-igreja">{igreja}</p>
      <h1>Prestação de contas</h1>
      <p>{onde} · {nomeDoMes(mes)}</p>
    </header>
  );
}

function Totais({ t }: { t: Omit<TotaisDoMes, "repasses"> }) {
  return (
    <table className="contas-totais">
      <tbody>
        <tr><th scope="row">Saldo anterior</th><td className="valor">{dinheiro(t.saldo_anterior)}</td></tr>
        <tr><th scope="row">Entradas</th><td className="valor">{dinheiro(t.entradas)}</td></tr>
        <tr><th scope="row">Saídas</th><td className="valor">{dinheiro(t.saidas)}</td></tr>
        <tr className="soma"><th scope="row">Saldo final</th><td className="valor">{dinheiro(t.saldo_final)}</td></tr>
      </tbody>
    </table>
  );
}

function PorCategoria({ lista }: { lista: ExtratoDoMes["categorias"] }) {
  if (!lista.length) return null;
  return (
    <section>
      <h2>Por categoria</h2>
      <div className="categorias"><Categorias lista={lista} /></div>
    </section>
  );
}

function Assinaturas({ nomes }: { nomes: string[] }) {
  return (
    <footer>
      <div className="contas-assinaturas">{nomes.map((n) => <p key={n}>{n}</p>)}</div>
      <p className="discreto">Emitido em {dataPorExtenso.format(new Date())}.</p>
    </footer>
  );
}

/** O documento de um caixa, para apresentar ao departamento. */
export function PrestacaoDoCaixa() {
  const { id } = useParams();
  const [busca] = useSearchParams();
  const conta = useConta();
  const mes = busca.get("mes") ?? hojeNoBrasil().slice(0, 7);
  const [e, setExtrato] = useState<ExtratoDoMes>();
  const [erro, setErro] = useState("");
  // A descrição pode trazer o nome de quem contribuiu: quem apresenta decide se a lista vai junto.
  const [comLista, setComLista] = useState(true);
  useEffect(() => {
    const controle = new AbortController();
    api.extrato(id!, mes, controle.signal).then(setExtrato, (f) => !controle.signal.aborted && setErro(textoDoErro(f)));
    return () => controle.abort();
  }, [id, mes]);
  const f = e?.fechamento;

  return (
    <Documento
      voltar={`/financas/${id}?mes=${mes}`}
      rotuloVoltar="Caixa"
      erro={erro}
      arquivo={e && `Prestação de contas - ${e.caixa.departamento} - ${e.caixa.congregacao} - ${e.mes}`}
      opcoes={
        <label className="marcar">
          <input type="checkbox" checked={comLista} onChange={(ev) => setComLista(ev.target.checked)} />
          Incluir a lista de lançamentos
        </label>
      }
    >
      {e && (
        <>
          <Cabecalho igreja={conta.vinculo?.igreja.nome ?? ""} onde={`${e.caixa.departamento} · ${e.caixa.congregacao}`} mes={e.mes} />
          <section>
            <Totais t={e} />
            {e.saldos && <p>No banco: {dinheiro(e.saldos.banco)}. Em dinheiro: {dinheiro(e.saldos.dinheiro)}.</p>}
            <p>
              {f?.aprovado_em
                ? `Mês fechado por ${f.fechado_por} e aprovado por ${f.aprovado_por} em ${dataPorExtenso.format(new Date(f.aprovado_em))}.`
                : f
                  ? `Documento parcial: mês fechado por ${f.fechado_por}, ainda sem a aprovação do dirigente.`
                  : "Documento parcial: o mês não foi fechado, e os valores ainda podem mudar."}
            </p>
          </section>
          <PorCategoria lista={e.categorias} />
          {comLista && e.lancamentos.length > 0 && (
            <section>
              <h2>Lançamentos</h2>
              <div className="folha-rolagem">
                <table>
                  <thead><tr><th>Dia</th><th>Descrição</th><th>Forma</th><th className="valor">Entrada</th><th className="valor">Saída</th></tr></thead>
                  <tbody>
                    {e.lancamentos.map((l) => (
                      <tr key={l.id}>
                        <td>{diaCurto(l.data)}</td>
                        <td>
                          {l.descricao}
                          {l.categoria !== "deposito" && l.repasse_com && ` (${l.tipo === "saida" ? "para" : "de"} ${l.repasse_com})`}
                          {l.estornado && " [estornado]"}
                        </td>
                        <td>{FORMAS[l.forma]}</td>
                        <td className="valor">{l.tipo === "entrada" && dinheiro(l.valor)}</td>
                        <td className="valor">{l.tipo === "saida" && dinheiro(l.valor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {e.lancamentos.some((l) => l.categoria === "deposito") && (
                <p className="discreto">Depósito e saque só mudam o dinheiro de lugar. Por isso não contam nos totais.</p>
              )}
              {e.lancamentos.some((l) => l.estorno_de) && (
                <p className="discreto">O estorno desfaz um lançamento. Por isso ele desconta do total de entradas ou de saídas, em vez de somar no outro lado.</p>
              )}
            </section>
          )}
          <Assinaturas nomes={["Tesoureiro", "Dirigente"]} />
        </>
      )}
    </Documento>
  );
}

/** O documento da congregação ou da igreja toda, para o conselho. */
export function PrestacaoConsolidada() {
  const { dados: d, erro, busca } = useConsolidado();
  const onde = d ? d.congregacao?.nome ?? "Todas as congregações" : "";
  const faltam = d ? pendentes(d) : [];
  const ajuste = (rotulo: string, valor: number) => (
    <tr className="desconto">
      <td>{rotulo}</td><td />
      <td className="valor">{dinheiro(-valor)}</td>
      <td className="valor">{dinheiro(-valor)}</td>
      <td />
    </tr>
  );
  const soma = (rotulo: string, t: TotaisDoMes) => (
    <tr className="soma">
      <th scope="row">{rotulo}</th>
      <td className="valor">{dinheiro(t.saldo_anterior)}</td>
      <td className="valor">{dinheiro(t.entradas)}</td>
      <td className="valor">{dinheiro(t.saidas)}</td>
      <td className="valor">{dinheiro(t.saldo_final)}</td>
    </tr>
  );

  return (
    <Documento voltar={`/financas/consolidado?${busca}`} rotuloVoltar="Consolidado" erro={erro} arquivo={d && `Prestação de contas - ${onde} - ${d.mes}`}>
      {d && (
        <>
          <Cabecalho igreja={d.igreja} onde={onde} mes={d.mes} />
          <section>
            <Totais t={d.total} />
            {faltam.length > 0 && (
              <p>
                Documento parcial, sem a aprovação de {contar(faltam.length, "caixa", "caixas")}:{" "}
                {faltam.map((x) => (d.congregacao ? x.departamento : `${x.departamento} (${x.congregacao})`)).join(", ")}.
              </p>
            )}
          </section>
          <section>
            <h2>Por caixa</h2>
            <div className="folha-rolagem">
              <table>
                <thead>
                  <tr><th>Caixa</th><th className="valor">Saldo anterior</th><th className="valor">Entradas</th><th className="valor">Saídas</th><th className="valor">Saldo final</th></tr>
                </thead>
                {d.congregacoes.map((g) => {
                  const linhas = g.caixas.filter(temAlgo);
                  return (
                    <tbody key={g.id}>
                      {!d.congregacao && <tr className="grupo"><th colSpan={5} scope="rowgroup">{g.nome}</th></tr>}
                      {linhas.map((c) => (
                        <tr key={c.id}>
                          <td>{c.departamento}</td>
                          <td className="valor">{dinheiro(c.saldo_anterior)}</td>
                          <td className="valor">{dinheiro(c.entradas)}</td>
                          <td className="valor">{dinheiro(c.saidas)}</td>
                          <td className="valor">{dinheiro(c.saldo_final)}</td>
                        </tr>
                      ))}
                      {!linhas.length && <tr><td colSpan={5}>Nenhum caixa com saldo ou movimento.</td></tr>}
                      {g.repasses !== 0 && ajuste("Repasses entre estes caixas", g.repasses)}
                      {linhas.length > 0 && soma(d.congregacao ? "Total" : `Total · ${g.nome}`, g)}
                    </tbody>
                  );
                })}
                {!d.congregacao && (
                  <tbody>
                    {d.total.repasses !== 0 && ajuste("Repasses entre congregações", d.total.repasses)}
                    {soma("Total da igreja", d.total)}
                  </tbody>
                )}
              </table>
            </div>
            {(d.total.repasses !== 0 || d.congregacoes.some((g) => g.repasses !== 0)) && (
              <p className="discreto">Um repasse só muda o dinheiro de caixa. Por isso é descontado das entradas e das saídas do total.</p>
            )}
          </section>
          <PorCategoria lista={d.categorias} />
          <Assinaturas nomes={d.congregacao ? ["Dirigente", "Tesouraria geral"] : ["Tesouraria geral", "Pastor presidente"]} />
        </>
      )}
    </Documento>
  );
}
