import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { Dialogo, Icone } from "./componentes";
import { JanelaConta, podePreparar, useConta } from "./Conta";
import { Marca, useTituloDaIgreja } from "./Site";
import { VersaoNova } from "./VersaoNova";

type Destino = { para: string; nome: string; icone: Parameters<typeof Icone>[0]["nome"]; soLargo?: boolean };

/** No celular não cabem mais que seis: o que sobra fica em "Mais". Membros não veem as ferramentas de preparo. */
function destinosDe(prepara: boolean): Destino[] {
  return [
    { para: "/", nome: "Início", icone: "inicio" },
    ...(prepara ? [{ para: "/mensagens", nome: "Mensagens", icone: "lista" } as const] : []),
    { para: "/biblia", nome: "Bíblia", icone: "biblia" },
    { para: "/panorama", nome: "Panorama", icone: "panorama" },
    ...(prepara
      ? ([
          { para: "/escola", nome: "Escola", icone: "escola" },
          { para: "/agenda", nome: "Agenda", icone: "agenda", soLargo: true },
        ] as const)
      : []),
    { para: "/igreja", nome: "Igreja", icone: "igreja", soLargo: prepara },
  ];
}

/** Moldura das telas principais: menu embaixo no celular e ao lado nas telas largas. */
export function Casca() {
  const [conta, setConta] = useState(false);
  const [mais, setMais] = useState(false);
  const minhaConta = useConta();
  const prepara = podePreparar(minhaConta);
  useTituloDaIgreja();
  const destinos = destinosDe(prepara);
  const caminho = useLocation().pathname;
  const emMais = destinos.some((d) => d.soLargo && d.para === caminho);
  return (
    <div className="casca">
      <nav className="menu" aria-label="Principal">
        <Link className="menu-marca" to="/">
          <Marca nome={minhaConta.vinculo?.igreja.nome} />
        </Link>
        {destinos.map(({ para, nome, icone, soLargo }) => (
          <NavLink key={para} to={para} end={para === "/"} className={soLargo ? "so-largo" : undefined}>
            <Icone nome={icone} /> {nome}
          </NavLink>
        ))}
        <button type="button" className="menu-conta so-largo" onClick={() => setConta(true)}>
          <Icone nome="conta" /> Conta
        </button>
        <button type="button" className="menu-conta so-estreito" aria-current={emMais ? "page" : undefined} onClick={() => setMais(true)}>
          <Icone nome="menu" /> Mais
        </button>
      </nav>
      <div className="casca-tela"><Outlet /></div>
      <VersaoNova />
      {mais && (
        <Dialogo rotulo="Mais opções" aoFechar={() => setMais(false)}>
          <div className="mais-opcoes">
            {destinos.filter((d) => d.soLargo).map((d) => (
              <Link key={d.para} to={d.para} onClick={() => setMais(false)}><Icone nome={d.icone} /> {d.nome}</Link>
            ))}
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
