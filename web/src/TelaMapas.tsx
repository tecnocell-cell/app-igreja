import { useEffect, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router";
import { livros, nomeDoLivro } from "./biblia";
import { COM_ESTUDO, DEUTEROCANONICOS, DEUTEROCANONICOS_COM_ESTUDO, SO_PARA_ESTUDO } from "./aprofundar";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { ConviteDoLivro } from "./TelaLivroDeEstudos";
import { ConviteDaArvore } from "./TelaGenealogia";
import { ConteudoDoMapa } from "./MapaDoLivro";
import { imagemDoMapa, ordemDosMapas, pdfDosMapas, useMapas, type Mapas } from "./mapas";
import { comecoDoTrecho } from "./panorama";

const Faltando = () => (
  <p className="discreto">Os mapas não abriram. Confira a conexão. Se continuar, eles ainda não foram copiados para este servidor.</p>
);

function Secao({ mapas, nome, cor, icone, ids }: { mapas: Mapas; nome: string; cor: string; icone?: string; ids: string[] }) {
  return (
    <section className="mapas-secao" style={{ "--cor-mapa": cor } as CSSProperties}>
      <h2><span>{nome}</span> <span>{ids.length}</span>{icone && <img src={imagemDoMapa(icone)} alt="" loading="lazy" />}</h2>
      <ul>
        {ids.map((id) => (
          <li key={id}>
            <Link to={`/panorama/mapas/${id}`}>
              <img src={imagemDoMapa(id)} alt="" loading="lazy" />
              <span><strong>{mapas.livros[id]!.nome}</strong><span>{mapas.livros[id]!.frase}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** No lugar da frase do material, que fala só da página do mapa. */
const INDICE = `Antigo Testamento: 39 livros • Novo Testamento: 27 livros • 1 página de mapa para cada um, na ordem da Bíblia. ${COM_ESTUDO.length < 66 ? `${COM_ESTUDO.length} livros já têm` : "Todos têm"} também o estudo com páginas ilustradas.`;

/** O material inteiro: capa, como usar, índice, bônus e os próximos passos. */
export function TelaMapas() {
  const mapas = useMapas();
  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo="Mapas da Bíblia"
        voltar={{ para: "/panorama", nome: "Panorama" }}
        acoes={mapas && <a className="botao" href={pdfDosMapas()} target="_blank" rel="noreferrer"><Icone nome="exportar" /> PDF completo</a>}
      />
      {mapas === undefined && <p className="discreto">Carregando…</p>}
      {mapas === null && <Faltando />}
      {mapas && (
        <div className="mapas">
          <header className="mapas-capa">
            <img src={imagemDoMapa("capa")} alt="" />
            <div>
              <p className="mapas-titulo">{mapas.capa.titulo}</p>
              <p className="mapas-subtitulo">{mapas.capa.subtitulo}</p>
              <p>{mapas.capa.texto}</p>
              <p className="mapa-selos">{mapas.capa.selos.map((s) => <span key={s}>{s}</span>)}</p>
              <p>{mapas.capa.publico}</p>
              <p className="miudo">{mapas.capa.nota}</p>
            </div>
          </header>

          <details className="mapas-uso">
            <summary>{mapas.uso.titulo}</summary>
            <p>{mapas.uso.texto}</p>
            <ol>{mapas.uso.passos.map((p) => <li key={p.titulo}><strong>{p.titulo}</strong> {p.texto}</li>)}</ol>
            <h3>{mapas.uso.anatomia_titulo}</h3>
            <ul>{mapas.uso.anatomia.map((a) => <li key={a}>{a}</li>)}</ul>
            <p>{mapas.uso.nota}</p>
          </details>

          <ConviteDoLivro />
          <ConviteDaArvore />
          <p className="discreto">{INDICE}</p>
          {mapas.secoes.map((s) => <Secao key={s.nome} mapas={mapas} nome={s.nome} cor={s.cor} icone={s.icone} ids={s.livros} />)}
          <p className="discreto">{mapas.indice.nota}</p>

          <header className="mapas-capa">
            <img src={imagemDoMapa("capa")} alt="" loading="lazy" />
            <div>
              <p className="mapa-selos"><span>{mapas.bonus.selo}</span></p>
              <p className="mapas-titulo">{mapas.bonus.titulo}</p>
              <p className="mapas-subtitulo">{mapas.bonus.lista}</p>
              <p>{mapas.bonus.texto}</p>
              <p className="miudo">{mapas.bonus.nota}</p>
            </div>
          </header>
          <p className="aprofundar-a-parte">
            <strong>{SO_PARA_ESTUDO}.</strong> Estes livros não fazem parte dos 66 livros da Bíblia deste app. {DEUTEROCANONICOS_COM_ESTUDO.length < 7 ? `Já com páginas ilustradas: ${DEUTEROCANONICOS_COM_ESTUDO.map((id) => DEUTEROCANONICOS[id]!.nome).join(", ")}.` : "Todos têm páginas ilustradas."}
          </p>
          <Secao mapas={mapas} nome="Bônus deuterocanônico" cor={mapas.bonus.cor} ids={mapas.bonus.livros} />

          <section className="mapas-fim">
            <h2>{mapas.fim.titulo}</h2>
            <p>{mapas.fim.texto}</p>
            <ul>{mapas.fim.jeitos.map((j) => <li key={j}>{j}</li>)}</ul>
            <h3>{mapas.fim.dicas_titulo}</h3>
            <ul>{mapas.fim.dicas.map((d) => <li key={d}>{d}</li>)}</ul>
            <blockquote className="mapa-verso"><p>{mapas.fim.verso.texto}</p><cite>{mapas.fim.verso.ref}</cite></blockquote>
          </section>
          <p className="discreto miudo">{mapas.credito}</p>
        </div>
      )}
    </main>
  );
}

export function TelaMapa({ id }: { id: string }) {
  const mapas = useMapas();
  const navegar = useNavigate();
  useEffect(() => void window.scrollTo(0, 0), []);

  const mapa = mapas?.livros[id];
  const naBiblia = livros.some((l) => l.id === id);
  const ordem = mapas ? ordemDosMapas(mapas) : [];
  const [antes, depois] = [ordem[ordem.indexOf(id) - 1], ordem[ordem.indexOf(id) + 1]];
  const abrir = (referencia: string) =>
    void navegar(`/biblia?ref=${encodeURIComponent(comecoDoTrecho(referencia))}`, { state: { voltar: "ao mapa" } });

  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo={mapa?.nome ?? "Mapa do livro"}
        voltar={{ para: "/panorama/mapas", nome: "Mapas da Bíblia" }}
        acoes={mapa && naBiblia && <Link className="botao" to={`/panorama/${id}`}><Icone nome="panorama" /> Estudo completo</Link>}
      />
      {mapas === undefined && <p className="discreto">Carregando…</p>}
      {mapas === null && <Faltando />}
      {mapas && !mapa && <p className="discreto">Este mapa não existe.</p>}
      {mapas && mapa && (
        <>
          <ConteudoDoMapa mapas={mapas} livro={id} nome={naBiblia ? nomeDoLivro(id) : mapa.nome} abrir={naBiblia ? abrir : undefined} />
          <ConviteDoLivro livro={id} />
          <ConviteDaArvore livro={id} />
          <nav className="etapa-vizinhas" aria-label="Outros mapas">
            {antes && <Link className="botao" to={`/panorama/mapas/${antes}`}><Icone nome="voltar" /> {mapas.livros[antes]!.nome}</Link>}
            {depois && <Link className="botao seguinte" to={`/panorama/mapas/${depois}`}>{mapas.livros[depois]!.nome} <Icone nome="avancar" /></Link>}
          </nav>
        </>
      )}
    </main>
  );
}

/** O convite no alto do panorama. Só aparece onde o material existe. */
export function CartaoDosMapas() {
  const mapas = useMapas();
  if (!mapas) return null;
  return (
    <Link className="mapas-convite" to="/panorama/mapas">
      <img src={imagemDoMapa("capa")} alt="" />
      <span><strong>Mapas da Bíblia</strong><span>Cada livro em uma página: personagens, estrutura, rota e perguntas para a aula.</span></span>
      <Icone nome="avancar" />
    </Link>
  );
}
