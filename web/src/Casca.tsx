import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { Icone } from "./componentes";
import { JanelaConta } from "./Conta";

const destinos = [
  { para: "/", nome: "Início", icone: "inicio" },
  { para: "/mensagens", nome: "Mensagens", icone: "lista" },
  { para: "/biblia", nome: "Bíblia", icone: "biblia" },
  { para: "/agenda", nome: "Agenda", icone: "agenda" },
] as const;

/** Moldura das telas principais: menu embaixo no celular e ao lado nas telas largas. */
export function Casca() {
  const [conta, setConta] = useState(false);
  return (
    <div className="casca">
      <nav className="menu" aria-label="Principal">
        <Link className="menu-marca" to="/">
          <img src="/icone.svg" alt="" width="36" height="36" /> Pregador
        </Link>
        {destinos.map(({ para, nome, icone }) => (
          <NavLink key={para} to={para} end={para === "/"}>
            <Icone nome={icone} /> {nome}
          </NavLink>
        ))}
        <button type="button" className="menu-conta" onClick={() => setConta(true)}>
          <Icone nome="conta" /> Conta
        </button>
      </nav>
      <div className="casca-tela"><Outlet /></div>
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
