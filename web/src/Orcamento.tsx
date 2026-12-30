import { useCallback, useState } from "react";
import { useSearchParams } from "react-router";
import { api, categoriasPara, nomeDaCategoria, type CaixaNaLista, type ItemDoOrcamento, type Orcamento, type TipoLancamento } from "./api";
import { Documento } from "./Consolidado";
import { Dialogo } from "./componentes";
import { useEnvio } from "./Conta";
import { CampoValor, diaCurto, dinheiro, hojeNoBrasil, nomeDoMes, paraCentavos, valorParaCampo } from "./Financas";
import { baixarCsv } from "./Igreja";
import { linhasDoOrcamento, mesesDoOrcamento, mesesQueContam, situacaoDaLinha, somar } from "./contasDoOrcamento";
import { numeroDePlanilha as num } from "./relatorios";
import { useDados } from "./useDados";

const TITULOS = { entrada: "Entradas", saida: "Saídas" } as const;
const nomeDoCaixa = (c: CaixaNaLista) => `${c.departamento} · ${c.congregacao}`;

/** O planejado para o ano, ao lado do que aconteceu, por categoria e mês a mês. */
export function TelaOrcamento() {
  const [busca, setBusca] = useSearchParams();
  const hoje = hojeNoBrasil();
  const ano = busca.get("ano") ?? hoje.slice(0, 4);
  const lista = useDados(api.financas);
  const caixas = lista.dados?.filter((c) => c.papel !== "membro");
  const caixa = busca.get("caixa") ?? caixas?.[0]?.id ?? "";
  const { dados, setDados, erro, recarregar } = useDados(useCallback(async (s: AbortSignal) => (caixa ? api.orcamento(caixa, ano, s) : undefined), [caixa, ano]));
  // Ao trocar o caixa ou o ano, os números antigos saem da tela.
  const o = dados?.caixa.id === caixa && String(dados.ano) === ano ? dados : undefined;
  const [editando, setEditando] = useState(false);
  const ir = (c: string, a: string) => { setDados(undefined); setBusca({ caixa: c, ano: a }, { replace: true }); };
  const anos = [...new Set([ano, ...[1, 0, -1, -2, -3].map((n) => String(Number(hoje.slice(0, 4)) + n))])].sort().reverse();
  const meses = mesesQueContam(Number(ano), hoje);
  const partes = o ? (["entrada", "saida"] as const).map((tipo) => { const linhas = linhasDoOrcamento(o, tipo, hoje); return { tipo, linhas, soma: somar(linhas) }; }) : [];
  const vazio = partes.every((p) => !p.linhas.length);
  const mensal = o ? mesesDoOrcamento(o) : [];

  return (
    <>
      <Documento
        titulo="Orçamento do ano"
        sobre="Quanto a igreja planejou receber e gastar, ao lado do que aconteceu."
        erro={lista.erro || erro}
        arquivo={o && `Orçamento de ${ano} - ${o.caixa.departamento} - ${o.caixa.congregacao}`}
        escolhas={
          <section className="relatorio-escolhas">
            <label>Caixa<select value={caixa} onChange={(e) => ir(e.target.value, ano)}>{caixas?.map((c) => <option key={c.id} value={c.id}>{nomeDoCaixa(c)}</option>)}</select></label>
            <label>Ano<select value={ano} onChange={(e) => ir(caixa, e.target.value)}>{anos.map((a) => <option key={a}>{a}</option>)}</select></label>
          </section>
        }
        botoes={o && (
          <>
            {o.pode_editar && <button type="button" className="botao" onClick={() => setEditando(true)}>{o.planejado.length ? "Mudar o orçamento" : "Montar o orçamento"}</button>}
            <button type="button" className="botao" onClick={() => baixarCsv(
              `orcamento-${ano}.csv`, ["Tipo", "Categoria", "Planejado no ano", "Previsto até agora", "Aconteceu"],
              partes.flatMap((p) => p.linhas.map((l) => [TITULOS[p.tipo], nomeDaCategoria(p.tipo, l.categoria), num(l.planejado), num(l.ate_agora), num(l.realizado)])),
            )}>Baixar planilha</button>
          </>
        )}
      >
        {o && (
          <>
            <header>
              <p className="contas-igreja">{o.caixa.congregacao}</p>
              <h1>Orçamento de {ano}</h1>
              <p>{o.caixa.departamento}{meses > 0 && meses < 12 && `, previsto até o fim de ${nomeDoMes(`${ano}-${String(meses).padStart(2, "0")}`)}`}</p>
            </header>
            {!o.planejado.length && <p>Ainda não há orçamento para {ano}. {o.pode_editar ? "Use “Montar o orçamento” para dizer quanto se espera receber e gastar em cada categoria." : "Quem monta é o tesoureiro ou o dirigente."}</p>}
            {partes.filter((p) => p.linhas.length).map(({ tipo, linhas, soma }) => (
              <section key={tipo}>
                <h2>{TITULOS[tipo]}</h2>
                <div className="folha-rolagem">
                  <table className="orcamento">
                    <thead><tr><th>Categoria</th><th className="valor">Planejado no ano</th><th className="valor">Previsto até agora</th><th className="valor">Aconteceu</th><th>Situação</th></tr></thead>
                    <tbody>
                      {[...linhas, soma].map((l) => {
                        const total = l === soma;
                        const s = situacaoDaLinha(l, tipo, meses);
                        const parte = l.planejado ? Math.round((100 * l.realizado) / l.planejado) : 0;
                        return (
                          <tr key={total ? "soma" : l.categoria} className={total ? "soma" : undefined}>
                            <td>{total ? "Total" : nomeDaCategoria(tipo, l.categoria)}</td>
                            <td className="valor" data-rotulo="No ano">{l.planejado ? dinheiro(l.planejado) : "–"}</td><td className="valor" data-rotulo="Até agora">{l.planejado ? dinheiro(l.ate_agora) : "–"}</td><td className="valor" data-rotulo="Aconteceu">{dinheiro(l.realizado)}</td>
                            <td className="orcamento-situacao">
                              <span className={s.atencao ? "orcamento-atencao" : undefined}>{s.texto}</span>
                              {l.planejado > 0 && <span className="orcamento-parte"><span className="orcamento-barra" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, parte))}%` }} /></span>{parte}% do ano</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
            {!vazio && (
              <section>
                <h2>Mês a mês</h2>
                <div className="folha-rolagem">
                  <table className="orcamento">
                    <thead><tr><th>Mês</th><th className="valor">Entradas</th><th className="valor">Saídas</th><th className="valor">Diferença</th></tr></thead>
                    <tbody>
                      {mensal.filter((m, i) => i < meses || m.entradas || m.saidas).map((m) => <tr key={m.mes}><td>{nomeDoMes(m.mes).split(" ")[0]}</td><td className="valor" data-rotulo="Entradas">{dinheiro(m.entradas)}</td><td className="valor" data-rotulo="Saídas">{dinheiro(m.saidas)}</td><td className="valor" data-rotulo="Diferença">{dinheiro(m.entradas - m.saidas)}</td></tr>)}
                      {partes.some((p) => p.soma.planejado > 0) && <tr className="soma"><td>Previsto por mês</td>{partes.map((p) => <td key={p.tipo} className="valor" data-rotulo={TITULOS[p.tipo]}>{dinheiro(Math.round(p.soma.planejado / 12))}</td>)}<td className="valor" data-rotulo="Diferença">{dinheiro(Math.round((partes[0]!.soma.planejado - partes[1]!.soma.planejado) / 12))}</td></tr>}
                    </tbody>
                  </table>
                </div>
                <p className="discreto">O saldo inicial e os depósitos no banco não entram: não são receita nem despesa. Os repasses entre caixas entram no que aconteceu.</p>
              </section>
            )}
            <footer><p className="discreto">Emitido em {diaCurto(hoje)}/{hoje.slice(0, 4)}.</p></footer>
          </>
        )}
      </Documento>
      {editando && o && <JanelaDoOrcamento o={o} aoFechar={() => setEditando(false)} aoSalvar={() => { setEditando(false); recarregar(); }} />}
    </>
  );
}

const chaveDe = (tipo: TipoLancamento, categoria: string) => `${tipo} ${categoria}`;
interface Par { mes: string; ano: string }
/** Do valor do ano saem os dois campos; quem digita um vê o outro mudar. */
const parDe = (centavos: number): Par => ({ mes: valorParaCampo(Math.round(centavos / 12)), ano: valorParaCampo(centavos) });

function JanelaDoOrcamento({ o, aoFechar, aoSalvar }: { o: Orcamento; aoFechar: () => void; aoSalvar: () => void }) {
  const grupos = (["entrada", "saida"] as const).map((tipo) => ({ tipo, categorias: categoriasPara(tipo, o.caixa.tesouraria).filter(([c]) => c !== "saldo_inicial") }));
  const [campos, setCampos] = useState<Record<string, Par>>(() => Object.fromEntries(o.planejado.map((p) => [chaveDe(p.tipo, p.categoria), parDe(p.valor)])));
  const { enviando, erro, enviar } = useEnvio();
  const valor = (k: string) => { const v = paraCentavos(campos[k]?.ano ?? ""); return v > 0 ? v : 0; };
  const total = (tipo: TipoLancamento) => grupos.find((g) => g.tipo === tipo)!.categorias.reduce((t, [c]) => t + valor(chaveDe(tipo, c)), 0);
  const sobra = total("entrada") - total("saida");
  // Só copia as categorias que se escolhem à mão: o repasse não se planeja.
  function copiarAnterior() {
    const soma: Record<string, number> = {};
    for (const r of o.ano_anterior) soma[chaveDe(r.tipo, r.categoria)] = (soma[chaveDe(r.tipo, r.categoria)] ?? 0) + r.total;
    const aceitas = new Set(grupos.flatMap((g) => g.categorias.map(([c]) => chaveDe(g.tipo, c))));
    setCampos(Object.fromEntries(Object.entries(soma).filter(([k, v]) => v > 0 && aceitas.has(k)).map(([k, v]) => [k, parDe(v)])));
  }
  const itens = (): ItemDoOrcamento[] => grupos.flatMap((g) => g.categorias.map(([categoria]) => ({ tipo: g.tipo, categoria, valor: valor(chaveDe(g.tipo, categoria)) }))).filter((i) => i.valor > 0);
  return (
    <Dialogo rotulo={`Orçamento de ${o.ano}`} classe="janela-larga" aoFechar={aoFechar}>
      <h2>Orçamento de {o.ano}</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.salvarOrcamento(o.caixa.id, String(o.ano), itens()); aoSalvar(); })}>
        <p className="discreto">Escreva por mês ou no ano: o outro campo se ajusta. Deixe em branco o que não se aplica.</p>
        {o.ano_anterior.length > 0 && <button type="button" className="botao" onClick={copiarAnterior}>Começar pelo que aconteceu em {o.ano - 1}</button>}
        {grupos.map(({ tipo, categorias }) => (
          <fieldset key={tipo} className="orcamento-campos">
            <legend>{TITULOS[tipo]}</legend>
            {categorias.map(([c, nome]) => {
              const k = chaveDe(tipo, c);
              const digitar = (campo: keyof Par, v: string) => {
                const centavos = paraCentavos(v);
                setCampos((x) => ({ ...x, [k]: campo === "mes" ? { mes: v, ano: centavos > 0 ? valorParaCampo(centavos * 12) : "" } : { ano: v, mes: centavos > 0 ? valorParaCampo(Math.round(centavos / 12)) : "" } }));
              };
              return (
                <div key={k} className="orcamento-campo">
                  <strong>{nome}</strong>
                  <div><label htmlFor={`${k}m`}>por mês<span className="so-leitor">, {nome}</span></label><CampoValor id={`${k}m`} livre valor={campos[k]?.mes ?? ""} aoMudar={(v) => digitar("mes", v)} /></div>
                  <div><label htmlFor={`${k}a`}>no ano<span className="so-leitor">, {nome}</span></label><CampoValor id={`${k}a`} livre valor={campos[k]?.ano ?? ""} aoMudar={(v) => digitar("ano", v)} /></div>
                </div>
              );
            })}
          </fieldset>
        ))}
        <p className={sobra < 0 ? "aviso" : "nota"} role="status">Entradas {dinheiro(total("entrada"))}, saídas {dinheiro(total("saida"))}: {sobra < 0 ? `faltam ${dinheiro(-sobra)}` : `sobram ${dinheiro(sobra)}`} no ano.</p>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}
