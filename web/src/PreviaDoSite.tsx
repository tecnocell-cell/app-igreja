import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Icone } from "./componentes";
import { Previa } from "./SiteBlocos";

const LARGURAS = { computador: 1200, celular: 390 };

/** O site como o visitante veria, encolhido para caber. Os links não funcionam aqui: tocar escolhe o bloco. */
export function PreviaDoSite({ children, aoEscolher }: { children: ReactNode; aoEscolher?: (bloco: string) => void }) {
  const [aparelho, setAparelho] = useState<keyof typeof LARGURAS>("computador");
  const [escala, setEscala] = useState(0.5);
  const quadro = useRef<HTMLDivElement>(null);
  const largura = LARGURAS[aparelho];
  useLayoutEffect(() => {
    const el = quadro.current!;
    const medir = () => setEscala(Math.min(1, el.clientWidth / largura) || 0.5);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [largura]);
  function tocar(e: MouseEvent) {
    const alvo = e.target as HTMLElement;
    // O botão do menu continua abrindo, para conferir como fica no celular.
    if (alvo.closest(".s-menu, .s-nav-mais > button")) return;
    e.preventDefault();
    e.stopPropagation();
    const bloco = alvo.closest<HTMLElement>("[data-bloco]")?.dataset.bloco;
    if (bloco) aoEscolher?.(bloco);
  }
  return (
    <section className="previa-site" aria-label="Prévia do site">
      <div className="previa-aparelhos" role="group" aria-label="Tamanho da prévia">
        {(["computador", "celular"] as const).map((a) => (
          <button key={a} type="button" className="botao" aria-pressed={aparelho === a} onClick={() => setAparelho(a)}><Icone nome={a} /> {a === "celular" ? "Celular" : "Computador"}</button>
        ))}
      </div>
      <div className="previa-quadro" ref={quadro}>
        <div className="previa-folha" style={{ width: largura, zoom: escala }} onClickCapture={tocar}>
          <Previa value={true}>{children}</Previa>
        </div>
      </div>
    </section>
  );
}
