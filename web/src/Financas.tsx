import { useCallback, useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import {
  api, categoriasPara, FORMAS, IDENTIFICAVEIS, nomeDaCategoria, textoDoErro,
  type CaixaNaLista, type ExtratoDoMes, type Forma, type Lancamento, type ResumoDoCaixa, type TipoLancamento,
} from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { usePendencias } from "./Pendencias";
import { ContasAPagar, JanelaDeposito } from "./Tesouraria";

// ── Valores e datas ──────────────────────────────────────────────────────────

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
/** Centavos → "R$ 1.234,56". */
export const dinheiro = (centavos: number) => moeda.format(centavos / 100);
/** "1.234,56" ou "1234,5" → centavos. NaN se não houver número. */
export function paraCentavos(texto: string) {
  const limpo = texto.replace(/[^\d,]/g, "");
  if (!/\d/.test(limpo)) return NaN;
  const [reais = "", centavos = ""] = limpo.split(",");
  return Number(reais || 0) * 100 + Number(`${centavos}00`.slice(0, 2));
}
/** Enquanto digita: só números e uma vírgula com até dois dígitos depois dela. */
const digitandoValor = (t: string) => {
  const [r = "", ...resto] = t.replace(/[^\d,]/g, "").split(",");
  return resto.length ? `${r},${resto.join("").slice(0, 2)}` : r;
};
export const hojeNoBrasil = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const nomeDoMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
export function outroMes(mes: string, n: number) {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}
export const diaCurto = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;
const dataHora = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * A foto do recibo, reduzida no aparelho até caber no envio (a câmera do celular passa de 3 MB).
 * O PDF vai como está, se for pequeno.
 */
export async function lerComprovante(arquivo: File): Promise<string> {
  if (arquivo.type === "application/pdf") {
    if (arquivo.size > 650_000) throw new Error("O PDF passou de 650 KB. Tire uma foto do recibo em vez de enviar o PDF.");
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    let binario = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binario);
  }
  const imagem = await createImageBitmap(arquivo).catch(() => {
    throw new Error("Não consegui abrir este arquivo. Use uma foto (JPG, PNG) ou um PDF.");
  });
  for (const [lado, qualidade] of [[1600, 0.8], [1280, 0.7], [1024, 0.6]] as const) {
    const escala = Math.min(1, lado / Math.max(imagem.width, imagem.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    const pincel = tela.getContext("2d")!;
    pincel.fillStyle = "#fff";
    pincel.fillRect(0, 0, tela.width, tela.height);
    pincel.drawImage(imagem, 0, 0, tela.width, tela.height);
    const url = tela.toDataURL("image/jpeg", qualidade);
    const base64 = url.slice(url.indexOf(",") + 1);
    if (base64.length <= 860_000) return base64;
  }
  throw new Error("A foto ficou grande demais. Tente outra.");
}

const PAPEIS = { tesoureiro: "Você é o tesoureiro", lideranca: "Você confere este caixa", membro: "Resumo dos meses aprovados" } as const;

// ── Lista de caixas ──────────────────────────────────────────────────────────

/** Os caixas que a pessoa vê, por congregação. */
export function TelaFinancas() {
  const [caixas, setCaixas] = useState<CaixaNaLista[]>();
  const [erro, setErro] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    api.financas(controle.signal).then(setCaixas, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, []);
  const congregacoes = [...new Map((caixas ?? []).map((c) => [c.congregacao_id, c.congregacao])).entries()];
  const acompanha = (caixas ?? []).filter((c) => c.papel !== "membro");
  const aprovar = acompanha.filter((c) => c.pode_aprovar).length;
  const decidir = acompanha.reduce((t, c) => t + c.contas_a_decidir, 0);
  const vencidas = acompanha.reduce((t, c) => t + c.contas_vencidas, 0);

  return (
    <main className="pagina pagina-larga igreja financas">
      <Topo titulo={acompanha.length || !caixas ? "Caixas" : "Caixa do departamento"} sobre={acompanha.length || !caixas ? "A tesouraria de cada congregação e o caixa de cada departamento." : "O resumo dos meses que o dirigente já aprovou."} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!caixas && !erro && <p className="discreto">Carregando…</p>}
      {caixas && !caixas.length && <p className="discreto">Você não acompanha nenhum caixa.</p>}
      {acompanha.length > 0 && (
        <dl className="totais">
          <div className="total-final"><dt>{acompanha.length === 1 ? "Saldo do caixa" : `Saldo dos ${acompanha.length} caixas`}</dt><dd>{dinheiro(acompanha.reduce((t, c) => t + (c.saldo ?? 0), 0))}</dd></div>
          <div><dt>Fechamentos para você aprovar</dt><dd>{aprovar}</dd></div>
          <div><dt>Contas para você aprovar</dt><dd>{decidir}</dd></div>
          <div><dt>Contas vencidas</dt><dd className={vencidas ? "saida" : undefined}>{vencidas}</dd></div>
        </dl>
      )}
      {congregacoes.map(([id, nome]) => (
        <Secao key={id} titulo={nome}>
          <table className="tabela">
            <thead><tr><th>Caixa</th><th>Tesoureiro</th><th>Situação</th><th className="valor">Saldo</th></tr></thead>
            <tbody>
              {caixas!.filter((c) => c.congregacao_id === id).map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/financas/${c.id}`}>{c.departamento}</Link></td>
                  <td data-rotulo="Tesoureiro">{c.papel === "membro" ? "" : c.tesoureiro ?? <span className="discreto">Sem tesoureiro</span>}</td>
                  <td>
                    {c.papel === "membro" ? (c.ultimo_aprovado ? `Aprovado até ${nomeDoMes(c.ultimo_aprovado)}` : "Nenhum mês aprovado ainda") : (
                      <>
                        {c.aguardando && <Link className="etiqueta alerta" to={`/financas/${c.id}?mes=${c.aguardando}`}>{nomeDoMes(c.aguardando)} espera aprovação</Link>}
                        {c.contas_a_decidir > 0 && <Link className="etiqueta alerta" to={`/financas/${c.id}?aba=contas`}>{c.contas_a_decidir === 1 ? "1 conta para aprovar" : `${c.contas_a_decidir} contas para aprovar`}</Link>}
                        {c.contas_vencidas > 0 && <Link className="etiqueta alerta" to={`/financas/${c.id}?aba=contas`}>{c.contas_vencidas === 1 ? "1 conta vencida" : `${c.contas_vencidas} contas vencidas`}</Link>}
                        {!c.aguardando && !c.contas_a_decidir && !c.contas_vencidas && <span className="discreto">{c.lancamentos ? "Em dia" : "Sem lançamentos"}</span>}
                      </>
                    )}
                  </td>
                  <td className="valor">{c.papel === "membro" ? c.saldo_aprovado !== null && dinheiro(c.saldo_aprovado) : dinheiro(c.saldo ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Secao>
      ))}
    </main>
  );
}

// ── Um caixa ────────────────────────────────────────────────────────────────

export function TelaCaixa() {
  const { id } = useParams();
  const [busca, setBusca] = useSearchParams();
  const mes = busca.get("mes") ?? hojeNoBrasil().slice(0, 7);
  const [extrato, setExtrato] = useState<ExtratoDoMes>();
  const [resumo, setResumo] = useState<ResumoDoCaixa>();
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const { atualizar } = usePendencias();
  const recarregar = useCallback(() => {
    setVersao((v) => v + 1);
    atualizar();
  }, [atualizar]);

  useEffect(() => {
    const controle = new AbortController();
    setErro("");
    api.extrato(id!, mes, controle.signal).then(
      (e) => { setExtrato(e); setResumo(undefined); },
      (e) => {
        if (controle.signal.aborted) return;
        // O membro do departamento não vê os lançamentos: mostra o resumo dos meses aprovados.
        if (e?.status === 403) api.resumoDoCaixa(id!, controle.signal).then(setResumo, (e2) => setErro(textoDoErro(e2)));
        else setErro(textoDoErro(e));
      },
    );
    return () => controle.abort();
  }, [id, mes, versao]);

  const titulo = extrato?.caixa ?? resumo?.caixa;
  return (
    <main className="pagina pagina-larga igreja financas">
      <Topo
        voltar={{ para: "/financas", nome: "Caixas" }}
        titulo={titulo ? `${titulo.departamento} · ${titulo.congregacao}` : "Caixa"}
        sobre={(extrato || resumo) && PAPEIS[(extrato ?? resumo)!.papel]}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!extrato && !resumo && !erro && <p className="discreto">Carregando…</p>}
      {resumo && <Resumo resumo={resumo} />}
      {extrato && extrato.mes === mes && (
        <Extrato extrato={extrato} aba={busca.get("aba") ?? ""} irPara={(m, aba) => setBusca({ mes: m, ...(aba && { aba }) }, { replace: m === mes })} recarregar={recarregar} />
      )}
    </main>
  );
}

function Resumo({ resumo }: { resumo: ResumoDoCaixa }) {
  return (
    <Secao titulo="Meses aprovados">
      {resumo.meses.length ? (
        <table className="tabela-caixa">
          <thead><tr><th>Mês</th><th>Entradas</th><th>Saídas</th><th>Saldo</th></tr></thead>
          <tbody>
            {resumo.meses.map((m) => (
              <tr key={m.mes}>
                <td>{nomeDoMes(m.mes)}</td>
                <td className="valor entrada">{dinheiro(m.entradas)}</td>
                <td className="valor saida">{dinheiro(m.saidas)}</td>
                <td className="valor">{dinheiro(m.saldo_final)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="discreto">Nenhum mês foi fechado e aprovado ainda. O resumo aparece aqui depois que o dirigente aprovar o fechamento.</p>
      )}
      <p className="discreto">Os lançamentos e comprovantes ficam com o tesoureiro e a liderança.</p>
    </Secao>
  );
}

/** No celular as abas rolam de lado: a escolhida fica à vista. */
const mostrarAba = (botao: HTMLElement | null) => botao?.parentElement?.scrollTo({ left: botao.offsetLeft - botao.parentElement.offsetLeft - 40 });

type Janela =
  | { tipo: "lancar"; inicial?: Partial<{ tipo: TipoLancamento; categoria: string; valor: number; descricao: string; conta_fixa_id: string }> }
  | { tipo: "repasse" }
  | { tipo: "deposito" }
  | { tipo: "estorno"; lancamento: Lancamento }
  | { tipo: "reabrir" }
  | { tipo: "conta" }
  | { tipo: "fechar" }
  | null;

function Extrato({ extrato: e, aba: pedida, irPara: ir, recarregar }: { extrato: ExtratoDoMes; aba: string; irPara: (mes: string, aba: string) => void; recarregar: () => void }) {
  const [janela, setJanela] = useState<Janela>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const atual = hojeNoBrasil().slice(0, 7);
  const tesoureiro = e.papel === "tesoureiro";

  async function fazer(acao: () => Promise<unknown>) {
    setOcupado(true);
    setErro("");
    try {
      await acao();
      setJanela(null);
      recarregar();
    } catch (falha) {
      setErro(textoDoErro(falha));
    }
    setOcupado(false);
  }
  const fechar = () => setJanela(null);
  const temContas = !!e.saldos || tesoureiro || e.contas_fixas.length > 0;
  const abas = [
    { id: "", nome: `Lançamentos (${e.lancamentos.length})` },
    ...(temContas ? [{ id: "contas", nome: e.saldos ? `Contas a pagar (${e.contas_a_pagar.length})` : `Contas do mês (${e.contas_fixas.length})` }] : []),
    { id: "categorias", nome: "Por categoria" },
    { id: "historico", nome: "Histórico" },
  ];
  const aba = abas.some((a) => a.id === pedida) ? pedida : "";
  const irPara = (m: string) => ir(m, aba);
  const situacao = e.fechamento
    ? e.fechamento.aprovado_em
      ? `Fechado por ${e.fechamento.fechado_por} e aprovado por ${e.fechamento.aprovado_por} em ${dataHora.format(new Date(e.fechamento.aprovado_em))}.`
      : `Fechado por ${e.fechamento.fechado_por} em ${dataHora.format(new Date(e.fechamento.fechado_em))}. Espera a aprovação do dirigente.`
    : e.fechado_ate && e.mes <= e.fechado_ate
      ? "Este mês ficou para trás de um fechamento."
      : "Mês aberto.";

  return (
    <>
      <nav className="meses" aria-label="Mês">
        <button type="button" className="botao" onClick={() => irPara(outroMes(e.mes, -1))} aria-label="Mês anterior">‹</button>
        <select aria-label="Escolher o mês" value={e.mes} onChange={(ev) => irPara(ev.target.value)}>
          {[...new Set([e.mes, ...e.meses.map((m) => m.mes)])].sort().reverse().map((m) => {
            const info = e.meses.find((x) => x.mes === m);
            return <option key={m} value={m}>{nomeDoMes(m)}{info?.aprovado ? " · aprovado" : info?.fechado ? " · fechado" : ""}</option>;
          })}
        </select>
        <button type="button" className="botao" onClick={() => irPara(outroMes(e.mes, 1))} disabled={e.mes >= atual} aria-label="Próximo mês">›</button>
      </nav>

      <dl className="totais">
        <div><dt>Saldo anterior</dt><dd>{dinheiro(e.saldo_anterior)}</dd></div>
        <div><dt>Entradas</dt><dd className="entrada">{dinheiro(e.entradas)}</dd></div>
        <div><dt>Saídas</dt><dd className="saida">{dinheiro(e.saidas)}</dd></div>
        <div className="total-final"><dt>Saldo do mês</dt><dd>{dinheiro(e.saldo_final)}</dd></div>
        {e.saldos && <div><dt>No banco</dt><dd>{dinheiro(e.saldos.banco)}</dd></div>}
        {e.saldos && <div><dt>Em dinheiro</dt><dd>{dinheiro(e.saldos.dinheiro)}</dd></div>}
      </dl>
      <p className={e.fechamento && !e.fechamento.aprovado_em ? "aviso" : "discreto"}>
        {situacao} {e.mes !== atual && <>Saldo hoje: <strong>{dinheiro(e.saldo_atual)}</strong>.</>}
      </p>
      {erro && <p className="aviso" role="alert">{erro}</p>}

      <div className="acoes-caixa">
        {e.pode.lancar && <button type="button" className="botao principal" onClick={() => setJanela({ tipo: "lancar" })}>Novo lançamento</button>}
        {e.pode.lancar && e.destinos.length > 0 && <button type="button" className="botao" onClick={() => setJanela({ tipo: "repasse" })}>Repassar a outro caixa</button>}
        {e.pode.lancar && e.saldos && <button type="button" className="botao" onClick={() => setJanela({ tipo: "deposito" })}>Depósito ou saque</button>}
        {e.pode.fechar && <button type="button" className="botao" onClick={() => setJanela({ tipo: "fechar" })}>Fechar o mês</button>}
        {e.pode.aprovar && <button type="button" className="botao principal" disabled={ocupado} onClick={() => void fazer(() => api.aprovarMes(e.caixa.id, e.mes))}>Aprovar o fechamento</button>}
        {e.pode.reabrir && <button type="button" className="botao" onClick={() => setJanela({ tipo: "reabrir" })}>Reabrir o mês</button>}
        <Link className="botao" to={`/financas/${e.caixa.id}/prestacao?mes=${e.mes}`}>Prestação de contas</Link>
        <Link className="botao" to={`/financas/relatorios?onde=${e.caixa.id}&mes=${e.mes}`}>Relatórios</Link>
      </div>

      <nav className="abas-pagina" aria-label="Partes do caixa">
        {abas.map((a) => <button key={a.id} type="button" ref={a.id === aba ? mostrarAba : undefined} aria-current={a.id === aba ? "true" : undefined} onClick={() => ir(e.mes, a.id)}>{a.nome}</button>)}
      </nav>

      {aba === "contas" && e.saldos && <ContasAPagar extrato={e} ocupado={ocupado} fazer={fazer} recarregar={recarregar} />}

      {aba === "" && <Secao titulo="Lançamentos">
        {e.lancamentos.length ? (
          <ul className="lancamentos">
            {e.lancamentos.map((l) => (
              <LinhaLancamento
                key={l.id}
                l={l}
                recibo={e.caixa.id}
                podeEstornar={tesoureiro && !l.estornado && !l.estorno_de && ((!l.repasse_com && l.categoria !== "deposito") || l.tipo === "saida") && e.mes <= atual}
                aoEstornar={() => setJanela({ tipo: "estorno", lancamento: l })}
              />
            ))}
          </ul>
        ) : (
          <p className="discreto">Nenhum lançamento em {nomeDoMes(e.mes)}.</p>
        )}
      </Secao>}

      {aba === "categorias" && !e.categorias.length && <p className="discreto">Nada lançado em {nomeDoMes(e.mes)}.</p>}
      {aba === "categorias" && e.categorias.length > 0 && (
        <Secao titulo="Por categoria">
          <div className="categorias">
            {(["entrada", "saida"] as const).map((tipo) => {
              const daqui = e.categorias.filter((c) => c.tipo === tipo);
              return daqui.length ? (
                <div key={tipo}>
                  <h3>{tipo === "entrada" ? "Entradas" : "Saídas"}</h3>
                  <ul>
                    {daqui.map((c) => <li key={c.categoria}><span>{nomeDaCategoria(tipo, c.categoria)}</span> <strong className={tipo}>{dinheiro(c.total)}</strong></li>)}
                  </ul>
                </div>
              ) : null;
            })}
          </div>
        </Secao>
      )}

      {aba === "contas" && !e.saldos && (
        <Secao titulo="Contas do mês" acao={tesoureiro ? <button type="button" className="botao" onClick={() => setJanela({ tipo: "conta" })}>Nova conta fixa</button> : undefined}>
          {e.contas_fixas.length ? (
            <ul className="lancamentos">
              {e.contas_fixas.map((c) => (
                <li key={c.id}>
                  <span className="lancamento-dia">dia {c.dia}</span>
                  <span className="lancamento-texto">
                    <strong>{c.descricao}</strong>
                    <span className="discreto">{nomeDaCategoria("saida", c.categoria)} · {c.paga ? "paga neste mês" : "falta pagar"}</span>
                  </span>
                  <span className="lancamento-valor saida">{dinheiro(c.valor)}</span>
                  {tesoureiro && (
                    <span className="lancamento-acoes">
                      {!c.paga && e.pode.lancar && (
                        <button type="button" className="botao" onClick={() => setJanela({ tipo: "lancar", inicial: { tipo: "saida", categoria: c.categoria, valor: c.valor, descricao: c.descricao, conta_fixa_id: c.id } })}>
                          Pagar
                        </button>
                      )}
                      <button type="button" className="botao-texto" disabled={ocupado} onClick={() => void fazer(() => api.encerrarContaFixa(c.id))}>Encerrar</button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="discreto">Contas que se repetem todo mês aparecem aqui como lembrete, até serem pagas.</p>
          )}
        </Secao>
      )}

      {aba === "historico" && !e.historico.length && <p className="discreto">Nenhum fechamento, estorno ou repasse ainda.</p>}
      {aba === "historico" && e.historico.length > 0 && (
        <Secao titulo="Histórico do caixa">
          <ul className="historico">
            {e.historico.map((h, i) => (
              <li key={i}><span className="discreto">{dataHora.format(new Date(h.em))}</span> <strong>{h.autor ?? "Alguém"}</strong> {fraseDoCaixa(h)}</li>
            ))}
          </ul>
        </Secao>
      )}

      {janela?.tipo === "lancar" && <JanelaLancamento extrato={e} inicial={janela.inicial} aoFechar={fechar} aoSalvar={recarregar} />}
      {janela?.tipo === "repasse" && <JanelaRepasse extrato={e} aoFechar={fechar} aoSalvar={recarregar} />}
      {janela?.tipo === "deposito" && <JanelaDeposito extrato={e} aoFechar={fechar} aoSalvar={recarregar} />}
      {janela?.tipo === "estorno" && (
        <JanelaTexto
          titulo="Estornar lançamento"
          explicacao={<>O lançamento <strong>{janela.lancamento.descricao}</strong> ({dinheiro(janela.lancamento.valor)}) continua no extrato, e um estorno com a data de hoje desfaz o valor.{(janela.lancamento.repasse_com || janela.lancamento.categoria === "deposito") && " Os dois lados são desfeitos."}</>}
          rotulo="Motivo do estorno"
          minimo={5}
          botao="Estornar"
          aoFechar={fechar}
          aoEnviar={(motivo) => api.estornar(janela.lancamento.id, motivo).then(recarregar)}
        />
      )}
      {janela?.tipo === "reabrir" && (
        <JanelaTexto
          titulo={`Reabrir ${nomeDoMes(e.mes)}`}
          explicacao={e.fechamento?.aprovado_em ? "Este mês já foi aprovado. Ao reabrir, o tesoureiro precisa fechar de novo e o dirigente, aprovar de novo." : "O mês volta a aceitar lançamentos até ser fechado de novo."}
          rotulo="Por que o mês precisa ser reaberto?"
          minimo={10}
          botao="Reabrir"
          aoFechar={fechar}
          aoEnviar={(j) => api.reabrirMes(e.caixa.id, e.mes, j).then(recarregar)}
        />
      )}
      {janela?.tipo === "fechar" && (
        <Dialogo rotulo="Fechar o mês" aoFechar={fechar}>
          <h2>Fechar {nomeDoMes(e.mes)}?</h2>
          <p>
            O saldo de <strong>{dinheiro(e.saldo_final)}</strong> fica registrado e o mês não aceita mais lançamentos. Depois, o dirigente confere e aprova.
          </p>
          {e.mes === atual && <p className="aviso">O mês ainda não acabou. Depois de fechar, este caixa só recebe lançamentos a partir do mês que vem.</p>}
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={fechar}>Cancelar</button>
            <button type="button" className="botao principal" disabled={ocupado} onClick={() => void fazer(() => api.fecharMes(e.caixa.id, e.mes))}>Fechar o mês</button>
          </div>
        </Dialogo>
      )}
      {janela?.tipo === "conta" && <JanelaContaFixa caixa={e.caixa.id} aoFechar={fechar} aoSalvar={recarregar} />}
    </>
  );
}

function LinhaLancamento({ l, recibo, podeEstornar, aoEstornar }: { l: Lancamento; /** O caixa para onde o recibo volta. */ recibo?: string; podeEstornar: boolean; aoEstornar: () => void }) {
  const tipoDaCategoria = l.estorno_de ? (l.tipo === "entrada" ? "saida" : "entrada") : l.tipo;
  return (
    <li className={l.estornado ? "estornado" : undefined}>
      <span className="lancamento-dia">{diaCurto(l.data)}</span>
      <span className="lancamento-texto">
        <strong>{l.descricao}</strong>
        <span className="discreto">
          {[
            nomeDaCategoria(tipoDaCategoria, l.categoria),
            l.categoria !== "deposito" && l.repasse_com && `${l.tipo === "saida" ? "para" : "de"} ${l.repasse_com}`,
            FORMAS[l.forma],
            l.identificado && (l.contribuinte ? `de ${l.contribuinte}` : "com o nome guardado na tesouraria"),
            `lançado por ${l.lancado_por_nome}`,
            l.estornado && "estornado",
          ].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className={`lancamento-valor ${l.tipo}`}>{l.tipo === "saida" ? "−" : "+"} {dinheiro(l.valor)}</span>
      <span className="lancamento-acoes">
        {l.comprovante_tipo && (
          <a className="botao-texto" href={`/api/lancamentos/${l.id}/comprovante`} target="_blank" rel="noreferrer">Comprovante</a>
        )}
        {recibo && l.contribuinte && !l.estornado && !l.estorno_de && <Link className="botao-texto" to={`/contribuicoes/recibo/${l.id}?caixa=${recibo}`}>Recibo</Link>}
        {podeEstornar && <button type="button" className="botao-texto" onClick={aoEstornar}>Estornar</button>}
      </span>
    </li>
  );
}

function fraseDoCaixa(h: ExtratoDoMes["historico"][number]) {
  const d = h.detalhes;
  const mes = typeof d.mes === "string" ? nomeDoMes(d.mes) : "";
  switch (h.acao) {
    case "caixa_fechado": return `fechou ${mes} com saldo de ${dinheiro(Number(d.saldo_final))}`;
    case "caixa_aprovado": return `aprovou o fechamento de ${mes}`;
    case "caixa_reaberto": return `reabriu ${mes}${d.estava_aprovado ? " (já aprovado)" : ""}: “${String(d.justificativa)}”`;
    case "estorno": return `estornou “${String(d.descricao)}” (${dinheiro(Number(d.valor))}): ${String(d.motivo)}`;
    case "repasse": return `repassou ${dinheiro(Number(d.valor))} para ${String(d.para)}`;
    case "conta_aprovada": return `aprovou a conta “${String(d.descricao)}” (${dinheiro(Number(d.valor))})`;
    case "conta_recusada": return `recusou a conta “${String(d.descricao)}” (${dinheiro(Number(d.valor))}): ${String(d.motivo)}`;
    case "conta_cancelada": return `cancelou a conta “${String(d.descricao)}” (${dinheiro(Number(d.valor))})`;
    case "orcamento": return `salvou o orçamento de ${String(d.ano)}: entradas ${dinheiro(Number(d.entradas))}, saídas ${dinheiro(Number(d.saidas))}`;
    default: return h.acao;
  }
}

// ── Janelas ─────────────────────────────────────────────────────────────────

export function useEnvio(aoFechar: () => void) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  async function enviar(evento: FormEvent, acao: () => Promise<unknown>) {
    evento.preventDefault();
    setEnviando(true);
    setErro("");
    try {
      await acao();
      aoFechar();
    } catch (falha) {
      setErro(falha instanceof Error && !("status" in falha) ? falha.message : textoDoErro(falha));
      setEnviando(false);
    }
  }
  return { enviando, erro, setErro, enviar };
}

/** A menor data aceita: o dia seguinte ao último mês fechado. */
export const primeiroDiaAberto = (fechadoAte: string | null) => (fechadoAte ? `${outroMes(fechadoAte, 1)}-01` : "2000-01-01");

export function CampoValor({ id, valor, aoMudar, livre = false }: { id: string; valor: string; livre?: boolean; aoMudar: (v: string) => void }) {
  return (
    <div className="campo-valor">
      <span aria-hidden="true">R$</span>
      <input id={id} inputMode="decimal" value={valor} onChange={(e) => aoMudar(digitandoValor(e.target.value))} placeholder="0,00" required={!livre} autoComplete="off" />
    </div>
  );
}
export const valorParaCampo = (centavos?: number) => (centavos ? (centavos / 100).toFixed(2).replace(".", ",") : "");

function JanelaLancamento({ extrato: e, inicial, aoFechar, aoSalvar }: {
  extrato: ExtratoDoMes;
  inicial?: Partial<{ tipo: TipoLancamento; categoria: string; valor: number; descricao: string; conta_fixa_id: string }>;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const id = useId();
  const hoje = hojeNoBrasil();
  const [tipo, setTipo] = useState<TipoLancamento>(inicial?.tipo ?? "entrada");
  const [data, setData] = useState(e.mes === hoje.slice(0, 7) ? hoje : `${e.mes}-01`);
  const [valor, setValor] = useState(valorParaCampo(inicial?.valor));
  const [categoria, setCategoria] = useState(inicial?.categoria ?? "");
  const [forma, setForma] = useState<Forma>("dinheiro");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [contribuinte, setContribuinte] = useState("");
  const [pessoas, setPessoas] = useState<{ id: string; nome: string }[]>();
  const podeTerNome = tipo === "entrada" && IDENTIFICAVEIS.includes(categoria);
  useEffect(() => {
    if (!podeTerNome || pessoas) return;
    const controle = new AbortController();
    api.contribuintes(e.caixa.id, controle.signal).then(setPessoas, (f) => !controle.signal.aborted && setErro(textoDoErro(f)));
    return () => controle.abort();
  }, [podeTerNome, pessoas, e.caixa.id]);
  const { enviando, erro, setErro, enviar } = useEnvio(aoFechar);
  const categorias = categoriasPara(tipo, !!e.saldos);

  return (
    <Dialogo rotulo="Novo lançamento" aoFechar={aoFechar}>
      <h2>Novo lançamento</h2>
      <form
        className="formulario"
        onSubmit={(ev) =>
          void enviar(ev, async () => {
            const centavos = paraCentavos(valor);
            if (!(centavos > 0)) throw new Error("Informe o valor.");
            if (tipo === "saida" && !arquivo) throw new Error("Anexe o comprovante da saída: uma foto do recibo ou o PDF.");
            const comprovante = arquivo ? await lerComprovante(arquivo) : null;
            await api.lancar(e.caixa.id, { tipo, data, valor: centavos, categoria, forma, descricao, conta_fixa_id: inicial?.conta_fixa_id ?? null, contribuinte: (podeTerNome && contribuinte) || null, comprovante });
            aoSalvar();
          })
        }
      >
        {!inicial?.conta_fixa_id && (
          <div className="alternar" role="radiogroup" aria-label="Tipo">
            {(["entrada", "saida"] as const).map((t) => (
              <label key={t} className={tipo === t ? "ativo" : undefined}>
                <input type="radio" name={`${id}-tipo`} checked={tipo === t} onChange={() => { setTipo(t); setCategoria(""); setErro(""); }} />
                {t === "entrada" ? "Entrada" : "Saída"}
              </label>
            ))}
          </div>
        )}
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-valor`}>Valor</label>
            <CampoValor id={`${id}-valor`} valor={valor} aoMudar={setValor} />
          </div>
          <div>
            <label htmlFor={`${id}-data`}>Data</label>
            <input id={`${id}-data`} type="date" value={data} min={primeiroDiaAberto(e.fechado_ate)} max={hoje} onChange={(ev) => setData(ev.target.value)} required />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-descricao`}>Descrição</label>
          <input id={`${id}-descricao`} value={descricao} onChange={(ev) => setDescricao(ev.target.value)} maxLength={200} required minLength={3}
            placeholder={e.saldos
              ? tipo === "entrada" ? "Ex.: dízimos do culto de domingo" : "Ex.: material de limpeza"
              : tipo === "entrada" ? "Ex.: oferta do culto de jovens" : "Ex.: lanche do ensaio"} />
        </div>
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-categoria`}>Categoria</label>
            <select id={`${id}-categoria`} value={categoria} onChange={(ev) => setCategoria(ev.target.value)} required>
              <option value="">Escolha</option>
              {categorias.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-forma`}>Forma</label>
            <select id={`${id}-forma`} value={forma} onChange={(ev) => setForma(ev.target.value as Forma)}>
              {Object.entries(FORMAS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
        </div>
        {podeTerNome && (
          <div>
            <label htmlFor={`${id}-contribuinte`}>Quem contribuiu (opcional)</label>
            <select id={`${id}-contribuinte`} value={contribuinte} onChange={(ev) => setContribuinte(ev.target.value)}>
              <option value="">Sem nome</option>
              {pessoas?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
            <p className="discreto">Não escreva o nome na descrição: ela é vista por quem confere o caixa. Escolhido aqui, o nome só aparece para você, a tesouraria geral, o pastor presidente e a própria pessoa.</p>
          </div>
        )}
        <div>
          <label htmlFor={`${id}-comprovante`}>Comprovante {tipo === "saida" ? "(obrigatório)" : "(opcional)"}</label>
          <input id={`${id}-comprovante`} type="file" accept="image/*,application/pdf" onChange={(ev) => setArquivo(ev.target.files?.[0] ?? null)} />
          <p className="discreto">Uma foto do recibo ou da nota, ou o PDF do Pix.</p>
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>{enviando ? "Enviando…" : "Lançar"}</button>
        </div>
      </form>
    </Dialogo>
  );
}

function JanelaRepasse({ extrato: e, aoFechar, aoSalvar }: { extrato: ExtratoDoMes; aoFechar: () => void; aoSalvar: () => void }) {
  const id = useId();
  const hoje = hojeNoBrasil();
  const [destino, setDestino] = useState("");
  const [data, setData] = useState(e.mes === hoje.slice(0, 7) ? hoje : `${e.mes}-01`);
  const [valor, setValor] = useState("");
  const [forma, setForma] = useState<Forma>("pix");
  const [descricao, setDescricao] = useState("");
  const { enviando, erro, enviar } = useEnvio(aoFechar);
  return (
    <Dialogo rotulo="Repassar a outro caixa" aoFechar={aoFechar}>
      <h2>Repassar a outro caixa</h2>
      <p className="discreto">Sai deste caixa e entra no outro, com as duas pontas registradas. O tesoureiro de lá vê a entrada.</p>
      <form
        className="formulario"
        onSubmit={(ev) =>
          void enviar(ev, async () => {
            const centavos = paraCentavos(valor);
            if (!(centavos > 0)) throw new Error("Informe o valor.");
            await api.repassar(e.caixa.id, { destino, data, valor: centavos, forma, descricao });
            aoSalvar();
          })
        }
      >
        <div>
          <label htmlFor={`${id}-destino`}>Para o caixa</label>
          <select id={`${id}-destino`} value={destino} onChange={(ev) => setDestino(ev.target.value)} required>
            <option value="">Escolha</option>
            {e.destinos.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </div>
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-valor`}>Valor</label>
            <CampoValor id={`${id}-valor`} valor={valor} aoMudar={setValor} />
          </div>
          <div>
            <label htmlFor={`${id}-data`}>Data</label>
            <input id={`${id}-data`} type="date" value={data} min={primeiroDiaAberto(e.fechado_ate)} max={hoje} onChange={(ev) => setData(ev.target.value)} required />
          </div>
        </div>
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-descricao`}>Motivo</label>
            <input id={`${id}-descricao`} value={descricao} onChange={(ev) => setDescricao(ev.target.value)} maxLength={200} required minLength={3} placeholder="Ex.: ajuda para o congresso" />
          </div>
          <div>
            <label htmlFor={`${id}-forma`}>Forma</label>
            <select id={`${id}-forma`} value={forma} onChange={(ev) => setForma(ev.target.value as Forma)}>
              {Object.entries(FORMAS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>Repassar</button>
        </div>
      </form>
    </Dialogo>
  );
}

function JanelaContaFixa({ caixa, aoFechar, aoSalvar }: { caixa: string; aoFechar: () => void; aoSalvar: () => void }) {
  const id = useId();
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("10");
  const [categoria, setCategoria] = useState("");
  const { enviando, erro, enviar } = useEnvio(aoFechar);
  return (
    <Dialogo rotulo="Nova conta fixa" aoFechar={aoFechar}>
      <h2>Nova conta fixa</h2>
      <p className="discreto">Uma conta que se repete todo mês. Ela aparece como lembrete até ser paga; o pagamento é um lançamento comum, com comprovante.</p>
      <form
        className="formulario"
        onSubmit={(ev) =>
          void enviar(ev, async () => {
            const centavos = paraCentavos(valor);
            if (!(centavos > 0)) throw new Error("Informe o valor.");
            await api.novaContaFixa(caixa, { descricao, valor: centavos, dia: Number(dia), categoria });
            aoSalvar();
          })
        }
      >
        <div>
          <label htmlFor={`${id}-descricao`}>Descrição</label>
          <input id={`${id}-descricao`} value={descricao} onChange={(ev) => setDescricao(ev.target.value)} maxLength={120} required minLength={3} placeholder="Ex.: aluguel do som" />
        </div>
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-valor`}>Valor previsto</label>
            <CampoValor id={`${id}-valor`} valor={valor} aoMudar={setValor} />
          </div>
          <div>
            <label htmlFor={`${id}-dia`}>Vence no dia</label>
            <input id={`${id}-dia`} type="number" min={1} max={31} value={dia} onChange={(ev) => setDia(ev.target.value)} required />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-categoria`}>Categoria</label>
          <select id={`${id}-categoria`} value={categoria} onChange={(ev) => setCategoria(ev.target.value)} required>
            <option value="">Escolha</option>
            {categoriasPara("saida", false).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

function JanelaTexto({ titulo, explicacao, rotulo, minimo, botao, aoFechar, aoEnviar }: {
  titulo: string;
  explicacao: ReactNode;
  rotulo: string;
  minimo: number;
  botao: string;
  aoFechar: () => void;
  aoEnviar: (texto: string) => Promise<unknown>;
}) {
  const id = useId();
  const [texto, setTexto] = useState("");
  const { enviando, erro, enviar } = useEnvio(aoFechar);
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <p>{explicacao}</p>
      <form className="formulario" onSubmit={(ev) => void enviar(ev, () => aoEnviar(texto.trim()))}>
        <div>
          <label htmlFor={id}>{rotulo}</label>
          <textarea id={id} rows={3} value={texto} onChange={(ev) => setTexto(ev.target.value)} minLength={minimo} maxLength={300} required />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando || texto.trim().length < minimo}>{botao}</button>
        </div>
      </form>
    </Dialogo>
  );
}
