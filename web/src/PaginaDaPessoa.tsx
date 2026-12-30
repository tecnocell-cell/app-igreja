import { useCallback, useState } from "react";
import { Link } from "react-router";
import { descreverFuncao } from "./acessos";
import { api, MOTIVOS_DE_SAIDA, NOMES_DAS_FUNCOES, PARENTESCOS, TIPOS_DE_DOCUMENTO, type HistoriaDaPessoa } from "./api";
import { Secao, Topo } from "./Casca";
import { enderecoDaFoto, Retrato } from "./FotoDoMembro";
import { EditarPessoa, FichaDaPessoa, funcaoComNomes, useIgreja } from "./Igreja";
import { useDados } from "./useDados";

const data = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
const doDia = (d: string) => data.format(new Date(`${d}T12:00`));
const RESPOSTAS = { pendente: "Aguardando", aceita: "Confirmou", recusada: "Não pôde" } as const;

/** Tudo o que a secretaria acompanha de uma pessoa, numa página só. */
export function TelaPessoa({ id }: { id: string }) {
  const d = useIgreja();
  const { dados: h, erro } = useDados(useCallback((s: AbortSignal) => api.historiaDaPessoa(id, s), [id]));
  const [editando, setEditando] = useState(false);
  const p = d.pessoas.find((x) => x.id === id);
  const nome = p?.ficha?.nome_completo || p?.nome || p?.email || "Pessoa";
  const igreja = d.igreja;
  const onde = igreja?.congregacoes.find((c) => c.id === p?.congregacao_id)?.nome;
  const propria = id === d.conta.id;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        voltar={{ para: "/pessoas", nome: "Pessoas" }}
        titulo={nome}
        sobre={p && [p.cargo, onde].filter(Boolean).join(" · ")}
        acoes={p && igreja && p.situacao !== "pendente" && (
          <>
            {p.situacao !== "desativado" && <Link className="botao" to={`/documentos?pessoa=${id}`}>Fazer um documento</Link>}
            {p.situacao === "ativo" && !propria && p.congregacao_id && d.pode.dirige(p.congregacao_id) && <Link className="botao" to={`/visitas-pastorais?pessoa=${id}&em=${p.congregacao_id}`}>Marcar visita</Link>}
            <button type="button" className="botao principal" onClick={() => setEditando(true)}>Editar o cadastro</button>
          </>
        )}
      />
      {(d.erro || erro) && <p className="aviso" role="alert">{d.erro || erro}</p>}
      {!igreja || !h ? !d.erro && !erro && <p className="discreto">Carregando…</p> : !p ? <p className="discreto">Este cadastro não existe mais.</p> : (
        <div className="pessoa-colunas">
          <div className="pessoa-dados">
            <Retrato src={enderecoDaFoto(p)} nome={nome} grande />
            <p>
              {p.situacao === "desativado" ? <span className="etiqueta alerta">Saiu{p.saida_motivo ? `: ${MOTIVOS_DE_SAIDA[p.saida_motivo].toLowerCase()}` : ""}</span>
                : p.situacao === "bloqueado" ? <span className="etiqueta alerta">Acesso suspenso</span>
                  : p.situacao === "pendente" ? <span className="etiqueta alerta">Pedido esperando aprovação</span>
                    : p.email ? <span className="etiqueta no-ar">Usa o app</span> : <span className="etiqueta">Sem conta no app</span>}
              {p.funcoes.filter((f) => NOMES_DAS_FUNCOES[f.funcao] !== p.cargo).map((f) => <span key={f.id} className="etiqueta">{descreverFuncao(funcaoComNomes(igreja, f), false)}</span>)}
              {p.departamentos.map((x) => <span key={x} className="etiqueta">{igreja.departamentos.find((y) => y.id === x)?.nome}</span>)}
            </p>
            {p.email && <p className="discreto">{p.email}</p>}
            <FichaDaPessoa pessoa={p} podeCorrigir={false} recarregar={d.recarregar} />
          </div>
          <Historia h={h} id={id} propria={propria} ativa={p.situacao !== "desativado"} />
        </div>
      )}
      {editando && p && igreja && <EditarPessoa pessoa={p} igreja={igreja} eu={d.conta} pode={d.pode} aoFechar={() => setEditando(false)} recarregar={d.recarregar} />}
    </main>
  );
}

function Historia({ h, id, propria, ativa }: { h: HistoriaDaPessoa; id: string; propria: boolean; ativa: boolean }) {
  const { reunioes, veio } = h.presenca;
  return (
    <div className="pessoa-historia">
      <Secao titulo="Família" acao={ativa && <Link to={`/familias?pessoa=${id}`}>{h.familia.length ? "Abrir a família" : "Montar a família"}</Link>}>
        {h.familia.length ? (
          <>
            <p><strong>{h.familia[0]!.nome}</strong></p>
            <ul className="linhas">{h.familia.map((f, i) => <li key={i}><span>{f.usuario_id && f.usuario_id !== id ? <Link to={`/pessoas/${f.usuario_id}`}>{f.pessoa}</Link> : f.pessoa}</span><span className="discreto">{PARENTESCOS[f.parentesco]}</span></li>)}</ul>
          </>
        ) : <p className="discreto">Ainda não está em nenhuma família.</p>}
      </Secao>
      <Secao titulo="Presença nos cultos e reuniões">
        {reunioes ? <p><strong>Veio a {veio} de {reunioes}</strong> <span className="discreto">nos últimos 90 dias.</span></p> : <p className="discreto">Nenhuma presença marcada na congregação nos últimos 90 dias.</p>}
        {h.ultimas.length > 0 && <ul className="linhas">{h.ultimas.map((r) => <li key={r.id}><Link to={`/presenca/${r.id}`}>{[r.titulo, r.departamento].filter(Boolean).join(" · ")}</Link><span className="discreto">{doDia(r.data)}</span></li>)}</ul>}
      </Secao>
      <Secao titulo="Escola Bíblica">
        {h.turmas.length ? <ul className="linhas">{h.turmas.map((t) => <li key={t.id}><span><Link to={`/ebd/turmas/${t.id}`}>{t.nome}</Link>{!t.atual && <span className="discreto"> (não está mais)</span>}</span><span className="discreto">{t.aulas ? `${t.presencas} de ${t.aulas} ${t.aulas === 1 ? "aula" : "aulas"}` : "Sem aulas ainda"}</span></li>)}</ul>
          : <p className="discreto">Não está em nenhuma turma.</p>}
      </Secao>
      <Secao titulo="Escalas" acao={<Link to="/escalas">Ver as escalas</Link>}>
        {h.escalas.length ? <ul className="linhas">{h.escalas.map((e) => <li key={e.id + e.tarefa}><span><strong>{e.tarefa}</strong> <span className="discreto">{[e.titulo, e.departamento].filter(Boolean).join(" · ")}</span></span><span className="discreto">{data.format(new Date(e.inicio))} · {RESPOSTAS[e.resposta]}</span></li>)}</ul>
          : <p className="discreto">Ainda não foi escalado(a).</p>}
      </Secao>
      <Secao titulo="Documentos">
        {h.documentos.length ? <ul className="linhas">{h.documentos.map((x) => <li key={x.id}><span><Link to={`/documentos/imprimir?ids=${x.id}`}>{TIPOS_DE_DOCUMENTO[x.tipo]}</Link>{x.cancelado && <span className="discreto"> (cancelado)</span>}</span><span className="discreto">{x.numero}/{x.ano} · {doDia(x.data)}</span></li>)}</ul>
          : <p className="discreto">Nenhum documento emitido.</p>}
      </Secao>
      <p className="discreto miudo">Contribuições e pedidos de oração não aparecem aqui.{propria ? " As suas estão em Minhas contribuições." : " Só quem cuida de cada um vê."}</p>
    </div>
  );
}
