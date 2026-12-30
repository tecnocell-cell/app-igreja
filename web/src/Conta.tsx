import { createContext, useCallback, useContext, useEffect, useId, useState, Fragment, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { guardadoNoAparelho } from "./acervo";
import { acessoDe, descreverFuncao } from "./acessos";
import { ACEITE, FormularioFicha, JanelaMinhaFicha, TelaFicha, Termo } from "./Ficha";
import { aoPerderSessao, api, definirConta, ErroApi, FALTA_CODIGO, semServidor, textoDoErro, type Conta, type SituacaoConta } from "./api";
import { Dialogo, Icone } from "./componentes";
import { local } from "./local";
import { avisarAbas, CHAVE_ABAS, sairDaConta } from "./sair";
import { enviarChamadas } from "./chamadas";
import { enviarGuardados } from "./salvamento";
import { Marca, recarregarSite, SiteIgreja, useTituloDaIgreja } from "./Site";
import { VersaoNova } from "./VersaoNova";

const ContaAtual = createContext<Conta | undefined>(undefined);

/** Quem está conectado. Só dentro de ExigeConta, onde a conta já está ativa. */
export const useConta = () => useContext(ContaAtual)!;
/** Pregadores, dirigentes e o pastor presidente: as ferramentas de preparo. */
export const podePreparar = (conta: Conta) => acessoDe(conta).prepara;
/** Quem liga o telão: quem prepara e o operador de mídia. */
export const podeProjetar = (conta: Conta) => acessoDe(conta).projeta;
/** Secretaria e quem dirige: aprovar entradas e cuidar das pessoas. */
export const cuidaDePessoas = (conta: Conta) => acessoDe(conta).cuidaDePessoas;

/** O código pode vir no link de convite: /?convite=ABCD2345. */
const conviteDoLink = () => new URLSearchParams(location.search).get("convite") ?? "";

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
  const visitando = !conta && caminho === "/" && !situacao?.primeira && !conviteDoLink();

  // O app só é guardado no aparelho de quem entra ou abre a tela de entrar, nunca no de quem só visita o site.
  const guardar = !!situacao && !visitando;
  useEffect(() => {
    if (guardar && import.meta.env.PROD) void navigator.serviceWorker?.register("/sw.js", { scope: "/" }).catch(() => {});
  }, [guardar]);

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
      if (document.visibilityState === "visible") {
        void enviarGuardados();
        void enviarChamadas();
      }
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
  if (visitando) return <SiteIgreja />;
  if (!conta) return <TelaEntrar situacao={situacao} aoEntrar={entrou} />;
  const v = conta.vinculo;
  // A ficha faz parte do pedido de entrada. Quem já foi aceito entra direto, e o início lembra da ficha.
  if (v?.situacao === "pendente" && !v.ficha_completa) return <TelaFicha conta={conta} aoSair={() => void sairParaEntrar().catch((e) => alert(textoDoErro(e)))} />;
  if (v?.situacao !== "ativo") return <TelaEspera conta={conta} />;
  if (caminho === "/" && conviteDoLink()) return <ConviteComContaAberta conta={conta} />;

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
          <Formulario emailFixo={conta.email} aoEntrar={entrou} />
          <button type="button" className="botao-texto" onClick={() => location.assign("/")}>Usar outra conta</button>
        </Dialogo>
      )}
    </ContaAtual>
  );
}

/** O link do convite aberto por quem já tem conta: sem explicação, parecia que o convite não funcionava. */
function ConviteComContaAberta({ conta }: { conta: Conta }) {
  const saida = useEnvio();
  return (
    <main className="pagina entrada">
      <p className="entrada-marca"><Marca nome={conta.vinculo?.igreja.nome} /></p>
      <h1>Este link é para quem ainda não tem cadastro</h1>
      <p>Neste aparelho já está aberta a conta de <strong>{conta.nome || conta.email}</strong>. Para ver o que a pessoa convidada vê, abra o link numa janela anônima.</p>
      {saida.erro && <p className="aviso" role="alert">{saida.erro}</p>}
      <div className="dialogo-acoes">
        <button type="button" className="botao" disabled={saida.enviando} onClick={() => saida.enviar(undefined, async () => { await sairDaConta(); location.reload(); })}>Sair e fazer outro cadastro</button>
        <Link className="botao principal" to="/" replace>Continuar na minha conta</Link>
      </div>
    </main>
  );
}

async function sairParaEntrar() {
  await sairDaConta();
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
        <button type="button" className="botao" disabled={saida.enviando} onClick={() => saida.enviar(undefined, sairParaEntrar)}>Sair</button>
        <button type="button" className="botao principal" onClick={() => location.reload()}>Já fui aprovado</button>
      </div>
    </main>
  );
}

function TelaEntrar({ situacao, aoEntrar }: { situacao: SituacaoConta; aoEntrar: (conta: Conta) => Promise<void> }) {
  const [criando, setCriando] = useState(situacao.primeira || !!conviteDoLink());
  const [ajuda, setAjuda] = useState(false);
  useTituloDaIgreja("Área de membros");
  if (criando) return <TelaCadastro primeira={situacao.primeira} aoEntrar={aoEntrar} aoVoltar={() => setCriando(false)} />;
  return (
    <div className="entrada-tela">
    <aside className="entrada-cena">
      <p className="entrada-sobre">Área de membros</p>
      <p>Avisos, agenda, a Bíblia e o preparo das mensagens, num só lugar.</p>
    </aside>
    <main className="pagina entrada">
      <p className="entrada-marca"><MarcaDaEntrada primeira={situacao.primeira} /></p>
      <h1>Entrar</h1>
      <p className="discreto">Para membros, obreiros, pregadores, líderes e pastores que já têm conta.</p>
      <Formulario aoEntrar={aoEntrar} />
      <button type="button" className="botao-texto" onClick={() => setCriando(true)}>Sou novo: fazer meu cadastro</button>
      <button type="button" className="botao-texto" aria-expanded={ajuda} onClick={() => setAjuda(!ajuda)}>
        Esqueci a senha
      </button>
      {ajuda && <p className="discreto">Peça à secretaria ou ao dirigente da sua congregação um link para criar outra senha. Tudo o que é seu continua guardado.</p>}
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

/** O link que a secretaria manda a quem esqueceu a senha. O código vem depois do #, e assim não passa pelo servidor nem fica nos registros. */
export function TelaSenhaNova() {
  const [codigo] = useState(() => location.hash.slice(1));
  const [dono, setDono] = useState<{ nome: string; email: string | null }>();
  const [email, setEmail] = useState("");
  const [recusado, setRecusado] = useState("");
  const [senha, setSenha] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  useTituloDaIgreja();
  useEffect(() => {
    api.donoDoLink(codigo).then(setDono, (e) => setRecusado(textoDoErro(e)));
  }, [codigo]);
  return (
    <main className="pagina entrada">
      <p className="entrada-marca"><Marca /></p>
      <h1>{dono && !dono.email ? "Criar a sua conta" : "Criar senha nova"}</h1>
      {recusado && (
        <>
          <p className="aviso" role="alert">{recusado}</p>
          <Link className="botao" to="/entrar">Ir para a tela de entrar</Link>
        </>
      )}
      {dono && (
        <>
          <p className="discreto">{!dono.email ? `${dono.nome}, a secretaria já fez o seu cadastro. Escolha o e-mail e a senha que vai usar para entrar.` : `${dono.nome ? `Para a conta de ${dono.nome}.` : "Para a sua conta."} Os outros aparelhos vão pedir a senha nova.`}</p>
          <form
            className="formulario"
            onSubmit={(e) => enviar(e, async () => {
              await api.senhaPeloLink(codigo, senha, dono.email ? undefined : email);
              // Recarregar troca de conta por inteiro, se outra estava aberta neste aparelho.
              location.replace("/entrar");
            })}
          >
            <CampoEmail valor={dono.email ?? email} fixo={!!dono.email} aoMudar={setEmail} />
            <CampoSenha rotulo={dono.email ? "Senha nova" : "Senha"} nova valor={senha} aoMudar={setSenha} />
            {erro && <p className="aviso" role="alert">{erro}</p>}
            <button className="botao principal" disabled={enviando}>Salvar e entrar</button>
          </form>
        </>
      )}
      {!dono && !recusado && <p className="discreto">Conferindo o link…</p>}
    </main>
  );
}

const MarcaDaEntrada = ({ primeira }: { primeira: boolean }) =>
  primeira ? <span className="marca"><img className="emblema" src="/icone.svg" alt="" /> App da igreja</span> : <Marca />;

type Convite = Awaited<ReturnType<typeof api.lerConvite>>;

/** A conta e a ficha de membro, num formulário só. O código vem primeiro: ele diz a congregação e traz o termo. */
function TelaCadastro({ primeira, aoEntrar, aoVoltar }: { primeira: boolean; aoEntrar: (conta: Conta) => Promise<void>; aoVoltar: () => void }) {
  const [codigo, setCodigo] = useState(conviteDoLink);
  const [convite, setConvite] = useState<Convite>();
  const [erroDoCodigo, setErroDoCodigo] = useState("");
  const [igreja, setIgreja] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const id = useId();
  const nomeDoCodigo = primeira ? "código de instalação" : "código de convite";
  const limpo = codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");

  // Oito letras é o tamanho de sempre; com a pausa, um código de outro tamanho também é conferido.
  useEffect(() => {
    setConvite(undefined);
    setErroDoCodigo("");
    if (!limpo) return;
    let saiu = false;
    const relogio = setTimeout(() => {
      api.lerConvite(limpo).then((c) => !saiu && setConvite(c), (e) => !saiu && setErroDoCodigo(textoDoErro(e)));
    }, limpo.length === 8 ? 0 : 1200);
    return () => {
      saiu = true;
      clearTimeout(relogio);
    };
  }, [limpo]);

  return (
    <main className="pagina entrada entrada-ficha">
      <p className="entrada-marca"><MarcaDaEntrada primeira={primeira} /></p>
      <h1>Fazer meu cadastro</h1>
      <p className="discreto">
        {primeira
          ? "Esta é a primeira conta: ela cria a igreja e fica com a presidência. O código de instalação aparece no servidor, quando o app é ligado. Se já havia mensagens neste sistema, elas ficam com você."
          : "Preencha os seus dados para pedir a entrada na igreja. Depois que a liderança aprovar, o app abre para você. Só a liderança que precisa vê os seus contatos."}
      </p>
      <button type="button" className="botao-texto" onClick={aoVoltar}>Já tenho conta: entrar</button>
      <FormularioFicha
        inicial={null}
        rotulo={primeira ? "Criar conta" : "Enviar cadastro"}
        espera={convite ? undefined : `Informe o ${nomeDoCodigo}, no começo do formulário, para ler o termo de consentimento e enviar.`}
        rodape={convite && ACEITE}
        termo={convite && <Termo texto={convite.termo} />}
        antes={
          <fieldset>
            <legend>Sua conta</legend>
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
                aria-describedby={`${id}-situacao`}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
              />
              <p id={`${id}-situacao`} className={erroDoCodigo ? "aviso" : "discreto dica"} role="status">
                {erroDoCodigo ||
                  (convite?.congregacao ? `Você vai entrar em ${convite.congregacao} (${convite.igreja}).`
                    : convite ? "Código conferido."
                      : primeira ? "Está no servidor, onde o app foi ligado." : "Quem passa o código é o pastor ou a secretaria da sua congregação.")}
              </p>
            </div>
            {primeira && (
              <div>
                <label htmlFor={`${id}-igreja`}>Nome da igreja</label>
                <input id={`${id}-igreja`} maxLength={120} required autoComplete="organization" value={igreja} onChange={(e) => setIgreja(e.target.value)} />
              </div>
            )}
            <CampoEmail valor={email} aoMudar={setEmail} />
            <CampoSenha rotulo="Crie uma senha" nova valor={senha} aoMudar={setSenha} />
          </fieldset>
        }
        aoSalvar={async (ficha) => aoEntrar(await api.criarConta(email, senha, { convite: limpo, ficha, ...(primeira && { igreja }) }))}
      />
    </main>
  );
}

function Formulario({ emailFixo, aoEntrar }: { emailFixo?: string; aoEntrar: (conta: Conta) => Promise<void> }) {
  const [email, setEmail] = useState(emailFixo ?? "");
  const [senha, setSenha] = useState("");
  /** Só existe depois que o servidor aceita a senha e pede a segunda etapa. */
  const [codigo, setCodigo] = useState<string>();
  const { enviando, erro, enviar } = useEnvio();
  const id = useId();
  async function entrar() {
    try {
      await aoEntrar(await api.entrar(email, senha, codigo));
    } catch (e) {
      if (!(e instanceof ErroApi) || e.status !== FALTA_CODIGO) throw e;
      setCodigo("");
    }
  }
  if (codigo !== undefined) {
    return (
      <form className="formulario" onSubmit={(e) => enviar(e, entrar)}>
        <div>
          <label htmlFor={id}>Código do aplicativo autenticador</label>
          <input id={id} className="codigo" autoFocus autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} minLength={6} maxLength={12} required
            aria-describedby={`${id}-dica`} value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          <p id={`${id}-dica`} className="discreto dica">São os 6 números que o aplicativo mostra agora no seu celular. Sem o celular, use um dos seus códigos de reserva.</p>
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <button className="botao principal" disabled={enviando}>Entrar</button>
        <button type="button" className="botao-texto" onClick={() => { setCodigo(undefined); setSenha(""); }}>Voltar</button>
      </form>
    );
  }
  return (
    <form className="formulario" onSubmit={(e) => enviar(e, entrar)}>
      <CampoEmail valor={email} fixo={emailFixo !== undefined} aoMudar={setEmail} />
      <CampoSenha rotulo="Senha" nova={false} valor={senha} aoMudar={setSenha} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <button className="botao principal" disabled={enviando}>Entrar</button>
    </form>
  );
}

function CampoEmail({ valor, fixo = false, aoMudar }: { valor: string; fixo?: boolean; aoMudar: (valor: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>E-mail</label>
      <input
        id={id}
        type="email"
        name="email"
        autoComplete="username"
        autoCapitalize="none"
        maxLength={254}
        required
        readOnly={fixo}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
      />
    </div>
  );
}

export function CampoSenha({ rotulo, nova, valor, aoMudar }: {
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

export function useEnvio() {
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

export function JanelaConta({ aoFechar, aoContar }: { aoFechar: () => void; aoContar?: () => void }) {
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
            <Link className="botao" to="/conta/seguranca" onClick={aoFechar}>Segurança</Link>
            {aoContar && <button type="button" className="botao" onClick={aoContar}>Contar um problema</button>}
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
                  await sairDaConta();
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
