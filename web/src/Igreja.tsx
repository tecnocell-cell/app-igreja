import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { renderSVG } from "uqr";
import { acessoDe, descreverFuncao } from "./acessos";
import {
  api, CARGOS, copiaAtrasada, FUNCOES, FUNCOES_DE_DEPARTAMENTO, FUNCOES_GERAIS, NOMES_DAS_FUNCOES, SOBRE_AS_FUNCOES, textoDoErro,
  type Cargo, type Conta, type CopiaDeSeguranca, type EdicaoPessoa, type Funcao, type Igreja, type MotivoSaida, type NovaFuncao, type Pessoa, type Registro,
  ESTADOS_CIVIS, FORMAS_DE_RECEPCAO, MOTIVOS_DE_SAIDA,
} from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo } from "./componentes";
import { copiar, soNaRede } from "./copiar";
import { enderecoDaFoto, FotoNoCadastro, Retrato } from "./FotoDoMembro";
import { CadastrarPessoa, ImportarPessoas } from "./CadastroSemConta";
import { enderecoEmLinha, formatarCelular, FormularioFicha } from "./Ficha";
import { TERMO_NOVO } from "./termoNovo";
import { dinheiro, nomeDoMes } from "./Financas";
import { useConta } from "./Conta";
import { Mural, PedirNome } from "./Mural";
import { Notificacoes } from "./Notificacoes";
import { usePendencias } from "./Pendencias";

const nomeDe = (p: Pick<Pessoa, "nome" | "email">) => p.nome || p.email || "Sem nome";
const dataCurta = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/** A igreja e, para quem cuida do cadastro, as pessoas. Depois de cada mudança, lê de novo. */
function useIgreja() {
  const conta = useConta();
  const pode = acessoDe(conta);
  const cuida = pode.cuidaDePessoas;
  const { atualizar } = usePendencias();
  const [igreja, setIgreja] = useState<Igreja>();
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => {
    setVersao((n) => n + 1);
    atualizar();
  }, [atualizar]);

  useEffect(() => {
    const controle = new AbortController();
    Promise.all([api.igreja(controle.signal), cuida ? api.pessoas(controle.signal) : Promise.resolve([])]).then(
      ([i, p]) => {
        setIgreja(i);
        setPessoas(p);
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
  return { conta, pode, igreja, pessoas, erro, recarregar, fazer };
}
type Dados = ReturnType<typeof useIgreja>;

/** A moldura de cada página: o topo, o erro e a espera. */
function Pagina({ d, children, ...topo }: { d: Dados; children: (igreja: Igreja) => ReactNode } & Parameters<typeof Topo>[0]) {
  return (
    <main className="pagina pagina-larga igreja">
      <Topo {...topo} />
      {d.erro && <p className="aviso" role="alert">{d.erro}</p>}
      {d.igreja ? children(d.igreja) : !d.erro && <p className="discreto">Carregando…</p>}
    </main>
  );
}

// ── Minha igreja ────────────────────────────────────────────────────────────

export function TelaMural() {
  const { igreja, congregacao } = useConta().vinculo!;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo="Avisos e agenda" sobre={`${congregacao.nome} · ${igreja.nome}`} />
      <PedirNome />
      <Mural />
      <Notificacoes />
    </main>
  );
}

/** Os departamentos da pessoa; para o pastor presidente, todos, com a manutenção. */
export function TelaDepartamentos() {
  const d = useIgreja();
  const meus = d.conta.vinculo!.departamentos;
  const { presidente } = d.pode;
  return (
    <Pagina
      d={d}
      titulo="Departamentos"
      sobre={presidente ? "Todos os departamentos da igreja." : "Os departamentos de que você participa."}
      acoes={presidente && <NovoNome rotulo="Novo departamento" aoCriar={(nome) => d.fazer(() => api.novoDepartamento(nome))} />}
    >
      {(igreja) => presidente ? (
        <table className="tabela">
          <thead><tr><th>Departamento</th><th>Pessoas</th><th><span className="so-leitor">Ações</span></th></tr></thead>
          <tbody>
            {igreja.departamentos.map((x) => (
              <tr key={x.id}>
                <td><Link to={`/departamentos/${x.id}`}>{x.nome}</Link></td>
                <td data-rotulo="Pessoas">{x.pessoas}</td>
                <td className="tabela-acoes">
                  <Renomear atual={x.nome} aoSalvar={(nome) => d.fazer(() => api.renomearDepartamento(x.id, nome))} />
                  <Confirmar rotulo="Excluir" pergunta={`Excluir o departamento ${x.nome}? As pessoas continuam na igreja.`} aoConfirmar={() => d.fazer(() => api.excluirDepartamento(x.id))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : meus.length ? (
        <table className="tabela">
          <thead><tr><th>Departamento</th><th>Sua participação</th></tr></thead>
          <tbody>
            {meus.map((x) => <tr key={x.id}><td><Link to={`/departamentos/${x.id}`}>{x.nome}</Link></td><td>{x.lider ? "Líder" : "Participante"}</td></tr>)}
          </tbody>
        </table>
      ) : (
        <p className="discreto">
          Você ainda não participa de nenhum departamento.{" "}
          {d.pode.cuidaDePessoas ? "Para se incluir, abra o seu nome em Pessoas." : "A secretaria da sua congregação inclui você."}
        </p>
      )}
    </Pagina>
  );
}

// ── Secretaria ──────────────────────────────────────────────────────────────

export function TelaPessoas() {
  const d = useIgreja();
  const [janela, setJanela] = useState<"cadastrar" | "importar">();
  const [aberta, setAberta] = useState<string>();
  const lugares = d.igreja?.congregacoes.filter((c) => d.pode.cuidaCadastro(c.id)) ?? [];
  const minha = d.conta.vinculo!.congregacao.id;
  return (
    <Pagina d={d} titulo="Pessoas" sobre="O cadastro de membros, com cargo, departamentos e funções." acoes={(
      <>
        <button type="button" className="botao" disabled={!lugares.length} onClick={() => setJanela("importar")}>Trazer de uma planilha</button>
        <button type="button" className="botao" disabled={!lugares.length} onClick={() => setJanela("cadastrar")}>Cadastrar sem conta</button>
        <Link className="botao principal" to="/pessoas/pedidos">Convidar</Link>
      </>
    )}>
      {(igreja) => (
        <>
          <ListaDePessoas pessoas={d.pessoas.filter((p) => p.situacao !== "pendente")} igreja={igreja} eu={d.conta} recarregar={d.recarregar} aberta={aberta} setAberta={setAberta} />
          {janela === "cadastrar" && <CadastrarPessoa lugares={lugares} minha={minha} aoFechar={() => setJanela(undefined)} aoCadastrar={(id) => { setJanela(undefined); d.recarregar(); setAberta(id); }} />}
          {janela === "importar" && <ImportarPessoas lugares={lugares} minha={minha} aoFechar={() => setJanela(undefined)} aoImportar={d.recarregar} />}
        </>
      )}
    </Pagina>
  );
}

export function TelaPedidos() {
  const d = useIgreja();
  const pendentes = d.pessoas.filter((p) => p.situacao === "pendente");
  return (
    <Pagina d={d} titulo="Pedidos e convites" sobre="Quem quer entrar e o código que você passa para quem vai entrar.">
      {(igreja) => (
        <>
          <Secao titulo={`Pedidos de entrada${pendentes.length ? ` (${pendentes.length})` : ""}`}>
            {pendentes.length ? (
              <ul className="pessoas">
                {pendentes.map((p) => (
                  <li key={p.id}>
                    <div>
                      <strong>{p.ficha?.nome_completo || nomeDe(p)}</strong>
                      <span className="discreto">
                        {[p.email, p.ficha && formatarCelular(p.ficha.celular), nomeDaCongregacao(igreja, p.congregacao_id)].filter(Boolean).join(" · ")}, pediu em {dataCurta.format(new Date(p.entrou_em))}
                      </span>
                      {d.pessoas.some((x) => !x.email && x.congregacao_id === p.congregacao_id && semAcento(x.ficha?.nome_completo ?? x.nome) === semAcento(p.ficha?.nome_completo ?? p.nome)) && (
                        <span className="aviso">Já existe um cadastro com este nome, feito pela secretaria. Se for a mesma pessoa, recuse este pedido, abra o cadastro em Pessoas e mande o link para criar a conta. Assim ela não fica repetida.</span>
                      )}
                      {p.ficha ? <span className="discreto">{enderecoEmLinha(p.ficha)}</span> : <span className="discreto">Ainda preenchendo a ficha.</span>}
                    </div>
                    {d.pode.aprova(p.congregacao_id) ? <div className="pessoas-acoes">
                      <Confirmar rotulo="Recusar" pergunta={`Recusar o pedido de ${nomeDe(p)}? A conta será apagada.`} aoConfirmar={() => d.fazer(() => api.recusarPessoa(p.id))} />
                      <button type="button" className="botao principal" disabled={!p.ficha} onClick={() => void d.fazer(() => api.editarPessoa(p.id, { situacao: "ativo" }))}>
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
          <Secao titulo="Convidar pessoas">
            <ol className="convite-passos">
              <li><strong>Você envia o link</strong> da congregação da pessoa. O código já vai dentro dele.</li>
              <li><strong>A pessoa abre e se cadastra:</strong> preenche os dados e cria a própria senha.</li>
              <li><strong>O pedido aparece nesta tela,</strong> com o nome dela, e a liderança aprova.</li>
            </ol>
            <p className="discreto">Cada código é de uma congregação, e não de uma pessoa: use o mesmo para todos de lá.</p>
            {soNaRede(location.hostname) && <p className="aviso">O app ainda está num endereço interno. O link só abre em aparelhos ligados ao Wi-Fi desta rede.</p>}
            <ul className="convites">
              {igreja.congregacoes.filter((c) => c.convite).map((c) => (
                <Convite key={c.id} nome={c.nome} codigo={c.convite!} aoTrocar={() => d.fazer(() => api.novoConvite(c.id))} />
              ))}
            </ul>
          </Secao>
        </>
      )}
    </Pagina>
  );
}

export function TelaListas() {
  const d = useIgreja();
  return (
    <Pagina d={d} titulo="Listas e aniversários" sobre="Para imprimir ou levar para a planilha.">
      {(igreja) => <Relatorios pessoas={d.pessoas.filter((p) => p.situacao !== "pendente")} igreja={igreja} />}
    </Pagina>
  );
}

// ── Administração ───────────────────────────────────────────────────────────

export function TelaCongregacoes() {
  const d = useIgreja();
  return (
    <Pagina d={d} titulo="Congregações" sobre="A sede e as congregações da igreja." acoes={<NovoNome rotulo="Nova congregação" aoCriar={(nome) => d.fazer(() => api.novaCongregacao(nome))} />}>
      {(igreja) => (
        <table className="tabela">
          <thead><tr><th>Congregação</th><th>Dirigente</th><th>Pessoas</th><th><span className="so-leitor">Ações</span></th></tr></thead>
          <tbody>
            {igreja.congregacoes.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.nome}</strong>{c.sede && <span className="etiqueta">Sede</span>}</td>
                <td data-rotulo="Dirigente">{c.dirigente ?? <span className="discreto">Sem dirigente</span>}</td>
                <td data-rotulo="Pessoas">{c.pessoas}</td>
                <td className="tabela-acoes">
                  <Renomear atual={c.nome} aoSalvar={(nome) => d.fazer(() => api.renomearCongregacao(c.id, nome))} />
                  {!c.sede && <Confirmar rotulo="Excluir" pergunta={`Excluir ${c.nome}?`} aoConfirmar={() => d.fazer(() => api.excluirCongregacao(c.id))} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Pagina>
  );
}

export function TelaTermo() {
  return <main className="pagina pagina-larga igreja"><SecaoTermo /></main>;
}
export function TelaHistorico() {
  const d = useIgreja();
  return (
    <Pagina d={d} titulo="Histórico de mudanças" sobre="Quem aprovou, nomeou, suspendeu ou mudou o site, e quando.">
      {(igreja) => <Historico igreja={igreja} />}
    </Pagina>
  );
}
export function TelaDadosDaIgreja() {
  const d = useIgreja();
  return (
    <Pagina d={d} titulo="Dados da igreja">
      {(igreja) => (
        <>
          <Secao titulo="Nome da igreja">
            <div className="itens-igreja">
              <span><strong>{igreja.igreja.nome}</strong></span>
              <Renomear atual={igreja.igreja.nome} aoSalvar={(nome) => d.fazer(() => api.renomearIgreja(nome))} />
            </div>
          </Secao>
          <SecaoCopia />
          <PassarPresidencia pessoas={d.pessoas} eu={d.conta.id} />
        </>
      )}
    </Pagina>
  );
}

/** O código é da congregação, e não de uma pessoa: o mesmo serve para todos os que vão entrar nela. */
function Convite({ nome, codigo, aoTrocar }: { nome: string; codigo: string; aoTrocar: () => void }) {
  const link = `${location.origin}/?convite=${codigo}`;
  const [aviso, setAviso] = useState("");
  const [comQr, setComQr] = useState(false);
  const qr = useMemo(() => (comQr ? renderSVG(link, { border: 2 }) : ""), [comQr, link]);
  const mensagem = `A paz do Senhor! Para fazer o seu cadastro na igreja (${nome}), abra este link e preencha os seus dados: ${link}`;
  return (
    <li className="convite">
      <span className="discreto">{nome}</span>
      <strong className="codigo">{codigo}</strong>
      <div className="pessoas-acoes">
        <a className="botao principal" href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noreferrer">Enviar pelo WhatsApp</a>
        <button type="button" className="botao" onClick={() => void copiar(link).then((deu) => setAviso(deu ? "Link copiado. Agora é só colar na conversa." : `Copie este link: ${link}`))}>Copiar link</button>
        <button type="button" className="botao" aria-expanded={comQr} onClick={() => setComQr(!comQr)}>QR Code</button>
        <Confirmar rotulo="Trocar código" pergunta="Trocar o código? O atual deixa de valer, e quem ainda não usou precisa receber o novo." aoConfirmar={aoTrocar} />
      </div>
      <p className="convite-aviso" role="status">{aviso}</p>
      {comQr && (
        <div className="convite-qr">
          <div className="qr" role="img" aria-label={`QR Code do cadastro em ${nome}`} dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="discreto">A pessoa aponta a câmera do celular, e o cadastro abre com o código já preenchido.</p>
        </div>
      )}
    </li>
  );
}

function ListaDePessoas({ pessoas, igreja, eu, recarregar, aberta, setAberta }: {
  aberta: string | undefined;
  setAberta: (id: string | undefined) => void;
  pessoas: Pessoa[];
  igreja: Igreja;
  eu: Conta;
  recarregar: () => void;
}) {
  const pode = acessoDe(eu);
  const [filtro, setFiltro] = useState("");
  const [busca, setBusca] = useState("");
  const [encerradas, setEncerradas] = useState(false);
  const congregacoes = [...new Set(pessoas.map((p) => p.congregacao_id))];
  const termo = semAcento(busca.trim());
  const digitos = busca.replace(/\D/g, "");
  const vistas = pessoas.filter(
    (p) =>
      (!filtro || p.congregacao_id === filtro) &&
      (p.situacao === "desativado") === encerradas &&
      (!termo ||
        semAcento(`${p.nome} ${p.ficha?.nome_completo ?? ""} ${p.email ?? ""}`).includes(termo) ||
        (digitos.length >= 3 && (p.ficha?.celular ?? "").includes(digitos))),
  );
  const quantasEncerradas = pessoas.filter((p) => p.situacao === "desativado").length;
  const pessoa = pessoas.find((p) => p.id === aberta);
  return (
    <>
      <div className="busca-pessoas">
        <input type="search" aria-label="Buscar pessoa" placeholder="Buscar por nome, e-mail ou celular" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {congregacoes.length > 1 && (
          <select aria-label="Congregação" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todas as congregações</option>
            {igreja.congregacoes.filter((c) => congregacoes.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        )}
        {quantasEncerradas > 0 && (
          <select aria-label="Situação" value={encerradas ? "s" : ""} onChange={(e) => setEncerradas(e.target.value === "s")}>
            <option value="">Membros</option>
            <option value="s">Membresia encerrada ({quantasEncerradas})</option>
          </select>
        )}
      </div>
      {!vistas.length ? <p className="discreto">Ninguém encontrado.</p> : (
        <table className="tabela">
          <thead>
            <tr><th>Nome</th><th>Cargo e funções</th>{congregacoes.length > 1 && <th>Congregação</th>}<th>Situação</th><th><span className="so-leitor">Ações</span></th></tr>
          </thead>
          <tbody>
            {vistas.map((p) => {
              const funcoes = p.funcoes.filter((f) => NOMES_DAS_FUNCOES[f.funcao] !== p.cargo).map((f) => descreverFuncao(funcaoComNomes(igreja, f), false));
              return (
                <tr key={p.id}>
                  <td><span className="nome-com-foto"><Retrato src={enderecoDaFoto(p)} nome={nomeDe(p)} /><strong>{nomeDe(p)}</strong></span></td>
                  <td>{[p.cargo, ...funcoes].join(" · ")}</td>
                  {congregacoes.length > 1 && <td>{nomeDaCongregacao(igreja, p.congregacao_id)}</td>}
                  <td>
                    {p.situacao === "bloqueado" ? <span className="etiqueta alerta">Suspenso</span>
                      : p.saida_motivo ? `Saiu: ${MOTIVOS_DE_SAIDA[p.saida_motivo].toLowerCase()}${p.saida_em ? ` em ${dataCurta.format(new Date(`${p.saida_em}T12:00`))}` : ""}`
                        : !p.email ? <span className="etiqueta">Sem conta no app</span> : !p.ficha ? <span className="etiqueta alerta">Sem ficha</span> : <span className="etiqueta">Ativo</span>}
                  </td>
                  <td className="tabela-acoes"><button type="button" className="botao" aria-label={`Abrir ${nomeDe(p)}`} onClick={() => setAberta(p.id)}>Abrir</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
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
    </>
  );
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** A ficha na janela da pessoa: contatos para quem cuida do cadastro, e a correção. */
function FichaDaPessoa({ pessoa, podeCorrigir, recarregar }: { pessoa: Pessoa; podeCorrigir: boolean; recarregar: () => void }) {
  const [corrigindo, setCorrigindo] = useState(false);
  const f = pessoa.ficha;
  if (!f) return <p className="aviso">A pessoa ainda não preencheu a ficha. Ela preenche ao entrar no app.</p>;
  if (corrigindo) {
    return (
      <section className="ficha-pessoa">
        <h3>Corrigir a ficha</h3>
        <p className="discreto">O termo continua sendo da pessoa. A correção fica no histórico, sem os valores.</p>
        <FormularioFicha
          inicial={f}
          livre={!pessoa.email}
          rotulo="Salvar a correção"
          aoSalvar={async (dados) => {
            await api.corrigirFicha(pessoa.id, dados);
            setCorrigindo(false);
            recarregar();
          }}
        />
        <button type="button" className="botao-texto" onClick={() => setCorrigindo(false)}>Cancelar a correção</button>
      </section>
    );
  }
  const data = (d: string | null) => d && dataLonga.format(new Date(`${d}T12:00`));
  const extras = [
    f.nascimento && `Nascimento: ${data(f.nascimento)}`,
    f.estado_civil && ESTADOS_CIVIS[f.estado_civil],
    f.conversao && `Conversão: ${data(f.conversao)}`,
    f.batismo && `Batismo: ${data(f.batismo)}${f.igreja_batismo ? ` (${f.igreja_batismo})` : ""}`,
    f.membresia && `Membro desde ${data(f.membresia)}`,
    f.forma_recepcao && `Recebido(a) por ${FORMAS_DE_RECEPCAO[f.forma_recepcao].toLowerCase()}`,
  ].filter(Boolean);
  return (
    <section className="ficha-pessoa">
      <p><strong>{f.nome_completo}</strong></p>
      {f.celular && <p><a href={`tel:+55${f.celular}`}>{formatarCelular(f.celular)}</a> · <a href={`https://wa.me/55${f.celular}`} target="_blank" rel="noreferrer">WhatsApp</a></p>}
      {enderecoEmLinha(f) && <p className="discreto">{enderecoEmLinha(f)}</p>}
      {extras.length > 0 && <p className="discreto">{extras.join(" · ")}</p>}
      {podeCorrigir && <button type="button" className="botao" onClick={() => setCorrigindo(true)}>Corrigir a ficha</button>}
    </section>
  );
}
const dataLonga = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Abre uma página só com a tabela e chama a impressão (ou "Salvar como PDF"). */
export function imprimir(titulo: string, subtitulo: string, cabecalho: string[], linhas: string[][]) {
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const janela = window.open("", "_blank");
  if (!janela) return;
  janela.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>body{font:12pt/1.4 Georgia,serif;margin:1.5cm;color:#111}h1{font-size:16pt;margin:0}p{margin:.2rem 0 1rem;color:#444}
table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #999;padding:.45rem .3rem;text-align:left;vertical-align:top}
th{font-size:10pt;text-transform:uppercase;letter-spacing:.04em}td.assinatura{width:40%}</style></head><body>
<h1>${esc(titulo)}</h1><p>${esc(subtitulo)}</p><table><thead><tr>${cabecalho.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>
${linhas.map((l) => `<tr>${l.map((c, i) => `<td${cabecalho[i] === "Assinatura" ? ' class="assinatura"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("\n")}
</tbody></table></body></html>`);
  janela.document.close();
  janela.focus();
  janela.print();
}

/** Planilha com ";" e a marca de UTF-8, como o Excel em português abre sem estragar os acentos. */
export function baixarCsv(nome: string, cabecalho: string[], linhas: string[][]) {
  // Um texto que começa com "=" ou "+" viraria fórmula ao abrir a planilha; o apóstrofo o mantém como texto.
  const seguro = (t: string) => (/^[=+@\t\r]|^-(?![\d,]+$)/.test(t) ? `'${t}` : t);
  const celula = (bruto: string, t = seguro(bruto)) => (/[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
  const texto = "\ufeff" + [cabecalho, ...linhas].map((l) => l.map((t) => celula(t)).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
  a.download = nome;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Aniversariantes do mês e as listas do rol, para imprimir ou levar para a planilha. */
function Relatorios({ pessoas, igreja }: { pessoas: Pessoa[]; igreja: Igreja }) {
  const [mes, setMes] = useState(new Date().getMonth());
  const membros = pessoas
    .filter((p) => p.situacao !== "desativado")
    .sort((a, b) => (a.ficha?.nome_completo || nomeDe(a)).localeCompare(b.ficha?.nome_completo || nomeDe(b), "pt-BR"));
  const nome = (p: Pessoa) => p.ficha?.nome_completo || nomeDe(p);
  const variasCongregacoes = new Set(membros.map((p) => p.congregacao_id)).size > 1;
  // As crianças não têm ficha: a data delas está na família.
  const [semFicha, setSemFicha] = useState<{ id: string; nome: string; nascimento: string; celular: string }[]>([]);
  useEffect(() => {
    const controle = new AbortController();
    api.familias(controle.signal).then(
      ({ familias }) => setSemFicha(familias.flatMap((f) => f.pessoas.flatMap((p, i) => (!p.usuario_id && p.nascimento ? [{ id: `${f.id}-${i}`, nome: `${p.nome} (${f.nome})`, nascimento: p.nascimento, celular: "" }] : [])))),
      () => undefined,
    );
    return () => controle.abort();
  }, []);
  const aniversariantes = [...membros.map((p) => ({ id: p.id, nome: nome(p), nascimento: p.ficha?.nascimento ?? "", celular: p.ficha?.celular ?? "" })), ...semFicha]
    .filter((p) => Number(p.nascimento.slice(5, 7)) === mes + 1)
    .sort((a, b) => a.nascimento.slice(8).localeCompare(b.nascimento.slice(8)));
  const onde = variasCongregacoes ? "Todas as congregações que você acompanha" : nomeDaCongregacao(igreja, membros[0]?.congregacao_id ?? null);
  const hoje = dataLonga.format(new Date());
  const linhaMembro = (p: Pessoa) => [
    nome(p), p.cargo, ...(variasCongregacoes ? [nomeDaCongregacao(igreja, p.congregacao_id)] : []),
    p.ficha ? formatarCelular(p.ficha.celular) : "", p.ficha ? enderecoEmLinha(p.ficha) : "",
  ];
  const cabecalhoMembros = ["Nome", "Cargo", ...(variasCongregacoes ? ["Congregação"] : []), "Celular", "Endereço"];
  return (
    <>
      <div className="relatorio">
        <div className="itens-igreja">
          <span><strong>Aniversariantes de</strong></span>
          <select aria-label="Mês" value={mes} onChange={(e) => setMes(Number(e.target.value))}>
            {MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
          {aniversariantes.length > 0 && (
            <button
              type="button"
              className="botao"
              onClick={() => imprimir(`Aniversariantes de ${MESES[mes]}`, onde, ["Dia", "Nome", "Celular"],
                aniversariantes.map((p) => [p.nascimento.slice(8), p.nome, formatarCelular(p.celular)]))}
            >
              Imprimir
            </button>
          )}
        </div>
        {aniversariantes.length ? (
          <ul className="aniversariantes">
            {aniversariantes.map((p) => (
              <li key={p.id}>
                <strong>{Number(p.nascimento.slice(8))}</strong> {p.nome}
                {p.celular && <>{" · "}<a href={`https://wa.me/55${p.celular}`} target="_blank" rel="noreferrer">{formatarCelular(p.celular)}</a></>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="discreto">Ninguém com aniversário em {MESES[mes]} (só aparece quem informou a data de nascimento).</p>
        )}
      </div>
      <div className="relatorio">
        <p><strong>Rol de membros</strong> <span className="discreto">· {membros.length} {membros.length === 1 ? "pessoa" : "pessoas"}</span></p>
        <div className="pessoas-acoes">
          <button type="button" className="botao" onClick={() => imprimir("Rol de membros", `${onde} · ${hoje}`, cabecalhoMembros, membros.map(linhaMembro))}>
            Imprimir a lista
          </button>
          <button type="button" className="botao" onClick={() => baixarCsv("rol-de-membros.csv", [...cabecalhoMembros, "E-mail", "Situação"],
            membros.map((p) => [...linhaMembro(p), p.email ?? "", p.situacao === "bloqueado" ? "suspenso" : "ativo"]))}>
            Baixar planilha
          </button>
          <button type="button" className="botao" onClick={() => imprimir("Lista de assinatura", `${onde} · ${hoje}`, ["Nome", "Assinatura"],
            membros.filter((p) => p.situacao === "ativo").map((p) => [nome(p), ""]))}>
            Lista de assinatura
          </button>
        </div>
        <p className="discreto">A planilha e a lista impressa têm dados pessoais: guarde com cuidado e não compartilhe em grupos.</p>
      </div>
    </>
  );
}

/** O termo de consentimento da igreja. Trocar o texto pede um novo aceite de todos. */
function SecaoTermo() {
  const [texto, setTexto] = useState<string>();
  const [editando, setEditando] = useState(false);
  const [erro, setErro] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  useEffect(() => void api.minhaFicha().then((d) => setTexto(d.termo), (e) => setErro(textoDoErro(e))), []);
  return (
    <>
      <Topo
        titulo="Termo de consentimento"
        sobre="É o texto que cada pessoa aceita ao preencher a ficha. Ao trocar, todos são lembrados de aceitar de novo."
        acoes={!editando && texto !== undefined && <button type="button" className="botao principal" onClick={() => setEditando(true)}>Editar</button>}
      />
      {!editando && texto !== undefined && <p className="termo-texto">{texto}</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {editando && texto !== undefined && (
        <form className="formulario" onSubmit={(e) => { e.preventDefault(); setConfirmando(true); }}>
          <textarea aria-label="Texto do termo" rows={14} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={10000} />
          {texto !== TERMO_NOVO && <p className="discreto">Há um texto sugerido que também fala da foto, da família, das crianças e da Escola Bíblica. <button type="button" className="botao-texto" onClick={() => setTexto(TERMO_NOVO)}>Pôr o texto sugerido aqui</button> Nada muda até você salvar.</p>}
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => location.reload()}>Cancelar</button>
            <button className="botao principal">Salvar o termo</button>
          </div>
        </form>
      )}
      {confirmando && (
        <Dialogo rotulo="Salvar o termo" aoFechar={() => setConfirmando(false)}>
          <p>Salvar o termo novo? Todas as pessoas, você também, vão ver um lembrete no início para ler e aceitar o termo novo.</p>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setConfirmando(false)}>Cancelar</button>
            <button
              type="button"
              className="botao principal"
              onClick={() => {
                setConfirmando(false);
                api.salvarTermo(texto!).then(() => location.reload(), (e) => setErro(textoDoErro(e)));
              }}
            >
              Salvar
            </button>
          </div>
        </Dialogo>
      )}
    </>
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
  const [encerrando, setEncerrando] = useState(false);
  const [motivo, setMotivo] = useState<MotivoSaida | "">("");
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
    <Dialogo rotulo={nomeDe(pessoa)} classe="dialogo-ficha" aoFechar={aoFechar}>
      <h2>{nomeDe(pessoa)}</h2>
      <p className="discreto">{pessoa.email ?? "Sem conta no app: cadastro feito pela secretaria."}</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <FotoNoCadastro src={enderecoDaFoto(pessoa)} nome={nomeDe(pessoa)} aoMudar={(propria || mudaCadastro) && pessoa.situacao !== "desativado" ? async (dados) => { await api.mudarFoto(pessoa.id, dados); recarregar(); } : undefined} deOutro={!propria} />
      <FichaDaPessoa pessoa={pessoa} podeCorrigir={mudaCadastro} recarregar={recarregar} />
      {pessoa.situacao !== "desativado" && (
        <div className="pessoas-acoes">
          <Link className="botao" to={`/familias?pessoa=${pessoa.id}`}>Família</Link>
          <Link className="botao" to={`/documentos?pessoa=${pessoa.id}`}>Fazer um documento</Link>
        </div>
      )}
      {encerrando && (
        <form
          className="formulario encerrar"
          onSubmit={(e) => {
            e.preventDefault();
            if (motivo) void fazer(() => api.editarPessoa(pessoa.id, { situacao: "desativado", motivo_saida: motivo }), true);
          }}
        >
          <p>A pessoa deixa de entrar no app e perde as funções. A ficha continua guardada no rol, com o motivo.</p>
          <div>
            <label htmlFor="p-motivo">Motivo da saída</label>
            <select id="p-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoSaida | "")} required>
              <option value="">Escolha</option>
              {Object.entries(MOTIVOS_DE_SAIDA).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setEncerrando(false)}>Cancelar</button>
            <button className="botao perigo" disabled={ocupado || !motivo}>Encerrar membresia</button>
          </div>
        </form>
      )}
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
          {suspende && pessoa.situacao === "desativado" && (
            <button type="button" className="botao afastado" disabled={ocupado} onClick={() => void fazer(() => api.editarPessoa(pessoa.id, { situacao: "ativo" }), true)}>
              Reativar membresia
            </button>
          )}
          {suspende && pessoa.situacao !== "desativado" && (
            <>
              <button
                type="button"
                className="botao afastado"
                disabled={ocupado}
                onClick={() => void fazer(() => api.editarPessoa(pessoa.id, { situacao: pessoa.situacao === "bloqueado" ? "ativo" : "bloqueado" }), true)}
              >
                {pessoa.situacao === "bloqueado" ? "Devolver o acesso" : "Suspender o acesso"}
              </button>
              {!encerrando && <button type="button" className="botao" disabled={ocupado} onClick={() => setEncerrando(true)}>Encerrar membresia</button>}
            </>
          )}
          <button type="button" className="botao" onClick={aoFechar}>Fechar</button>
          <button className="botao principal" disabled={ocupado}>Salvar</button>
        </div>
      </form>
      {!propria && pessoa.funcoes.every((f) => pode.nomeia(f.funcao, f.congregacao_id, pessoa.id)) && <LinkDeSenha pessoa={pessoa} />}
      {!pessoa.email && mudaCadastro && (
        <section className="ficha-pessoa">
          <h3>Cadastro feito por engano</h3>
          <p className="discreto">Apaga o cadastro, com a família, a presença e a foto. Para quem saiu da igreja, use “Encerrar membresia”.</p>
          <Confirmar rotulo="Apagar o cadastro" pergunta={`Apagar o cadastro de ${nomeDe(pessoa)}? Não dá para desfazer.`} aoConfirmar={() => void fazer(() => api.excluirCadastro(pessoa.id), true)} />
        </section>
      )}
      {!propria && pode.presidente && pessoa.duas_etapas && <EtapasDaPessoa pessoa={pessoa} />}
      <Funcoes pessoa={pessoa} igreja={igreja} pode={pode} ocupado={ocupado} fazer={fazer} />
    </Dialogo>
  );
}

/** Para quem esqueceu a senha, ou ainda não tem conta. O link abre a conta: só vai para a própria pessoa. */
function LinkDeSenha({ pessoa }: { pessoa: Pessoa }) {
  const [link, setLink] = useState("");
  const [erro, setErro] = useState("");
  const [copiou, setCopiou] = useState(false);
  const nova = !pessoa.email;
  const validade = nova ? "7 dias" : "24 horas";
  const mensagem = `A paz do Senhor! Para criar a sua ${nova ? "conta" : "senha nova"} no app da igreja, abra este link: ${link} Ele vale por ${validade} e só pode ser usado uma vez.`;
  return (
    <section className="ficha-pessoa">
      <h3>{nova ? "Usar o app" : "Esqueceu a senha"}</h3>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {link ? (
        <>
          {soNaRede(location.hostname) && <p className="aviso">O link só abre em aparelhos ligados ao Wi-Fi desta rede.</p>}
          <p>Mande este link só para a própria pessoa. Vale por {validade}, uma vez só.</p>
          <input aria-label={nova ? "Link para criar a conta" : "Link de senha nova"} readOnly value={link} onFocus={(e) => e.target.select()} />
          <div className="pessoas-acoes">
            {pessoa.ficha?.celular && <a className="botao principal" href={`https://wa.me/55${pessoa.ficha.celular}?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noreferrer">Enviar pelo WhatsApp</a>}
            <button type="button" className="botao" onClick={() => void copiar(link).then(setCopiou)}>{copiou ? "Link copiado" : "Copiar link"}</button>
          </div>
        </>
      ) : (
        <>
          <p className="discreto">{nova ? "Quando a pessoa quiser usar o app, mande um link. Ela põe o e-mail e a senha, e este mesmo cadastro passa a ser dela." : "Gere um link para a pessoa criar outra senha. Fica no histórico quem gerou."}</p>
          <button type="button" className="botao" onClick={() => void api.linkDeSenha(pessoa.id).then(({ codigo }) => { setLink(`${location.origin}/senha-nova#${codigo}`); setErro(""); }, (e) => setErro(textoDoErro(e)))}>{nova ? "Gerar link para criar a conta" : "Gerar link de senha nova"}</button>
        </>
      )}
    </section>
  );
}

/** Para quem perdeu o celular e os códigos de reserva. Só o pastor presidente vê. */
function EtapasDaPessoa({ pessoa }: { pessoa: Pessoa }) {
  const [feito, setFeito] = useState(false);
  const [erro, setErro] = useState("");
  return (
    <section className="ficha-pessoa">
      <h3>Entrada em duas etapas</h3>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {feito ? <p role="status">Desligada. Agora a pessoa entra só com a senha e pode ligar de novo na tela Conta.</p> : (
        <>
          <p className="discreto">Esta pessoa entra com a senha e um número do celular. Desligue só se ela perdeu o celular e os códigos de reserva, e confirme com ela antes.</p>
          <Confirmar rotulo="Desligar as duas etapas" pergunta="Desligar as duas etapas desta pessoa? A conta dela fica protegida só pela senha." aoConfirmar={() => void api.tirarDuasEtapasDe(pessoa.id).then(() => { setFeito(true); setErro(""); }, (e) => setErro(textoDoErro(e)))} />
        </>
      )}
    </section>
  );
}

/** Quando foi a última cópia de segurança. Só aparece onde há cópia automática. */
function SecaoCopia() {
  const [copia, setCopia] = useState<CopiaDeSeguranca>();
  useEffect(() => {
    const controle = new AbortController();
    api.copiaDeSeguranca(controle.signal).then(setCopia, () => {});
    return () => controle.abort();
  }, []);
  if (!copia?.automatica) return null;
  const { ultima } = copia;
  return (
    <Secao titulo="Cópia de segurança">
      {ultima && <p>Última cópia: <strong>{dataHora.format(new Date(ultima.em))}</strong> ({(ultima.tamanho / 1_048_576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB)</p>}
      {copiaAtrasada(copia)
        ? <p className="aviso">{ultima ? "A cópia está atrasada." : "Ainda não há nenhuma cópia."} Avise quem cuida do servidor.</p>
        : <p className="discreto">O servidor copia tudo sozinho, todo dia: cadastro, finanças, pregações e site.</p>}
    </Secao>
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
  useEffect(() => {
    const controle = new AbortController();
    api.auditoria(controle.signal).then(setRegistros, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, []);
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
      case "situacao":
        if (d.para === "desativado") return `encerrou a membresia de ${quem} (${MOTIVOS_DE_SAIDA[d.motivo as MotivoSaida]?.toLowerCase() ?? "sem motivo"})`;
        if (d.para === "ativo") return d.de === "pendente" ? `aprovou a entrada de ${quem}` : d.de === "desativado" ? `reativou a membresia de ${quem}` : `devolveu o acesso de ${quem}`;
        return `suspendeu ${quem}`;
      case "foto": return `colocou a foto de ${quem}`;
      case "foto_tirada": return `tirou a foto de ${quem}`;
      case "ficha": return `corrigiu a ficha de ${quem} (${(d.campos as string[]).join(", ").replace(/_/g, " ")})`;
      case "link_de_senha": return `gerou um link de senha nova para ${quem}`;
      case "senha_pelo_link": return "criou uma senha nova pelo link";
      case "conta_criada": return "criou a conta pelo link da secretaria";
      case "cadastro": return `cadastrou ${quem}, sem conta no app${lugar(d) ? ` (${lugar(d)})` : ""}`;
      case "cadastro_apagado": return `apagou um cadastro sem conta${lugar(d) ? ` (${lugar(d)})` : ""}`;
      case "importacao": return `trouxe ${String(d.quantos)} pessoas de uma planilha${lugar(d) ? ` (${lugar(d)})` : ""}`;
      case "ata_fechada": return `fechou a ata nº ${String(d.numero)}${lugar(d) ? ` (${lugar(d)})` : ""}`;
      case "ata_reaberta": return `reabriu a ata nº ${String(d.numero)}${lugar(d) ? ` (${lugar(d)})` : ""}`;
      case "bem_baixa": return `deu baixa no bem nº ${String(d.numero)}, ${String(d.nome)}: “${String(d.motivo)}”`;
      case "bem_volta": return `desfez a baixa do bem nº ${String(d.numero)}, ${String(d.nome)}`;
      case "duas_etapas_ligadas": return "ligou a entrada em duas etapas";
      case "duas_etapas_desligadas": return "desligou a própria entrada em duas etapas";
      case "duas_etapas_tiradas": return `desligou a entrada em duas etapas de ${quem}`;
      case "site_publicou": return `publicou no site: ${String(d.pagina)}`;
      case "site_tirou_do_ar": return `tirou do ar no site: ${String(d.pagina)}`;
      case "site_excluiu": return `excluiu do site: ${String(d.pagina)}`;
      case "site_aparencia": return "mudou a aparência, o cabeçalho ou o rodapé do site";
      case "visitante_excluido": return `apagou o cadastro de um visitante${lugar(d) ? ` (${lugar(d)})` : ""}`;
      case "documento_cancelado": return `cancelou o documento nº ${String(d.numero)}${lugar(d) ? ` (${lugar(d)})` : ""}`;
      case "termo": return "trocou o termo de consentimento";
      case "caixa_fechado": return `fechou o caixa de ${nomeDoMes(String(d.mes))} (${dinheiro(Number(d.saldo_final))})`;
      case "caixa_aprovado": return `aprovou o fechamento de ${nomeDoMes(String(d.mes))}`;
      case "caixa_reaberto": return `reabriu o caixa de ${nomeDoMes(String(d.mes))}: “${String(d.justificativa)}”`;
      case "estorno": return `estornou “${String(d.descricao)}” (${dinheiro(Number(d.valor))})`;
      case "repasse": return `repassou ${dinheiro(Number(d.valor))} de ${String(d.de)} para ${String(d.para)}`;
      case "conta_aprovada": return `aprovou a conta “${String(d.descricao)}” (${dinheiro(Number(d.valor))})`;
      case "conta_recusada": return `recusou a conta “${String(d.descricao)}” (${dinheiro(Number(d.valor))})`;
      case "conta_cancelada": return `cancelou a conta “${String(d.descricao)}” (${dinheiro(Number(d.valor))})`;
      case "retirada_por_desativacao": return `tirou as funções de ${quem} ao encerrar a membresia`;
      case "transferencia": return `transferiu ${quem} de ${nomeDaCongregacao(igreja, d.de as string)} para ${nomeDaCongregacao(igreja, d.para as string)}`;
      case "presidencia": return `passou a presidência para ${quem}`;
      case "recusa": return "recusou um pedido de entrada";
      default: return r.acao;
    }
  };
  return (
    <>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {registros && (registros.length ? (
        <ul className="historico">
          {registros.map((r, i) => (
            <li key={i}>
              <span className="discreto">{dataHora.format(new Date(r.em))}</span> {r.acao === "exclusao" ? "Uma pessoa excluiu a própria conta, a pedido dela." : <><strong>{r.autor ?? "Alguém"}</strong> {frase(r)}</>}
            </li>
          ))}
        </ul>
      ) : <p className="discreto">Nada ainda.</p>)}
    </>
  );
}
const dataHora = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** O pastor presidente passa a função para outra pessoa ativa. */
function PassarPresidencia({ pessoas, eu }: { pessoas: Pessoa[]; eu: string }) {
  const [escolhida, setEscolhida] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState("");
  const candidatas = pessoas.filter((p) => p.id !== eu && p.situacao === "ativo" && p.email);
  const nome = candidatas.find((p) => p.id === escolhida);
  return (
    <Secao titulo="Pastor presidente">
      <p className="discreto">Ao passar a presidência, você continua na igreja com o cargo de Pastor, sem as permissões de presidente.</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="itens-igreja">
        <select aria-label="Novo pastor presidente" value={escolhida} onChange={(e) => setEscolhida(e.target.value)}>
          <option value="">Escolha quem assume</option>
          {candidatas.map((p) => <option key={p.id} value={p.id}>{nomeDe(p)}</option>)}
        </select>
        <button type="button" className="botao" disabled={!escolhida} onClick={() => setConfirmando(true)}>Passar a presidência</button>
      </div>
      {confirmando && nome && (
        <Dialogo rotulo="Passar a presidência" aoFechar={() => setConfirmando(false)}>
          <p>Passar a presidência para <strong>{nomeDe(nome)}</strong>? Só essa pessoa poderá devolvê-la.</p>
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
