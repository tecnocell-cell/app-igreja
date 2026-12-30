import { useEffect, useRef, useState } from "react";
import { textoDoErro, type Pessoa } from "./api";
import { Dialogo } from "./componentes";

/* A foto do cadastro: 3 por 4, recortada e reduzida no aparelho antes de enviar. */

export const enderecoDaFoto = ({ id, foto }: Pick<Pessoa, "id" | "foto">) => foto && `/api/pessoas/${id}/foto?v=${foto}`;

/** A foto pequena ou, sem ela, as iniciais. */
export function Retrato({ src, nome, grande = false }: { src: string | null; nome: string; grande?: boolean }) {
  const [falhou, setFalhou] = useState<string>();
  const partes = nome.trim().split(/\s+/);
  const letras = `${partes[0]?.[0] ?? ""}${partes.length > 1 ? partes.at(-1)![0] : ""}`.toUpperCase();
  return (
    <span className={grande ? "retrato retrato-grande" : "retrato"} aria-hidden="true">
      {src && falhou !== src ? <img src={src} alt="" loading="lazy" onError={() => setFalhou(src)} /> : letras}
    </span>
  );
}

const LARGURA = 480;
const ALTURA = 640;
export interface Enquadramento { /** 1 é o maior recorte que cabe na foto. */ zoom: number; /** O meio do recorte, de 0 a 1. */ x: number; y: number }
/** O pedaço 3 por 4 da foto, sem nunca sair dela. */
export function recortar(largura: number, altura: number, { zoom, x, y }: Enquadramento) {
  const w = Math.min(largura, (altura * LARGURA) / ALTURA) / zoom;
  const h = (w * ALTURA) / LARGURA;
  const dentro = (v: number, max: number) => Math.min(Math.max(v, 0), Math.max(max, 0));
  return { x: dentro(x * largura - w / 2, largura - w), y: dentro(y * altura - h / 2, altura - h), w, h };
}

/** Botão que abre a câmera ou os arquivos e deixa acertar o rosto antes de salvar. */
export function EscolherFoto({ rotulo, principal = false, deOutro = false, aoEscolher }: { rotulo: string; principal?: boolean; deOutro?: boolean; aoEscolher: (base64: string) => Promise<void> }) {
  const arquivo = useRef<HTMLInputElement>(null);
  const [imagem, setImagem] = useState<ImageBitmap>();
  const [erro, setErro] = useState("");
  return (
    <>
      <button type="button" className={principal ? "botao principal" : "botao"} onClick={() => arquivo.current!.click()}>{rotulo}</button>
      <input
        ref={arquivo} type="file" accept="image/*" hidden
        onChange={async (e) => {
          const escolhido = e.target.files?.[0];
          e.target.value = "";
          if (!escolhido) return;
          setErro("");
          await createImageBitmap(escolhido).then(setImagem, () => setErro("Não consegui abrir esta foto. Use JPG, PNG ou WebP."));
        }}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {imagem && <Recorte imagem={imagem} deOutro={deOutro} aoFechar={() => setImagem(undefined)} aoSalvar={async (d) => { await aoEscolher(d); setImagem(undefined); }} />}
    </>
  );
}

function Recorte({ imagem, deOutro, aoFechar, aoSalvar }: { imagem: ImageBitmap; deOutro: boolean; aoFechar: () => void; aoSalvar: (base64: string) => Promise<void> }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const dedo = useRef<{ x: number; y: number } | null>(null);
  // O rosto costuma estar um pouco acima do meio.
  const [e, setE] = useState<Enquadramento>({ zoom: 1, x: 0.5, y: 0.45 });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    const r = recortar(imagem.width, imagem.height, e);
    const c = tela.current!.getContext("2d")!;
    // Um PNG transparente ficaria com fundo preto.
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, LARGURA, ALTURA);
    c.imageSmoothingQuality = "high";
    c.drawImage(imagem, r.x, r.y, r.w, r.h, 0, 0, LARGURA, ALTURA);
  }, [imagem, e]);
  /** Move em partes da largura do recorte; parte de onde o recorte está de fato, para a borda não "segurar" o dedo. */
  const mover = (dx: number, dy: number) => setE((v) => {
    const r = recortar(imagem.width, imagem.height, v);
    return { ...v, x: (r.x + r.w / 2 + dx * r.w) / imagem.width, y: (r.y + r.h / 2 + dy * r.w) / imagem.height };
  });
  async function salvar() {
    setEnviando(true);
    setErro("");
    try {
      const url = tela.current!.toDataURL("image/jpeg", 0.86);
      await aoSalvar(url.slice(url.indexOf(",") + 1));
    } catch (x) {
      setErro(textoDoErro(x));
      setEnviando(false);
    }
  }
  const SETAS: Record<string, [number, number]> = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04] };
  return (
    <Dialogo rotulo="Acertar a foto" aoFechar={aoFechar}>
      <h2>Acertar a foto</h2>
      <p className="discreto">Arraste para o rosto ficar no meio. Aumente se ele estiver longe.</p>
      <div className="recorte">
        <canvas
          ref={tela} width={LARGURA} height={ALTURA} tabIndex={0} role="img" aria-label="Foto recortada. Use as setas para mover."
          onPointerDown={(p) => { p.currentTarget.setPointerCapture(p.pointerId); dedo.current = { x: p.clientX, y: p.clientY }; }}
          onPointerMove={(p) => {
            if (!dedo.current) return;
            const largura = p.currentTarget.clientWidth;
            mover((dedo.current.x - p.clientX) / largura, (dedo.current.y - p.clientY) / largura);
            dedo.current = { x: p.clientX, y: p.clientY };
          }}
          onPointerUp={() => { dedo.current = null; }}
          onPointerCancel={() => { dedo.current = null; }}
          onKeyDown={(k) => { const s = SETAS[k.key]; if (s) { k.preventDefault(); mover(...s); } }}
        />
        <label>Aumentar<input type="range" min={1} max={4} step={0.05} value={e.zoom} onChange={(x) => setE({ ...e, zoom: Number(x.target.value) })} /></label>
      </div>
      {deOutro && <p className="discreto">Coloque a foto só com a autorização da pessoa.</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button type="button" className="botao principal" disabled={enviando} onClick={() => void salvar()}>{enviando ? "Salvando…" : "Salvar a foto"}</button></div>
    </Dialogo>
  );
}

/** A foto na ficha. Sem `aoMudar`, só mostra. */
export function FotoNoCadastro({ src, nome, deOutro = false, aoMudar }: { src: string | null; nome: string; deOutro?: boolean; aoMudar?: (base64: string | null) => Promise<void> }) {
  const [erro, setErro] = useState("");
  if (!src && !aoMudar) return null;
  return (
    <div className="foto-cadastro">
      <Retrato src={src} nome={nome} grande />
      {aoMudar && (
        <div>
          <p className="discreto">{deOutro ? "Sai na carteirinha. Só a secretaria, quem dirige a congregação e a própria pessoa veem." : "Sai na sua carteirinha. Só você, a secretaria e quem dirige a sua congregação veem."}</p>
          <div className="pessoas-acoes">
            <EscolherFoto rotulo={src ? "Trocar a foto" : "Colocar a foto"} deOutro={deOutro} aoEscolher={aoMudar} />
            {src && <button type="button" className="botao-texto" onClick={() => void aoMudar(null).then(() => setErro(""), (e) => setErro(textoDoErro(e)))}>Tirar a foto</button>}
          </div>
          {erro && <p className="aviso" role="alert">{erro}</p>}
        </div>
      )}
    </div>
  );
}
