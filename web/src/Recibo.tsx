import { useCallback } from "react";
import { useParams, useSearchParams } from "react-router";
import { api, FORMAS, nomeDaCategoria } from "./api";
import { Documento } from "./Consolidado";
import { porExtenso } from "./extenso";
import { dinheiro } from "./Financas";
import { useDados } from "./useDados";

const longa = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const DE_QUE: Record<string, string> = { dizimos: "dízimo", ofertas: "oferta", campanhas: "contribuição para campanhas e construção", doacoes: "doação", contribuicoes: "contribuição ao departamento" };

/** O recibo de uma contribuição, para imprimir e assinar. Abre para a própria pessoa e para quem cuida do caixa. */
export function TelaRecibo() {
  const { id } = useParams();
  const caixa = useSearchParams()[0].get("caixa");
  const { dados: r, erro } = useDados(useCallback((s: AbortSignal) => api.recibo(id!, s), [id]));
  return (
    <Documento
      titulo="Recibo de contribuição" erro={erro}
      voltar={caixa ? `/financas/${caixa}` : "/contribuicoes"} rotuloVoltar={caixa ? "Voltar ao caixa" : "Minhas contribuições"}
      arquivo={r && `Recibo - ${r.nome} - ${r.data}`}
    >
      {r && (
        <div className="recibo">
          <header><p className="contas-igreja">{r.igreja}</p><h1>Recibo de contribuição</h1><p className="recibo-valor">{dinheiro(r.valor)}</p></header>
          <p>Recebemos de <strong>{r.nome}</strong> a quantia de <strong>{dinheiro(r.valor)}</strong> ({porExtenso(r.valor)}), entregue como {DE_QUE[r.categoria] ?? nomeDaCategoria("entrada", r.categoria).toLowerCase()} em {longa.format(new Date(`${r.data}T12:00`))}.</p>
          <dl className="ficha-curta">
            <div><dt>Congregação</dt><dd>{r.congregacao}</dd></div>
            <div><dt>Caixa</dt><dd>{r.caixa}</dd></div>
            <div><dt>Forma</dt><dd>{FORMAS[r.forma]}</dd></div>
            <div><dt>Lançado por</dt><dd>{r.tesoureiro}</dd></div>
          </dl>
          <div className="contas-assinaturas"><p>Tesouraria</p></div>
          <footer><p className="discreto">Emitido em {longa.format(new Date())}.</p></footer>
        </div>
      )}
    </Documento>
  );
}
