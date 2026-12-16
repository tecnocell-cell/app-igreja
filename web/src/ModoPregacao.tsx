import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { obterMensagem } from "./acervo";
import { ErroApi, textoDoErro, type MensagemCompleta, type Topico } from "./api";
import { separarReferencias } from "./biblia";
import { Dialogo, Icone } from "./componentes";
import { FaixaTelao, JanelaTelao, proximoSlide, useTelao } from "./ControleTelao";
import { DURACAO_MAX, formatarTempo, useCronometro, type Fase } from "./cronometro";
import { PainelBiblia } from "./PainelBiblia";
import { aguardarSalvamentos } from "./salvamento";
import { useTelaAcesa } from "./telaAcesa";
import { TextoFormatado } from "./TextoFormatado";

const LETRAS = [0.8, 1, 1.2, 1.45, 1.75];
const CHAVE_LETRA = "pregador:letra";
const CHAVE_TELA = "pregador:tela-clara";

const secoes = [
  { campo: "observacao", rotulo: "Observação" },
  { campo: "aplicacao", rotulo: "Aplicação" },
  { campo: "ilustracao", rotulo: "Ilustração" },
  { campo: "notas", rotulo: "Notas" },
] as const;

const avisosDaFase: Record<Fase, string> = {
  normal: "",
  alerta: "Passou da metade",
  critico: "Hora de concluir",
  estouro: "Tempo esgotado",
};

function useLetra() {
  const [letra, setLetra] = useState(() => {
    const salva = Number(localStorage.getItem(CHAVE_LETRA) ?? 1);
    return LETRAS[salva] ? salva : 1;
  });
  const mudar = (nova: number) => {
    setLetra(nova);
    try {
      localStorage.setItem(CHAVE_LETRA, String(nova));
    } catch {
      // Sem armazenamento, a escolha vale só até fechar.
    }
  };
  return [letra, mudar] as const;
}

// Os números são o que fica guardado no aparelho.
const TELAS = [
  { valor: "0", nome: "Escura", classe: "tema-escuro" },
  { valor: "2", nome: "Preta", classe: "tema-escuro tema-preto" },
  { valor: "1", nome: "Clara", classe: "tema-claro" },
];

/** O púlpito começa escuro: numa igreja à meia-luz, uma tela branca ilumina o rosto e cansa a vista. */
function useCorDaTela() {
  const [tela, setTela] = useState(() => {
    const salva = localStorage.getItem(CHAVE_TELA);
    return TELAS.find((t) => t.valor === salva) ?? TELAS[0]!;
  });
  const mudar = (nova: (typeof TELAS)[number]) => {
    setTela(nova);
    try {
      localStorage.setItem(CHAVE_TELA, nova.valor);
    } catch {
      // Sem armazenamento, a escolha vale só até fechar.
    }
  };
  return [tela, mudar] as const;
}

const atalhos = [
  ["→ ou Espaço", "Avançar"],
  ["←", "Voltar"],
  ["B ou ponto", "Tela preta no telão"],
  ["C", "Iniciar ou pausar o cronômetro"],
  ["T", "Lista de tópicos"],
  ["V", "Bíblia"],
];

const horaCerta = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
function useHora() {
  const [hora, setHora] = useState(() => horaCerta.format(new Date()));
  useEffect(() => {
    const relogio = setInterval(() => setHora(horaCerta.format(new Date())), 1000);
    return () => clearInterval(relogio);
  }, []);
  return hora;
}

export function ModoPregacao({ id }: { id: string }) {
  const [mensagem, setMensagem] = useState<MensagemCompleta>();
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    aguardarSalvamentos()
      .then(() => obterMensagem(id, controle.signal))
      .then(
        (r) => !controle.signal.aborted && setMensagem(r.dados),
        (e) => {
          if (controle.signal.aborted) return;
          setErro(e instanceof ErroApi && e.status === 404 ? "Esta mensagem não existe mais." : textoDoErro(e));
        },
      );
    return () => controle.abort();
  }, [id, tentativa]);

  if (mensagem?.topicos.length) return <Pulpito mensagem={mensagem} />;

  return (
    <main className="pagina vazio">
      {mensagem ? (
        <>
          <h1>Esta mensagem ainda não tem tópicos</h1>
          <Link className="botao principal" to={`/mensagens/${id}`}>Adicionar tópicos</Link>
        </>
      ) : erro ? (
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
          <Link className="botao" to="/mensagens">Ver mensagens</Link>
        </>
      ) : (
        <p className="discreto">Carregando…</p>
      )}
    </main>
  );
}

type Janela = { tipo: "biblia"; referencia?: string } | { tipo: "ajustes" } | { tipo: "topicos" } | { tipo: "telao" };

function Pulpito({ mensagem }: { mensagem: MensagemCompleta }) {
  const { topicos } = mensagem;
  // O tópico fica também no endereço, para a página voltar ao mesmo lugar se recarregar. Quem manda
  // é o estado: o roteador atualiza com baixa prioridade, e toques rápidos se perderiam.
  const [parametros, setParametros] = useSearchParams();
  const [atual, setAtual] = useState(() => {
    const pedido = Math.trunc(Number(parametros.get("topico"))) || 1;
    return Math.min(Math.max(1, pedido), topicos.length) - 1;
  });
  const topico = topicos[atual]!;

  const cronometro = useCronometro(mensagem.id, mensagem.duracao_minutos);
  const [letra, setLetra] = useLetra();
  const [tela, setTela] = useCorDaTela();
  const hora = useHora();
  const [janela, setJanela] = useState<Janela>();
  const [resta, setResta] = useState({ acima: false, abaixo: false });
  const rolagem = useRef<HTMLElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);
  useTelaAcesa();
  const telao = useTelao(mensagem.id, mensagem.slides);
  const { mostrarTopico } = telao;
  const slideSeguinte = proximoSlide(telao, topico.id);

  const irPara = useCallback(
    (indice: number) => {
      setAtual(indice);
      setParametros({ topico: String(indice + 1) }, { replace: true });
      mostrarTopico(topicos[indice]!.id);
    },
    [setParametros, mostrarTopico, topicos],
  );

  const medir = useCallback(() => {
    const el = rolagem.current;
    if (!el) return;
    const acima = el.scrollTop > 4;
    const abaixo = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
    setResta((r) => (r.acima === acima && r.abaixo === abaixo ? r : { acima, abaixo }));
  }, []);

  useLayoutEffect(() => {
    rolagem.current?.scrollTo(0, 0);
    medir();
  }, [topico.id, medir]);

  useEffect(() => {
    const observador = new ResizeObserver(medir);
    observador.observe(rolagem.current!);
    observador.observe(conteudo.current!);
    return () => observador.disconnect();
  }, [medir]);

  // Um tópico maior que a tela avança uma tela por vez antes de passar ao próximo.
  const passo = useCallback(
    (sentido: 1 | -1) => {
      const el = rolagem.current!;
      const temMais =
        sentido === 1 ? el.scrollTop + el.clientHeight < el.scrollHeight - 4 : el.scrollTop > 4;
      if (temMais) {
        // Repete um pouco do fim da tela anterior, para não perder a linha. Sem animação:
        // toques seguidos no meio dela se perderiam.
        el.scrollBy(0, sentido * el.clientHeight * 0.85);
        medir();
      } else if (sentido === 1 && slideSeguinte) {
        // Com um passador na mão, esta é a única forma de chegar ao segundo slide do tópico.
        telao.mostrar({ tipo: "slide", slide_id: slideSeguinte.id });
      } else if (topicos[atual + sentido]) {
        irPara(atual + sentido);
      }
    },
    [atual, topicos, irPara, medir, slideSeguinte, telao.mostrar],
  );

  const aoTeclar = useRef<(e: KeyboardEvent) => void>(undefined);
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => aoTeclar.current?.(e);
    window.addEventListener("keydown", ouvir);
    return () => window.removeEventListener("keydown", ouvir);
  }, []);
  // Layout effect: duas teclas seguidas veem sempre o estado mais novo.
  useLayoutEffect(() => {
    const acoes: Record<string, () => void> = {
      // O botão de tela preta dos passadores envia "b" ou ".".
      b: () => telao.apagar(!telao.apagado),
      ".": () => telao.apagar(!telao.apagado),
      c: cronometro.alternar,
      t: () => setJanela({ tipo: "topicos" }),
      v: () => setJanela({ tipo: "biblia" }),
    };
    // PageUp e PageDown são as teclas que os passadores de slide enviam.
    aoTeclar.current = (e) => {
      if (document.querySelector("dialog[open]") || e.ctrlKey || e.altKey || e.metaKey) return;
      const acao = acoes[e.key.toLowerCase()];
      if (acao) {
        e.preventDefault();
        if (!e.repeat) acao();
        return;
      }
      const sentido =
        e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && e.target === document.body)
          ? 1
          : e.key === "ArrowLeft" || e.key === "PageUp"
            ? -1
            : undefined;
      if (!sentido) return;
      e.preventDefault();
      // Segurar a tecla atravessaria a mensagem inteira em um segundo.
      if (!e.repeat) passo(sentido);
    };
  });

  const nomeDe = (t: Topico, i: number) => t.titulo || `Tópico ${i + 1}`;
  const proximo = topicos[atual + 1];
  const { fase, contando, decorridoMs, duracaoMin } = cronometro;
  const tempo = formatarTempo(decorridoMs, duracaoMin);
  const fechar = () => setJanela(undefined);

  return (
    <div className={`pulpito ${tela.classe}`} style={{ "--letra": LETRAS[letra] } as React.CSSProperties}>
      <header className="pulpito-topo">
        <Link className="botao-icone" to={`/mensagens/${mensagem.id}`} aria-label="Sair do Modo Pregação">
          <Icone nome="fechar" />
        </Link>
        <button
          type="button"
          className={`tempo fase-${fase}${contando ? "" : " parado"}`}
          onClick={cronometro.alternar}
          aria-label={`${contando ? "Pausar" : "Iniciar"} cronômetro`}
        >
          <Icone nome={contando ? "pausar" : "iniciar"} />
          <span className="tempo-numero" role="timer">{tempo}</span>
          <span className="tempo-aviso">
            {avisosDaFase[fase] || (contando ? "restantes" : decorridoMs ? "pausado" : "iniciar")}
          </span>
        </button>
        <div className="pulpito-botoes">
          <button type="button" className="botao-icone" onClick={() => setJanela({ tipo: "telao" })} aria-label="Telão">
            <Icone nome="telao" />
          </button>
          <button type="button" className="botao-icone" onClick={() => setJanela({ tipo: "ajustes" })} aria-label="Ajustes de tempo e letra">
            <Icone nome="ajustes" />
          </button>
        </div>
        <div className="progresso" aria-hidden="true">
          <div
            className={`fase-${fase}`}
            style={{ transform: `scaleX(${Math.min(1, decorridoMs / (duracaoMin * 60_000))})` }}
          />
        </div>
        <span className="so-leitor" role="status">{avisosDaFase[fase]}</span>
        <FaixaTelao telao={telao} topicoId={topico.id} aoAbrir={() => setJanela({ tipo: "telao" })} />
      </header>

      <main className="pulpito-texto" ref={rolagem} onScroll={medir} tabIndex={-1}>
        <div ref={conteudo} key={topico.id}>
          <div className="pulpito-onde">
            <button type="button" className="pulpito-posicao" onClick={() => setJanela({ tipo: "topicos" })}>
              Tópico {atual + 1} de {topicos.length} <Icone nome="descer" />
            </button>
            <time>{hora}</time>
          </div>
          <h1>{nomeDe(topico, atual)}</h1>
          {topico.versiculo_base && (
            <div className="pulpito-versiculos">
              {separarReferencias(topico.versiculo_base).map(({ rotulo, referencia }, i) => (
                <button
                  key={i}
                  type="button"
                  className="botao pulpito-versiculo"
                  onClick={() => setJanela({ tipo: "biblia", referencia })}
                >
                  <Icone nome="biblia" /> {rotulo}
                </button>
              ))}
            </div>
          )}
          {topico.frase_chave.trim() && (
            <p className="pulpito-frase"><mark>{topico.frase_chave}</mark></p>
          )}
          {secoes.map(({ campo, rotulo }) =>
            topico[campo].trim() ? (
              <section key={campo} className={`pulpito-${campo}`}>
                {/* A observação é o corpo da pregação: dispensa rótulo. */}
                <h2 className={campo === "observacao" ? "so-leitor" : undefined}>{rotulo}</h2>
                <TextoFormatado texto={topico[campo]} />
              </section>
            ) : null,
          )}
        </div>
      </main>

      <nav className="pulpito-navegacao" aria-label="Tópicos">
        <button type="button" className="botao" onClick={() => passo(-1)} disabled={atual === 0 && !resta.acima}>
          <Icone nome={resta.acima ? "subir" : "voltar"} /> Voltar
        </button>
        <button type="button" className="botao" onClick={() => setJanela({ tipo: "biblia" })}>
          <Icone nome="biblia" /> Bíblia
        </button>
        <button type="button" className="botao principal" onClick={() => passo(1)} disabled={!proximo && !resta.abaixo && !slideSeguinte}>
          <span className="pulpito-proximo">
            {resta.abaixo ? "Continuar" : slideSeguinte ? "Próximo slide" : proximo ? nomeDe(proximo, atual + 1) : "Fim"}
          </span>
          {(resta.abaixo || slideSeguinte || proximo) && <Icone nome={resta.abaixo ? "descer" : "avancar"} />}
        </button>
      </nav>

      {janela?.tipo === "biblia" && (
        <PainelBiblia
          referencia={janela.referencia}
          aoFechar={fechar}
          noTelao={telao.referencia}
          aoProjetar={telao.ativo ? telao.mostrarVersiculo : undefined}
        />
      )}

      {janela?.tipo === "telao" && <JanelaTelao telao={telao} topicoId={topico.id} aoFechar={fechar} />}

      {janela?.tipo === "topicos" && (
        <Dialogo rotulo="Ir para o tópico" aoFechar={fechar}>
          <h2>Ir para o tópico</h2>
          <ol className="pulpito-lista">
            {topicos.map((t, i) => (
              <li key={t.id}>
                <button
                  type="button"
                  aria-current={i === atual ? "step" : undefined}
                  onClick={() => {
                    irPara(i);
                    fechar();
                  }}
                >
                  <span className="topico-numero">{i + 1}</span> {nomeDe(t, i)}
                </button>
              </li>
            ))}
          </ol>
        </Dialogo>
      )}

      {janela?.tipo === "ajustes" && (
        <Dialogo rotulo="Ajustes" aoFechar={fechar}>
          <h2>Ajustes</h2>
          <div className="ajuste" role="group" aria-label="Duração">
            <span>Duração</span>
            <button type="button" className="botao" disabled={duracaoMin <= 1} onClick={() => cronometro.ajustarDuracao(duracaoMin - 5)} aria-label="Menos 5 minutos">−5</button>
            <output>{duracaoMin} min</output>
            <button type="button" className="botao" disabled={duracaoMin >= DURACAO_MAX} onClick={() => cronometro.ajustarDuracao(duracaoMin + 5)} aria-label="Mais 5 minutos">+5</button>
          </div>
          <div className="ajuste" role="group" aria-label="Tamanho da letra">
            <span>Letra</span>
            <button type="button" className="botao" disabled={letra === 0} onClick={() => setLetra(letra - 1)} aria-label="Diminuir letra">A−</button>
            <output>{Math.round(LETRAS[letra]! * 100)}%</output>
            <button type="button" className="botao" disabled={letra === LETRAS.length - 1} onClick={() => setLetra(letra + 1)} aria-label="Aumentar letra">A+</button>
          </div>
          <div className="ajuste ajuste-tela" role="group" aria-label="Cor da tela">
            <span>Tela</span>
            {TELAS.map((t) => (
              <button key={t.valor} type="button" className="botao" aria-pressed={t === tela} onClick={() => setTela(t)}>{t.nome}</button>
            ))}
          </div>
          <details className="teclas">
            <summary>Teclado e passador de slides</summary>
            <dl>
              {atalhos.map(([tecla, faz]) => (
                <div key={tecla}><dt>{tecla}</dt><dd>{faz}</dd></div>
              ))}
            </dl>
          </details>
          <div className="dialogo-acoes">
            <button type="button" className="botao" disabled={!decorridoMs && !contando} onClick={cronometro.zerar}>Zerar cronômetro</button>
            <button type="button" className="botao principal" onClick={fechar}>Pronto</button>
          </div>
        </Dialogo>
      )}
    </div>
  );
}
