import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { Dialogo, Icone } from "./componentes";
import { JanelaConta } from "./Conta";
import { VersaoNova } from "./VersaoNova";

const destinos = [
  { para: "/", nome: "Início", icone: "inicio" },
  { para: "/mensagens", nome: "Mensagens", icone: "lista" },
  { para: "/biblia", nome: "Bíblia", icone: "biblia" },
  { para: "/panorama", nome: "Panorama", icone: "panorama" },
  { para: "/escola", nome: "Escola", icone: "escola" },
  // No celular não cabem mais que seis: a agenda e a conta ficam em "Mais".
  { para: "/agenda", nome: "Agenda", icone: "agenda", soLargo: true },
] as const;

/** Moldura das telas principais: menu embaixo no celular e ao lado nas telas largas. */
export function Casca() {
  const [conta, setConta] = useState(false);
  const [mais, setMais] = useState(false);
  const naAgenda = useLocation().pathname === "/agenda";
  return (
    <div className="casca">
      <nav className="menu" aria-label="Principal">
        <Link className="menu-marca" to="/">
          <img src="/icone.svg" alt="" width="36" height="36" /> Pregador
        </Link>
        {destinos.map(({ para, nome, icone, ...resto }) => (
          <NavLink key={para} to={para} end={para === "/"} className={"soLargo" in resto ? "so-largo" : undefined}>
            <Icone nome={icone} /> {nome}
          </NavLink>
        ))}
        <button type="button" className="menu-conta so-largo" onClick={() => setConta(true)}>
          <Icone nome="conta" /> Conta
        </button>
        <button type="button" className="menu-conta so-estreito" aria-current={naAgenda ? "page" : undefined} onClick={() => setMais(true)}>
          <Icone nome="menu" /> Mais
        </button>
      </nav>
      <div className="casca-tela"><Outlet /></div>
      <VersaoNova />
      {mais && (
        <Dialogo rotulo="Mais opções" aoFechar={() => setMais(false)}>
          <div className="mais-opcoes">
            <Link to="/agenda" onClick={() => setMais(false)}><Icone nome="agenda" /> Agenda</Link>
            <button type="button" onClick={() => { setMais(false); setConta(true); }}><Icone nome="conta" /> Conta</button>
          </div>
        </Dialogo>
      )}
      {conta && <JanelaConta aoFechar={() => setConta(false)} />}
    </div>
  );
}

export function Secao({ titulo, acao, children }: { titulo: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <section className="secao">
      <header><h2>{titulo}</h2>{acao}</header>
      {children}
    </section>
  );
}
