import { useLayoutEffect, useRef } from "react";
import type { Slide, SlideMensagem } from "./api";

type SlideVisivel = Exclude<Slide, { tipo: "apagado" }>;

/** Desenha um slide no telão e nas prévias. A caixa em volta precisa ser .telao ou .previa (ver estilo.css). */
export function ConteudoDoSlide({ slide }: { slide: SlideVisivel }) {
  if (slide.tipo === "imagem") return <ImagemNoTelao slide={slide} />;
  if (slide.tipo !== "slide" || !slide.imagem) return <TextoDoSlide slide={slide} />;
  const modo = slide.imagem_modo ?? "fundo";
  const temTexto = `${slide.titulo}${slide.texto}${slide.subtitulo}`.trim();
  return (
    <>
      <div className={`foto-do-slide foto-${modo}${temTexto ? "" : " foto-limpa"}`}><img src={enderecoDaFoto(slide.imagem)} alt="" /></div>
      {modo !== "inteira" && <TextoDoSlide slide={slide} />}
    </>
  );
}

export const enderecoDaFoto = (id: string) => `/api/fotos/${id}`;

/** A página inteira, do maior tamanho que cabe, sem cortar nada. */
function ImagemNoTelao({ slide }: { slide: Extract<SlideVisivel, { tipo: "imagem" }> }) {
  return (
    <div className="slide slide-imagem">
      <img src={`/api/panorama-pdf/${slide.imagem}.webp`} alt={slide.legenda} />
    </div>
  );
}

function TextoDoSlide({ slide }: { slide: Exclude<SlideVisivel, { tipo: "imagem" }> }) {
  const caixa = useRef<HTMLDivElement>(null);
  const texto = useRef<HTMLDivElement>(null);
  const versao = JSON.stringify(slide);

  // A maior letra em que o slide inteiro cabe, seja qual for a tela.
  useLayoutEffect(() => {
    const ajustar = () => {
      const c = caixa.current;
      const t = texto.current;
      if (!c || !t) return;
      let menor = c.clientHeight / 60;
      let maior = Math.max(menor, Math.min(c.clientHeight / 4.4, c.clientWidth / 9.5));
      for (let i = 0; i < 9; i++) {
        const meio = (menor + maior) / 2;
        t.style.fontSize = `${meio}px`;
        if (t.scrollHeight <= c.clientHeight && t.scrollWidth <= c.clientWidth) menor = meio;
        else maior = meio;
      }
      t.style.fontSize = `${menor}px`;
    };
    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(caixa.current!);
    void document.fonts.ready.then(ajustar);
    return () => observador.disconnect();
  }, [versao]);

  // Só com título, o slide é uma abertura: fica centralizado como a capa.
  const abertura = slide.tipo === "capa" || (slide.tipo === "slide" && !slide.texto.trim());
  return (
    <div className={`slide slide-${slide.tipo}${abertura ? " slide-abertura" : ""}`} ref={caixa}>
      <div ref={texto}>
        {slide.tipo === "capa" && (
          <>
            <h1>{slide.titulo}</h1>
            {slide.texto_base && <p className="slide-referencia">{slide.texto_base}</p>}
          </>
        )}
        {slide.tipo === "topico" && (
          <>
            {slide.titulo && <h1>{slide.titulo}</h1>}
            {slide.frase_chave.trim() && <p className="slide-frase"><mark>{slide.frase_chave.trim()}</mark></p>}
            {slide.versiculo_base && <p className="slide-referencia">{slide.versiculo_base}</p>}
          </>
        )}
        {slide.tipo === "slide" && (
          <>
            {slide.titulo.trim() && <h1>{slide.titulo}</h1>}
            {slide.texto.trim() && <p className="slide-texto">{slide.texto.trim()}</p>}
            {slide.subtitulo.trim() && <p className="slide-referencia">{slide.subtitulo}</p>}
          </>
        )}
        {slide.tipo === "versiculo" && (
          <>
            <p className="slide-versos">
              {slide.versos.map((v) => (
                <span key={v.numero}>{slide.versos.length > 1 && <sup>{v.numero}</sup>}{v.texto} </span>
              ))}
            </p>
            <p className="slide-referencia">{slide.referencia} <small>Bíblia Livre</small></p>
          </>
        )}
        {slide.tipo === "hino" && (
          <>
            {slide.coro && <p className="slide-coro">Coro</p>}
            <p className="slide-hino">{slide.texto}</p>
            <p className="slide-referencia">{slide.titulo}</p>
          </>
        )}
      </div>
    </div>
  );
}

/** Miniatura fiel do que o telão mostraria. O texto acessível fica por conta de quem a usa. */
export function Previa({ slide }: { slide: SlideMensagem }) {
  const { titulo, subtitulo, texto, fundo, imagem, imagem_modo } = slide;
  return (
    <div className={`previa fundo-${fundo}`} aria-hidden="true">
      <ConteudoDoSlide slide={{ tipo: "slide", titulo, subtitulo, texto, fundo, imagem, imagem_modo }} />
    </div>
  );
}

export const nomeDoSlide = (s: SlideMensagem, i: number) => s.titulo.trim() || s.texto.trim().slice(0, 40) || (s.imagem ? "Imagem" : `Slide ${i + 1}`);
