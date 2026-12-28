import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { renderSVG } from "uqr";
import { api, aparelho, ErroApi, textoDoErro, type Conteudo, type Controle, type EstadoTelao, type SlideMensagem, type Verso } from "./api";
import { Dialogo, Icone } from "./componentes";
import { ouvirFluxo } from "./fluxo";
import { enderecoDaFoto, nomeDoSlide, Previa } from "./SlideTela";

const NOVA_TENTATIVA = 1500;

/** Um tópico com slides aparece pelo primeiro deles; sem slides, com o título e a frase-chave. */
function conteudoDoTopico(topico_id: string, slides: SlideMensagem[]): Conteudo {
  const primeiro = slides.find((s) => s.topico_id === topico_id);
  return primeiro ? { tipo: "slide", slide_id: primeiro.id } : { tipo: "topico", topico_id };
}

/** Comanda o telão a partir do Modo Pregação. Nada aqui pode travar ou atrasar o púlpito. */
/** Sem mensagem (`null`), comanda a projeção que estiver aberta, seja de qual mensagem for: é o caso dos hinos. */
export function useTelao(mensagemId: string | null, slides: SlideMensagem[]) {
  const [controle, setControle] = useState<Controle>();
  // O que foi pedido e o servidor ainda não confirmou. Na tela, vale sobre o que ele disse por último.
  const [pedido, setPedido] = useState<EstadoTelao>();
  const [fluxoAberto, setFluxoAberto] = useState(true);
  const [envioFalhou, setEnvioFalhou] = useState(false);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const ativo = !!controle && (mensagemId === null || controle.mensagem_id === mensagemId);
  const estado = pedido ?? controle;
  const atual = useRef({ ativo, estado });
  atual.current = { ativo, estado };
  const alvo = useRef<EstadoTelao>(undefined);
  const enviando = useRef(false);
  const montado = useRef(true);

  const receber = useCallback((novo: Controle) => {
    setControle((c) => (c && c.codigo === novo.codigo && novo.versao < c.versao ? { ...c, telas: novo.telas } : novo));
  }, []);
  const terminou = useCallback(() => {
    alvo.current = undefined;
    setPedido(undefined);
    setControle(undefined);
  }, []);

  // As fotos já ficam no aparelho quando a mensagem abre, para as prévias não esperarem na hora de pregar.
  useEffect(() => {
    for (const s of slides) if (s.imagem) new Image().src = enderecoDaFoto(s.imagem);
  }, [slides]);

  useEffect(() => {
    montado.current = true;
    api.projecao().then(
      (c) => montado.current && c && receber(c),
      () => {
        // Sem servidor não há telão; iniciar pela janela mostra o erro.
      },
    );
    return () => void (montado.current = false);
  }, [receber]);

  useEffect(() => {
    if (!ativo) return;
    return ouvirFluxo({
      url: `/api/projecao/eventos?aparelho=${aparelho}`,
      eventos: {
        controle: receber,
        telas: ({ telas }: { telas: number }) => setControle((c) => c && { ...c, telas }),
      },
      aoMudarConexao: setFluxoAberto,
      existe: async () => (await api.projecao()) !== null,
      aoTerminar: terminou,
    });
  }, [ativo, receber, terminou]);

  // Um envio por vez e só o mais recente: passar cinco tópicos depressa não enfileira cinco slides.
  const enviar = useCallback(
    async (novo: EstadoTelao) => {
      alvo.current = novo;
      setPedido(novo);
      setErro("");
      if (enviando.current) return;
      enviando.current = true;
      while (alvo.current && montado.current) {
        const este: EstadoTelao = alvo.current;
        try {
          receber(await api.mostrarNoTelao(este));
          setEnvioFalhou(false);
          if (alvo.current === este) alvo.current = undefined;
        } catch (e) {
          const status = e instanceof ErroApi ? e.status : 0;
          if (status === 404) terminou();
          else if (status === 409 || status === 400) {
            // O slide pode ter sido refeito em outro aparelho; o tópico ainda serve.
            const { conteudo } = este;
            const topico_id = conteudo.tipo === "slide" && slides.find((s) => s.id === conteudo.slide_id)?.topico_id;
            if (alvo.current === este) {
              alvo.current = topico_id ? { ...este, conteudo: { tipo: "topico", topico_id } } : undefined;
            }
            if (!topico_id) setErro(textoDoErro(e));
          } else {
            setEnvioFalhou(true);
            await new Promise((ok) => setTimeout(ok, NOVA_TENTATIVA));
          }
        }
      }
      enviando.current = false;
      setPedido(undefined);
    },
    [receber, terminou, slides],
  );

  const mostrar = useCallback(
    (conteudo: Conteudo, apagado = false) => {
      if (atual.current.ativo) void enviar({ apagado, conteudo });
    },
    [enviar],
  );
  /** Ao andar pelos tópicos, a tela preta continua preta até alguém pedir o contrário. */
  const mostrarTopico = useCallback(
    (topico_id: string) => mostrar(conteudoDoTopico(topico_id, slides), atual.current.estado?.apagado),
    [mostrar, slides],
  );
  const mostrarVersiculo = useCallback(
    (referencia: string, versos: Verso[]) => mostrar({ tipo: "versiculo", referencia, versos }),
    [mostrar],
  );

  const mostrarHino = useCallback(
    (titulo: string, coro: boolean, texto: string) => mostrar({ tipo: "hino", titulo, coro, texto }),
    [mostrar],
  );
  const mostrarImagem = useCallback((imagem: string, legenda: string) => mostrar({ tipo: "imagem", imagem, legenda }), [mostrar]);

  async function executar(acao: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    try {
      await acao();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setOcupado(false);
    }
  }

  const apagado = estado?.apagado ?? false;
  const conteudo = estado?.conteudo;
  const slideAtual = conteudo?.tipo === "slide" ? slides.find((s) => s.id === conteudo.slide_id) : undefined;
  return {
    slides,
    /** Tópico a que pertence o que está na tela, seja slide ou não. */
    topicoNaTela: conteudo?.tipo === "topico" ? conteudo.topico_id : slideAtual?.topico_id,
    slideAtual,
    ativo,
    conectado: fluxoAberto && !envioFalhou,
    ocupado,
    erro,
    telas: controle?.telas ?? 0,
    codigo: controle?.codigo ?? "",
    apagado,
    conteudo,
    referencia: !apagado && conteudo?.tipo === "versiculo" ? conteudo.referencia : undefined,
    mostrar,
    mostrarTopico,
    mostrarVersiculo,
    mostrarHino,
    mostrarImagem,
    apagar: (sim: boolean) => conteudo && mostrar(conteudo, sim),
    iniciar: () => executar(async () => receber(await api.iniciarProjecao(mensagemId))),
    encerrar: () =>
      executar(async () => {
        await api.encerrarProjecao();
        terminou();
      }),
  };
}

export type ControleTelao = ReturnType<typeof useTelao>;

function descrever({ apagado, conteudo, slideAtual, slides }: ControleTelao) {
  if (apagado) return "tela preta";
  if (conteudo?.tipo === "versiculo") return conteudo.referencia;
  if (conteudo?.tipo === "hino") return conteudo.titulo;
  if (conteudo?.tipo === "imagem") return conteudo.legenda;
  if (slideAtual) return `slide ${slides.indexOf(slideAtual) + 1} de ${slides.length}`;
  return conteudo?.tipo === "topico" ? "tópico" : "título da mensagem";
}

function situacao({ conectado, telas }: ControleTelao) {
  if (!conectado) return "Sem conexão. Tentando de novo…";
  return telas === 0 ? "Nenhuma tela conectada" : telas === 1 ? "1 tela conectada" : `${telas} telas conectadas`;
}

const tudoCerto = (t: ControleTelao) => t.conectado && t.telas > 0;

const Sinal = ({ telao }: { telao: ControleTelao }) => (
  <span className={`sinal${tudoCerto(telao) ? " bom" : ""}`} aria-hidden="true" />
);

/** O slide que ainda falta mostrar deste tópico, se a igreja já está vendo o tópico. */
export function proximoSlide({ ativo, apagado, topicoNaTela, slideAtual, slides }: ControleTelao, topicoId: string) {
  if (!ativo || apagado || topicoNaTela !== topicoId || !slideAtual) return undefined;
  return slides.slice(slides.indexOf(slideAtual) + 1).find((s) => s.topico_id === topicoId);
}

/** Linha sob o cronômetro, só durante a projeção: o que a igreja vê e um toque para voltar ao tópico. */
export function FaixaTelao({ telao, topicoId, aoAbrir }: {
  telao: ControleTelao;
  topicoId: string;
  aoAbrir: () => void;
}) {
  if (!telao.ativo) return null;
  const { apagado, slides } = telao;
  const noTopico = !apagado && telao.topicoNaTela === topicoId;
  const seguinte = proximoSlide(telao, topicoId);
  return (
    <div className="faixa-telao">
      <button type="button" className="faixa-estado" onClick={aoAbrir}>
        <Sinal telao={telao} />
        {tudoCerto(telao) ? (
          <span>Telão: <strong>{descrever(telao)}</strong></span>
        ) : (
          <span>{telao.conectado ? "Telão não conectado" : "Telão sem conexão"}</span>
        )}
      </button>
      {seguinte ? (
        <button type="button" className="botao" onClick={() => telao.mostrar({ tipo: "slide", slide_id: seguinte.id })}>
          Próximo slide
        </button>
      ) : noTopico ? (
        <button type="button" className="botao" onClick={() => telao.apagar(true)}>Tela preta</button>
      ) : (
        <button type="button" className="botao" onClick={() => telao.mostrar(conteudoDoTopico(topicoId, slides))}>
          Mostrar tópico
        </button>
      )}
    </div>
  );
}

/** O código e o QR Code para o computador do projetor, com quantas telas estão conectadas. */
export function Pareamento({ telao }: { telao: ControleTelao }) {
  // O código vai depois do #, que o navegador não envia ao servidor nem aos registros de acesso.
  const endereco = `${location.origin}/telao#${telao.codigo}`;
  // Este SVG é seguro de inserir: sai da biblioteca a partir do endereço da página e de seis números.
  const qr = useMemo(() => (telao.ativo ? renderSVG(endereco, { border: 2 }) : ""), [telao.ativo, endereco]);
  return (
    <>
      <p className="telao-situacao" role="status"><Sinal telao={telao} /> {situacao(telao)}</p>
      <div className="pareamento">
        <div>
          <span>No computador do projetor, entre com uma conta e abra</span>
          <strong>{location.host}<wbr />/telao</strong>
          <span>e digite</span>
          <strong className="codigo">{telao.codigo.slice(0, 3)} {telao.codigo.slice(3)}</strong>
        </div>
        <div className="qr" role="img" aria-label="QR Code do telão" dangerouslySetInnerHTML={{ __html: qr }} />
      </div>
    </>
  );
}

export function JanelaTelao({ telao, topicoId, aoFechar }: {
  telao: ControleTelao;
  topicoId: string;
  aoFechar: () => void;
}) {
  const { apagado, conteudo, slides } = telao;

  return (
    <Dialogo rotulo="Telão" aoFechar={aoFechar}>
      <h2>Telão</h2>
      {telao.erro && <p className="aviso" role="alert">{telao.erro}</p>}
      {!telao.ativo ? (
        <>
          <p>O telão acompanha você e mostra {slides.length ? "os slides" : "o título, o versículo e a frase-chave"} do tópico. Suas notas nunca aparecem nele.</p>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
            <button type="button" className="botao principal" disabled={telao.ocupado} onClick={telao.iniciar}>
              Iniciar projeção
            </button>
          </div>
        </>
      ) : (
        <>
          <Pareamento telao={telao} />
          <div className="telao-opcoes" role="group" aria-label="Mostrar no telão">
            <button
              type="button"
              className="botao"
              aria-pressed={!apagado && conteudo?.tipo === "capa"}
              onClick={() => telao.mostrar({ tipo: "capa" })}
            >
              Título da mensagem
            </button>
            <button
              type="button"
              className="botao"
              aria-pressed={!apagado && telao.topicoNaTela === topicoId}
              onClick={() => telao.mostrar(conteudoDoTopico(topicoId, slides))}
            >
              Tópico atual
            </button>
            <button type="button" className="botao" aria-pressed={apagado} onClick={() => telao.apagar(!apagado)}>
              Tela preta
            </button>
          </div>
          {slides.length > 0 && (
            <ol className="tira" aria-label="Slides">
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-pressed={!apagado && telao.slideAtual?.id === s.id}
                    aria-label={`Mostrar slide ${i + 1}: ${nomeDoSlide(s, i)}`}
                    onClick={() => telao.mostrar({ tipo: "slide", slide_id: s.id })}
                  >
                    <span aria-hidden="true">{i + 1}</span>
                    <Previa slide={s} />
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div className="dialogo-acoes">
            <button type="button" className="botao" disabled={telao.ocupado} onClick={telao.encerrar}>Encerrar projeção</button>
            <button type="button" className="botao" onClick={aoFechar}>Fechar</button>
          </div>
        </>
      )}
    </Dialogo>
  );
}
