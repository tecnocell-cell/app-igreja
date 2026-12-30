import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";

const desenhos = {
  pastoral: "M4 11l8-7 8 7v9H4zM9 14l2.200 2.200L15.500 12",
  broto: "M12 20v-8M12 12c0-4-3-6.500-7.500-6.500C4.500 9.500 7.500 12 12 12zM12 14c0-3 2.500-5 7.500-5 0 3.500-3 5-7.500 5zM8 20h8",
  meta: "M4 20h16M5 15l4-4 3.500 3L19 7.500M15 7h4.500v4.500",
  ajuda: "M12 21a9 9 0 100-18 9 9 0 000 18zM9.500 9.800a2.500 2.500 0 114 2c-1 .700-1.500 1.200-1.500 2.200M12 16.800h.01",
  patrimonio: "M4 8.500l8-4.500 8 4.500v7L12 20l-8-4.500zM4 8.500l8 4.500 8-4.500M12 13v7",
  caixa: "M3 7h15a3 3 0 013 3v7a3 3 0 01-3 3H3zM3 7l11-3v3M16.5 13.5h.01",
  grafico: "M4 4v16h16M8 16v-4M12 16V8M16 16v-6",
  recibo: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  pessoas: "M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5M16 4.8a3.5 3.5 0 010 6.4M18 14.9c2 .7 3.2 2.400 3.500 5.100",
  inicio: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  lista: "M5 4h14v16H5zM9 9h6M9 13h6",
  agenda: "M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7",
  conta: "M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20c1-3.5 4-5 7.5-5s6.5 1.5 7.5 5",
  igreja: "M7.5 21V9L12 4.5 16.5 9v12M7.5 12.5L3 15v6h18v-6l-4.5-2.5M10.5 21v-4.5h3V21M12 9.5V12",
  criar: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3M6 4v4M4 6h4",
  importar: "M12 4v11M7.5 10.5L12 15l4.5-4.5M4 19h16",
  imprimir: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z",
  buscar: "M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.500 4.500",
  exportar: "M12 15V4M7.5 8.5L12 4l4.5 4.5M4 19h16",
  voltar: "M15 5l-7 7 7 7",
  subir: "M6 15l6-6 6 6",
  descer: "M6 9l6 6 6-6",
  mais: "M12 5v14M5 12h14",
  lixeira: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  fechar: "M6 6l12 12M18 6L6 18",
  certo: "M5 12.5l5 5 9-11",
  avancar: "M9 5l7 7-7 7",
  biblia: "M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14",
  ajustes: "M4 8h9M19 8h1M4 16h1M11 16h9M16 5.5v5M8 13.5v5",
  panorama: "M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14",
  escola: "M2.5 9.5L12 5l9.5 4.5L12 14zM6.5 11.5V16c2 2 9 2 11 0v-4.5M21.5 9.5V15",
  menu: "M5 7h14M5 12h14M5 17h14",
  feito: "M5 12.5l4.5 4.5L19 7.5",
  telao: "M3 5h18v11H3zM12 16v4M8 20h8",
  iniciar: "M8 5l11 7-11 7z",
  telaCheia: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  pausar: "M8 5v14M16 5v14",
  arrastar: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  relogio: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  local: "M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  conversa: "M4 20l1.4-4A8 8 0 1112 20a8 8 0 01-4-1.1z",
  camera: "M4 8a4 4 0 014-4h8a4 4 0 014 4v8a4 4 0 01-4 4H8a4 4 0 01-4-4zM12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM17 7h.01",
  video: "M3 6h18v12H3zM10 9.5v5l4.5-2.5z",
  email: "M3 6h18v12H3zM3 7l9 6.5L21 7",
  facebook: "M14 21v-8h3l.5-3.5H14V7.5c0-1 .5-1.5 1.5-1.5H18V3h-3c-3 0-4.5 1.5-4.5 4.5v2H7.5V13h3v8",
  entrar: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  imagem: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01",
  pincel: "M14 4l6 6-8 7-5-5zM7 12l5 5c-1 3-4 4-8 3 2-1 1-2 1.500-4.500C6 14 6.500 13 7 12z",
  noticia: "M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7.500 9H13M7.500 12.500H13M7.500 16H11",
  computador: "M3 5h18v11H3zM9 20h6M12 16v4",
  celular: "M7 3h10v18H7zM11 18h2",
  copiar: "M8 8h12v12H8zM16 8V4H4v12h4",
  pulpito: "M5 5h14l-2 8H7zM12 13v7M8 20h8M12 7v4M10.500 8.500h3",
  oracao: "M12 20.500C5 16 3 12.500 3 9.300A4.800 4.800 0 0112 7a4.800 4.800 0 019 2.300c0 3.200-2 6.700-9 11.200z",
  escala: "M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7M8.500 15l2.5 2.5 4.500-4.500",
  visitante: "M9.500 11.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM3 20c.4-3.600 3-5.500 6.500-5.500s6.100 1.900 6.500 5.500M18.500 7v6M15.500 10h6",
  presenca: "M4 5h16v15H4zM9 3h6v4H9zM8.500 13.500l2.5 2.5 4.500-5",
  familia: "M8 10.5a3 3 0 100-6 3 3 0 000 6zM16.5 11a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM2.500 20c.300-3.600 2.500-6 5.500-6 1.800 0 3.300.800 4.300 2.200M12 20c.300-2.800 2-4.700 4.500-4.700S20.700 17.200 21 20z",
  documento: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4",
  evento: "M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7M12 13v4.500M9.700 15.300h4.600",
  hinos: "M12 6.5C10 5 7 4.5 3 5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v14M16.5 7.5v6M16.5 7.5l2.5 1M16.5 13.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z",
};

export function Icone({ nome }: { nome: keyof typeof desenhos }) {
  return (
    <svg className={`icone icone-${nome}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={desenhos[nome]} />
    </svg>
  );
}

/** Caixa de texto que cresce com o conteúdo. */
export function AreaTexto({ valor, aoMudar, ...resto }: {
  valor: string;
  aoMudar: (valor: string) => void;
  id: string;
} & Omit<ComponentProps<"textarea">, "value" | "onChange">) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ajustar = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + 2}px`;
    };
    ajustar();
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, [valor]);
  return <textarea ref={ref} rows={2} value={valor} onChange={(e) => aoMudar(e.target.value)} {...resto} />;
}

/** Janela sobreposta: prende o foco, fecha com Esc ou tocando fora. */
export function Dialogo({ rotulo, classe, children, aoFechar }: {
  rotulo: string;
  classe?: string;
  children: ReactNode;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Layout effect: fecha antes de sair do DOM, e assim o foco volta para o botão que abriu.
  useLayoutEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={classe}
      aria-label={rotulo}
      // Uma janela aberta de dentro desta também avisa aqui ao fechar.
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        aoFechar();
      }}
      // O navegador pode fechar sozinho (Esc repetido), sem passar por onCancel.
      onClose={(e) => {
        if (e.target === e.currentTarget && !e.currentTarget.open) aoFechar();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        const dentro = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!dentro) aoFechar();
      }}
    >
      {children}
    </dialog>
  );
}

export function Confirmar({ titulo, acao, children, aoConfirmar, aoFechar }: {
  titulo: string;
  acao: string;
  children: ReactNode;
  aoConfirmar: () => void;
  aoFechar: () => void;
}) {
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <p>{children}</p>
      <div className="dialogo-acoes">
        <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
        <button type="button" className="botao perigo" onClick={aoConfirmar}>{acao}</button>
      </div>
    </Dialogo>
  );
}
