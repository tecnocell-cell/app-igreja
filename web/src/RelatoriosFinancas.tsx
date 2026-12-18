import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { api, FORMAS, nomeDaCategoria, textoDoErro, type Relatorio } from "./api";
import { Documento } from "./Consolidado";
import { diaCurto, dinheiro, hojeNoBrasil, nomeDoMes, outroMes } from "./Financas";
import { baixarCsv } from "./Igreja";
import { compararCategorias, mesesComSaldo, numeroDePlanilha as num, periodos, porcento, porPessoa, semDescricao } from "./relatorios";

/** Todos os relatórios numa tela só: a escolha fica no alto, e embaixo, o papel como vai sair. */

const TIPOS = {
  mes: "Resumo do mês",
  ano: "Resumo do ano",
  extrato: "Extrato por período",
  categorias: "Entradas e saídas por categoria",
  entradas: "Entradas do período",
  pessoas: "Contribuições por pessoa",
} as const;
type Tipo = keyof typeof TIPOS;
const LUGARES = { dinheiro: "Em dinheiro", banco: "No banco" } as const;
const data = (d: string) => `${diaCurto(d)}/${d.slice(0, 4)}`;
interface Planilha { cabecalho: string[]; linhas: string[][] }

/** Enquanto se digita, a data passa por valores incompletos ("0002-05-01"): o relatório só muda quando ela faz sentido. */
function CampoData({ rotulo, valor, max, aoMudar }: { rotulo: string; valor: string; max: string; aoMudar: (v: string) => void }) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  return (
    <label>
      {rotulo}
      <input
        type="date" value={texto} min="2000-01-01" max={max} onBlur={() => setTexto(valor)}
        onChange={(e) => {
          const v = e.target.value;
          setTexto(v);
          if (v >= "2000-01-01" && v <= max) aoMudar(v);
        }}
      />
    </label>
  );
}

/** `pessoas`: o relatório de contribuições por pessoa tem página própria, só para quem pode saber os nomes. */
export function TelaRelatorios({ pessoas = false }: { pessoas?: boolean }) {
  const [busca, setBusca] = useSearchParams();
  const hoje = hojeNoBrasil();
  const pedido = busca.get("tipo") ?? "mes";
  const tipo: Tipo = pessoas ? "pessoas" : pedido in TIPOS && pedido !== "pessoas" ? (pedido as Tipo) : "mes";
  const onde = busca.get("onde") ?? "";
  const mes = busca.get("mes") ?? hoje.slice(0, 7);
  const ano = busca.get("ano") ?? hoje.slice(0, 4);
  const lugar = (tipo === "extrato" && busca.get("lugar")) || "";
  const comNomes = busca.get("nomes") === "1";
  const compara = tipo === "mes" || tipo === "ano";
  const p = compara ? periodos(tipo === "mes" ? mes : ano, hoje) : null;
  const de = p?.atual.de ?? busca.get("de") ?? `${hoje.slice(0, 7)}-01`;
  const ate = p?.atual.ate ?? busca.get("ate") ?? hoje;
  const anterior = p?.anterior;

  const [r, setR] = useState<Relatorio>();
  const [antes, setAntes] = useState<Relatorio>();
  const [opcoes, setOpcoes] = useState<Relatorio["opcoes"]>([]);
  const [erro, setErro] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    setErro("");
    setR(undefined);
    const ler = (periodo: { de: string; ate: string }) => api.relatorio({ ...periodo, onde, lugar, lista: !compara && tipo !== "categorias" }, controle.signal);
    Promise.all([ler({ de, ate }), anterior && ler(anterior)]).then(
      ([x, y]) => {
        if (controle.signal.aborted) return;
        setR(x);
        setAntes(y);
        setOpcoes(x.opcoes);
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [tipo, compara, onde, de, ate, anterior?.de, anterior?.ate, lugar]);

  const mudar = (m: Record<string, string>) =>
    setBusca((b) => {
      const nova = new URLSearchParams(b);
      for (const [k, v] of Object.entries(m)) v ? nova.set(k, v) : nova.delete(k);
      return nova;
    }, { replace: true });

  const alvo = opcoes.find((o) => o.id === (onde || r?.onde.id));
  const quando = tipo === "mes" ? nomeDoMes(mes) + (p!.parcial ? `, até ${diaCurto(ate)}` : "")
    : tipo === "ano" ? ano + (p!.parcial ? `, até ${diaCurto(ate)}` : "")
      : `${data(de)} a ${data(ate)}`;
  const variosCaixas = r?.onde.tipo !== "caixa";
  const partes = r && (compara ? antes && Resumo({ r, antes, anual: tipo === "ano", parcial: p!.parcial })
    : tipo === "extrato" ? Extrato({ r, variosCaixas })
      : tipo === "categorias" ? PorCategoria({ r })
        : tipo === "pessoas" ? PorPessoa({ r })
          : Entradas({ r, variosCaixas, comNomes }));
  const nome = r && `${TIPOS[tipo]} - ${r.onde.nome} - ${tipo === "mes" ? mes : tipo === "ano" ? ano : `${de} a ${ate}`}`.replace(/ · /g, " ");
  const anoAtual = Number(hoje.slice(0, 4));

  return (
    <Documento
      titulo={pessoas ? TIPOS.pessoas : "Relatórios"}
      sobre={pessoas ? "Quem contribuiu no período, para a conferência da tesouraria." : "Escolha o relatório, o lugar e o período. Todos imprimem e baixam em planilha."}
      erro={erro}
      arquivo={partes ? nome : undefined}
      escolhas={
        <section className="relatorio-escolhas">
          {!pessoas && <label>
            Relatório
            <select value={tipo} onChange={(e) => mudar({ tipo: e.target.value })}>
              {Object.entries(TIPOS).filter(([v]) => v !== "pessoas").map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </label>}
          {opcoes.length > 0 && (
            <label>
              De onde
              <select value={alvo?.id ?? ""} onChange={(e) => mudar({ onde: e.target.value, lugar: "" })}>
                {opcoes.filter((o) => tipo !== "pessoas" || o.ve_nomes || o.id === alvo?.id).map((o) => <option key={o.id} value={o.id}>{o.tipo === "congregacao" ? `${o.nome}, todos os caixas` : o.nome}</option>)}
              </select>
            </label>
          )}
          {tipo === "mes" && (
            <label>
              Mês
              <select value={mes} onChange={(e) => mudar({ mes: e.target.value })}>
                {[...new Set([mes, ...Array.from({ length: 24 }, (_, i) => outroMes(hoje.slice(0, 7), -i))])].sort().reverse().map((m) => <option key={m} value={m}>{nomeDoMes(m)}</option>)}
              </select>
            </label>
          )}
          {tipo === "ano" && (
            <label>
              Ano
              <select value={ano} onChange={(e) => mudar({ ano: e.target.value })}>
                {[...new Set([ano, ...Array.from({ length: 6 }, (_, i) => String(anoAtual - i))])].sort().reverse().map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
          )}
          {!compara && (
            <>
              <CampoData rotulo="De" valor={de} max={hoje} aoMudar={(v) => mudar({ de: v })} />
              <CampoData rotulo="Até" valor={ate} max={hoje} aoMudar={(v) => mudar({ ate: v })} />
            </>
          )}
          {tipo === "extrato" && alvo?.tesouraria && (
            <label>
              Dinheiro
              <select value={lugar} onChange={(e) => mudar({ lugar: e.target.value })}>
                <option value="">Banco e em mãos</option>
                <option value="banco">Só o banco</option>
                <option value="dinheiro">Só o dinheiro em mãos</option>
              </select>
            </label>
          )}
          {tipo === "entradas" && (
            <label className="marcar">
              <input type="checkbox" checked={comNomes} onChange={(e) => mudar({ nomes: e.target.checked ? "1" : "" })} />
              {alvo?.ve_nomes ? "Mostrar os nomes e as descrições" : "Mostrar as descrições"}
            </label>
          )}
        </section>
      }
      botoes={partes && nome && (
        <button type="button" className="botao" onClick={() => baixarCsv(`${nome}.csv`, partes.planilha.cabecalho, partes.planilha.linhas)}>Baixar planilha</button>
      )}
    >
      {r && partes && (
        <>
          <header>
            <p className="contas-igreja">{r.igreja}</p>
            <h1>{TIPOS[tipo]}</h1>
            <p>{[r.onde.nome, r.lugar && LUGARES[r.lugar], quando].filter(Boolean).join(" · ")}</p>
          </header>
          {partes.papel}
          {r.sem_aprovacao > 0 && <section><p className="discreto">Há meses deste período ainda sem a aprovação do dirigente. Os valores podem mudar.</p></section>}
          <footer><p className="discreto">Emitido em {data(hoje)}.</p></footer>
        </>
      )}
    </Documento>
  );
}

// Cada relatório devolve o papel e a planilha, com os mesmos números.
interface Partes { papel: ReactNode; planilha: Planilha }

function Resumo({ r, antes, anual, parcial }: { r: Relatorio; antes: Relatorio; anual: boolean; parcial: boolean }): Partes {
  const esteNome = anual ? r.ate.slice(0, 4) : nomeDoMes(r.ate.slice(0, 7)).split(" ")[0]!;
  const outroNome = (anual ? antes.ate.slice(0, 4) : nomeDoMes(antes.ate.slice(0, 7)).split(" ")[0]!) + (parcial ? ` até ${diaCurto(antes.ate)}` : "");
  const totais: [string, number, number][] = [
    ["Saldo anterior", r.saldo_anterior, antes.saldo_anterior], ["Entradas", r.entradas, antes.entradas],
    ["Saídas", r.saidas, antes.saidas], ["Saldo final", r.saldo_final, antes.saldo_final],
  ];
  const grupos = (["entrada", "saida"] as const).map((tipo) => ({ tipo, nome: tipo === "entrada" ? "Entradas" : "Saídas", linhas: compararCategorias(tipo, r.categorias, antes.categorias) }));
  const meses = anual ? mesesComSaldo(r) : [];
  const cabeca = (primeira: string) => (
    <thead><tr><th>{primeira}</th><th className="valor">{esteNome}</th><th className="valor">{outroNome}</th><th className="valor">Diferença</th></tr></thead>
  );
  const linha = (nome: string, a: number, b: number) => (
    <><td>{nome}</td><td className="valor">{dinheiro(a)}</td><td className="valor">{dinheiro(b)}</td><td className="valor">{dinheiro(a - b)}</td></>
  );
  return {
    papel: (
      <>
        <section>
          <div className="folha-rolagem">
            <table>
              {cabeca("")}
              <tbody>{totais.map(([n, a, b], i) => <tr key={n} className={i === 3 ? "soma" : undefined}>{linha(n, a, b)}</tr>)}</tbody>
            </table>
          </div>
          {parcial && <p className="discreto">{anual ? "O ano" : "O mês"} ainda não acabou: a comparação vai até o mesmo dia.</p>}
        </section>
        {anual && (
          <section>
            <h2>Mês a mês</h2>
            <div className="folha-rolagem">
              <table>
                <thead><tr><th>Mês</th><th className="valor">Entradas</th><th className="valor">Saídas</th><th className="valor">Saldo</th></tr></thead>
                <tbody>
                  {meses.map((m) => (
                    <tr key={m.mes}>
                      <td>{nomeDoMes(m.mes).split(" ")[0]}</td><td className="valor">{dinheiro(m.entradas)}</td>
                      <td className="valor">{dinheiro(m.saidas)}</td><td className="valor">{dinheiro(m.saldo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {grupos.map((g) => g.linhas.length > 0 && (
          <section key={g.tipo}>
            <h2>{g.nome} por categoria</h2>
            <div className="folha-rolagem">
              <table>{cabeca("Categoria")}<tbody>{g.linhas.map((c) => <tr key={c.categoria}>{linha(nomeDaCategoria(g.tipo, c.categoria), c.atual, c.anterior)}</tr>)}</tbody></table>
            </div>
          </section>
        ))}
      </>
    ),
    planilha: {
      cabecalho: ["Grupo", "Item", esteNome, outroNome, "Diferença"],
      linhas: [
        ...totais.map(([n, a, b]) => ["Resumo", n, num(a), num(b), num(a - b)]),
        ...meses.flatMap((m) => [["Entradas", m.entradas], ["Saídas", m.saidas], ["Saldo", m.saldo]].map(([n, v]) => [`Mês a mês: ${n}`, nomeDoMes(m.mes), num(v as number), "", ""])),
        ...grupos.flatMap((g) => g.linhas.map((c) => [g.nome, nomeDaCategoria(g.tipo, c.categoria), num(c.atual), num(c.anterior), num(c.atual - c.anterior)])),
      ],
    },
  };
}

function Extrato({ r, variosCaixas }: { r: Relatorio; variosCaixas: boolean }): Partes {
  let saldo = r.saldo_anterior;
  const linhas = r.lancamentos.map((l) => {
    saldo += l.natureza === "entrada" ? l.valor : -l.valor;
    return { ...l, saldo, texto: l.descricao + (l.estornado ? " [estornado]" : "") };
  });
  const vazias = variosCaixas ? 5 : 4;
  return {
    papel: (
      <section>
        <div className="folha-rolagem">
          <table>
            <thead>
              <tr>
                <th>Dia</th>{variosCaixas && <th>Caixa</th>}<th>Descrição</th><th>Categoria</th><th>Forma</th>
                <th className="valor">Entrada</th><th className="valor">Saída</th><th className="valor">Saldo</th>
              </tr>
            </thead>
            <tbody>
              <tr><td colSpan={vazias + 2}>Saldo anterior</td><td className="valor">{dinheiro(r.saldo_anterior)}</td></tr>
              {linhas.map((l) => (
                <tr key={l.id}>
                  <td>{diaCurto(l.data)}</td>{variosCaixas && <td>{l.caixa}</td>}<td>{l.texto}</td><td>{nomeDaCategoria(l.natureza, l.categoria)}</td><td>{FORMAS[l.forma]}</td>
                  <td className="valor">{l.natureza === "entrada" && dinheiro(l.valor)}</td>
                  <td className="valor">{l.natureza === "saida" && dinheiro(l.valor)}</td>
                  <td className="valor">{dinheiro(l.saldo)}</td>
                </tr>
              ))}
              <tr className="soma">
                <td colSpan={vazias}>Total do período</td>
                <td className="valor">{dinheiro(r.entradas)}</td><td className="valor">{dinheiro(r.saidas)}</td><td className="valor">{dinheiro(r.saldo_final)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        {!linhas.length && <p className="discreto">Nenhum lançamento neste período.</p>}
        {linhas.some((l) => l.estorno) && <p className="discreto">O estorno aparece com sinal de menos, na mesma coluna do lançamento que ele desfez.</p>}
        {!r.lugar && <p className="discreto">{variosCaixas ? "Repasses entre estes caixas, depósitos e saques não aparecem: o dinheiro só mudou de lugar." : r.onde.tesouraria && "Depósitos e saques não aparecem: o dinheiro só mudou de lugar. Para vê-los, escolha só o banco ou só o dinheiro em mãos."}</p>}
      </section>
    ),
    planilha: {
      cabecalho: ["Data", "Caixa", "Descrição", "Categoria", "Forma", "Entrada", "Saída", "Saldo"],
      linhas: [
        [data(r.de), "", "Saldo anterior", "", "", "", "", num(r.saldo_anterior)],
        ...linhas.map((l) => [data(l.data), l.caixa, l.texto, nomeDaCategoria(l.natureza, l.categoria), FORMAS[l.forma], l.natureza === "entrada" ? num(l.valor) : "", l.natureza === "saida" ? num(l.valor) : "", num(l.saldo)]),
      ],
    },
  };
}

function PorCategoria({ r }: { r: Relatorio }): Partes {
  const grupos = (["entrada", "saida"] as const).map((tipo) => ({
    tipo, nome: tipo === "entrada" ? "Entradas" : "Saídas", total: tipo === "entrada" ? r.entradas : r.saidas, linhas: r.categorias.filter((c) => c.tipo === tipo),
  }));
  return {
    papel: grupos.map((g) => (
      <section key={g.tipo}>
        <h2>{g.nome}</h2>
        {g.linhas.length ? (
          <table>
            <thead><tr><th>Categoria</th><th className="valor">Valor</th><th className="valor">Parte do total</th></tr></thead>
            <tbody>
              {g.linhas.map((c) => <tr key={c.categoria}><td>{nomeDaCategoria(g.tipo, c.categoria)}</td><td className="valor">{dinheiro(c.total)}</td><td className="valor">{porcento(c.total, g.total)}</td></tr>)}
              <tr className="soma"><td>Total</td><td className="valor">{dinheiro(g.total)}</td><td /></tr>
            </tbody>
          </table>
        ) : <p className="discreto">Nada neste período.</p>}
      </section>
    )),
    planilha: {
      cabecalho: ["Grupo", "Categoria", "Valor", "Parte do total"],
      linhas: grupos.flatMap((g) => g.linhas.map((c) => [g.nome, nomeDaCategoria(g.tipo, c.categoria), num(c.total), porcento(c.total, g.total)])),
    },
  };
}

function PorPessoa({ r }: { r: Relatorio }): Partes {
  const pessoas = porPessoa(r.lancamentos);
  const categorias = [...new Set(pessoas.flatMap((p) => [...p.categorias.keys()]))];
  const total = pessoas.reduce((t, p) => t + p.total, 0);
  return {
    papel: (
      <section>
        {!r.onde.ve_nomes ? <p>Os nomes ficam com o tesoureiro do caixa, a tesouraria geral e o pastor presidente.</p> : pessoas.length ? (
          <div className="folha-rolagem">
            <table>
              <thead><tr><th>Pessoa</th><th className="valor">Vezes</th>{categorias.map((c) => <th key={c} className="valor">{nomeDaCategoria("entrada", c)}</th>)}<th className="valor">Total</th></tr></thead>
              <tbody>
                {pessoas.map((p) => (
                  <tr key={p.id}>
                    <td>{p.nome}</td><td className="valor">{p.vezes}</td>
                    {categorias.map((c) => <td key={c} className="valor">{p.categorias.get(c) ? dinheiro(p.categorias.get(c)!) : ""}</td>)}
                    <td className="valor">{dinheiro(p.total)}</td>
                  </tr>
                ))}
                <tr className="soma"><td colSpan={2 + categorias.length}>Total</td><td className="valor">{dinheiro(total)}</td></tr>
              </tbody>
            </table>
          </div>
        ) : <p className="discreto">Nenhuma contribuição neste período.</p>}
        {r.onde.ve_nomes && <p className="discreto">Dízimos, ofertas, campanhas, doações e contribuições. Este relatório tem dados pessoais: guarde com cuidado e não compartilhe em grupos.</p>}
      </section>
    ),
    planilha: {
      cabecalho: ["Pessoa", "Vezes", ...categorias.map((c) => nomeDaCategoria("entrada", c)), "Total"],
      linhas: r.onde.ve_nomes ? pessoas.map((p) => [p.nome, String(p.vezes), ...categorias.map((c) => num(p.categorias.get(c) ?? 0)), num(p.total)]) : [],
    },
  };
}

function Entradas({ r, variosCaixas, comNomes }: { r: Relatorio; variosCaixas: boolean; comNomes: boolean }): Partes {
  const todas = r.lancamentos.filter((l) => l.natureza === "entrada");
  const linhas = comNomes ? todas.map((l) => ({ ...l, texto: l.descricao + (l.estornado ? " [estornado]" : "") })) : semDescricao(todas).map((l) => ({ ...l, texto: "", contribuinte: null }));
  const comQuem = comNomes && r.onde.ve_nomes;
  return {
    papel: (
      <section>
        {linhas.length ? (
          <div className="folha-rolagem">
            <table>
              <thead><tr><th>Dia</th>{variosCaixas && <th>Caixa</th>}{comQuem && <th>Quem contribuiu</th>}{comNomes && <th>Descrição</th>}<th>Categoria</th><th>Forma</th><th className="valor">Valor</th></tr></thead>
              <tbody>
                {linhas.map((l, i) => (
                  <tr key={i}>
                    <td>{diaCurto(l.data)}</td>{variosCaixas && <td>{l.caixa}</td>}{comQuem && <td>{l.contribuinte?.nome}</td>}{comNomes && <td>{l.texto}</td>}
                    <td>{nomeDaCategoria("entrada", l.categoria)}</td><td>{FORMAS[l.forma]}</td><td className="valor">{dinheiro(l.valor)}</td>
                  </tr>
                ))}
                <tr className="soma"><td colSpan={3 + Number(variosCaixas) + Number(comNomes) + Number(comQuem)}>Total</td><td className="valor">{dinheiro(r.entradas)}</td></tr>
              </tbody>
            </table>
          </div>
        ) : <p className="discreto">Nenhuma entrada neste período.</p>}
        {!comNomes && linhas.length > 0 && <p className="discreto">Valores somados por dia, categoria e forma, sem identificar quem contribuiu.</p>}
      </section>
    ),
    planilha: {
      cabecalho: ["Data", "Caixa", ...(comQuem ? ["Quem contribuiu"] : []), ...(comNomes ? ["Descrição"] : []), "Categoria", "Forma", "Valor"],
      linhas: linhas.map((l) => [data(l.data), l.caixa, ...(comQuem ? [l.contribuinte?.nome ?? ""] : []), ...(comNomes ? [l.texto] : []), nomeDaCategoria("entrada", l.categoria), FORMAS[l.forma], num(l.valor)]),
    },
  };
}
