import { use, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import type { Aparencia, Horario, Site } from "./api";
import { Icone } from "./componentes";
import { Marca } from "./Site";
import { destino, type ItemDoMenu } from "./molduraDoSite";
import { horaCurta, Ir, LinkDoSite, meiosDeContato, Previa } from "./SiteBlocos";

/* O topo do site: a faixa fina com o próximo culto e os contatos, a marca e o menu. */

type Cabecalho = Aparencia["cabecalho"];

const DIAS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** O primeiro culto a partir de agora. Dias escritos de outro jeito ("Todo dia 5") ficam de fora. */
export function proximoCulto(horarios: Horario[], agora = new Date()) {
  const minutos = agora.getHours() * 60 + agora.getMinutes();
  let melhor: { falta: number; dias: number; h: Horario } | undefined;
  for (const h of horarios) {
    const dia = DIAS.findIndex((d) => semAcento(h.dia).trim().startsWith(d));
    const [hora, minuto] = h.hora.split(":").map(Number);
    if (dia < 0 || hora === undefined || minuto === undefined || Number.isNaN(hora + minuto)) continue;
    let dias = (dia - agora.getDay() + 7) % 7;
    if (!dias && hora * 60 + minuto <= minutos) dias = 7;
    const falta = dias * 1440 + hora * 60 + minuto;
    if (!melhor || falta < melhor.falta) melhor = { falta, dias, h };
  }
  if (!melhor) return undefined;
  const { dias, h } = melhor;
  return `${dias === 0 ? "hoje" : dias === 1 ? "amanhã" : h.dia.toLowerCase()}, ${horaCurta(h.hora)}${h.nome ? ` · ${h.nome}` : ""}`;
}

/** A faixa fina: o aviso escrito pelo administrador ou, sem ele, o próximo culto. */
function Faixa({ site, cabecalho }: { site: Site; cabecalho: Cabecalho }) {
  const culto = proximoCulto(site.horarios);
  const meios = meiosDeContato(site);
  const conversa = meios.find((m) => m.nome === "WhatsApp");
  const redes = meios.filter((m) => m.rede);
  const { aviso } = cabecalho;
  const para = destino(cabecalho.aviso_link, site);
  return (
    <div className={aviso ? "s-faixa com-aviso" : "s-faixa"}>
      <div className="s-largura">
        <p>{aviso ? (para ? <Ir para={para}><strong>{aviso}</strong> <Icone nome="avancar" /></Ir> : <strong>{aviso}</strong>) : culto ? <>Próximo culto: <strong>{culto}</strong></> : "Seja bem-vindo!"}</p>
        {conversa && <a href={conversa.href} target="_blank" rel="noopener noreferrer"><Icone nome={conversa.icone} /> {conversa.texto}</a>}
        {redes.map((r) => <a key={r.nome} href={r.href} aria-label={r.nome} title={r.nome} target="_blank" rel="noopener noreferrer"><Icone nome={r.icone} /></a>)}
      </div>
    </div>
  );
}

/** Mais que isto numa linha só fica difícil de ler; o resto vai para "Mais". */
const NA_LINHA = 6;

/** Os itens um embaixo do outro, com os do submenu recuados. */
function ItensDoMenu({ itens, atual, aoIr }: { itens: ItemDoMenu[]; atual: string; aoIr: () => void }) {
  const elo = (i: { para: string; nome: string }, chave: string, className?: string) =>
    <Ir key={chave} className={className} para={i.para} aria-current={atual === i.para ? "page" : undefined} onClick={aoIr}>{i.nome}</Ir>;
  return itens.map((i, n) => [
    i.para ? elo({ para: i.para, nome: i.nome }, `${n}`) : <strong key={n}>{i.nome}</strong>,
    i.itens?.map((x, m) => elo(x, `${n}-${m}`, "s-sub")),
  ]);
}

function MenuDeLinha({ itens, atual }: { itens: ItemDoMenu[]; atual: string }) {
  const nav = useRef<HTMLElement>(null);
  const regua = useRef<HTMLSpanElement>(null);
  const [cabem, setCabem] = useState(itens.length);
  const [aberto, setAberto] = useState<string>();
  const nomes = itens.map((i) => (i.itens ? `${i.nome} v` : i.nome)).join("|");

  // A régua é uma cópia invisível do menu inteiro: por ela se sabe quantos itens cabem ao lado do nome da igreja.
  useLayoutEffect(() => {
    const medir = () => {
      const larguras = [...regua.current!.children].map((x) => x.getBoundingClientRect().width);
      const mais = larguras.pop()!;
      const espaco = nav.current!.getBoundingClientRect().width;
      const soma = (n: number) => larguras.slice(0, n).reduce((a, b) => a + b, 0);
      if (larguras.length <= NA_LINHA && soma(larguras.length) <= espaco) return setCabem(larguras.length);
      let n = Math.min(NA_LINHA - 1, larguras.length - 1);
      while (n > 0 && soma(n) + mais > espaco) n--;
      setCabem(n);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(nav.current!);
    observador.observe(regua.current!);
    return () => observador.disconnect();
  }, [nomes]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => !(e.target as Element).closest(".s-nav-mais") && setAberto(undefined);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(undefined);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  const lista = (chave: string, nome: string, dentro: ItemDoMenu[]) => (
    <div key={chave} className="s-nav-mais">
      <button type="button" aria-expanded={aberto === chave} data-atual={dentro.some((i) => i.para === atual || i.itens?.some((x) => x.para === atual)) || undefined} onClick={() => setAberto(aberto === chave ? undefined : chave)}>{nome} <Icone nome="descer" /></button>
      {aberto === chave && <div className="s-nav-lista"><ItensDoMenu itens={dentro} atual={atual} aoIr={() => setAberto(undefined)} /></div>}
    </div>
  );
  // Um item com submenu abre a lista; se ele também leva a uma página, ela é a primeira da lista.
  const item = (i: ItemDoMenu, n: number) =>
    i.itens ? lista(`i${n}`, i.nome, [...(i.para ? [{ nome: i.nome, para: i.para }] : []), ...i.itens]) : <Ir key={n} para={i.para!} aria-current={atual === i.para ? "page" : undefined}>{i.nome}</Ir>;
  const resto = itens.slice(cabem);
  return (
    <nav ref={nav} className="s-nav" aria-label="Páginas do site">
      {itens.slice(0, cabem).map(item)}
      {resto.length > 0 && lista("mais", cabem ? "Mais" : "Menu", resto)}
      <span ref={regua} className="s-regua" aria-hidden="true">
        {itens.map((i, n) => <span key={n}>{i.nome}{i.itens && <Icone nome="descer" />}</span>)}
        <span>Mais <Icone nome="descer" /></span>
      </span>
    </nav>
  );
}

export function TopoDoSite({ site, cabecalho, itens, atual }: { site: Site; cabecalho: Cabecalho; itens: ItemDoMenu[]; atual: string }) {
  const [aberto, setAberto] = useState(false);
  const { key } = useLocation();
  useEffect(() => setAberto(false), [key]);
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aberto]);
  // Quem já entrou não precisa entrar de novo. A prévia mostra o que o visitante vê.
  const dentro = !use(Previa) && site.conta != null && cabecalho.botao.link === "/entrar";
  const botao = cabecalho.botao.texto && destino(cabecalho.botao.link, site);
  const acoes = meiosDeContato(site).filter((m) => m.nome === "WhatsApp" || m.nome === "Endereço");
  return (
    <>
      {cabecalho.faixa && <Faixa site={site} cabecalho={cabecalho} />}
      <header className="s-topo">
        <div className="s-largura">
          <LinkDoSite className="s-marca" to="/site"><Marca de={site} /></LinkDoSite>
          {itens.length > 0 && <MenuDeLinha itens={itens} atual={atual} />}
          {botao && <Ir className="s-botao s-botao-forte s-entrar" para={botao}>{dentro ? "Abrir o app" : cabecalho.botao.texto}</Ir>}
          {itens.length > 0 && <button type="button" className="s-menu" aria-expanded={aberto} aria-label="Menu" onClick={() => setAberto(!aberto)}><Icone nome={aberto ? "fechar" : "menu"} /></button>}
        </div>
        {aberto && (
          <nav className="s-painel" aria-label="Menu">
            <ItensDoMenu itens={itens} atual={atual} aoIr={() => setAberto(false)} />
            {acoes.length > 0 && (
              <div className="s-botoes">
                {acoes.map((m) => <a key={m.nome} className="s-botao" href={m.href} target="_blank" rel="noopener noreferrer"><Icone nome={m.icone} /> {m.nome === "Endereço" ? "Como chegar" : m.nome}</a>)}
              </div>
            )}
          </nav>
        )}
      </header>
    </>
  );
}
