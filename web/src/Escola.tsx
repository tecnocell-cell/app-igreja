import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { lerRevistas } from "./acervo";
import { api, textoDoErro, type LicaoResumo, type Revista } from "./api";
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

function resumoDe(r: Revista) {
  const dadas = r.licoes.filter((l) => l.dada).length;
  const partes = [r.turma, r.licoes.length === 1 ? "1 lição" : `${r.licoes.length} lições`];
  if (dadas) partes.push(dadas === 1 ? "1 já dada" : `${dadas} já dadas`);
  return partes.filter(Boolean).join(", ");
}

export function Escola() {
  const [revistas, setRevistas] = useState<Revista[]>();
  const [doAparelho, setDoAparelho] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [editando, setEditando] = useState<Revista>();
  const [excluindo, setExcluindo] = useState<Revista>();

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

  async function excluir(revista: Revista) {
    setExcluindo(undefined);
    try {
      await api.excluirRevista(revista.id);
      setTentativa((t) => t + 1);
    } catch (e) {
      setErro(textoDoErro(e));
    }
  }

  const proxima = revistas && proximaAula(revistas);
  return (
    <main className="pagina pagina-larga">
      <header className="lista-topo">
        <h1>Escola Bíblica</h1>
        <Link className="botao principal" to="/escola/importar"><Icone nome="importar" /> Importar</Link>
      </header>
      {erro && (
        <div className="aviso" role="alert">
          <span>{erro}</span>
          <button type="button" className="botao" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
        </div>
      )}
      {doAparelho && !erro && <p className="nota" role="status">Sem conexão. Estas são as lições guardadas neste aparelho.</p>}
      {!revistas && !erro && <p className="discreto">Carregando…</p>}
      {revistas?.length === 0 && (
        <p className="discreto">
          Traga a revista da Escola Bíblica Dominical que a sua classe usa, em PDF, Word ou texto colado. O app separa as lições,
          marca os domingos e guarda tudo para você dar a aula pelo celular ou tablet.
        </p>
      )}
      {proxima && (
        <section className="andamento">
          <p>Próxima aula: {dataCurta(proxima.licao.data!)}{proxima.revista.turma && `, ${proxima.revista.turma}`}</p>
          <h2>{proxima.licao.titulo}</h2>
          <div className="andamento-acoes"><Link className="botao principal" to={`/escola/licoes/${proxima.licao.id}`}>Abrir a lição</Link></div>
        </section>
      )}
      {revistas?.map((r) => (
        <section key={r.id} className="parte">
          <header className="revista-topo">
            <div>
              <h2>{r.titulo}</h2>
              <p className="discreto">{resumoDe(r)}</p>
            </div>
            <button type="button" className="botao-icone" aria-label={`Opções de ${r.titulo}`} onClick={() => setEditando(r)}><Icone nome="ajustes" /></button>
          </header>
          {r.licoes.length > 0 && <ol className="etapas">{r.licoes.map((l) => <ItemLicao key={l.id} licao={l} />)}</ol>}
        </section>
      ))}
      {editando && (
        <EditarRevista
          revista={editando}
          aoSalvar={() => {
            setEditando(undefined);
            setTentativa((t) => t + 1);
          }}
          aoExcluir={() => {
            setExcluindo(editando);
            setEditando(undefined);
          }}
          aoFechar={() => setEditando(undefined)}
        />
      )}
      {excluindo && (
        <Confirmar titulo="Excluir a revista?" acao="Excluir" aoConfirmar={() => void excluir(excluindo)} aoFechar={() => setExcluindo(undefined)}>
          “{excluindo.titulo}” sai do app com todas as lições e as suas anotações. Não dá para desfazer.
        </Confirmar>
      )}
    </main>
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

function EditarRevista({ revista, aoSalvar, aoExcluir, aoFechar }: {
  revista: Revista;
  aoSalvar: () => void;
  aoExcluir: () => void;
  aoFechar: () => void;
}) {
  const [titulo, setTitulo] = useState(revista.titulo);
  const [turma, setTurma] = useState(revista.turma);
  const [erro, setErro] = useState("");

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    try {
      await api.editarRevista(revista.id, { titulo, turma });
      aoSalvar();
    } catch (e) {
      setErro(textoDoErro(e));
    }
  }

  return (
    <Dialogo rotulo="Opções da revista" aoFechar={aoFechar}>
      <h2>Revista</h2>
      <form className="formulario" onSubmit={salvar}>
        <div>
          <label htmlFor="revista-titulo">Nome</label>
          <input id="revista-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="revista-turma">Classe</label>
          <input id="revista-turma" value={turma} onChange={(e) => setTurma(e.target.value)} maxLength={100} placeholder="Adultos, jovens…" autoComplete="off" />
        </div>
        <Link className="botao" to={`/escola/importar?revista=${revista.id}`}><Icone nome="mais" /> Adicionar lições</Link>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao perigo afastado" onClick={aoExcluir}>Excluir</button>
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={!titulo.trim()}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}
