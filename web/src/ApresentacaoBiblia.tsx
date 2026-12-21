import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Verso } from "./api";
import { livros, nomeDoLivro, type Capitulos } from "./biblia";
import { Icone } from "./componentes";
import { podePreparar, useConta } from "./Conta";
import { useTelao } from "./ControleTelao";
import { ConteudoDoSlide } from "./SlideTela";
import { carregarVersao, versoes, type Versao } from "./versoes";

/** Quanto texto cabe numa tela com letra grande, para a igreja ler junto de longe. */
const LETRAS_POR_TELA = 320;
const VERSOS_POR_TELA = 3;

/** Divide o capítulo em telas: versículos inteiros, poucos de cada vez. Um versículo longo fica sozinho. */
export function telasDoCapitulo(versos: string[]): Verso[][] {
  const telas: Verso[][] = [];
  let atual: Verso[] = [];
  let tamanho = 0;
  versos.forEach((texto, i) => {
    if (!texto) return;
    if (atual.length && (tamanho + texto.length > LETRAS_POR_TELA || atual.length >= VERSOS_POR_TELA)) {
      telas.push(atual);
      atual = [];
      tamanho = 0;
    }
    atual.push({ numero: i + 1, texto });
    tamanho += texto.length;
  });
  if (atual.length) telas.push(atual);
  return telas;
}

interface Posicao {
  livro: string;
  capitulo: number;
  tela: number;
}

/**
 * A leitura na tela inteira, para projetar a tela do computador enquanto se lê: alguns versículos por vez,
 * e no fim do capítulo segue para o próximo (e para o livro seguinte). Quem prepara pode mandar ao telão também.
 */
export function ApresentacaoBiblia({ livro, capitulo, versiculo, versao, aoFechar }: {
  livro: string;
  capitulo: number;
  /** Para começar na tela deste versículo. */
  versiculo?: number;
  versao: Versao;
  aoFechar: () => void;
}) {
  const [livrosCarregados, setLivros] = useState<Record<string, Capitulos>>({});
  const [posicao, setPosicao] = useState<Posicao>({ livro, capitulo, tela: -1 });
  const [erro, setErro] = useState("");
  const caixa = useRef<HTMLDivElement>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;

  const carregar = useCallback(async (id: string) => {
    if (livrosCarregados[id]) return livrosCarregados[id];
    const capitulos = await carregarVersao(versao, id);
    setLivros((l) => ({ ...l, [id]: capitulos }));
    return capitulos;
  }, [livrosCarregados, versao]);

  // O livro de abertura, e a tela do versículo escolhido.
  useEffect(() => {
    carregarVersao(versao, livro).then(
      (capitulos) => {
        setLivros({ [livro]: capitulos });
        const telas = telasDoCapitulo(capitulos[capitulo - 1] ?? []);
        const n = versiculo ? telas.findIndex((t) => t.some((v) => v.numero === versiculo)) : 0;
        setPosicao({ livro, capitulo, tela: Math.max(0, n) });
      },
      () => setErro("A Bíblia não carregou. Sem internet, só aparece o que já foi aberto ou baixado."),
    );
  }, [livro, capitulo, versiculo, versao]);

  const capitulos = livrosCarregados[posicao.livro];
  const telas = capitulos ? telasDoCapitulo(capitulos[posicao.capitulo - 1] ?? []) : [];
  const versos = telas[posicao.tela];
  const indiceDoLivro = livros.findIndex((l) => l.id === posicao.livro);
  const ultimoCapitulo = !!capitulos && posicao.capitulo >= capitulos.length && indiceDoLivro === livros.length - 1;
  const fim = ultimoCapitulo && posicao.tela >= telas.length - 1;
  const comeco = posicao.capitulo === 1 && indiceDoLivro === 0 && posicao.tela <= 0;

  const avancar = useCallback(async () => {
    if (!capitulos || fim) return;
    if (posicao.tela < telas.length - 1) return setPosicao({ ...posicao, tela: posicao.tela + 1 });
    if (posicao.capitulo < capitulos.length) return setPosicao({ ...posicao, capitulo: posicao.capitulo + 1, tela: 0 });
    const seguinte = livros[indiceDoLivro + 1]!.id;
    try {
      await carregar(seguinte);
      setPosicao({ livro: seguinte, capitulo: 1, tela: 0 });
    } catch {
      setErro(`${nomeDoLivro(seguinte)} não carregou.`);
    }
  }, [capitulos, fim, posicao, telas.length, indiceDoLivro, carregar]);

  const voltar = useCallback(async () => {
    if (!capitulos || comeco) return;
    if (posicao.tela > 0) return setPosicao({ ...posicao, tela: posicao.tela - 1 });
    if (posicao.capitulo > 1) {
      const anterior = telasDoCapitulo(capitulos[posicao.capitulo - 2] ?? []);
      return setPosicao({ ...posicao, capitulo: posicao.capitulo - 1, tela: anterior.length - 1 });
    }
    const antes = livros[indiceDoLivro - 1]!.id;
    try {
      const doAnterior = await carregar(antes);
      setPosicao({ livro: antes, capitulo: doAnterior.length, tela: telasDoCapitulo(doAnterior.at(-1) ?? []).length - 1 });
    } catch {
      setErro(`${nomeDoLivro(antes)} não carregou.`);
    }
  }, [capitulos, comeco, posicao, indiceDoLivro, carregar]);

  // Tela cheia ao abrir; sair dela (Esc) fecha a apresentação.
  useEffect(() => {
    void caixa.current?.requestFullscreen?.().catch(() => undefined);
    const aoMudar = () => { if (!document.fullscreenElement) fechar.current(); };
    document.addEventListener("fullscreenchange", aoMudar);
    return () => {
      document.removeEventListener("fullscreenchange", aoMudar);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  // Setas, espaço e o passador de slides.
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && e.target instanceof HTMLButtonElement) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) void avancar();
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) void voltar();
      else if (e.key === "Escape") fechar.current();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [avancar, voltar]);

  const primeiro = versos?.[0]?.numero;
  const ultimo = versos?.at(-1)?.numero;
  const sigla = versao === "livre" ? "" : ` (${versoes[versao].sigla})`;
  const referencia = versos
    ? `${nomeDoLivro(posicao.livro)} ${posicao.capitulo}:${primeiro}${ultimo !== primeiro ? `-${ultimo}` : ""}${sigla}`
    : "";

  // Direto no body: dentro do painel, uma caixa com transform prenderia a tela "fixa" nela.
  return createPortal(
    <div
      ref={caixa}
      className="telao apresentacao"
      role="dialog"
      aria-modal="true"
      aria-label="Leitura da Bíblia: apresentação"
      // Tocar à esquerda volta; no resto da tela, avança.
      onClick={(e) => void (e.clientX < window.innerWidth / 3 ? voltar() : avancar())}
    >
      {versos ? (
        <ConteudoDoSlide key={referencia} slide={{ tipo: "versiculo", referencia, versos }} />
      ) : (
        <p className="apresentacao-aviso">{erro || "Carregando…"}</p>
      )}
      {versos && <p className="apresentacao-posicao">{nomeDoLivro(posicao.livro)} {posicao.capitulo} · tela {posicao.tela + 1} de {telas.length}</p>}
      <div className="telao-controles" onClick={(e) => e.stopPropagation()}>
        <NoTelao referencia={referencia} versos={versos} />
        <button type="button" className="botao" disabled={comeco} onClick={() => void voltar()}><Icone nome="voltar" /> Anterior</button>
        <button type="button" className="botao principal" disabled={fim} onClick={() => void avancar()}>Próxima <Icone nome="avancar" /></button>
        <button type="button" className="botao" onClick={aoFechar}><Icone nome="fechar" /> Sair</button>
      </div>
    </div>,
    document.body,
  );
}

/** Só para quem prepara: a mesma leitura também no telão conectado, acompanhando cada passo. */
function NoTelao({ referencia, versos }: { referencia: string; versos?: Verso[] }) {
  const prepara = podePreparar(useConta());
  return prepara ? <ControleNoTelao referencia={referencia} versos={versos} /> : null;
}

function ControleNoTelao({ referencia, versos }: { referencia: string; versos?: Verso[] }) {
  const telao = useTelao(null, []);
  const [ligado, setLigado] = useState(false);
  const { ativo, mostrarVersiculo } = telao;
  useEffect(() => {
    if (ligado && ativo && versos) mostrarVersiculo(referencia, versos);
    // Manda de novo só quando a tela da leitura muda.
  }, [ligado, ativo, referencia]);

  if (!ligado) {
    return (
      <button type="button" className="botao" disabled={telao.ocupado} onClick={() => { setLigado(true); if (!ativo) void telao.iniciar(); }}>
        <Icone nome="telao" /> Também no telão
      </button>
    );
  }
  return (
    <>
      {ativo && telao.telas === 0 && telao.codigo && (
        <span className="apresentacao-codigo">No projetor, abra {location.host}/telao e digite <strong>{telao.codigo}</strong></span>
      )}
      {telao.erro && <span className="apresentacao-codigo">{telao.erro}</span>}
      <button type="button" className="botao" disabled={telao.ocupado} onClick={() => { setLigado(false); void telao.encerrar(); }}>
        <Icone nome="telao" /> Parar o telão
      </button>
    </>
  );
}
