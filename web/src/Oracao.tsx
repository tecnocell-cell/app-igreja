import { useState } from "react";
import { useSearchParams } from "react-router";
import { api, type PedidoDeOracao } from "./api";
import { Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { formatarCelular } from "./Ficha";
import { Confirmar } from "./Igreja";
import { usePendencias } from "./Pendencias";
import { useAosPoucos } from "./useAosPoucos";
import { useDados } from "./useDados";
import { FormularioPublico } from "./Visitantes";

const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
const ABAS = { igreja: "Da congregação", meus: "Meus pedidos", equipe: "Reservados", respondidos: "Deus respondeu" } as const;
type Aba = keyof typeof ABAS;
const daAba = (p: PedidoDeOracao, aba: Aba) =>
  aba === "meus" ? p.meu
    : aba === "respondidos" ? p.situacao === "respondido"
      : p.situacao === "aberto" && (aba === "equipe" ? p.quem_ve === "equipe" && p.cuido : p.quem_ve === "congregacao");

export function TelaOracao() {
  const conta = useConta();
  const { dados, setDados, erro, recarregar, fazer } = useDados(api.oracoes);
  const { atualizar } = usePendencias();
  const [parametros, setParametros] = useSearchParams();
  const [pedindo, setPedindo] = useState(false);
  const [divulgando, setDivulgando] = useState(false);
  const [contando, setContando] = useState<PedidoDeOracao>();
  // Só a equipe tem a aba dos reservados, mesmo quando não há nenhum.
  const daEquipe = conta.vinculo!.funcoes.some((f) => ["presidente", "dirigente", "intercessao"].includes(f.funcao));
  const abas = (Object.keys(ABAS) as Aba[]).filter((a) => a !== "equipe" || daEquipe);
  const pedida = parametros.get("aba") as Aba;
  const aba = abas.includes(pedida) ? pedida : "igreja";
  const pedidos = dados?.filter((p) => daAba(p, aba)) ?? [];
  const [naTela, verMais] = useAosPoucos(pedidos);

  async function orar(p: PedidoDeOracao) {
    // Na hora, sem esperar o servidor; se falhar, a lista volta ao que era.
    setDados((l) => l?.map((x) => (x.id === p.id ? { ...x, eu_oro: !p.eu_oro, orando: x.orando + (p.eu_oro ? -1 : 1) } : x)));
    await fazer(() => api.orar(p.id, !p.eu_oro));
    atualizar();
  }
  const mudar = async (acao: () => Promise<unknown>) => { await fazer(acao); atualizar(); };

  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        titulo="Pedidos de oração"
        sobre="Peça oração e ore pelos irmãos."
        acoes={<>
          {daEquipe && <button type="button" className="botao" onClick={() => setDivulgando(true)}>Link para o site</button>}
          <button type="button" className="botao principal" onClick={() => setPedindo(true)}><Icone nome="mais" /> Pedir oração</button>
        </>}
      />
      <nav className="abas-pagina" aria-label="Pedidos">
        {abas.map((a) => {
          const n = a === "respondidos" ? 0 : dados?.filter((p) => daAba(p, a)).length;
          return <button key={a} type="button" aria-current={a === aba ? "page" : undefined} onClick={() => setParametros(a === "igreja" ? {} : { aba: a }, { replace: true })}>{ABAS[a]}{n ? ` (${n})` : ""}</button>;
        })}
      </nav>
      {aba === "equipe" && <p className="discreto">Só o pastor presidente, quem dirige a congregação e a equipe de oração leem estes pedidos. Não comente fora daqui.</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : pedidos.length === 0 ? (
        <p className="discreto">{{
          igreja: "Nenhum pedido aberto. Se precisar de oração, faça o seu pedido.",
          meus: "Você ainda não fez nenhum pedido.",
          equipe: "Nenhum pedido reservado em aberto.",
          respondidos: "Quando alguém contar que Deus respondeu, aparece aqui.",
        }[aba]}</p>
      ) : (
        <ul className="pedidos-oracao">
          {naTela.map((p) => (
            <li key={p.id} className="pedido-oracao">
              <p className="pedido-quem">
                <strong>{p.nome || "Sem nome"}</strong>
                <span className="discreto miudo">{dia.format(new Date(p.criado_em))} · {p.congregacao}</span>
                {p.do_site && <span className="etiqueta">Veio do site</span>}
                {p.quem_ve === "equipe" && !p.do_site && <span className="etiqueta">Reservado</span>}
                {p.situacao === "encerrado" && <span className="etiqueta">Encerrado</span>}
                {p.meu && p.anonimo && <span className="etiqueta">Seu nome não aparece</span>}
              </p>
              <p className="pedido-texto">{p.texto}</p>
              {p.situacao === "respondido" && (
                <div className="pedido-resposta"><strong>Deus respondeu</strong>{p.testemunho && <p>{p.testemunho}</p>}</div>
              )}
              <div className="pedido-acoes">
                {p.situacao === "aberto" && (
                  <button type="button" className={p.eu_oro ? "botao orando" : "botao"} aria-pressed={p.eu_oro} onClick={() => void orar(p)}>
                    <Icone nome="oracao" /> {p.eu_oro ? "Estou orando" : "Vou orar"}
                  </button>
                )}
                {p.orando > 0 && <span className="discreto">{p.orando === 1 ? "1 pessoa orando" : `${p.orando} pessoas orando`}</span>}
                {p.celular && <a className="botao" href={`https://wa.me/55${p.celular}`} target="_blank" rel="noreferrer" aria-label={`Chamar ${p.nome || "a pessoa"} no WhatsApp`}>WhatsApp {formatarCelular(p.celular)}</a>}
                <span className="pedido-dono">
                  {p.situacao === "aberto" && (p.meu || p.do_site) && <button type="button" className="botao" onClick={() => setContando(p)}>Deus respondeu</button>}
                  {p.situacao === "aberto" && (p.meu || p.cuido) && <button type="button" className="botao" onClick={() => void mudar(() => api.mudarPedido(p.id, "encerrado"))}>Encerrar</button>}
                  {p.situacao !== "aberto" && p.meu && <button type="button" className="botao" onClick={() => void mudar(() => api.mudarPedido(p.id, "aberto"))}>Abrir de novo</button>}
                  {(p.meu || p.cuido) && <Confirmar rotulo="Apagar" pergunta="Apagar este pedido? Não dá para desfazer." aoConfirmar={() => void mudar(() => api.excluirPedido(p.id))} />}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {verMais}
      {pedindo && <NovoPedido aoFechar={() => setPedindo(false)} aoSalvar={() => { setPedindo(false); recarregar(); setParametros({ aba: "meus" }, { replace: true }); }} />}
      {contando && <Testemunho pedido={contando} aoFechar={() => setContando(undefined)} aoSalvar={() => { setContando(undefined); recarregar(); atualizar(); }} />}
      {divulgando && <FormularioPublico pagina="oracao" congregacoes={[conta.vinculo!.congregacao]} aoFechar={() => setDivulgando(false)} />}
    </main>
  );
}

function NovoPedido({ aoFechar, aoSalvar }: { aoFechar: () => void; aoSalvar: () => void }) {
  const { congregacao } = useConta().vinculo!;
  const [texto, setTexto] = useState("");
  const [quem, setQuem] = useState<PedidoDeOracao["quem_ve"]>("congregacao");
  const [anonimo, setAnonimo] = useState(false);
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Pedir oração" aoFechar={aoFechar}>
      <h2>Pedir oração</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.pedirOracao({ texto, quem_ve: quem, anonimo }); aoSalvar(); })}>
        <div><label htmlFor="o-texto">Seu pedido</label><textarea id="o-texto" className="com-rolagem" rows={5} required minLength={3} maxLength={1500} value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
        <fieldset className="departamentos">
          <legend>Quem pode ler</legend>
          <label><input type="radio" name="quem" checked={quem === "congregacao"} onChange={() => setQuem("congregacao")} /> Todos da congregação {congregacao.nome}</label>
          <label><input type="radio" name="quem" checked={quem === "equipe"} onChange={() => setQuem("equipe")} /> Só o pastor e a equipe de oração</label>
        </fieldset>
        <label className="marcar"><input type="checkbox" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} /><span>Não mostrar o meu nome a ninguém</span></label>
        <p className="discreto">Se o pedido for sobre outra pessoa, conte só o que ela deixaria contar.</p>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Enviar pedido</button></div>
      </form>
    </Dialogo>
  );
}

function Testemunho({ pedido, aoFechar, aoSalvar }: { pedido: PedidoDeOracao; aoFechar: () => void; aoSalvar: () => void }) {
  const [texto, setTexto] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Deus respondeu" aoFechar={aoFechar}>
      <h2>Deus respondeu</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.mudarPedido(pedido.id, "respondido", texto); aoSalvar(); })}>
        <div><label htmlFor="t-texto">Conte o que Deus fez (se quiser)</label><textarea id="t-texto" className="com-rolagem" rows={4} maxLength={1500} value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
        <p className="discreto">{pedido.quem_ve === "equipe" ? "Continua reservado: só quem já lia o pedido lê o testemunho." : "Toda a congregação lê, junto com o pedido."}</p>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}
