import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { lerRevistas } from "./acervo";
import { api, textoDoErro, type CamposRevista, type LicaoResumo, type Revista } from "./api";
import { capaDe } from "./CartaoMensagem";
import { Topo } from "./Casca";
import { Confirmar, Dialogo, Icone } from "./componentes";
import { dataCurta, hojeLocal } from "./cronograma";

/** A próxima aula: a primeira com data de hoje em diante que ainda não foi dada. */
function proximaAula(revistas: Revista[]) {
  const hoje = hojeLocal();
  return revistas
    .flatMap((revista) => revista.licoes.map((licao) => ({ revista, licao })))
    .filter(({ licao }) => !licao.dada && licao.data !== null && licao.data >= hoje)
    .sort((a, b) => a.licao.data!.localeCompare(b.licao.data!))[0];
}

function andamentoDe(r: Revista) {
  const dadas = r.licoes.filter((l) => l.dada).length;
  const total = r.licoes.length === 1 ? "1 lição" : `${r.licoes.length} lições`;
  return dadas ? `${total}, ${dadas === 1 ? "1 já dada" : `${dadas} já dadas`}` : total;
}

function useRevistas() {
  const [revistas, setRevistas] = useState<Revista[]>();
  const [doAparelho, setDoAparelho] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const recarregar = () => setTentativa((t) => t + 1);

  useEffect(() => {
    const controle = new AbortController();
    lerRevistas(controle.signal).then(
      (r) => {
        if (controle.signal.aborted) return;
        setRevistas(r.dados);
        setDoAparelho(r.doAparelho);
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [tentativa]);

  const avisos: ReactNode = (
    <>
      {erro && (
        <div className="aviso" role="alert">
          <span>{erro}</span>
          <button type="button" className="botao" onClick={recarregar}>Tentar de novo</button>
        </div>
      )}
      {doAparelho && !erro && <p className="nota" role="status">Sem conexão. Estas são as lições guardadas neste aparelho.</p>}
      {!revistas && !erro && <p className="discreto">Carregando…</p>}
    </>
  );
  return { revistas, recarregar, setErro, avisos };
}

/** A capa é feita pelo app: a da editora tem dono. */
function Capa({ revista: r }: { revista: Revista }) {
  return (
    <span className={`capa-revista fundo-${capaDe(r)}`} aria-hidden="true">
      <span>{r.turma || "Escola Bíblica"}</span>
      <strong>{r.titulo}</strong>
      <span>{r.trimestre}</span>
    </span>
  );
}

function ProximaAula({ revistas }: { revistas: Revista[] }) {
  const proxima = proximaAula(revistas);
  if (!proxima) return null;
  const { licao, revista } = proxima;
  return (
    <section className="andamento">
      <p>Próxima aula: {dataCurta(licao.data!)}{revista.turma && `, ${revista.turma}`}</p>
      <h2>{licao.titulo}</h2>
      <div className="andamento-acoes"><Link className="botao principal" to={`/escola/licoes/${licao.id}`}>Abrir a lição</Link></div>
    </section>
  );
}

export function Escola() {
  const { revistas, avisos } = useRevistas();
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Revistas e lições" sobre="As revistas da Escola Bíblica que você usa, lição por lição." acoes={<Link className="botao principal" to="/escola/importar"><Icone nome="importar" /> Importar revista</Link>} />
      {avisos}
      {revistas?.length === 0 && (
        <p className="discreto">
          Traga a revista da Escola Bíblica Dominical que a sua classe usa, em PDF, Word ou texto colado. O app separa as lições,
          marca os domingos e guarda tudo para você dar a aula pelo celular ou tablet.
        </p>
      )}
      {revistas && <ProximaAula revistas={revistas} />}
      {revistas && revistas.length > 0 && (
        <section>
          <h2>Minhas revistas</h2>
          <ul className="estante">
            {revistas.map((r) => (
              <li key={r.id}>
                <Link to={`/escola/revistas/${r.id}`}>
                  <Capa revista={r} />
                  <span className="estante-texto">
                    <strong>{r.titulo}</strong>
                    {r.tema && <span>{r.tema}</span>}
                    {(r.turma || r.trimestre) && (
                      <span>{[r.turma, r.trimestre].filter(Boolean).map((t) => <span key={t} className="etiqueta">{t}</span>)}</span>
                    )}
                    {r.comentarista && <span className="discreto">Comentarista: {r.comentarista}</span>}
                    <span className="discreto">{andamentoDe(r)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export function TelaRevista({ id }: { id: string }) {
  const navegar = useNavigate();
  const { revistas, recarregar, setErro, avisos } = useRevistas();
  const [janela, setJanela] = useState<"editar" | "excluir">();
  const revista = revistas?.find((r) => r.id === id);

  async function excluir() {
    setJanela(undefined);
    try {
      await api.excluirRevista(id);
      await navegar("/escola", { replace: true });
    } catch (e) {
      setErro(textoDoErro(e));
    }
  }

  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo={revista?.titulo ?? "Revista"}
        sobre={revista?.tema}
        voltar={{ para: "/escola", nome: "Revistas e lições" }}
        acoes={revista && (
          <>
            <button type="button" className="botao" onClick={() => setJanela("editar")}>Editar</button>
            <Link className="botao" to={`/escola/importar?revista=${id}`}><Icone nome="mais" /> Adicionar lições</Link>
          </>
        )}
      />
      {avisos}
      {revistas && !revista && <p className="discreto">Esta revista não está mais na sua biblioteca.</p>}
      {revista && (
        <>
          <div className="revista-sobre">
            <Capa revista={revista} />
            <dl>
              {([["Classe", revista.turma], ["Trimestre", revista.trimestre], ["Comentarista", revista.comentarista], ["Andamento", andamentoDe(revista)]] as const)
                .filter(([, valor]) => valor)
                .map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>{valor}</dd></div>)}
            </dl>
          </div>
          <ProximaAula revistas={[revista]} />
          <Compartilhar revista={revista} aoMudar={recarregar} aoFalhar={setErro} />
          <section>
            <h2>Lições</h2>
            {revista.licoes.length > 0
              ? <ol className="etapas">{revista.licoes.map((l) => <ItemLicao key={l.id} licao={l} />)}</ol>
              : <p className="discreto">Nenhuma lição nesta revista.</p>}
          </section>
        </>
      )}
      {revista && janela === "editar" && (
        <EditarRevista
          revista={revista}
          aoSalvar={() => {
            setJanela(undefined);
            recarregar();
          }}
          aoExcluir={() => setJanela("excluir")}
          aoFechar={() => setJanela(undefined)}
        />
      )}
      {revista && janela === "excluir" && (
        <Confirmar titulo="Excluir a revista?" acao="Excluir" aoConfirmar={() => void excluir()} aoFechar={() => setJanela(undefined)}>
          “{revista.titulo}” sai do app com todas as lições e as suas anotações. Não dá para desfazer.
        </Confirmar>
      )}
    </main>
  );
}

/** Começa desligado: só o professor decide mostrar a revista dele. */
function Compartilhar({ revista, aoMudar, aoFalhar }: { revista: Revista; aoMudar: () => void; aoFalhar: (erro: string) => void }) {
  const [salvando, setSalvando] = useState(false);
  async function mudar(compartilhada: boolean) {
    setSalvando(true);
    try {
      await api.editarRevista(revista.id, { compartilhada });
      aoMudar();
    } catch (e) {
      aoFalhar(textoDoErro(e));
    } finally {
      setSalvando(false);
    }
  }
  const semData = revista.licoes.filter((l) => !l.data).length;
  return (
    <section>
      <label className="marcar">
        <input type="checkbox" checked={revista.compartilhada ?? false} disabled={salvando} onChange={(e) => void mudar(e.target.checked)} />
        Mostrar para a congregação
      </label>
      <p className="discreto">
        Na página “Lição da semana”, as pessoas da sua congregação veem o título, a data, a leitura bíblica e o texto áureo. O texto da lição e as suas anotações continuam só com você.
        {revista.compartilhada && semData > 0 && ` ${semData === 1 ? "Uma lição está sem data e não aparece" : `${semData} lições estão sem data e não aparecem`} para elas.`}
      </p>
    </section>
  );
}

function ItemLicao({ licao: l }: { licao: LicaoResumo }) {
  return (
    <li>
      <Link to={`/escola/licoes/${l.id}`}>
        <span className={l.dada ? "etapa-marca feita" : "etapa-marca"}>{l.dada && <Icone nome="feito" />}</span>
        <span>
          <strong>{l.titulo}{l.dada && <span className="so-leitor"> (já dada)</span>}</strong>
          {l.leitura && <span className="etapa-temas">{l.leitura}</span>}
        </span>
        {l.data && <span className="etapa-data">{dataCurta(l.data)}</span>}
      </Link>
    </li>
  );
}

/** Os mesmos campos ao importar e ao editar. Só o nome é obrigatório. */
export function CamposDaRevista({ campos, aoMudar }: { campos: CamposRevista; aoMudar: (campos: CamposRevista) => void }) {
  const campo = (nome: keyof CamposRevista, rotulo: string, maximo: number, exemplo?: string) => (
    <div>
      <label htmlFor={`revista-${nome}`}>{rotulo}</label>
      <input
        id={`revista-${nome}`}
        value={campos[nome]}
        onChange={(e) => aoMudar({ ...campos, [nome]: e.target.value })}
        maxLength={maximo}
        placeholder={exemplo}
        autoComplete="off"
      />
    </div>
  );
  return (
    <>
      {campo("titulo", "Nome da revista", 200)}
      {campo("tema", "Tema (opcional)", 200, "Uma frase sobre o assunto")}
      <div className="formulario-dupla">
        {campo("turma", "Classe (opcional)", 100, "Adultos, jovens…")}
        {campo("trimestre", "Trimestre (opcional)", 40, "1º trimestre de 2027")}
      </div>
      {campo("comentarista", "Comentarista (opcional)", 100)}
    </>
  );
}

function EditarRevista({ revista, aoSalvar, aoExcluir, aoFechar }: {
  revista: Revista;
  aoSalvar: () => void;
  aoExcluir: () => void;
  aoFechar: () => void;
}) {
  const { titulo, turma, tema, trimestre, comentarista } = revista;
  const [campos, setCampos] = useState<CamposRevista>({ titulo, turma, tema, trimestre, comentarista });
  const [erro, setErro] = useState("");

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    try {
      await api.editarRevista(revista.id, campos);
      aoSalvar();
    } catch (e) {
      setErro(textoDoErro(e));
    }
  }

  return (
    <Dialogo rotulo="Editar a revista" aoFechar={aoFechar}>
      <h2>Editar a revista</h2>
      <form className="formulario" onSubmit={salvar}>
        <CamposDaRevista campos={campos} aoMudar={setCampos} />
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao perigo afastado" onClick={aoExcluir}>Excluir</button>
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={!campos.titulo.trim()}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}
