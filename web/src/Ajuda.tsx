import { useState } from "react";
import { Link, useLocation } from "react-router";
import { acessoDe } from "./acessos";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta } from "./Conta";
import { ContarProblema } from "./Problemas";
import { ajudaDe, roteirosDe } from "./textosDeAjuda";

/** O que fazer primeiro, para cada função da pessoa na igreja. */
export function TelaAjuda() {
  const [contando, setContando] = useState(false);
  const roteiros = roteirosDe(acessoDe(useConta()));
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Primeiros passos" sobre="O que fazer primeiro no app. Aparece só o que faz parte da sua função." acoes={<button type="button" className="botao" onClick={() => setContando(true)}>Contar um problema</button>} />
      {contando && <ContarProblema aoFechar={() => setContando(false)} />}
      <p>Em cada página, o botão <span className="ajuda-exemplo"><Icone nome="ajuda" /> Ajuda</span>, ao lado do título, explica aquela página.</p>
      <div className="roteiros">
        {roteiros.map((r) => (
          <Secao key={r.id} titulo={r.titulo}>
            <p className="discreto">{r.sobre}</p>
            <ol className="passos">{r.passos.map((p) => <li key={p.texto}><span>{p.texto}</span>{p.para && <Link to={p.para}>{p.nome} <Icone nome="avancar" /></Link>}</li>)}</ol>
          </Secao>
        ))}
      </div>
    </main>
  );
}

/** Ao lado do título de cada página que tem uma explicação. */
export function BotaoAjuda() {
  const ajuda = ajudaDe(useLocation().pathname);
  const [aberta, setAberta] = useState(false);
  const [contando, setContando] = useState(false);
  if (!ajuda) return null;
  return (
    <>
      <button type="button" className="botao-ajuda" onClick={() => setAberta(true)}><Icone nome="ajuda" /> Ajuda</button>
      {aberta && (
        <Dialogo rotulo={`Ajuda: ${ajuda.titulo}`} aoFechar={() => setAberta(false)}>
          <h2>{ajuda.titulo}</h2>
          <ol className="passos">{ajuda.passos.map((p) => <li key={p}><span>{p}</span></li>)}</ol>
          {ajuda.nota && <p className="nota">{ajuda.nota}</p>}
          <button type="button" className="botao-texto" onClick={() => { setAberta(false); setContando(true); }}>Algo não funcionou? Contar um problema</button>
          <div className="dialogo-acoes"><Link className="botao" to="/ajuda" onClick={() => setAberta(false)}>Primeiros passos</Link><button type="button" className="botao principal" onClick={() => setAberta(false)}>Entendi</button></div>
        </Dialogo>
      )}
      {contando && <ContarProblema aoFechar={() => setContando(false)} />}
    </>
  );
}

const CHAVE = "primeiros-passos-vistos";
const jaViu = () => { try { return localStorage.getItem(CHAVE) === "1"; } catch { return false; } };
/** No Início, até a pessoa abrir ou dispensar. */
export function ConviteDaAjuda() {
  const [visto, setVisto] = useState(jaViu);
  if (visto) return null;
  const dispensar = () => { try { localStorage.setItem(CHAVE, "1"); } catch { /* sem armazenamento, o convite só volta na próxima vez */ } setVisto(true); };
  return (
    <section className="precisa convite-ajuda" aria-label="Primeiros passos">
      <div><h2>Primeira vez aqui?</h2><p>Veja em poucos passos o que fazer primeiro.</p></div>
      <div className="pessoas-acoes"><button type="button" className="botao" onClick={dispensar}>Agora não</button><Link className="botao principal" to="/ajuda" onClick={dispensar}>Ver os primeiros passos</Link></div>
    </section>
  );
}
