import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router";
import { acessoDe } from "./acessos";
import { Calendario, paraData } from "./Agenda";
import { cultosEntre, juntarAgenda, TIPOS_DA_AGENDA, type ItemDoDia, type TipoDaAgenda } from "./calendario";
import { api } from "./api";
import { Secao, Topo } from "./Casca";
import { Icone } from "./componentes";
import { useConta } from "./Conta";
import { useDados } from "./useDados";

const diaLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const mesLongo = new Intl.DateTimeFormat("pt-BR", { month: "long" });
const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
const TIPOS = Object.keys(TIPOS_DA_AGENDA) as TipoDaAgenda[];

/** Tudo o que tem data, num calendário só: cultos, eventos, as escalas da pessoa e as pregações dela. */
export function TelaAgendaGeral({ inicial }: { inicial?: string }) {
  const acesso = acessoDe(useConta());
  const [mes, setMes] = useState(() => {
    const d = inicial ? new Date(`${inicial}T12:00`) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [dia, setDia] = useState(inicial);
  const [fora, setFora] = useState<ReadonlySet<TipoDaAgenda>>(new Set());
  const fim = useMemo(() => new Date(mes.getFullYear(), mes.getMonth() + 1, 1), [mes]);
  const { dados, erro } = useDados(useCallback((s: AbortSignal) => api.agendaGeral(mes.toISOString(), fim.toISOString(), s).then((r) => ({ ...r, mes })), [mes, fim]));
  // Ao trocar de mês, o calendário não mostra as marcas do mês anterior enquanto espera.
  const doMes = dados?.mes === mes ? dados : undefined;
  const itens = useMemo(() => (doMes ? juntarAgenda(doMes.itens, cultosEntre(doMes.cultos, mes, fim)) : []), [doMes, mes, fim]);
  const vistos = itens.filter((i) => !fora.has(i.tipo));
  const marcados = new Map<string, number>();
  for (const i of vistos) marcados.set(paraData(i.inicio), (marcados.get(paraData(i.inicio)) ?? 0) + 1);

  const hoje = paraData(new Date());
  const esteMes = hoje.startsWith(paraData(mes).slice(0, 7));
  const [comPassados, setComPassados] = useState(false);
  // No mês corrente, a lista começa em hoje; o que passou fica a um toque.
  const passados = esteMes && !dia ? vistos.filter((i) => paraData(i.inicio) < hoje).length : 0;
  const lista = vistos.filter((i) => (dia ? paraData(i.inicio) === dia : comPassados || !esteMes || paraData(i.inicio) >= hoje));
  const dias = [...new Set(lista.map((i) => paraData(i.inicio)))];
  const presentes = TIPOS.filter((t) => itens.some((i) => i.tipo === t));
  const alternar = (t: TipoDaAgenda) => setFora((antes) => {
    const novo = new Set(antes);
    if (!novo.delete(t)) novo.add(t);
    return novo;
  });

  return (
    <main className="pagina pagina-larga agenda-geral">
      <Topo
        titulo="Agenda da igreja"
        sobre="Os cultos, os eventos e as suas escalas num lugar só."
        acoes={<>
          {acesso.prepara && <Link className="botao" to="/agenda?nova">Marcar pregação</Link>}
          {dados?.publica && <Link className="botao principal" to="/mural?publicar=evento"><Icone nome="mais" /> Novo evento</Link>}
        </>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="agenda-colunas">
        <div className="agenda-lista">
          <Calendario
            mes={mes}
            marcados={marcados}
            escolhido={dia}
            rotulo="Ver"
            aoMudarMes={(m) => { setMes(m); setDia(undefined); setComPassados(false); }}
            aoEscolher={(d) => setDia((antes) => (antes === paraData(d) ? undefined : paraData(d)))}
          />
          {presentes.length > 1 && (
            <div className="agenda-filtros" role="group" aria-label="O que mostrar">
              {presentes.map((t) => (
                <button key={t} type="button" aria-pressed={!fora.has(t)} onClick={() => alternar(t)}><span className={`ponto ponto-${t}`} aria-hidden="true" /> {TIPOS_DA_AGENDA[t]}</button>
              ))}
            </div>
          )}
        </div>
        <div className="agenda-lista">
          {dia && <p className="agenda-escolha"><button type="button" className="botao" onClick={() => setDia(undefined)}>Ver o mês inteiro</button></p>}
          {passados > 0 && <p className="agenda-escolha"><button type="button" className="botao" aria-expanded={comPassados} onClick={() => setComPassados(!comPassados)}>{comPassados ? "Esconder o que já passou" : `Mostrar o que já passou (${passados})`}</button></p>}
          {!doMes && !erro && <p className="discreto">Carregando…</p>}
          {doMes && !dias.length && (
            <p className="discreto">
              {dia ? `Nada marcado em ${diaLongo.format(new Date(`${dia}T12:00`))}.` : esteMes ? `Nada mais marcado em ${mesLongo.format(mes)}.` : `Nada marcado em ${mesLongo.format(mes)}.`}
              {!doMes.cultos.length && acesso.cuidaDoSite && <> Os cultos da semana entram aqui sozinhos quando você preencher <Link to="/administracao/site/dados">Horários e contatos</Link>.</>}
            </p>
          )}
          {dias.map((d) => (
            <Secao key={d} titulo={`${d === hoje ? "Hoje, " : ""}${diaLongo.format(new Date(`${d}T12:00`))}`}>
              <ul className="agenda-dia">{lista.filter((i) => paraData(i.inicio) === d).map((i) => <Item key={i.chave} i={i} />)}</ul>
            </Secao>
          ))}
          {doMes && !dia && <p className="agenda-escolha"><button type="button" className="botao" onClick={() => { setMes(fim); setComPassados(false); }}>Ver {mesLongo.format(fim)}</button></p>}
        </div>
      </div>
    </main>
  );
}

function Item({ i }: { i: ItemDoDia }) {
  const corpo = (
    <>
      <time dateTime={i.inicio.toISOString()}>{hora.format(i.inicio)}</time>
      <span className={`ponto ponto-${i.tipo}`} aria-hidden="true" />
      <span><strong>{i.titulo}</strong><span className="discreto">{[TIPOS_DA_AGENDA[i.tipo], i.detalhe, i.local, i.onde].filter(Boolean).join(" · ")}</span></span>
    </>
  );
  return <li>{i.para ? <Link to={i.para}>{corpo}<Icone nome="avancar" /></Link> : <div>{corpo}</div>}</li>;
}
