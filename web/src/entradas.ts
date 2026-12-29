import { use, useEffect, useRef } from "react";
import { Previa } from "./SiteBlocos";

/*
 * As seções que entram deslizando conforme se rola a página, no tema Assembleia (as animações estão em site.css).
 * Só se esconde aqui o que ainda está abaixo da tela: sem este código, tudo aparece normalmente.
 */
const LADOS: [string, "esquerda" | "direita" | "baixo"][] = [
  [".s-dupla > :first-child", "esquerda"],
  [".s-dupla > :last-child", "direita"],
  [".s-ao-lado:not(.s-tipo-eventos, .s-tipo-horarios) > .s-largura > .s-cabeca", "esquerda"],
  [".s-ao-lado .s-miolo > :not(.s-eventos, .s-horarios)", "direita"],
  [":is(.s-cartoes, .s-eventos, .s-horarios) > li", "baixo"],
  [".s-secao > .s-largura > .s-cabeca", "baixo"],
  [".s-miolo > :not(.s-dupla, .s-cartoes, .s-eventos, .s-horarios)", "baixo"],
];

export function useEntradas() {
  const raiz = useRef<HTMLDivElement>(null);
  const previa = use(Previa);
  useEffect(() => {
    const el = raiz.current;
    if (!el?.closest('[data-tema="assembleia"]') || previa || !("IntersectionObserver" in window)) return;
    const lados = new Map<Element, string>();
    for (const [seletor, lado] of LADOS) for (const x of el.querySelectorAll(seletor)) if (!lados.has(x)) lados.set(x, lado);
    const mostrar = (x: Element) => {
      if (!x.hasAttribute("data-espera")) return;
      x.removeAttribute("data-espera");
      x.setAttribute("data-entra", lados.get(x)!);
      observador.unobserve(x);
    };
    // Os que chegam juntos entram um depois do outro. Vale também para os que uma rolagem rápida pulou.
    const conferir = () => {
      const chegaram = [...lados.keys()].filter((x) => x.hasAttribute("data-espera") && x.getBoundingClientRect().top < window.innerHeight * 0.92);
      chegaram.forEach((x, i) => {
        (x as HTMLElement).style.setProperty("--s-vez", String(Math.min(i, 5)));
        mostrar(x);
      });
    };
    const observador = new IntersectionObserver(conferir, { rootMargin: "0px 0px -8% 0px" });
    window.addEventListener("scroll", conferir, { passive: true });
    for (const x of lados.keys()) {
      if (x.getBoundingClientRect().top + window.scrollY < window.innerHeight * 0.92) continue;
      x.setAttribute("data-espera", "");
      observador.observe(x);
    }
    // Quem anda com a tecla Tab não pode parar num link escondido.
    const foco = (e: FocusEvent) => {
      const x = (e.target as Element).closest("[data-espera]");
      if (x) mostrar(x);
    };
    el.addEventListener("focusin", foco);
    return () => {
      observador.disconnect();
      window.removeEventListener("scroll", conferir);
      el.removeEventListener("focusin", foco);
      for (const x of lados.keys()) x.removeAttribute("data-espera");
    };
  }, [previa]);
  return raiz;
}
