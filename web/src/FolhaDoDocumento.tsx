import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Folha, Site } from "./api";
import { ehCertificado, emNumeros, porExtenso } from "./modelosDeDocumento";
import { coresDoSite, legivel } from "./temas";

export interface Papel { igreja: string; logo: string | null; cores: CSSProperties }
/** O nome, o logotipo e as cores que a igreja escolheu para o site. O papel é sempre branco. */
export function papelDaIgreja(igreja: string, site?: Pick<Site, "logo" | "aparencia">): Papel {
  const cores = coresDoSite(site?.aparencia ?? { tema: "assembleia", cor: "", destaque: "" });
  return {
    igreja, logo: site?.logo ?? null,
    cores: { "--d-cor": cores["--s-cor"], "--d-sobre": cores["--s-sobre-cor"], "--d-destaque": cores["--s-destaque"], "--d-titulo": legivel(cores["--s-cor"]!, "#ffffff") } as CSSProperties,
  };
}
export type FolhaParaVer = Pick<Folha, "tipo" | "nome" | "data" | "validade" | "congregacao" | "conteudo" | "cancelado_em"> & { numero: number | null; ano: number };

const Logo = ({ papel }: { papel: Papel }) => (papel.logo ? <img className="d-logo" src={`/api/site/logo?v=${papel.logo}`} alt="" /> : null);
const numeroDe = (f: FolhaParaVer) => (f.numero === null ? "(sai ao emitir)" : `${f.numero}/${f.ano}`);

/** A prévia e a impressão usam esta mesma folha: as medidas seguem a largura do papel. */
export function FolhaDoDocumento({ f, papel, aoMedir }: { f: FolhaParaVer; papel: Papel; /** Diz se o texto coube. Precisa ser estável. */ aoMedir?: (cabe: boolean) => void }) {
  const { conteudo: c } = f;
  const certificado = ehCertificado(f.tipo);
  const dentro = useRef<HTMLDivElement>(null);
  const [cabe, setCabe] = useState(true);
  // Texto comprido: a letra diminui até tudo caber, para a assinatura nunca ficar fora do papel.
  useLayoutEffect(() => {
    const caixa = dentro.current!;
    let escala = 1;
    const medir = () => { caixa.style.setProperty("--d-escala", String(escala)); return caixa.scrollHeight <= caixa.clientHeight; };
    while (!medir() && escala > 0.6) escala = Math.round((escala - 0.04) * 100) / 100;
    const coube = medir();
    setCabe(coube);
    aoMedir?.(coube);
  }, [f, papel, aoMedir]);
  return (
    <>
    {!cabe && <p className="aviso nao-imprime" role="alert">O texto não cabe em uma folha. Encurte um pouco.</p>}
    <article className={`d-folha ${certificado ? "d-certificado" : "d-carta"}`} style={papel.cores} aria-label={`${c.titulo} de ${f.nome}`}>
      <div className="d-dentro" ref={dentro}>
        <header>
          <Logo papel={papel} />
          <div><p className="d-igreja">{papel.igreja}</p><p>{f.congregacao}</p></div>
        </header>
        <h2>{c.titulo}</h2>
        {certificado && <><p className="d-certificamos">Certificamos que</p><p className="d-nome">{f.nome}</p></>}
        <div className="d-texto">{c.texto.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
        {c.versiculo && <blockquote><p>{c.versiculo.texto}</p><cite>{c.versiculo.referencia}</cite></blockquote>}
        <p className="d-data">{c.cidade}, {porExtenso(f.data)}.</p>
        <div className="d-assinaturas">{c.assinaturas.map((a, i) => <p key={i}><strong>{a.nome}</strong><span>{a.cargo}</span></p>)}</div>
        <footer>Documento nº {numeroDe(f)}{f.validade && ` · Vale até ${emNumeros(f.validade)}`}</footer>
      </div>
      {f.cancelado_em && <p className="d-cancelado">Cancelado</p>}
    </article>
    </>
  );
}

/** Se a foto não abrir, sobra o espaço para colar uma. */
function FotoOuEspaco({ src }: { src: string }) {
  const [falhou, setFalhou] = useState(false);
  return falhou ? <span>Foto 3x4</span> : <img src={src} alt="" onError={() => setFalhou(true)} />;
}

/** Frente e verso lado a lado, no tamanho de um cartão: é só recortar e dobrar no meio. */
export function Carteirinha({ f, papel, foto }: { f: FolhaParaVer; papel: Papel; foto?: string | null }) {
  const { conteudo: c } = f;
  const quem = c.assinaturas[0];
  return (
    <article className="d-cartao" style={papel.cores} aria-label={`${c.titulo} de ${f.nome}`}>
      <div className="d-frente">
        <header><Logo papel={papel} /><p>{papel.igreja}</p></header>
        <div>
          <div className="d-foto">{foto ? <FotoOuEspaco key={foto} src={foto} /> : <span>Foto 3x4</span>}</div>
          <div><p className="d-rotulo">{c.titulo}</p><p className="d-cartao-nome">{f.nome}</p><p className="d-rotulo">Nº {numeroDe(f)}</p></div>
        </div>
      </div>
      <div className="d-verso">
        <dl>{c.campos.map((x, i) => <div key={i}><dt>{x.rotulo}</dt><dd>{x.valor}</dd></div>)}<div><dt>Emitida em</dt><dd>{emNumeros(f.data)}</dd></div>{f.validade && <div><dt>Vale até</dt><dd>{emNumeros(f.validade)}</dd></div>}</dl>
        {quem && <p className="d-assina"><strong>{quem.nome}</strong><span>{quem.cargo}</span></p>}
      </div>
      {f.cancelado_em && <p className="d-cancelado">Cancelado</p>}
    </article>
  );
}
