import { strToU8 } from "fflate";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { obterMensagem } from "./acervo";
import { textoDoErro, type MensagemCompleta } from "./api";
import { Icone } from "./componentes";
import {
  gerarPowerPoint,
  gerarWord,
  nomeDeArquivo,
  secoesDe,
  slidesParaExportar,
  textoDosSlides,
  chaveDoFundo,
  type FundoExportado,
  type SlideExportado,
  type Medir,
} from "./exportacao";
import { enderecoDaFoto } from "./SlideTela";
import { aguardarSalvamentos } from "./salvamento";
import { TextoFormatado } from "./TextoFormatado";

const WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const POWERPOINT = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

export function Exportar({ id }: { id: string }) {
  const [mensagem, setMensagem] = useState<MensagemCompleta>();
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  // Começa desligado: um arquivo costuma ser passado adiante, e as notas são só de quem prega.
  const [comNotas, setComNotas] = useState(false);
  const [preparando, setPreparando] = useState(false);

  useEffect(() => {
    const controle = new AbortController();
    aguardarSalvamentos()
      .then(() => obterMensagem(id, controle.signal))
      .then(
        (r) => !controle.signal.aborted && setMensagem(r.dados),
        (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
      );
    return () => controle.abort();
  }, [id, tentativa]);

  // O navegador usa o título da página como nome do PDF.
  useEffect(() => {
    if (!mensagem) return;
    const antes = document.title;
    document.title = mensagem.titulo;
    return () => void (document.title = antes);
  }, [mensagem]);

  if (!mensagem) {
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
            <Link className="botao" to="/mensagens">Ver mensagens</Link>
          </>
        ) : (
          <p className="discreto">Carregando…</p>
        )}
      </main>
    );
  }

  const { titulo, texto_base, topicos } = mensagem;
  const slides = slidesParaExportar(mensagem);
  const temNotas = topicos.some((t) => t.notas.trim());

  async function baixar(extensao: string, tipo: string, gerar: () => Uint8Array | string | Promise<Uint8Array>) {
    if (preparando) return;
    setPreparando(true);
    setErro("");
    try {
      await entregar(new File([(await gerar()) as BlobPart], nomeDeArquivo(titulo, extensao), { type: tipo }));
    } catch {
      setErro("O arquivo não foi criado. Tente de novo.");
    } finally {
      setPreparando(false);
    }
  }

  return (
    <>
      <header className="barra">
        <Link className="voltar" to={`/mensagens/${id}`}><Icone nome="voltar" /> Mensagem</Link>
      </header>
      <main className="pagina exportar">
        <div className="exportar-opcoes">
          <h1>Exportar</h1>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <section>
            <h2>Esboço</h2>
            {temNotas && (
              <label className="marcar">
                <input type="checkbox" checked={comNotas} onChange={(e) => setComNotas(e.target.checked)} />
                Incluir minhas notas
              </label>
            )}
            <div className="exportar-botoes">
              <button type="button" className="botao principal" onClick={() => window.print()}>Imprimir ou PDF</button>
              <button type="button" className="botao" disabled={preparando} onClick={() => baixar("docx", WORD, () => gerarWord(mensagem, comNotas))}>
                Word
              </button>
            </div>
          </section>
          <section>
            <h2>Slides</h2>
            <p className="discreto">
              {mensagem.slides.length ? "Os slides desta mensagem" : "Um slide por tópico"}, para usar sem internet ou em outro
              programa de projeção. Suas notas não entram.
            </p>
            <div className="exportar-botoes">
              <button
                type="button"
                className="botao"
                disabled={preparando}
                onClick={() =>
                  baixar("pptx", POWERPOINT, async () => gerarPowerPoint(titulo, slides, await fundosDe(slides), medidor()))
                }
              >
                PowerPoint
              </button>
              <button type="button" className="botao" disabled={preparando} onClick={() => baixar("txt", "text/plain", () => textoDosSlides(slides))}>
                Só o texto
              </button>
            </div>
          </section>
        </div>

        {/* Papel é sempre claro, mesmo com o aparelho no tema escuro. */}
        <article className="folha tema-claro" aria-label="Como vai ficar no papel">
          <h1>{titulo}</h1>
          {texto_base.trim() && <p className="folha-base">{texto_base}</p>}
          {topicos.map((t, i) => (
            <section key={t.id}>
              <h2>{i + 1}. {t.titulo.trim() || "Sem título"}</h2>
              {t.versiculo_base.trim() && <p className="folha-versiculo">{t.versiculo_base}</p>}
              {t.frase_chave.trim() && <p className="folha-frase">{t.frase_chave}</p>}
              {secoesDe(t, comNotas).map(({ campo, rotulo, texto }) => (
                <div key={campo}>
                  {rotulo && <h3>{rotulo}</h3>}
                  <TextoFormatado texto={texto} />
                </div>
              ))}
            </section>
          ))}
          {topicos.length === 0 && <p className="discreto">Esta mensagem ainda não tem tópicos.</p>}
        </article>
      </main>
    </>
  );
}

/** No celular e no tablet, abre as opções de compartilhar; no computador, baixa. */
export async function entregar(arquivo: File) {
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [arquivo] })) {
    try {
      return await navigator.share({ files: [arquivo] });
    } catch (e) {
      // Desistir de compartilhar não é erro. Qualquer outra recusa cai no download.
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(arquivo);
  link.download = arquivo.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

function medidor(): Medir {
  const pincel = document.createElement("canvas").getContext("2d")!;
  return (texto, pontos, negrito) => {
    pincel.font = `${negrito ? 700 : 400} ${pontos}px Arial, Helvetica, sans-serif`;
    return pincel.measureText(texto).width;
  };
}

/** Pinta cada fundo com o véu que o telão usa. As cores vêm do próprio estilo.css (.fundo-*). */
async function fundosDe(slides: SlideExportado[]) {
  const prontos = new Map<string, FundoExportado>();
  for (const s of slides) {
    const chave = chaveDoFundo(s);
    if (prontos.has(chave)) continue;
    const nome = s.fundo;
    const modo = s.imagem ? (s.imagem_modo ?? "fundo") : undefined;
    const amostra = document.createElement("div");
    amostra.className = `fundo-${nome}`;
    document.body.append(amostra);
    const estilo = getComputedStyle(amostra);
    const veu = /rgba?\([^)]*\)/.exec(estilo.backgroundImage)?.[0];
    const { color } = estilo;
    const destaque = estilo.getPropertyValue("--destaque").trim();
    amostra.remove();

    const tela = document.createElement("canvas");
    tela.width = 1920;
    tela.height = 1080;
    const pincel = tela.getContext("2d")!;
    const imagem = new Image();
    imagem.src = `/fundos/${nome}.webp`;
    await imagem.decode();
    pincel.drawImage(imagem, 0, 0, tela.width, tela.height);
    if (veu) {
      pincel.fillStyle = veu;
      pincel.fillRect(0, 0, tela.width, tela.height);
    }
    if (s.imagem) {
      const foto = new Image();
      foto.src = enderecoDaFoto(s.imagem);
      await foto.decode();
      const [x, largura] = modo === "lado" ? [tela.width * 0.54, tela.width * 0.46] : [0, tela.width];
      // "inteira" mostra tudo, com sobra preta; as outras enchem o espaço e cortam o que passar.
      const escala = Math[modo === "inteira" ? "min" : "max"](largura / foto.width, tela.height / foto.height);
      const [w, h] = [foto.width * escala, foto.height * escala];
      pincel.save();
      pincel.beginPath();
      pincel.rect(x, 0, largura, tela.height);
      pincel.clip();
      pincel.fillStyle = "#000";
      pincel.fillRect(x, 0, largura, tela.height);
      pincel.drawImage(foto, x + (largura - w) / 2, (tela.height - h) / 2, w, h);
      if (modo === "fundo" && `${s.titulo}${s.texto}${s.subtitulo}`.trim()) {
        pincel.fillStyle = "rgb(6 9 14 / 0.6)";
        pincel.fillRect(0, 0, tela.width, tela.height);
      }
      pincel.restore();
    }
    // toBlob espera o navegador ficar ocioso e chega a levar um segundo por imagem; este caminho é imediato.
    const jpeg = strToU8(atob(tela.toDataURL("image/jpeg", 0.88).split(",")[1]!), true);
    // O próprio canvas devolve qualquer cor sólida como #rrggbb.
    const hexa = (valor: string) => {
      pincel.fillStyle = valor;
      return String(pincel.fillStyle).slice(1).toUpperCase();
    };
    prontos.set(chave, { imagem: jpeg, cor: hexa(modo === "fundo" ? "#fff" : color), destaque: hexa(modo === "fundo" ? "#f9df7b" : destaque) });
  }
  return prontos;
}
