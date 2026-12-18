import { useId, useState } from "react";
import { api, categoriasPara, FORMAS, nomeDaCategoria, type ContaAPagar, type ExtratoDoMes, type Forma } from "./api";
import { Secao } from "./Casca";
import { Dialogo } from "./componentes";
import { CampoValor, diaCurto, dinheiro, hojeNoBrasil, lerComprovante, paraCentavos, primeiroDiaAberto, useEnvio, valorParaCampo } from "./Financas";

// O que só a tesouraria da congregação tem: banco e dinheiro separados, e as contas a pagar.

/** "Venceu em 05/01", "Vence hoje", "Vence em 3 dias", "Vence em 10/02". */
export function prazoDaConta(vencimento: string, hoje = hojeNoBrasil()) {
  const dias = Math.round((Date.parse(vencimento) - Date.parse(hoje)) / 86_400_000);
  const data = vencimento.slice(0, 4) === hoje.slice(0, 4) ? diaCurto(vencimento) : `${diaCurto(vencimento)}/${vencimento.slice(0, 4)}`;
  if (dias < 0) return `Venceu em ${data}`;
  if (dias === 0) return "Vence hoje";
  if (dias === 1) return "Vence amanhã";
  return dias <= 7 ? `Vence em ${dias} dias` : `Vence em ${data}`;
}

type Acao = { tipo: "nova" } | { tipo: "editar" | "pagar" | "recusar" | "cancelar"; conta: ContaAPagar } | null;

export function ContasAPagar({ extrato: e, ocupado, fazer, recarregar }: {
  extrato: ExtratoDoMes;
  ocupado: boolean;
  fazer: (acao: () => Promise<unknown>) => Promise<void>;
  recarregar: () => void;
}) {
  const [acao, setAcao] = useState<Acao>(null);
  const fechar = () => setAcao(null);
  const tesoureiro = e.papel === "tesoureiro";
  const contas = e.contas_a_pagar;
  const vencidas = contas.filter((c) => c.vencida && c.situacao !== "recusada");
  const situacao = (c: ContaAPagar) =>
    c.situacao === "aguardando" ? "espera aprovação"
      : c.situacao === "aprovada" ? `aprovada por ${c.decidida_por_nome}`
        : `recusada por ${c.decidida_por_nome}: ${c.motivo}`;

  return (
    <Secao titulo="Contas a pagar" acao={tesoureiro ? <button type="button" className="botao" onClick={() => setAcao({ tipo: "nova" })}>Nova conta</button> : undefined}>
      {vencidas.length > 0 && (
        <p className="aviso">
          {vencidas.length === 1 ? "Uma conta vencida" : `${vencidas.length} contas vencidas`}: {dinheiro(vencidas.reduce((t, c) => t + c.valor, 0))}.
        </p>
      )}
      {contas.length ? (
        <ul className="lancamentos">
          {contas.map((c) => (
            <li key={c.id}>
              <span className="lancamento-dia">{diaCurto(c.vencimento)}</span>
              <span className="lancamento-texto">
                <strong>{c.descricao}</strong>
                <span className={c.vencida ? "saida" : undefined}>{prazoDaConta(c.vencimento)} · {situacao(c)}</span>
                <span className="discreto">
                  {[c.favorecido, nomeDaCategoria("saida", c.categoria), c.repete && "repete todo mês", `lançada por ${c.criada_por_nome}`].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="lancamento-valor">{dinheiro(c.valor)}</span>
              <span className="lancamento-acoes">
                {c.pode_decidir && (
                  <>
                    <button type="button" className="botao principal" disabled={ocupado} onClick={() => void fazer(() => api.decidirConta(c.id, true))}>Aprovar</button>
                    <button type="button" className="botao" disabled={ocupado} onClick={() => setAcao({ tipo: "recusar", conta: c })}>Recusar</button>
                  </>
                )}
                {tesoureiro && (
                  <>
                    {c.situacao === "aprovada" && <button type="button" className="botao" onClick={() => setAcao({ tipo: "pagar", conta: c })}>Pagar</button>}
                    <button type="button" className="botao-texto" onClick={() => setAcao({ tipo: "editar", conta: c })}>Mudar</button>
                    <button type="button" className="botao-texto" onClick={() => setAcao({ tipo: "cancelar", conta: c })}>Cancelar a conta</button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="discreto">Nenhuma conta em aberto. O tesoureiro lança, o dirigente aprova, e só então ela pode ser paga.</p>
      )}

      {(acao?.tipo === "nova" || acao?.tipo === "editar") && (
        <JanelaConta caixa={e.caixa.id} conta={acao.tipo === "editar" ? acao.conta : undefined} aoFechar={fechar} aoSalvar={recarregar} />
      )}
      {acao?.tipo === "pagar" && <JanelaPagamento extrato={e} conta={acao.conta} aoFechar={fechar} aoSalvar={recarregar} />}
      {acao?.tipo === "recusar" && <JanelaRecusa conta={acao.conta} aoFechar={fechar} aoSalvar={recarregar} />}
      {acao?.tipo === "cancelar" && (
        <Dialogo rotulo="Cancelar a conta" aoFechar={fechar}>
          <h2>Cancelar {acao.conta.descricao}?</h2>
          <p>A conta de <strong>{dinheiro(acao.conta.valor)}</strong> sai da lista e não poderá ser paga.{acao.conta.repete && " As dos próximos meses também deixam de aparecer."}</p>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={fechar}>Voltar</button>
            <button type="button" className="botao principal" disabled={ocupado} onClick={() => void fazer(() => api.cancelarConta(acao.conta.id)).then(fechar)}>Cancelar a conta</button>
          </div>
        </Dialogo>
      )}
    </Secao>
  );
}

interface DaJanela { aoFechar: () => void; aoSalvar: () => void }

function JanelaConta({ caixa, conta, aoFechar, aoSalvar }: DaJanela & { caixa: string; conta?: ContaAPagar }) {
  const id = useId();
  const [descricao, setDescricao] = useState(conta?.descricao ?? "");
  const [favorecido, setFavorecido] = useState(conta?.favorecido ?? "");
  const [valor, setValor] = useState(valorParaCampo(conta?.valor));
  const [vencimento, setVencimento] = useState(conta?.vencimento ?? "");
  const [categoria, setCategoria] = useState(conta?.categoria ?? "");
  const [repete, setRepete] = useState(conta?.repete ?? false);
  const { enviando, erro, enviar } = useEnvio(aoFechar);
  const titulo = conta ? "Mudar a conta" : "Nova conta a pagar";
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <p className="discreto">{conta ? "Depois de mudada, a conta espera uma nova aprovação." : "O valor só sai do caixa quando a conta for aprovada e paga."}</p>
      <form
        className="formulario"
        onSubmit={(ev) =>
          void enviar(ev, async () => {
            const centavos = paraCentavos(valor);
            if (!(centavos > 0)) throw new Error("Informe o valor.");
            const dados = { descricao, favorecido, valor: centavos, vencimento, categoria, repete };
            await (conta ? api.editarConta(conta.id, dados) : api.novaConta(caixa, dados));
            aoSalvar();
          })
        }
      >
        <div>
          <label htmlFor={`${id}-descricao`}>Descrição</label>
          <input id={`${id}-descricao`} value={descricao} onChange={(ev) => setDescricao(ev.target.value)} maxLength={120} required minLength={3} placeholder="Ex.: conta de luz do templo" />
        </div>
        <div>
          <label htmlFor={`${id}-favorecido`}>Para quem (opcional)</label>
          <input id={`${id}-favorecido`} value={favorecido} onChange={(ev) => setFavorecido(ev.target.value)} maxLength={70} placeholder="Ex.: a companhia de energia" />
        </div>
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-valor`}>Valor</label>
            <CampoValor id={`${id}-valor`} valor={valor} aoMudar={setValor} />
          </div>
          <div>
            <label htmlFor={`${id}-vencimento`}>Vencimento</label>
            <input id={`${id}-vencimento`} type="date" value={vencimento} min="2000-01-01" max="2100-12-31" onChange={(ev) => setVencimento(ev.target.value)} required />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-categoria`}>Categoria</label>
          <select id={`${id}-categoria`} value={categoria} onChange={(ev) => setCategoria(ev.target.value)} required>
            <option value="">Escolha</option>
            {categoriasPara("saida", true).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
        </div>
        <label className="marcar">
          <input type="checkbox" checked={repete} onChange={(ev) => setRepete(ev.target.checked)} />
          Repete todo mês
        </label>
        {repete && <p className="discreto">Ao pagar, a do mês seguinte aparece na lista, para ser aprovada. Se o valor mudar, é só corrigir.</p>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

function JanelaPagamento({ extrato: e, conta, aoFechar, aoSalvar }: DaJanela & { extrato: ExtratoDoMes; conta: ContaAPagar }) {
  const id = useId();
  const hoje = hojeNoBrasil();
  const [data, setData] = useState(hoje);
  const [forma, setForma] = useState<Forma>("pix");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const { enviando, erro, enviar } = useEnvio(aoFechar);
  return (
    <Dialogo rotulo="Pagar a conta" aoFechar={aoFechar}>
      <h2>Pagar {conta.descricao}</h2>
      <p>Valor aprovado: <strong>{dinheiro(conta.valor)}</strong>. O app só registra: o pagamento é feito por você, no banco ou em dinheiro.</p>
      <form
        className="formulario"
        onSubmit={(ev) =>
          void enviar(ev, async () => {
            if (!arquivo) throw new Error("Anexe o comprovante do pagamento: uma foto do recibo ou o PDF.");
            await api.pagarConta(conta.id, { data, forma, comprovante: await lerComprovante(arquivo) });
            aoSalvar();
          })
        }
      >
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-data`}>Pago em</label>
            <input id={`${id}-data`} type="date" value={data} min={primeiroDiaAberto(e.fechado_ate)} max={hoje} onChange={(ev) => setData(ev.target.value)} required />
          </div>
          <div>
            <label htmlFor={`${id}-forma`}>Forma</label>
            <select id={`${id}-forma`} value={forma} onChange={(ev) => setForma(ev.target.value as Forma)}>
              {Object.entries(FORMAS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-comprovante`}>Comprovante</label>
          <input id={`${id}-comprovante`} type="file" accept="image/*,application/pdf" onChange={(ev) => setArquivo(ev.target.files?.[0] ?? null)} />
          <p className="discreto">Uma foto do recibo ou o PDF do Pix.</p>
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>{enviando ? "Enviando…" : "Registrar o pagamento"}</button>
        </div>
      </form>
    </Dialogo>
  );
}

function JanelaRecusa({ conta, aoFechar, aoSalvar }: DaJanela & { conta: ContaAPagar }) {
  const id = useId();
  const [motivo, setMotivo] = useState("");
  const { enviando, erro, enviar } = useEnvio(aoFechar);
  return (
    <Dialogo rotulo="Recusar a conta" aoFechar={aoFechar}>
      <h2>Recusar {conta.descricao}</h2>
      <p>O tesoureiro vê o motivo e pode corrigir a conta para uma nova aprovação.</p>
      <form className="formulario" onSubmit={(ev) => void enviar(ev, () => api.decidirConta(conta.id, false, motivo).then(aoSalvar))}>
        <div>
          <label htmlFor={`${id}-motivo`}>Motivo</label>
          <textarea id={`${id}-motivo`} rows={3} value={motivo} onChange={(ev) => setMotivo(ev.target.value)} required minLength={5} maxLength={300} />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>Recusar</button>
        </div>
      </form>
    </Dialogo>
  );
}

/** Dinheiro em mãos que foi ao banco, ou o contrário. O total do caixa não muda. */
export function JanelaDeposito({ extrato: e, aoFechar, aoSalvar }: DaJanela & { extrato: ExtratoDoMes }) {
  const id = useId();
  const hoje = hojeNoBrasil();
  const [sentido, setSentido] = useState<"deposito" | "saque">("deposito");
  const [data, setData] = useState(e.mes === hoje.slice(0, 7) ? hoje : `${e.mes}-01`);
  const [valor, setValor] = useState("");
  const { enviando, erro, enviar } = useEnvio(aoFechar);
  return (
    <Dialogo rotulo="Depósito ou saque" aoFechar={aoFechar}>
      <h2>Depósito ou saque</h2>
      <p className="discreto">O dinheiro só muda de lugar: não conta como entrada nem como saída.</p>
      <form
        className="formulario"
        onSubmit={(ev) =>
          void enviar(ev, async () => {
            const centavos = paraCentavos(valor);
            if (!(centavos > 0)) throw new Error("Informe o valor.");
            await api.depositar(e.caixa.id, { sentido, data, valor: centavos });
            aoSalvar();
          })
        }
      >
        <div className="alternar" role="radiogroup" aria-label="O que foi feito">
          {([["deposito", "Levei ao banco"], ["saque", "Tirei do banco"]] as const).map(([s, nome]) => (
            <label key={s} className={sentido === s ? "ativo" : undefined}>
              <input type="radio" name={`${id}-sentido`} checked={sentido === s} onChange={() => setSentido(s)} />
              {nome}
            </label>
          ))}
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
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>Registrar</button>
        </div>
      </form>
    </Dialogo>
  );
}
