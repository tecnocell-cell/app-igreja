import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { livros, type Local } from "./biblia";
import { CreditoPanorama, FichaDoLivro } from "./BlocosPanorama";
import { Dialogo, Icone } from "./componentes";
import { carregarPanorama, corDaEtapa, localDoTrecho, type Panorama } from "./panorama";

/** Visão geral do livro aberto na Bíblia. O panorama inteiro fica em TelaPanorama.tsx. */
export function PainelPanorama({ livro: inicial, ir, aoFechar }: {
  livro: string;
  ir: (local: Local) => void;
  aoFechar: () => void;
}) {
  const [livro, setLivro] = useState(inicial);
  const [panorama, setPanorama] = useState<Panorama>();
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let atual = true;
    setFalhou(false);
    carregarPanorama().then(
      (p) => atual && setPanorama(p),
      () => atual && setFalhou(true),
    );
    return () => void (atual = false);
  }, [tentativa]);

  useEffect(() => {
    // Com chaves: em navegadores novos scrollTo devolve uma Promise, que o React tomaria por função de limpeza.
    topo.current?.closest("dialog")?.scrollTo(0, 0);
  }, [livro]);

  function abrir(referencia: string) {
    const local = localDoTrecho(referencia);
    if (!local) return;
    aoFechar();
    ir(local);
  }

  const dados = panorama?.livros[livro];
  return (
    <Dialogo rotulo="Panorama do livro" classe="gaveta gaveta-estudo" aoFechar={aoFechar}>
      <div className="panorama-topo">
        <h2>Panorama do livro</h2>
        <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar panorama">
          <Icone nome="fechar" />
        </button>
      </div>
      <div className={`estudo panorama ${corDaEtapa(livro)}`} ref={topo}>
        {falhou && (
          <div className="aviso" role="alert">
            <span>O panorama não carregou.</span>
            <button type="button" className="botao" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
          </div>
        )}
        {!panorama && !falhou && <p className="discreto">Carregando…</p>}
        {dados && (
          <>
            <select aria-label="Livro do panorama" value={livro} onChange={(e) => setLivro(e.target.value)}>
              {livros.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            </select>
            <Link className="botao" to={`/panorama/${livro}`}>Ver com temas e ilustrações</Link>
            <FichaDoLivro livro={livro} dados={dados} abrir={abrir} />
            <CreditoPanorama />
          </>
        )}
      </div>
    </Dialogo>
  );
}
