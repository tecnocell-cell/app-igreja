import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { acessoDe } from "./acessos";
import { BotaoAjuda } from "./Ajuda";
import { Busca } from "./Busca";
import { Dialogo, Icone } from "./componentes";
import { JanelaConta, useConta } from "./Conta";
import { barraDoCelular, menuDe, ondeEsta, podeAbrir, type GrupoDoMenu } from "./menu";
import { ContarProblema } from "./Problemas";
import { ComPendencias, contar, usePendencias } from "./Pendencias";
import { Marca, useTituloDaIgreja } from "./Site";
import { VersaoNova } from "./VersaoNova";

function Numero({ n }: { n: number }) {
  return n > 0 ? <span className="menu-numero" role="img" aria-label={`${n} esperando você`}>{n > 99 ? "99+" : n}</span> : null;
}

/**
 * O menu inteiro. Quem tem muitas áreas vê um submenu por vez, e todas as áreas cabem na tela;
 * quem tem poucas páginas vê tudo aberto.
 */
function MenuCompleto({ aoIr }: { aoIr?: () => void }) {
  const menu = menuDe(acessoDe(useConta()));
  const caminho = useLocation().pathname;
  const numeros = contar(usePendencias());
  const atual = ondeEsta(menu, caminho);
  const tudoAberto = menu.reduce((t, g) => t + g.itens.length, 0) <= 12;
  const [aberto, setAberto] = useState(atual.grupo?.id);
  // Ao mudar de área, por um link da página, o submenu acompanha.
  useEffect(() => setAberto(atual.grupo?.id), [atual.grupo?.id]);
  const itens = (g: GrupoDoMenu) => (
    <ul>
      {g.itens.map((i) => (
        <li key={i.para}>
          <Link to={i.para} aria-current={atual.item === i ? "page" : undefined} onClick={aoIr}>
            <Icone nome={i.icone} /> <span>{i.nome}</span> {i.conta && <Numero n={numeros[i.conta]} />}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={tudoAberto ? "menu-grupos" : "menu-grupos com-submenu"}>
      {menu.map((g) => {
        if (!g.titulo) return <div key={g.id}>{itens(g)}</div>;
        if (tudoAberto) return <div key={g.id}><p className="menu-titulo">{g.titulo}</p>{itens(g)}</div>;
        const esteAberto = aberto === g.id;
        return (
          <div key={g.id} className={esteAberto ? "menu-area aberta" : "menu-area"}>
            <button type="button" aria-expanded={esteAberto} data-atual={atual.grupo === g || undefined} onClick={() => setAberto(esteAberto ? undefined : g.id)}>
              <Icone nome={g.icone} /> <span>{g.titulo}</span>
              {!esteAberto && <Numero n={g.itens.reduce((t, i) => t + (i.conta ? numeros[i.conta] : 0), 0)} />}
              <Icone nome={esteAberto ? "descer" : "avancar"} />
            </button>
            {esteAberto && itens(g)}
          </div>
        );
      })}
    </div>
  );
}

function BotaoConta({ aoAbrir }: { aoAbrir: () => void }) {
  const conta = useConta();
  const nome = conta.nome || conta.email;
  return (
    <button type="button" className="menu-pessoa" title="Minha conta" onClick={aoAbrir}>
      <span className="menu-inicial" aria-hidden="true">{nome[0]?.toUpperCase()}</span>
      <span><strong>{nome}</strong><span>{conta.vinculo?.cargo} · {conta.vinculo?.congregacao.nome}</span></span>
      <Icone nome="ajustes" />
    </button>
  );
}

const BotaoBusca = ({ aoAbrir, atalho }: { aoAbrir: () => void; atalho?: boolean }) => (
  <button type="button" className="menu-busca" onClick={aoAbrir}><Icone nome="buscar" /> <span>Buscar no app</span>{atalho && <kbd aria-hidden="true">Ctrl K</kbd>}</button>
);

/** Moldura das telas: menu ao lado nas telas largas; no celular, uma barra embaixo e o menu completo em uma gaveta. */
export function Casca() {
  return <ComPendencias><Moldura /></ComPendencias>;
}

function Moldura() {
  const [janela, setJanela] = useState<"conta" | "menu" | "busca" | "problema">();
  const conta = useConta();
  const acesso = acessoDe(conta);
  const caminho = useLocation().pathname;
  const numeros = contar(usePendencias());
  const barra = barraDoCelular(acesso);
  // Acende na barra só a página em que a pessoa está; as que não estão na barra acendem o Menu.
  const atual = ondeEsta(menuDe(acesso), caminho).item?.para;
  useTituloDaIgreja();
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      // Uma janela aberta pode ter algo escrito: a busca espera ela fechar.
      if (!document.querySelector("dialog[open]")) setJanela("busca");
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);
  return (
    <div className="casca">
      <nav className="lateral" aria-label="Principal">
        <Link className="menu-marca" to="/"><Marca nome={conta.vinculo?.igreja.nome} /></Link>
        <BotaoBusca atalho aoAbrir={() => setJanela("busca")} />
        <MenuCompleto />
        <BotaoConta aoAbrir={() => setJanela("conta")} />
      </nav>
      <nav className="barra-celular" aria-label="Atalhos">
        {barra.map((i) => (
          <Link key={i.para} to={i.para} aria-current={atual === i.para ? "page" : undefined}><Icone nome={i.icone} /> {i.curto}</Link>
        ))}
        <button type="button" aria-current={barra.some((i) => i.para === atual) ? undefined : "page"} onClick={() => setJanela("menu")}>
          <span className="com-numero"><Icone nome="menu" /><Numero n={Object.values(numeros).reduce((t, n) => t + n, 0)} /></span> Menu
        </button>
      </nav>
      <div className="casca-tela">{podeAbrir(acesso, caminho) ? <Outlet /> : <SemAcesso />}</div>
      <VersaoNova />
      {janela === "menu" && (
        <Dialogo rotulo="Menu" classe="menu-gaveta" aoFechar={() => setJanela(undefined)}>
          <div className="menu-gaveta-topo">
            <Marca nome={conta.vinculo?.igreja.nome} />
            <button type="button" className="botao-icone" aria-label="Fechar o menu" onClick={() => setJanela(undefined)}><Icone nome="fechar" /></button>
          </div>
          <BotaoBusca aoAbrir={() => setJanela("busca")} />
          <MenuCompleto aoIr={() => setJanela(undefined)} />
          <BotaoConta aoAbrir={() => setJanela("conta")} />
        </Dialogo>
      )}
      {janela === "busca" && <Busca aoFechar={() => setJanela(undefined)} />}
      {janela === "conta" && <JanelaConta aoFechar={() => setJanela(undefined)} aoContar={() => setJanela("problema")} />}
      {janela === "problema" && <ContarProblema aoFechar={() => setJanela(undefined)} />}
    </div>
  );
}

function SemAcesso() {
  return (
    <main className="pagina vazio">
      <h1>Esta página não faz parte do seu acesso</h1>
      <p className="discreto">O que cada pessoa vê depende da função dela na igreja. Se você precisa desta página, fale com o dirigente da sua congregação.</p>
      <Link className="botao" to="/">Ir para o início</Link>
    </main>
  );
}

/** O mesmo bloqueio, para as telas cheias, que ficam fora da moldura. */
export function SoComAcesso() {
  return podeAbrir(acessoDe(useConta()), useLocation().pathname) ? <Outlet /> : <SemAcesso />;
}

/** O topo de toda página: em que parte do app está, o título e o que se pode fazer. */
export function Topo({ titulo, sobre, acoes, voltar }: { titulo: string; sobre?: ReactNode; acoes?: ReactNode; voltar?: { para: string; nome: string } }) {
  const { grupo } = ondeEsta(menuDe(acessoDe(useConta())), useLocation().pathname);
  return (
    <header className="topo-pagina">
      <div>
        {voltar
          ? <Link className="voltar" to={voltar.para}><Icone nome="voltar" /> {voltar.nome}</Link>
          : grupo?.titulo && <p className="topo-grupo">{grupo.titulo}</p>}
        <div className="topo-titulo"><h1>{titulo}</h1><BotaoAjuda /></div>
        {sobre && <p className="discreto">{sobre}</p>}
      </div>
      {acoes && <div className="topo-acoes">{acoes}</div>}
    </header>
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
