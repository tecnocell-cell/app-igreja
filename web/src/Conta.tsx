import { createContext, useCallback, useContext, useEffect, useId, useState, Fragment, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { guardadoNoAparelho } from "./acervo";
import { acessoDe, descreverFuncao } from "./acessos";
import { JanelaMinhaFicha, TelaFicha } from "./Ficha";
import { aoPerderSessao, api, definirConta, semServidor, textoDoErro, type Conta, type SituacaoConta } from "./api";
import { Dialogo, Icone } from "./componentes";
import { desligarLembretes } from "./lembretes";
import { local } from "./local";
import { aguardarSalvamentos, enviarGuardados } from "./salvamento";
import { Marca, recarregarSite, SiteIgreja, useTituloDaIgreja } from "./Site";
import { VersaoNova } from "./VersaoNova";

const CHAVE_ABAS = "pregador:conta";
const ContaAtual = createContext<Conta | undefined>(undefined);

/** Quem está conectado. Só dentro de ExigeConta, onde a conta já está ativa. */
export const useConta = () => useContext(ContaAtual)!;
/** Pregadores, dirigentes e o pastor presidente: as ferramentas de preparo. */
export const podePreparar = (conta: Conta) => acessoDe(conta).prepara;
/** Secretaria e quem dirige: aprovar entradas e cuidar das pessoas. */
export const cuidaDePessoas = (conta: Conta) => acessoDe(conta).cuidaDePessoas;

/** O código pode vir no link de convite: /?convite=ABCD2345. */
const conviteDoLink = () => new URLSearchParams(location.search).get("convite") ?? "";

/** Avisa as outras abas de quem está conectado (ver o ouvinte de "storage"). */
function avisarAbas(id: string) {
  try {
    localStorage.setItem(CHAVE_ABAS, id);
  } catch {
    // Sem armazenamento, as outras abas descobrem na próxima chamada ao servidor.
  }
}

const CONTA_GUARDADA = "conta";

/** Prepara o aparelho para esta conta. As cópias de outra pessoa saem antes de qualquer tela abrir. */
async function assumirConta(conta: Conta) {
  const antes = await local.lerValor<Conta>(CONTA_GUARDADA);
  if (antes?.id !== conta.id) await local.limpar();
  await local.guardarValor(CONTA_GUARDADA, conta);
  definirConta(conta);
}

/** Pergunta ao servidor quem está conectado. Sem ele, vale a última conta usada neste aparelho. */
async function descobrirConta(): Promise<SituacaoConta> {
  try {
    const situacao = await api.situacaoConta();
    if (situacao.conta) await assumirConta(situacao.conta);
    else await local.limpar();
    return situacao;
  } catch (erro) {
    const conta = semServidor(erro) ? await local.lerValor<Conta>(CONTA_GUARDADA) : undefined;
    if (!conta) throw erro;
    definirConta(conta);
    return { conta, primeira: false };
  }
}

/** Só mostra o app para quem entrou. Sem login, a tela de entrar ocupa o mesmo endereço. */
export function ExigeConta({ children }: { children: ReactNode }) {
  const [situacao, setSituacao] = useState<SituacaoConta>();
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [expirou, setExpirou] = useState(false);
  const [entradas, setEntradas] = useState(0);
  const caminho = useLocation().pathname;
  // No púlpito e no telão, nada aparece por cima.
  const pregando = caminho.endsWith("/pregar") || caminho === "/telao";
  const conta = situacao?.conta;

  useEffect(() => {
    let saiu = false;
    descobrirConta().then(
      (s) => !saiu && setSituacao(s),
      (e) => !saiu && setErro(textoDoErro(e)),
    );
    return () => void (saiu = true);
  }, [tentativa]);

  useEffect(() => aoPerderSessao(() => setExpirou(true)), []);

  useEffect(() => {
    if (!conta) return;
    avisarAbas(conta.id);
    // Outra aba saiu ou trocou de conta: o que está nesta tela não é mais de quem está conectado.
    const aoMudar = (e: StorageEvent) => {
      if (e.key === CHAVE_ABAS && e.newValue !== conta.id && !pregando) location.reload();
    };
    window.addEventListener("storage", aoMudar);
    return () => window.removeEventListener("storage", aoMudar);
  }, [conta, pregando]);

  useEffect(() => {
    if (!conta) return;
    // Instalado, o app pede ao navegador para não apagar as cópias quando faltar espaço.
    if (matchMedia("(display-mode: standalone)").matches) void navigator.storage?.persist?.();
    const enviar = () => {
      if (document.visibilityState === "visible") void enviarGuardados();
    };
    enviar();
    const relogio = setInterval(enviar, 30_000);
    window.addEventListener("online", enviar);
    document.addEventListener("visibilitychange", enviar);
    return () => {
      clearInterval(relogio);
      window.removeEventListener("online", enviar);
      document.removeEventListener("visibilitychange", enviar);
    };
  }, [conta]);

  const entrou = useCallback(async (nova: Conta) => {
    await assumirConta(nova);
    recarregarSite();
    setSituacao((s) => s && { ...s, conta: nova });
    setExpirou(false);
    setEntradas((n) => n + 1);
  }, []);

  if (!situacao) {
    return (
      <main className="pagina vazio">
        {erro ? (
          <>
            <h1>{erro}</h1>
            <button
              type="button"
              className="botao principal"
              onClick={() => {
                setErro("");
                setTentativa((n) => n + 1);
              }}
            >
              Tentar de novo
            </button>
          </>
        ) : (
          <p className="discreto">Carregando…</p>
        )}
      </main>
    );
  }

  // Visitantes caem no site da igreja; a área de membros fica em /entrar.
  if (!conta && caminho === "/" && !situacao.primeira && !conviteDoLink()) return <SiteIgreja />;
  if (!conta) return <TelaEntrar situacao={situacao} aoEntrar={entrou} />;
  const v = conta.vinculo;
  // A ficha faz parte do pedido de entrada. Quem já foi aceito entra direto, e o início lembra da ficha.
  if (v?.situacao === "pendente" && !v.ficha_completa) return <TelaFicha conta={conta} aoSair={() => void sairDaConta().catch((e) => alert(textoDoErro(e)))} />;
  if (v?.situacao !== "ativo") return <TelaEspera conta={conta} />;

  return (
    <ContaAtual value={conta}>
      {/* Entrar de novo remonta a tela: ao sair, ela envia o que faltava salvar; ao voltar, carrega tudo. */}
      <Fragment key={entradas}>{children}</Fragment>
      {/* A tela continua montada atrás, com o que ainda não foi salvo. Se for fechada, volta na próxima
          recusa do servidor. No púlpito, nada interrompe. */}
      {expirou && !pregando && (
        <Dialogo rotulo="Entre de novo" aoFechar={() => setExpirou(false)}>
          <h2>Entre de novo</h2>
          <p>Sua conexão com a conta terminou. O que você escreveu continua aqui e será salvo em seguida.</p>
          <Formulario modo="entrar" emailFixo={conta.email} aoEntrar={entrou} />
          <button type="button" className="botao-texto" onClick={() => location.assign("/")}>Usar outra conta</button>
        </Dialogo>
      )}
    </ContaAtual>
  );
}

async function sairDaConta() {
  await api.sair();
  await local.limpar();
  avisarAbas("");
  location.assign("/entrar");
}

/** Quem pediu para entrar e ainda não foi aprovado, ou foi suspenso. */
function TelaEspera({ conta }: { conta: Conta }) {
  const saida = useEnvio();
  const v = conta.vinculo;
  return (
    <main className="pagina entrada">
      <p className="entrada-marca"><Marca nome={v?.igreja.nome} /></p>
      {v?.situacao === "bloqueado" ? (
        <>
          <h1>Acesso suspenso</h1>
          <p>O acesso de {conta.email} {v && `à ${v.congregacao.nome}`} está suspenso. Fale com o pastor da sua congregação.</p>
        </>
      ) : v?.situacao === "desativado" ? (
        <>
          <h1>Membresia encerrada</h1>
          <p>A membresia de {conta.email} em {v.congregacao.nome} foi encerrada. Se for um engano, fale com a secretaria da igreja.</p>
        </>
      ) : (
        <>
          <h1>Quase lá</h1>
          <p>
            Seu pedido para entrar {v ? <>em <strong>{v.congregacao.nome}</strong> ({v.igreja.nome})</> : "na igreja"} foi enviado. Assim que o
            pastor aprovar, o app abre para você.
          </p>
        </>
      )}
      {saida.erro && <p className="aviso" role="alert">{saida.erro}</p>}
      <div className="dialogo-acoes">
        <button type="button" className="botao" disabled={saida.enviando} onClick={() => saida.enviar(undefined, sairDaConta)}>Sair</button>
        <button type="button" className="botao principal" onClick={() => location.reload()}>Já fui aprovado</button>
      </div>
    </main>
  );
}

function TelaEntrar({ situacao, aoEntrar }: { situacao: SituacaoConta; aoEntrar: (conta: Conta) => Promise<void> }) {
  const [modo, setModo] = useState<Modo>(situacao.primeira || conviteDoLink() ? "criar" : "entrar");
  const [ajuda, setAjuda] = useState(false);
  const criando = modo === "criar";
  useTituloDaIgreja("Área de membros");
  return (
    <div className="entrada-tela">
    <aside className="entrada-cena">
      <p className="entrada-sobre">Área de membros</p>
      <p>Avisos, agenda, a Bíblia e o preparo das mensagens, num só lugar.</p>
    </aside>
    <main className="pagina entrada">
      <p className="entrada-marca">
        {situacao.primeira ? <span className="marca"><img className="emblema" src="/icone.svg" alt="" /> Pregador</span> : <Marca />}
      </p>
      <h1>{criando ? "Criar conta" : "Entrar"}</h1>
      {!criando && <p className="discreto">Para membros, obreiros, pregadores, líderes e pastores que já têm conta.</p>}
      {situacao.primeira && criando && (
        <p className="discreto">Esta é a primeira conta: ela cria a igreja e fica com a presidência. O código de instalação aparece no servidor, quando o app é ligado. Se já havia mensagens neste sistema, elas ficam com você.</p>
      )}
      {!situacao.primeira && criando && (
        <p className="discreto">Use o código de convite que o pastor da sua congregação passar. Depois de criar a conta, espere ele aprovar.</p>
      )}
      <Formulario key={modo} modo={modo} primeira={situacao.primeira} aoEntrar={aoEntrar} />
      <button type="button" className="botao-texto" onClick={() => setModo(criando ? "entrar" : "criar")}>
        {criando ? "Já tenho conta: entrar" : "Sou novo: fazer meu cadastro"}
      </button>
      {!criando && (
        <button type="button" className="botao-texto" aria-expanded={ajuda} onClick={() => setAjuda(!ajuda)}>
          Esqueci a senha
        </button>
      )}
      {!criando && ajuda && (
        <p className="discreto">Peça uma senha nova a quem cuida do sistema. Suas mensagens continuam guardadas.</p>
      )}
      {!situacao.primeira && (
        <div className="entrada-rodape">
          <Link to="/"><Icone nome="voltar" /> Voltar ao site</Link>
        </div>
      )}
      <VersaoNova />
    </main>
    </div>
  );
}

type Modo = "entrar" | "criar";

function Formulario({ modo, emailFixo, primeira = false, aoEntrar }: {
  modo: Modo;
  emailFixo?: string;
  primeira?: boolean;
  aoEntrar: (conta: Conta) => Promise<void>;
}) {
  const [email, setEmail] = useState(emailFixo ?? "");
  const [senha, setSenha] = useState("");
  const [convite, setConvite] = useState(conviteDoLink);
  const [igreja, setIgreja] = useState("");
  const [nome, setNome] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  const id = useId();
  const criando = modo === "criar";

  return (
    <form
      className="formulario"
      onSubmit={(e) =>
        enviar(e, async () =>
          aoEntrar(await (criando ? api.criarConta(email, senha, primeira ? { igreja, nome, convite } : { convite, nome }) : api.entrar(email, senha))),
        )
      }
    >
      {criando && primeira && (
        <div>
          <label htmlFor={`${id}-igreja`}>Nome da igreja</label>
          <input id={`${id}-igreja`} maxLength={120} required autoComplete="organization" value={igreja} onChange={(e) => setIgreja(e.target.value)} />
        </div>
      )}
      {criando && (
        <div>
          <label htmlFor={`${id}-nome`}>Seu nome</label>
          <input id={`${id}-nome`} maxLength={100} required autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
      )}
      {criando && (
        <div>
          <label htmlFor={`${id}-convite`}>{primeira ? "Código de instalação" : "Código de convite"}</label>
          <input
            id={`${id}-convite`}
            className="codigo"
            maxLength={40}
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={convite}
            onChange={(e) => setConvite(e.target.value)}
          />
        </div>
      )}
      <div>
        <label htmlFor={`${id}-email`}>E-mail</label>
        <input
          id={`${id}-email`}
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          maxLength={254}
          required
          readOnly={emailFixo !== undefined}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <CampoSenha rotulo="Senha" nova={criando} valor={senha} aoMudar={setSenha} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button className="botao principal" disabled={enviando}>{criando ? "Criar conta" : "Entrar"}</button>
    </form>
  );
}

function CampoSenha({ rotulo, nova, valor, aoMudar }: {
  rotulo: string;
  nova: boolean;
  valor: string;
  aoMudar: (valor: string) => void;
}) {
  const [visivel, setVisivel] = useState(false);
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-senha">
        <input
          id={id}
          type={visivel ? "text" : "password"}
          name={nova ? "nova-senha" : "senha"}
          autoComplete={nova ? "new-password" : "current-password"}
          autoCapitalize="none"
          spellCheck={false}
          minLength={nova ? 8 : undefined}
          maxLength={200}
          required
          aria-describedby={nova ? `${id}-dica` : undefined}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
        />
        <button type="button" className="botao" aria-pressed={visivel} aria-label="Mostrar senha" onClick={() => setVisivel(!visivel)}>
          {visivel ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      {nova && <p id={`${id}-dica`} className="discreto dica">Pelo menos 8 caracteres.</p>}
    </div>
  );
}

function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  async function enviar(evento: FormEvent | undefined, acao: () => Promise<void>) {
    evento?.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro("");
    try {
      await acao();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setEnviando(false);
    }
  }
  return { enviando, erro, enviar };
}

function descreverGuardado({ mensagens, biblia }: { mensagens: number; biblia: boolean }) {
  const partes = [
    mensagens > 0 && (mensagens === 1 ? "1 mensagem" : `${mensagens} mensagens`),
    biblia && "a Bíblia inteira",
  ].filter(Boolean);
  return partes.length
    ? `Guardado neste aparelho para usar sem internet: ${partes.join(" e ")}.`
    : "Nada guardado ainda neste aparelho para usar sem internet.";
}

export function JanelaConta({ aoFechar }: { aoFechar: () => void }) {
  const conta = useContext(ContaAtual)!;
  const v = conta.vinculo;
  const [trocando, setTrocando] = useState(false);
  const [trocou, setTrocou] = useState(false);
  const [ficha, setFicha] = useState(false);
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const troca = useEnvio();
  const saida = useEnvio();
  const [guardado, setGuardado] = useState<Awaited<ReturnType<typeof guardadoNoAparelho>>>();
  useEffect(() => void guardadoNoAparelho().then(setGuardado), []);

  return (
    <Dialogo rotulo="Conta" aoFechar={aoFechar}>
      <h2>Conta</h2>
      {conta.nome && <p><strong>{conta.nome}</strong></p>}
      <p>{conta.email}</p>
      {v && (
        <p className="discreto">
          {v.cargo} em {v.congregacao.nome}, {v.igreja.nome}.
          {v.funcoes.some((f) => f.funcao !== "presidente") && (
            <><br />{v.funcoes.filter((f) => f.funcao !== "presidente").map((f) => descreverFuncao(f)).join("; ")}.</>
          )}
        </p>
      )}
      {trocando ? (
        <form
          className="formulario"
          onSubmit={(e) =>
            troca.enviar(e, async () => {
              await api.trocarSenha(atual, nova);
              setTrocando(false);
              setTrocou(true);
            })
          }
        >
          {/* Para o gerenciador de senhas saber de qual conta é a senha nova. */}
          <input type="email" name="email" autoComplete="username" value={conta.email} readOnly hidden />
          <CampoSenha rotulo="Senha atual" nova={false} valor={atual} aoMudar={setAtual} />
          <CampoSenha rotulo="Senha nova" nova valor={nova} aoMudar={setNova} />
          {troca.erro && <p className="aviso" role="alert">{troca.erro}</p>}
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setTrocando(false)}>Cancelar</button>
            <button className="botao principal" disabled={troca.enviando}>Trocar senha</button>
          </div>
        </form>
      ) : (
        <>
          {trocou && <p role="status">Senha trocada. Os outros aparelhos precisam entrar de novo.</p>}
          {guardado && <p className="discreto">{descreverGuardado(guardado)}</p>}
          {saida.erro && <p className="aviso" role="alert">{saida.erro}</p>}
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={aoFechar}>Fechar</button>
            {v && <button type="button" className="botao" onClick={() => setFicha(true)}>Minha ficha</button>}
            <button
              type="button"
              className="botao"
              onClick={() => {
                setAtual("");
                setNova("");
                setTrocou(false);
                setTrocando(true);
              }}
            >
              Trocar senha
            </button>
            <button
              type="button"
              className="botao"
              disabled={saida.enviando}
              onClick={() =>
                saida.enviar(undefined, async () => {
                  await aguardarSalvamentos();
                  // Quem sair não recebe mais, neste aparelho, os lembretes desta conta.
                  await desligarLembretes().catch(() => {});
                  await api.sair();
                  await local.limpar();
                  avisarAbas("");
                  // Recarregar tira da memória os dados de quem saiu.
                  location.assign("/");
                })
              }
            >
              Sair
            </button>
          </div>
        </>
      )}
      {ficha && <JanelaMinhaFicha aoFechar={() => setFicha(false)} />}
    </Dialogo>
  );
}
