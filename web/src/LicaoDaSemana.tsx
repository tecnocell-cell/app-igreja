import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api, textoDoErro, type LicaoDaClasse, type RevistaDaClasse } from "./api";
import { separarReferencias } from "./biblia";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { podePreparar, useConta } from "./Conta";
import { dataCurta, dataLonga, hojeLocal, licaoDaSemana } from "./cronograma";
import { PainelBiblia } from "./PainelBiblia";
import { comecoDoTrecho, localDoTrecho } from "./panorama";
import { TextoComPassagens } from "./TextoFormatado";

/** As revistas em andamento, cada uma com a lição da vez. A que já terminou sai da lista. */
function useClasses() {
  const [classes, setClasses] = useState<{ revista: RevistaDaClasse; licao: LicaoDaClasse }[]>();
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    api.licoesDaSemana(controle.signal).then(
      (revistas) => {
        if (controle.signal.aborted) return;
        const hoje = hojeLocal();
        setClasses(revistas.flatMap((revista) => {
          const licao = licaoDaSemana(revista.licoes, hoje);
          return licao ? [{ revista, licao }] : [];
        }));
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [tentativa]);
  return { classes, erro, recarregar: () => setTentativa((t) => t + 1) };
}

/** Só o convite para estudar: o texto da lição é da revista, que cada aluno tem a sua. */
export function TelaLicaoDaSemana() {
  const { classes, erro, recarregar } = useClasses();
  const [passagem, setPassagem] = useState<string>();
  const ensina = podePreparar(useConta());
  return (
    <main className="pagina">
      <Topo titulo="Lição da semana" sobre="O que cada classe da Escola Bíblica estuda na próxima aula." />
      {erro && (
        <div className="aviso" role="alert">
          <span>{erro}</span>
          <button type="button" className="botao" onClick={recarregar}>Tentar de novo</button>
        </div>
      )}
      {!classes && !erro && <p className="discreto">Carregando…</p>}
      {classes?.length === 0 && (
        ensina
          ? <p className="discreto">Nenhuma classe por aqui ainda. Para a sua aparecer, abra a revista em <Link to="/escola">Revistas e lições</Link>, marque “Mostrar para a congregação” e confira se as lições têm data.</p>
          : <p className="discreto">Nenhuma classe por aqui ainda. Quando o professor mostrar a revista da classe, a lição aparece nesta página.</p>
      )}
      {classes?.map(({ revista: r, licao: l }) => (
        <section key={r.id} className="licao classe">
          <header>
            <p className="classe-nome"><span className="etiqueta">{r.turma || "Escola Bíblica"}</span> {dataLonga(l.data)}</p>
            <h2>{l.titulo}</h2>
            <p className="discreto">{[r.titulo, r.professor && `Professor(a): ${r.professor}`].filter(Boolean).join(" · ")}</p>
          </header>
          {l.texto_aureo && <div className="aureo"><h3>Texto áureo</h3><p><TextoComPassagens texto={l.texto_aureo} aoAbrir={setPassagem} /></p></div>}
          {l.leitura && (
            <div>
              <h3>Leitura bíblica</h3>
              <Leituras leitura={l.leitura} aoAbrir={setPassagem} />
            </div>
          )}
          {r.licoes.length > 1 && (
            <details>
              <summary>Todas as lições da revista</summary>
              <ol className="classe-licoes">
                {r.licoes.map((x) => (
                  <li key={x.id} aria-current={x.id === l.id ? "true" : undefined}>
                    <span className="discreto">{dataCurta(x.data)}</span> <span>{x.titulo}</span>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      ))}
      {passagem && <PainelBiblia referencia={passagem} aoFechar={() => setPassagem(undefined)} />}
    </main>
  );
}

/** Um botão por trecho; o que o app não reconhece fica como texto. */
export function Leituras({ leitura, aoAbrir }: { leitura: string; aoAbrir: (referencia: string) => void }) {
  return (
    <div className="licao-leituras">
      {separarReferencias(leitura).map((r) =>
        localDoTrecho(r.referencia) ? (
          <button key={r.rotulo} type="button" className="botao" onClick={() => aoAbrir(comecoDoTrecho(r.referencia))}>
            <Icone nome="biblia" /> {r.rotulo}
          </button>
        ) : (
          <p key={r.rotulo}>{r.rotulo}</p>
        ),
      )}
    </div>
  );
}

/** Na tela de início. Sem lição, ou sem conexão, não ocupa lugar. */
export function ConviteDaLicao() {
  const { classes } = useClasses();
  if (!classes?.length) return null;
  return (
    <section className="andamento">
      <p>Escola Bíblica</p>
      <ul className="classe-resumo">
        {classes.slice(0, 4).map(({ revista: r, licao: l }) => (
          <li key={r.id}><strong>{l.titulo}</strong><span className="discreto">{[r.turma, dataCurta(l.data)].filter(Boolean).join(" · ")}</span></li>
        ))}
      </ul>
      <div className="andamento-acoes"><Link className="botao principal" to="/licao-da-semana">Ver a lição da semana</Link></div>
    </section>
  );
}
