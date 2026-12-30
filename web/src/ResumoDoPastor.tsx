import { Link } from "react-router";
import { acessoDe } from "./acessos";
import { api, type ResumoDaIgreja } from "./api";
import { Secao } from "./Casca";
import { useConta } from "./Conta";
import { dinheiro, nomeDoMes } from "./Financas";
import { useDados } from "./useDados";

const dia = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric" });

/** No Início de quem dirige: como está a igreja, com um toque para abrir cada parte. */
export function ResumoDoPastor() {
  const conta = useConta();
  const { presidente, veConsolidado } = acessoDe(conta);
  const dirige = conta.vinculo?.funcoes.some((f) => f.funcao === "dirigente") ?? false;
  return (presidente || dirige) && veConsolidado ? <Resumo /> : null;
}

/** "3 a mais que no mês anterior": só quando há com o que comparar. */
export function comparar(media: number | null, antes: number | null) {
  if (media === null || antes === null) return "";
  const d = media - antes;
  return d === 0 ? "igual aos 30 dias anteriores" : `${Math.abs(d)} a ${d > 0 ? "mais" : "menos"} que nos 30 dias anteriores`;
}

function Resumo() {
  const { dados: r } = useDados(api.resumo);
  // Sem conexão ou ainda carregando, o Início segue sem ele: as páginas mostram o próprio erro.
  return r ? <Cartoes r={r} /> : null;
}

function Cartoes({ r }: { r: ResumoDaIgreja }) {
  const mudou = comparar(r.media, r.media_antes);
  return (
    <>
      <Secao titulo={`Como está ${r.lugar}`}>
        <div className="resumo-pastor">
          <Link to="/pessoas"><strong>{r.membros}</strong><span>{r.membros === 1 ? "pessoa no cadastro" : "pessoas no cadastro"}</span><small>{r.novos ? `${r.novos} ${r.novos === 1 ? "entrou" : "entraram"} em 30 dias` : "ninguém novo em 30 dias"}</small></Link>
          <Link to="/presenca"><strong>{r.media ?? "–"}</strong><span>presentes por reunião</span><small>{r.media === null ? "nenhuma presença marcada em 30 dias" : mudou || `média de ${r.reunioes} ${r.reunioes === 1 ? "reunião" : "reuniões"} em 30 dias`}</small></Link>
          <Link to="/visitantes"><strong>{r.visitantes}</strong><span>{r.visitantes === 1 ? "visitante em 30 dias" : "visitantes em 30 dias"}</span><small>{r.sem_contato ? `${r.sem_contato} sem contato ainda` : "todos já tiveram contato"}</small></Link>
          <Link to="/financas/consolidado"><strong>{dinheiro(r.caixa.saldo)}</strong><span>em todos os caixas</span><small>{nomeDoMes(r.caixa.mes)}: entrou {dinheiro(r.caixa.entradas)}, saiu {dinheiro(r.caixa.saidas)}</small></Link>
        </div>
      </Secao>
      {r.aniversarios.length > 0 && (
        <Secao titulo="Aniversários da semana" acao={<Link to="/pessoas/relatorios">Ver a lista do mês</Link>}>
          <ul className="linhas em-cartao">{r.aniversarios.map((a) => <li key={a.id}><Link to={`/pessoas/${a.id}`}>{a.nome}</Link><span className="discreto">{dia.format(new Date(`${a.data}T12:00`))}</span></li>)}</ul>
        </Secao>
      )}
    </>
  );
}
