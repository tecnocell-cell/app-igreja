import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, FORMAS, nomeDaCategoria, textoDoErro, type MinhasContribuicoes } from "./api";
import { Documento } from "./Consolidado";
import { useConta } from "./Conta";
import { diaCurto, dinheiro, hojeNoBrasil } from "./Financas";

export function TelaContribuicoes() {
  const conta = useConta();
  const [busca, setBusca] = useSearchParams();
  const hoje = hojeNoBrasil();
  const ano = busca.get("ano") ?? hoje.slice(0, 4);
  const [dados, setDados] = useState<MinhasContribuicoes>();
  const [erro, setErro] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    setErro("");
    setDados(undefined);
    api.minhasContribuicoes(ano, controle.signal).then(setDados, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, [ano]);
  const anos = [...new Set([hoje.slice(0, 4), ano, ...(dados?.anos ?? [])])].sort().reverse();

  return (
    <Documento
      titulo="Minhas contribuições"
      sobre="Os dízimos e as ofertas lançados no seu nome. Só você, o tesoureiro do caixa, a tesouraria geral e o pastor presidente veem."
      erro={erro}
      arquivo={dados && `Minhas contribuições - ${dados.ano}`}
      escolhas={
        <section className="relatorio-escolhas">
          <label>
            Ano
            <select value={ano} onChange={(e) => setBusca({ ano: e.target.value }, { replace: true })}>{anos.map((a) => <option key={a}>{a}</option>)}</select>
          </label>
        </section>
      }
    >
      {dados && (
        <>
          <header>
            <p className="contas-igreja">{conta.vinculo?.igreja.nome}</p>
            <h1>Contribuições de {dados.ano}</h1>
            <p>{conta.nome || conta.email}</p>
          </header>
          <section>
            {dados.contribuicoes.length ? (
              <div className="folha-rolagem">
                <table>
                  <thead><tr><th>Dia</th><th>Contribuição</th><th>Caixa</th><th>Forma</th><th className="valor">Valor</th><th className="so-tela"><span className="so-leitor">Recibo</span></th></tr></thead>
                  <tbody>
                    {dados.contribuicoes.map((l) => (
                      <tr key={l.id}>
                        <td>{diaCurto(l.data)}</td><td>{nomeDaCategoria("entrada", l.categoria)}{l.estorno && " (correção de outro ano)"}</td>
                        <td>{l.caixa}</td><td>{FORMAS[l.forma]}</td><td className="valor">{dinheiro(l.valor)}</td>
                        <td className="so-tela">{!l.estorno && <Link to={`/contribuicoes/recibo/${l.id}`}>Recibo<span className="so-leitor"> de {diaCurto(l.data)}</span></Link>}</td>
                      </tr>
                    ))}
                    <tr className="soma"><td colSpan={4}>Total do ano</td><td className="valor">{dinheiro(dados.total)}</td><td className="so-tela" /></tr>
                  </tbody>
                </table>
              </div>
            ) : <p>Nenhuma contribuição lançada no seu nome em {dados.ano}.</p>}
            <p className="discreto">O que foi entregue sem nome não aparece aqui. Se algo estiver errado, fale com o tesoureiro.</p>
          </section>
          <footer><p className="discreto">Emitido em {diaCurto(hoje)}/{hoje.slice(0, 4)}.</p></footer>
        </>
      )}
    </Documento>
  );
}
