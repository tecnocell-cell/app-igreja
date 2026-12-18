import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { acessoDe, descreverFuncao } from "./acessos";
import {
  api, CARGOS, FUNCOES, FUNCOES_DE_DEPARTAMENTO, FUNCOES_GERAIS, NOMES_DAS_FUNCOES, SOBRE_AS_FUNCOES, textoDoErro,
  type Cargo, type Conta, type EdicaoPessoa, type Funcao, type Igreja, type NovaFuncao, type Pessoa, type Registro,
} from "./api";
import { Secao } from "./Casca";
import { Dialogo } from "./componentes";
import { useConta } from "./Conta";
import { Mural, PedirNome } from "./Mural";
import { Notificacoes } from "./Notificacoes";
import { SecaoSite } from "./Site";

const dataCurta = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/**
 * A igreja de quem está conectado. A secretaria e quem dirige cuidam das pessoas da sua congregação;
 * o pastor presidente, de tudo.
 */
export function TelaIgreja() {
  const conta = useConta();
  const v = conta.vinculo!;
  const pode = acessoDe(conta);
  const admin = pode.presidente;
  const cuida = pode.cuidaDePessoas;
  const [igreja, setIgreja] = useState<Igreja>();
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((n) => n + 1), []);

  useEffect(() => {
    const controle = new AbortController();
    Promise.all([api.igreja(controle.signal), cuida ? api.pessoas(controle.signal) : Promise.resolve([])]).then(
      ([i, p]) => {
        setIgreja(i);
        setPessoas(p);
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [versao, cuida]);

  /** Faz a mudança e recarrega; o erro aparece no topo. */
  const fazer = useCallback(
    async (acao: () => Promise<unknown>) => {
      try {
        await acao();
        setErro("");
      } catch (e) {
        setErro(textoDoErro(e));
      }
      recarregar();
    },
    [recarregar],
  );

  const pendentes = pessoas.filter((p) => p.situacao === "pendente");
  const outras = pessoas.filter((p) => p.situacao !== "pendente");
  const nomeDaCongregacao = (id: string) => igreja?.congregacoes.find((c) => c.id === id)?.nome ?? "";

  return (
    <main className="pagina pagina-larga igreja">
      <header>
        <h1>{igreja?.igreja.nome ?? v.igreja.nome}</h1>
        <p className="discreto">
          {v.cargo} em {v.congregacao.nome}
          {v.funcoes.filter((f) => NOMES_DAS_FUNCOES[f.funcao] !== v.cargo).map((f) => ` · ${descreverFuncao(f, false)}`).join("")}
        </p>
      </header>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!igreja && !erro && <p className="discreto">Carregando…</p>}
      <PedirNome />
      <Mural />
      <Notificacoes />

      <Secao titulo="Seus departamentos">
        {v.departamentos.length ? (
          <ul className="etiquetas">
            {v.departamentos.map((d) => (
              <li key={d.id}><Link to={`/departamentos/${d.id}`}>{d.nome}{d.lider && <strong> · líder</strong>}</Link></li>
            ))}
          </ul>
        ) : (
          <p className="discreto">
            Você ainda não participa de nenhum departamento.{" "}
            {cuida ? "Para se incluir, toque em Ver no seu nome, em Pessoas." : "A secretaria da sua congregação inclui você."}
          </p>
        )}
      </Secao>

      {igreja && cuida && (
        <>
          <Secao titulo="Convidar pessoas">
            <p className="discreto">
              Passe o código ou o link para quem vai entrar. A pessoa cria a conta, e o pedido aparece aqui para o dirigente aprovar.
            </p>
            <ul className="convites">
              {igreja.congregacoes.filter((c) => c.convite).map((c) => (
                <Convite key={c.id} nome={c.nome} codigo={c.convite!} aoTrocar={() => fazer(() => api.novoConvite(c.id))} />
              ))}
            </ul>
          </Secao>

          <Secao titulo={`Pedidos de entrada${pendentes.length ? ` (${pendentes.length})` : ""}`}>
            {pendentes.length ? (
              <ul className="pessoas">
                {pendentes.map((p) => (
                  <li key={p.id}>
                    <div>
                      <strong>{p.nome || p.email}</strong>
                      <span className="discreto">{p.nome && `${p.email} · `}{nomeDaCongregacao(p.congregacao_id)}, pediu em {dataCurta.format(new Date(p.entrou_em))}</span>
                    </div>
                    {pode.aprova(p.congregacao_id) ? <div className="pessoas-acoes">
                      <Confirmar
                        rotulo="Recusar"
                        pergunta={`Recusar o pedido de ${p.email}? A conta será apagada.`}
                        aoConfirmar={() => fazer(() => api.recusarPessoa(p.id))}
                      />
                      <button type="button" className="botao principal" onClick={() => void fazer(() => api.editarPessoa(p.id, { situacao: "ativo" }))}>
                        Aprovar
                      </button>
                    </div> : <span className="discreto">Espera o dirigente</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="discreto">Nenhum pedido esperando.</p>
            )}
          </Secao>

          <ListaDePessoas pessoas={outras} igreja={igreja} eu={conta} recarregar={recarregar} />
        </>
      )}

      {igreja && admin && (
        <>
          <SecaoSite />
          <Secao titulo="Congregações" acao={<NovoNome rotulo="Nova congregação" aoCriar={(nome) => fazer(() => api.novaCongregacao(nome))} />}>
            <ul className="itens-igreja">
              {igreja.congregacoes.map((c) => (
                <li key={c.id}>
                  <span>
                    <strong>{c.nome}</strong>
                    <span className="discreto">
                      {" · "}{c.sede ? "sede · " : ""}{c.pessoas === 1 ? "1 pessoa" : `${c.pessoas} pessoas`}
                      {" · "}{c.dirigente ? `dirigente: ${c.dirigente}` : "sem dirigente"}
                    </span>
                  </span>
                  <Renomear atual={c.nome} aoSalvar={(nome) => fazer(() => api.renomearCongregacao(c.id, nome))} />
                  {!c.sede && (
                    <Confirmar rotulo="Excluir" pergunta={`Excluir ${c.nome}?`} aoConfirmar={() => fazer(() => api.excluirCongregacao(c.id))} />
                  )}
                </li>
              ))}
            </ul>
          </Secao>
          <Secao titulo="Departamentos" acao={<NovoNome rotulo="Novo departamento" aoCriar={(nome) => fazer(() => api.novoDepartamento(nome))} />}>
            <ul className="itens-igreja">
              {igreja.departamentos.map((d) => (
                <li key={d.id}>
                  <span>
                    <Link to={`/departamentos/${d.id}`}><strong>{d.nome}</strong></Link>
                    <span className="discreto"> · {d.pessoas === 1 ? "1 pessoa" : `${d.pessoas} pessoas`}</span>
                  </span>
                  <Renomear atual={d.nome} aoSalvar={(nome) => fazer(() => api.renomearDepartamento(d.id, nome))} />
                  <Confirmar
                    rotulo="Excluir"
                    pergunta={`Excluir o departamento ${d.nome}? As pessoas continuam na igreja.`}
                    aoConfirmar={() => fazer(() => api.excluirDepartamento(d.id))}
                  />
                </li>
              ))}
            </ul>
          </Secao>
          <PassarPresidencia pessoas={outras} eu={conta.id} />
          <Historico igreja={igreja} />
          <Secao titulo="Nome da igreja">
            <div className="itens-igreja">
              <span><strong>{igreja.igreja.nome}</strong></span>
              <Renomear atual={igreja.igreja.nome} aoSalvar={(nome) => fazer(() => api.renomearIgreja(nome))} />
            </div>
          </Secao>
        </>
      )}
    </main>
  );
}

function Convite({ nome, codigo, aoTrocar }: { nome: string; codigo: string; aoTrocar: () => void }) {
  const link = `${location.origin}/?convite=${codigo}`;
  const [copiou, setCopiou] = useState(false);
  return (
    <li className="convite">
      <span className="discreto">{nome}</span>
      <strong className="codigo">{codigo}</strong>
      <div className="pessoas-acoes">
        <button
          type="button"
          className="botao"
          onClick={() => {
            const mensagem = `Para entrar no app da igreja (${nome}), abra ${link} e crie a sua conta.`;
            if (navigator.share) void navigator.share({ text: mensagem }).catch(() => {});
            else void navigator.clipboard?.writeText(link).then(() => setCopiou(true));
          }}
        >
          {copiou ? "Link copiado" : "Enviar link"}
        </button>
        <Confirmar rotulo="Trocar código" pergunta="Trocar o código? O atual deixa de valer, e quem ainda não usou precisa receber o novo." aoConfirmar={aoTrocar} />
      </div>
    </li>
  );
}

function ListaDePessoas({ pessoas, igreja, eu, recarregar }: {
  pessoas: Pessoa[];
  igreja: Igreja;
  eu: Conta;
  recarregar: () => void;
}) {
  const pode = acessoDe(eu);
  const [filtro, setFiltro] = useState("");
  const [aberta, setAberta] = useState<string>();
  const congregacoes = [...new Set(pessoas.map((p) => p.congregacao_id))];
  const vistas = pessoas.filter((p) => !filtro || p.congregacao_id === filtro);
  const pessoa = pessoas.find((p) => p.id === aberta);
  return (
    <Secao
      titulo="Pessoas"
      acao={congregacoes.length > 1 ? (
        <select aria-label="Congregação" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todas as congregações</option>
          {igreja.congregacoes.filter((c) => congregacoes.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      ) : undefined}
    >
      <ul className="pessoas">
        {vistas.map((p) => (
          <li key={p.id}>
            <div>
              <strong>{p.nome || p.email}</strong>
              <span className="discreto">
                {[
                  p.cargo,
                  congregacoes.length > 1 && nomeDaCongregacao(igreja, p.congregacao_id),
                  ...p.funcoes.filter((f) => NOMES_DAS_FUNCOES[f.funcao] !== p.cargo).map((f) => descreverFuncao(funcaoComNomes(igreja, f), false)),
                  p.situacao === "bloqueado" && "suspenso",
                ].filter(Boolean).join(" · ")}
              </span>
            </div>
            <button type="button" className="botao" onClick={() => setAberta(p.id)}>{p.id === eu.id ? "Ver" : "Mudar"}</button>
          </li>
        ))}
      </ul>
      {pessoa && (
        <EditarPessoa
          pessoa={pessoa}
          igreja={igreja}
          eu={eu}
          pode={pode}
          aoFechar={() => setAberta(undefined)}
          recarregar={recarregar}
        />
      )}
    </Secao>
  );
}

const nomeDaCongregacao = (igreja: Igreja, id: string | null) => igreja.congregacoes.find((c) => c.id === id)?.nome ?? "";
/** A função como vem na lista de pessoas, com os nomes no lugar dos códigos. */
function funcaoComNomes(igreja: Igreja, f: Pessoa["funcoes"][number]) {
  const c = igreja.congregacoes.find((x) => x.id === f.congregacao_id);
  const d = igreja.departamentos.find((x) => x.id === f.departamento_id);
  return { funcao: f.funcao, congregacao: c ? { id: c.id, nome: c.nome } : null, departamento: d ? { id: d.id, nome: d.nome } : null };
}

function EditarPessoa({ pessoa, igreja, eu, pode, aoFechar, recarregar }: {
  pessoa: Pessoa;
  igreja: Igreja;
  eu: Conta;
  pode: ReturnType<typeof acessoDe>;
  aoFechar: () => void;
  recarregar: () => void;
}) {
  const propria = pessoa.id === eu.id;
  const [cargo, setCargo] = useState<Cargo>(pessoa.cargo);
  const [congregacao, setCongregacao] = useState(pessoa.congregacao_id);
  const [deps, setDeps] = useState(new Set(pessoa.departamentos));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  // Quem dirige ou tem função na igreja toda só o pastor presidente muda.
  const protegida = pessoa.funcoes.some((f) => FUNCOES_GERAIS.includes(f.funcao) || f.funcao === "dirigente");
  const mudaCadastro = !propria && (pode.presidente || !protegida);
  const suspende = mudaCadastro && pode.aprova(pessoa.congregacao_id);
  const cargos = CARGOS.filter((c) => c !== "Pastor presidente" || pode.presidente || pessoa.cargo === c);

  async function fazer(acao: () => Promise<unknown>, fechar = false) {
    setOcupado(true);
    try {
      await acao();
      setErro("");
      recarregar();
      if (fechar) aoFechar();
    } catch (e) {
      setErro(textoDoErro(e));
    }
    setOcupado(false);
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    const departamentos = [...deps];
    const mudanca: EdicaoPessoa = mudaCadastro
      ? { cargo, departamentos, ...(pode.transfere && congregacao !== pessoa.congregacao_id ? { congregacao_id: congregacao } : {}) }
      : { departamentos };
    void fazer(() => api.editarPessoa(pessoa.id, mudanca), true);
  }

  const vaiTrocar = congregacao !== pessoa.congregacao_id;
  const funcoesLocais = pessoa.funcoes.some((f) => f.congregacao_id && f.funcao !== "pregador");

  return (
    <Dialogo rotulo={pessoa.nome || pessoa.email} aoFechar={aoFechar}>
      <h2>{pessoa.nome || pessoa.email}</h2>
      <p className="discreto">{pessoa.email}</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <form className="formulario" onSubmit={salvar}>
        {mudaCadastro ? (
          <div className="formulario-dupla">
            <div>
              <label htmlFor="p-cargo">Cargo</label>
              <select id="p-cargo" value={cargo} onChange={(e) => setCargo(e.target.value as Cargo)}>
                {cargos.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            {pode.transfere && (
              <div>
                <label htmlFor="p-congregacao">Congregação</label>
                <select id="p-congregacao" value={congregacao} onChange={(e) => setCongregacao(e.target.value)}>
                  {igreja.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
            )}
          </div>
        ) : (
          <p className="discreto">
            {pessoa.cargo}.{" "}
            {propria ? "O seu cargo e as suas funções só outra pessoa da liderança muda." : "O cadastro de quem dirige só o pastor presidente muda."}
          </p>
        )}
        {vaiTrocar && funcoesLocais && (
          <p className="aviso">Ao trocar de congregação, as funções na congregação atual são retiradas.</p>
        )}
        <fieldset className="departamentos">
          <legend>Departamentos de que participa</legend>
          {igreja.departamentos.map((d) => (
            <label key={d.id}>
              <input
                type="checkbox"
                checked={deps.has(d.id)}
                onChange={(e) => setDeps((atual) => {
                  const nova = new Set(atual);
                  if (e.target.checked) nova.add(d.id);
                  else nova.delete(d.id);
                  return nova;
                })}
              /> {d.nome}
            </label>
          ))}
        </fieldset>
        <div className="dialogo-acoes">
          {suspende && (
            <button
              type="button"
              className="botao afastado"
              disabled={ocupado}
              onClick={() => void fazer(() => api.editarPessoa(pessoa.id, { situacao: pessoa.situacao === "bloqueado" ? "ativo" : "bloqueado" }), true)}
            >
              {pessoa.situacao === "bloqueado" ? "Devolver o acesso" : "Suspender o acesso"}
            </button>
          )}
          <button type="button" className="botao" onClick={aoFechar}>Fechar</button>
          <button className="botao principal" disabled={ocupado}>Salvar</button>
        </div>
      </form>
      <Funcoes pessoa={pessoa} igreja={igreja} pode={pode} ocupado={ocupado} fazer={fazer} />
    </Dialogo>
  );
}

/** As funções da pessoa: o que cada uma abre, quem pode dar ou tirar. */
function Funcoes({ pessoa, igreja, pode, ocupado, fazer }: {
  pessoa: Pessoa;
  igreja: Igreja;
  pode: ReturnType<typeof acessoDe>;
  ocupado: boolean;
  fazer: (acao: () => Promise<unknown>) => Promise<void>;
}) {
  const local = pessoa.congregacao_id;
  const possiveis = FUNCOES.filter((f) => f !== "presidente" && pode.nomeia(f, FUNCOES_GERAIS.includes(f) ? null : local, pessoa.id)) as NovaFuncao["funcao"][];
  const [funcao, setFuncao] = useState<NovaFuncao["funcao"] | "">("");
  const [departamento, setDepartamento] = useState("");
  const precisaDepartamento = funcao !== "" && FUNCOES_DE_DEPARTAMENTO.includes(funcao);
  const ativa = pessoa.situacao === "ativo";

  return (
    <section className="funcoes">
      <h3>Funções</h3>
      {pessoa.funcoes.length ? (
        <ul className="itens-igreja">
          {pessoa.funcoes.map((f) => (
            <li key={f.id}>
              <span>
                <strong>{descreverFuncao(funcaoComNomes(igreja, f))}</strong>
                <span className="discreto"> · {SOBRE_AS_FUNCOES[f.funcao]}</span>
              </span>
              {pode.nomeia(f.funcao, f.congregacao_id, pessoa.id) && (
                <button type="button" className="botao" disabled={ocupado} onClick={() => void fazer(() => api.retirarFuncao(f.id))}>Tirar</button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="discreto">Nenhuma. Com o cargo, a pessoa usa o app como membro.</p>
      )}
      {possiveis.length > 0 && ativa && (
        <form
          className="formulario"
          onSubmit={(e) => {
            e.preventDefault();
            if (!funcao) return;
            void fazer(async () => {
              await api.nomear(pessoa.id, {
                funcao,
                congregacao_id: FUNCOES_GERAIS.includes(funcao) ? null : local,
                departamento_id: precisaDepartamento ? departamento : null,
              });
              setFuncao("");
              setDepartamento("");
            });
          }}
        >
          <div className="formulario-dupla">
            <div>
              <label htmlFor="f-funcao">Dar uma função</label>
              <select id="f-funcao" value={funcao} onChange={(e) => setFuncao(e.target.value as NovaFuncao["funcao"] | "")}>
                <option value="">Escolha</option>
                {possiveis.map((f) => <option key={f} value={f}>{NOMES_DAS_FUNCOES[f]}</option>)}
              </select>
            </div>
            {precisaDepartamento && (
              <div>
                <label htmlFor="f-departamento">Departamento</label>
                <select id="f-departamento" value={departamento} onChange={(e) => setDepartamento(e.target.value)}>
                  <option value="">Escolha</option>
                  {igreja.departamentos.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
                </select>
              </div>
            )}
          </div>
          {funcao && (
            <p className="discreto">
              {SOBRE_AS_FUNCOES[funcao]}
              {!FUNCOES_GERAIS.includes(funcao) && ` Vale em: ${nomeDaCongregacao(igreja, local)}.`}
            </p>
          )}
          <div className="dialogo-acoes">
            <button className="botao" disabled={ocupado || !funcao || (precisaDepartamento && !departamento)}>Dar a função</button>
          </div>
        </form>
      )}
      {possiveis.length > 0 && !ativa && <p className="discreto">Aprove a pessoa antes de dar uma função.</p>}
    </section>
  );
}

/** O que mudou, em frases curtas. Só o pastor presidente vê. */
function Historico({ igreja }: { igreja: Igreja }) {
  const [registros, setRegistros] = useState<Registro[]>();
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (!aberto) return;
    const controle = new AbortController();
    api.auditoria(controle.signal).then(setRegistros, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, [aberto]);
  const lugar = (d: Record<string, unknown>) => {
    const dep = igreja.departamentos.find((x) => x.id === d.departamento)?.nome;
    const cong = nomeDaCongregacao(igreja, (d.congregacao as string) ?? null);
    return [dep, cong].filter(Boolean).join(" · ");
  };
  const frase = (r: Registro) => {
    const d = r.detalhes;
    const quem = r.alvo ?? "pessoa removida";
    const funcao = NOMES_DAS_FUNCOES[d.funcao as Funcao];
    switch (r.acao) {
      case "nomeacao": return `deu a função ${funcao}${lugar(d) ? ` (${lugar(d)})` : ""} a ${quem}`;
      case "retirada": return `tirou a função ${funcao}${lugar(d) ? ` (${lugar(d)})` : ""} de ${quem}`;
      case "cargo": return `mudou o cargo de ${quem}: ${d.de} → ${d.para}`;
      case "situacao": return d.para === "ativo" ? (d.de === "pendente" ? `aprovou a entrada de ${quem}` : `devolveu o acesso de ${quem}`) : `suspendeu ${quem}`;
      case "transferencia": return `transferiu ${quem} de ${nomeDaCongregacao(igreja, d.de as string)} para ${nomeDaCongregacao(igreja, d.para as string)}`;
      case "presidencia": return `passou a presidência para ${quem}`;
      case "recusa": return "recusou um pedido de entrada";
      default: return r.acao;
    }
  };
  return (
    <Secao titulo="Histórico de mudanças" acao={<button type="button" className="botao" onClick={() => setAberto(!aberto)}>{aberto ? "Esconder" : "Ver"}</button>}>
      {!aberto && <p className="discreto">Quem aprovou, nomeou, transferiu ou suspendeu, e quando.</p>}
      {aberto && erro && <p className="aviso" role="alert">{erro}</p>}
      {aberto && registros && (registros.length ? (
        <ul className="historico">
          {registros.map((r, i) => (
            <li key={i}>
              <span className="discreto">{dataHora.format(new Date(r.em))}</span> <strong>{r.autor ?? "Alguém"}</strong> {frase(r)}
            </li>
          ))}
        </ul>
      ) : <p className="discreto">Nada ainda.</p>)}
    </Secao>
  );
}
const dataHora = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** O pastor presidente passa a função para outra pessoa ativa. */
function PassarPresidencia({ pessoas, eu }: { pessoas: Pessoa[]; eu: string }) {
  const [escolhida, setEscolhida] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState("");
  const candidatas = pessoas.filter((p) => p.id !== eu && p.situacao === "ativo");
  const nome = candidatas.find((p) => p.id === escolhida);
  return (
    <Secao titulo="Pastor presidente">
      <p className="discreto">Ao passar a presidência, você continua na igreja com o cargo de Pastor, sem as permissões de presidente.</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="itens-igreja">
        <select aria-label="Novo pastor presidente" value={escolhida} onChange={(e) => setEscolhida(e.target.value)}>
          <option value="">Escolha quem assume</option>
          {candidatas.map((p) => <option key={p.id} value={p.id}>{p.nome || p.email}</option>)}
        </select>
        <button type="button" className="botao" disabled={!escolhida} onClick={() => setConfirmando(true)}>Passar a presidência</button>
      </div>
      {confirmando && nome && (
        <Dialogo rotulo="Passar a presidência" aoFechar={() => setConfirmando(false)}>
          <p>Passar a presidência para <strong>{nome.nome || nome.email}</strong>? Só essa pessoa poderá devolvê-la.</p>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setConfirmando(false)}>Cancelar</button>
            <button
              type="button"
              className="botao perigo"
              onClick={() => {
                setConfirmando(false);
                api.passarPresidencia(escolhida).then(() => location.reload(), (e) => setErro(textoDoErro(e)));
              }}
            >
              Passar
            </button>
          </div>
        </Dialogo>
      )}
    </Secao>
  );
}

export function Confirmar({ rotulo, pergunta, aoConfirmar }: { rotulo: string; pergunta: string; aoConfirmar: () => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" className="botao" onClick={() => setAberto(true)}>{rotulo}</button>
      {aberto && (
        <Dialogo rotulo={rotulo} aoFechar={() => setAberto(false)}>
          <p>{pergunta}</p>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setAberto(false)}>Cancelar</button>
            <button type="button" className="botao perigo" onClick={() => { setAberto(false); aoConfirmar(); }}>{rotulo}</button>
          </div>
        </Dialogo>
      )}
    </>
  );
}

function JanelaNome({ titulo, inicial, aoFechar, aoSalvar }: { titulo: string; inicial: string; aoFechar: () => void; aoSalvar: (nome: string) => void }) {
  const [nome, setNome] = useState(inicial);
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          if (!nome.trim()) return;
          aoFechar();
          aoSalvar(nome.trim());
        }}
      >
        <div>
          <label htmlFor="nome-igreja">Nome</label>
          <input id="nome-igreja" value={nome} maxLength={120} autoComplete="off" autoFocus onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={!nome.trim()}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

function ComJanela({ rotulo, children }: { rotulo: string; children: (fechar: () => void) => ReactNode }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="botao" onClick={() => setAberta(true)}>{rotulo}</button>
      {aberta && children(() => setAberta(false))}
    </>
  );
}

const Renomear = ({ atual, aoSalvar }: { atual: string; aoSalvar: (nome: string) => void }) => (
  <ComJanela rotulo="Renomear">{(fechar) => <JanelaNome titulo="Renomear" inicial={atual} aoFechar={fechar} aoSalvar={aoSalvar} />}</ComJanela>
);
const NovoNome = ({ rotulo, aoCriar }: { rotulo: string; aoCriar: (nome: string) => void }) => (
  <ComJanela rotulo={rotulo}>{(fechar) => <JanelaNome titulo={rotulo} inicial="" aoFechar={fechar} aoSalvar={aoCriar} />}</ComJanela>
);
