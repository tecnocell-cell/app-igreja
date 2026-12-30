import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { api, aparelho, ErroApi, FUNDOS, textoDoErro, type SlideComVersao } from "./api";
import { ouvirFluxo } from "./fluxo";
import { ConteudoDoSlide } from "./SlideTela";
import { useTelaAcesa } from "./telaAcesa";

const CHAVE = "pregador:telao";

function lerGuardado() {
  try {
    return localStorage.getItem(CHAVE) ?? undefined;
  } catch {
    return undefined;
  }
}
function guardar(id: string | undefined) {
  try {
    if (id) localStorage.setItem(CHAVE, id);
    else localStorage.removeItem(CHAVE);
  } catch {
    // Sem armazenamento, recarregar a página pede o código de novo.
  }
}

// Guardadas aqui para o navegador não as soltar da memória.
let fundos: HTMLImageElement[] | undefined;
/** Traz todos os fundos antes de precisar deles: sem isto, a primeira troca para cada um piscaria na tela. */
function prepararFundos() {
  fundos ??= Object.keys(FUNDOS).map((nome) => {
    const imagem = new Image();
    imagem.src = `/fundos/${nome}.webp`;
    // Falhar não importa: o fundo tenta de novo quando o slide aparecer.
    imagem.decode().catch(() => {});
    return imagem;
  });
}

/** Tela do computador do projetor. Pede login e o código de quem prega, e só recebe os slides. */
export function Telao() {
  // Quem chega com um código no endereço (QR Code) quer aquela projeção, não a última que esta tela mostrou.
  const [codigo] = useState(() => /^#(\d{6})$/.exec(location.hash)?.[1]);
  const [id, setId] = useState(() => (codigo ? undefined : lerGuardado()));
  const [terminou, setTerminou] = useState(false);

  const trocar = useCallback((novo: string | undefined) => {
    guardar(novo);
    setTerminou(false);
    setId(novo);
  }, []);
  const aoTerminar = useCallback(() => {
    trocar(undefined);
    setTerminou(true);
  }, [trocar]);

  useEffect(() => {
    const antes = document.title;
    document.title = "Telão";
    if (location.hash) history.replaceState(history.state, "", "/telao");
    // Com o telão já aberto, um novo código no endereço só troca o que vem depois do #, e o navegador não recarrega.
    const aoTrocarCodigo = () => /^#\d{6}$/.test(location.hash) && location.reload();
    window.addEventListener("hashchange", aoTrocarCodigo);
    return () => {
      window.removeEventListener("hashchange", aoTrocarCodigo);
      document.title = antes;
    };
  }, []);

  return id ? (
    <Projecao key={id} id={id} aoTerminar={aoTerminar} aoDesconectar={() => trocar(undefined)} />
  ) : (
    <Parear codigoInicial={codigo} terminou={terminou} aoParear={trocar} />
  );
}

// Fora do componente: um código do endereço é usado uma vez só, mesmo que a tela volte a pedir código.
const tentados = new Set<string>();

function Parear({ codigoInicial = "", terminou, aoParear }: {
  codigoInicial?: string;
  terminou: boolean;
  aoParear: (id: string) => void;
}) {
  const [codigo, setCodigo] = useState(tentados.has(codigoInicial) ? "" : codigoInicial);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const parear = useCallback(
    async (valor: string) => {
      tentados.add(valor);
      setEnviando(true);
      setErro("");
      try {
        aoParear((await api.parearTelao(valor)).id);
      } catch (e) {
        setErro(textoDoErro(e));
        setEnviando(false);
      }
    },
    [aoParear],
  );

  // Completar os seis números já conecta. Um código já tentado só é reenviado pelo botão.
  useEffect(() => {
    if (codigo.length === 6 && !tentados.has(codigo)) void parear(codigo);
  }, [codigo, parear]);

  return (
    <div className="telao telao-parear">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (codigo.length === 6 && !enviando) void parear(codigo);
        }}
      >
        <h1>Telão</h1>
        {terminou && !erro && <p role="status">A projeção terminou.</p>}
        <label htmlFor="codigo">Digite o código que aparece no aparelho de quem prega</label>
        <input
          id="codigo"
          value={codigo.length > 3 ? `${codigo.slice(0, 3)} ${codigo.slice(3)}` : codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          placeholder="000 000"
        />
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <button className="botao principal" disabled={codigo.length < 6 || enviando}>
          {enviando ? "Conectando…" : "Conectar"}
        </button>
        <p className="telao-ajuda">
          Quem prega encontra o código no Modo Pregação, tocando no ícone do telão. <Link to="/">Voltar ao app</Link>
        </p>
      </form>
    </div>
  );
}

function Projecao({ id, aoTerminar, aoDesconectar }: {
  id: string;
  aoTerminar: () => void;
  aoDesconectar: () => void;
}) {
  const [atual, setAtual] = useState<SlideComVersao>();
  const [conectado, setConectado] = useState(false);
  const [avisar, setAvisar] = useState(false);
  useTelaAcesa();
  useEffect(prepararFundos, []);
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.altKey && !e.metaKey) alternarTelaCheia();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  useEffect(
    () =>
      ouvirFluxo({
        url: `/api/telao/${id}/eventos?aparelho=${aparelho}`,
        eventos: {
          slide: (novo: SlideComVersao) => setAtual((a) => (a && novo.versao < a.versao ? a : novo)),
          pulso: () => {
            // Responder é o que diz a quem prega que esta tela está viva.
            api.pulsoTelao(id, aparelho).catch(() => {});
          },
        },
        aoMudarConexao: setConectado,
        existe: async () => {
          try {
            await api.telao(id);
            return true;
          } catch (e) {
            if (e instanceof ErroApi && (e.status === 404 || e.status === 400)) return false;
            throw e;
          }
        },
        aoTerminar,
      }),
    [id, aoTerminar],
  );

  // Uma oscilação curta não merece aviso na frente da igreja; o último slide continua na tela.
  useEffect(() => {
    if (conectado) return setAvisar(false);
    const relogio = setTimeout(() => setAvisar(true), 5000);
    return () => clearTimeout(relogio);
  }, [conectado]);

  const mexendo = useMouseRecente();
  const slide = atual?.slide;
  const fundo = slide?.tipo === "apagado" ? " apagado" : slide?.tipo === "slide" ? ` fundo-${slide.fundo}` : "";
  return (
    <main className={`telao${fundo}${mexendo ? "" : " sem-mouse"}`}>
      {slide && slide.tipo !== "apagado" && <ConteudoDoSlide key={JSON.stringify(slide)} slide={slide} />}
      {avisar && <p className="telao-queda" role="status">Reconectando…</p>}
      <div className="telao-controles">
        <button type="button" className="botao" onClick={alternarTelaCheia}>Tela cheia</button>
        <button type="button" className="botao" onClick={aoDesconectar}>Desconectar</button>
      </div>
    </main>
  );
}

function alternarTelaCheia() {
  const troca = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  troca?.catch(() => {
    // O navegador pode negar; a tecla F11 continua servindo.
  });
}

/** Os botões e o ponteiro somem quando ninguém mexe no computador do projetor. */
function useMouseRecente() {
  const [mexendo, setMexendo] = useState(true);
  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout>;
    const mexer = () => {
      setMexendo(true);
      clearTimeout(relogio);
      relogio = setTimeout(() => setMexendo(false), 3000);
    };
    mexer();
    const eventos = ["pointermove", "pointerdown", "keydown"] as const;
    eventos.forEach((e) => window.addEventListener(e, mexer));
    return () => {
      clearTimeout(relogio);
      eventos.forEach((e) => window.removeEventListener(e, mexer));
    };
  }, []);
  return mexendo;
}
