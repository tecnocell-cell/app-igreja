import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { api, NOMES_DOS_PAPEIS, PAPEIS, textoDoErro, type Igreja, type Papel, type Pessoa } from "./api";
import { Secao } from "./Casca";
import { Dialogo } from "./componentes";
import { cuidaDePessoas, useConta } from "./Conta";
import { Mural, PedirNome } from "./Mural";
import { Notificacoes } from "./Notificacoes";
import { SecaoSite } from "./Site";

const dataCurta = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/** A igreja de quem está conectado. Pastores aprovam e cuidam das pessoas; a administração, de tudo. */
export function TelaIgreja() {
  const conta = useConta();
  const v = conta.vinculo!;
  const admin = v.papel === "admin";
  const cuida = cuidaDePessoas(conta);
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
          {NOMES_DOS_PAPEIS[v.papel]} em {v.congregacao.nome}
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
            {cuida ? "Para se incluir, toque em Mudar no seu nome, em Pessoas." : "O pastor da sua congregação inclui você."}
          </p>
        )}
      </Secao>

      {igreja && cuida && (
        <>
          <Secao titulo="Convidar pessoas">
            <p className="discreto">
              Passe o código ou o link para quem vai entrar. A pessoa cria a conta e espera a sua aprovação aqui.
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
                    <div className="pessoas-acoes">
                      <Confirmar
                        rotulo="Recusar"
                        pergunta={`Recusar o pedido de ${p.email}? A conta será apagada.`}
                        aoConfirmar={() => fazer(() => api.recusarPessoa(p.id))}
                      />
                      <button type="button" className="botao principal" onClick={() => void fazer(() => api.editarPessoa(p.id, { situacao: "ativo" }))}>
                        Aprovar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="discreto">Nenhum pedido esperando.</p>
            )}
          </Secao>

          <ListaDePessoas
            pessoas={outras}
            igreja={igreja}
            admin={admin}
            eu={conta.id}
            aoMudar={(id, mudanca) => fazer(() => api.editarPessoa(id, mudanca))}
          />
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
                    <span className="discreto"> · {c.sede ? "sede · " : ""}{c.pessoas === 1 ? "1 pessoa" : `${c.pessoas} pessoas`}</span>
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

function ListaDePessoas({ pessoas, igreja, admin, eu, aoMudar }: {
  pessoas: Pessoa[];
  igreja: Igreja;
  admin: boolean;
  eu: string;
  aoMudar: (id: string, mudanca: Parameters<typeof api.editarPessoa>[1]) => Promise<void>;
}) {
  const [filtro, setFiltro] = useState("");
  const [aberta, setAberta] = useState<Pessoa>();
  const nomeDe = (id: string) => igreja.departamentos.find((d) => d.id === id)?.nome ?? "";
  const congregacao = (id: string) => igreja.congregacoes.find((c) => c.id === id)?.nome ?? "";
  const vistas = pessoas.filter((p) => !filtro || p.congregacao_id === filtro);
  return (
    <Secao
      titulo="Pessoas"
      acao={admin && igreja.congregacoes.length > 1 ? (
        <select aria-label="Congregação" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todas as congregações</option>
          {igreja.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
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
                  p.nome && p.email,
                  NOMES_DOS_PAPEIS[p.papel],
                  admin && congregacao(p.congregacao_id),
                  p.departamentos.map((d) => nomeDe(d.id) + (d.lider ? " (líder)" : "")).join(", "),
                  p.situacao === "bloqueado" && "suspenso",
                ].filter(Boolean).join(" · ")}
              </span>
            </div>
            <button type="button" className="botao" onClick={() => setAberta(p)}>Mudar</button>
          </li>
        ))}
      </ul>
      {aberta && (
        <EditarPessoa
          pessoa={aberta}
          igreja={igreja}
          admin={admin}
          propria={aberta.id === eu}
          aoFechar={() => setAberta(undefined)}
          aoSalvar={async (mudanca) => {
            await aoMudar(aberta.id, mudanca);
            setAberta(undefined);
          }}
        />
      )}
    </Secao>
  );
}

function EditarPessoa({ pessoa, igreja, admin, propria, aoFechar, aoSalvar }: {
  pessoa: Pessoa;
  igreja: Igreja;
  admin: boolean;
  propria: boolean;
  aoFechar: () => void;
  aoSalvar: (mudanca: Parameters<typeof api.editarPessoa>[1]) => Promise<void>;
}) {
  const [papel, setPapel] = useState<Papel>(pessoa.papel);
  const [congregacao, setCongregacao] = useState(pessoa.congregacao_id);
  const [deps, setDeps] = useState(new Map(pessoa.departamentos.map((d) => [d.id, d.lider])));
  const [salvando, setSalvando] = useState(false);
  // O pastor não muda o acesso de outro pastor; ninguém muda o próprio.
  const mudaAcesso = !propria && (admin || PAPEIS.indexOf(pessoa.papel) <= PAPEIS.indexOf("pregador"));
  const papeis = admin ? PAPEIS : PAPEIS.filter((p) => PAPEIS.indexOf(p) <= PAPEIS.indexOf("pregador"));

  const marcar = (id: string, lider: boolean | undefined) =>
    setDeps((atual) => {
      const nova = new Map(atual);
      if (lider === undefined) nova.delete(id);
      else nova.set(id, lider);
      return nova;
    });

  async function salvar(evento: FormEvent, extra: { situacao?: "ativo" | "bloqueado" } = {}) {
    evento.preventDefault();
    setSalvando(true);
    const departamentos = [...deps].map(([id, lider]) => ({ id, lider }));
    await aoSalvar(mudaAcesso ? { papel, ...(admin ? { congregacao_id: congregacao } : {}), departamentos, ...extra } : { departamentos });
    setSalvando(false);
  }

  return (
    <Dialogo rotulo={pessoa.nome || pessoa.email} aoFechar={aoFechar}>
      <h2>{pessoa.nome || pessoa.email}</h2>
      {pessoa.nome && <p className="discreto">{pessoa.email}</p>}
      <form className="formulario" onSubmit={(e) => void salvar(e)}>
        {mudaAcesso ? (
          <div className="formulario-dupla">
            <div>
              <label htmlFor="p-papel">Acesso</label>
              <select id="p-papel" value={papel} onChange={(e) => setPapel(e.target.value as Papel)}>
                {papeis.map((p) => <option key={p} value={p}>{NOMES_DOS_PAPEIS[p]}</option>)}
              </select>
            </div>
            {admin && (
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
            {propria ? "O seu próprio acesso só outra pessoa da liderança muda." : "O acesso de pastores só a administração muda."}
          </p>
        )}
        <fieldset className="departamentos">
          <legend>Departamentos</legend>
          {igreja.departamentos.map((d) => {
            const lider = deps.get(d.id);
            return (
              <div key={d.id}>
                <label>
                  <input type="checkbox" checked={lider !== undefined} onChange={(e) => marcar(d.id, e.target.checked ? false : undefined)} /> {d.nome}
                </label>
                {lider !== undefined && (
                  <label className="discreto">
                    <input type="checkbox" checked={lider} onChange={(e) => marcar(d.id, e.target.checked)} /> líder
                  </label>
                )}
              </div>
            );
          })}
        </fieldset>
        <div className="dialogo-acoes">
          {mudaAcesso && (
            <button
              type="button"
              className="botao afastado"
              disabled={salvando}
              onClick={(e) => void salvar(e, { situacao: pessoa.situacao === "bloqueado" ? "ativo" : "bloqueado" })}
            >
              {pessoa.situacao === "bloqueado" ? "Devolver o acesso" : "Suspender o acesso"}
            </button>
          )}
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={salvando}>Salvar</button>
        </div>
      </form>
    </Dialogo>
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
