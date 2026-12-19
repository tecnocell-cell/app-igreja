import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { obterLicao } from "./acervo";
import { api, textoDoErro, type CamposLicao, type Licao } from "./api";
import { separarReferencias } from "./biblia";
import { AreaTexto, Confirmar, Icone } from "./componentes";
import { dataLonga } from "./cronograma";
import { PainelBiblia } from "./PainelBiblia";
import { comecoDoTrecho, localDoTrecho } from "./panorama";
import { TextoComPassagens, TextoFormatado } from "./TextoFormatado";

/** A lição como o professor usa na aula: leitura, texto e anotações próprias. */
export function TelaLicao({ id }: { id: string }) {
  const navegar = useNavigate();
  const [licao, setLicao] = useState<Licao>();
  const [doAparelho, setDoAparelho] = useState(false);
  const [notas, setNotas] = useState("");
  const [editando, setEditando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [saindo, setSaindo] = useState<() => void>();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  /** A Bíblia abre por cima da lição, para a pessoa não perder o lugar. */
  const [passagem, setPassagem] = useState<string>();

  useEffect(() => {
    const controle = new AbortController();
    obterLicao(id, controle.signal).then(
      ({ dados, doAparelho }) => {
        if (controle.signal.aborted) return;
        setLicao(dados);
        setNotas(dados.notas);
        setDoAparelho(doAparelho);
        setErro("");
      },
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [id, tentativa]);

  async function salvar(campos: Partial<CamposLicao>) {
    setSalvando(true);
    setErro("");
    try {
      setLicao(await api.editarLicao(id, campos));
      setDoAparelho(false);
      return true;
    } catch (e) {
      setErro(`Não foi salvo. ${textoDoErro(e)}`);
      return false;
    } finally {
      setSalvando(false);
    }
  }

  const daRevista = licao ? `/escola/revistas/${licao.revista_id}` : "/escola";
  const notasMudaram = licao !== undefined && notas !== licao.notas;
  useEffect(() => {
    if (!notasMudaram) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [notasMudaram]);

  /** Guarda as anotações antes de mudar de tela. Se não der, a pessoa decide. */
  async function sair(para: string, state?: object) {
    const ir = () => void navegar(para, { state });
    if (notasMudaram && !(await salvar({ notas }))) setSaindo(() => ir);
    else ir();
  }

  async function excluir() {
    setExcluindo(false);
    try {
      await api.excluirLicao(id);
      await navegar(daRevista, { replace: true });
    } catch (e) {
      setErro(textoDoErro(e));
    }
  }

  return (
    <>
      <header className="barra">
        <button type="button" className="voltar voltar-botao" onClick={() => void sair(daRevista)}><Icone nome="voltar" /> {licao ? "Lições da revista" : "Escola Bíblica"}</button>
        {licao && !editando && <button type="button" className="botao" onClick={() => setEditando(true)}>Editar</button>}
      </header>
      <main className="pagina licao">
        {erro && (
          <div className="aviso" role="alert">
            <span>{erro}</span>
            {!licao && <button type="button" className="botao" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>}
          </div>
        )}
        {doAparelho && <p className="nota" role="status">Sem conexão. Você pode dar a aula, mas só dá para salvar mudanças com internet.</p>}
        {!licao && !erro && <p className="discreto">Carregando…</p>}
        {licao && editando && (
          <EditarLicao
            licao={licao}
            salvando={salvando}
            aoSalvar={async (campos) => {
              if (await salvar(campos)) setEditando(false);
            }}
            aoFechar={() => setEditando(false)}
            aoExcluir={() => setExcluindo(true)}
          />
        )}
        {licao && !editando && (
          <>
            <header>
              {licao.data && <p className="discreto">{dataLonga(licao.data)}</p>}
              <h1>{licao.titulo}</h1>
            </header>
            {licao.texto_aureo && <section className="aureo"><h2>Texto áureo</h2><p><TextoComPassagens texto={licao.texto_aureo} aoAbrir={setPassagem} /></p></section>}
            {licao.leitura && (
              <section>
                <h2>Leitura bíblica</h2>
                <div className="licao-leituras">
                  {separarReferencias(licao.leitura).map((r) =>
                    localDoTrecho(r.referencia) ? (
                      <button
                        key={r.rotulo}
                        type="button"
                        className="botao"
                        onClick={() => setPassagem(comecoDoTrecho(r.referencia))}
                      >
                        <Icone nome="biblia" /> {r.rotulo}
                      </button>
                    ) : (
                      <p key={r.rotulo}>{r.rotulo}</p>
                    ),
                  )}
                </div>
              </section>
            )}
            <TextoFormatado texto={licao.texto} aoAbrir={setPassagem} />
            <section>
              <label htmlFor="licao-notas">Minhas anotações para a aula</label>
              <AreaTexto id="licao-notas" valor={notas} aoMudar={setNotas} maxLength={50_000} placeholder="Perguntas, exemplos, avisos para a classe" />
              <button type="button" className="botao" disabled={!notasMudaram || salvando} onClick={() => void salvar({ notas })}>
                {salvando ? "Salvando…" : "Salvar anotações"}
              </button>
            </section>
            <div className="licao-acoes">
              <button type="button" className={licao.dada ? "botao" : "botao principal"} disabled={salvando} onClick={() => void salvar({ dada: !licao.dada })}>
                <Icone nome="feito" /> {licao.dada ? "Aula dada. Tocar para desmarcar" : "Marcar aula como dada"}
              </button>
              <button type="button" className="botao" onClick={() => void sair("/importar", { texto: `${licao.titulo}\n${licao.texto}` })}>
                Preparar uma pregação com esta lição
              </button>
            </div>
          </>
        )}
        {passagem && <PainelBiblia referencia={passagem} aoFechar={() => setPassagem(undefined)} />}
        {excluindo && (
          <Confirmar titulo="Excluir a lição?" acao="Excluir" aoConfirmar={() => void excluir()} aoFechar={() => setExcluindo(false)}>
            Ela sai do app com as suas anotações. Não dá para desfazer.
          </Confirmar>
        )}
        {saindo && (
          <Confirmar titulo="Sair sem salvar?" acao="Sair sem salvar" aoConfirmar={saindo} aoFechar={() => setSaindo(undefined)}>
            As anotações que você escreveu agora ainda não foram salvas e vão se perder.
          </Confirmar>
        )}
      </main>
    </>
  );
}

function EditarLicao({ licao, salvando, aoSalvar, aoFechar, aoExcluir }: {
  licao: Licao;
  salvando: boolean;
  aoSalvar: (campos: Partial<CamposLicao>) => void;
  aoFechar: () => void;
  aoExcluir: () => void;
}) {
  const [campos, setCampos] = useState({
    titulo: licao.titulo,
    data: licao.data,
    leitura: licao.leitura,
    texto_aureo: licao.texto_aureo,
    texto: licao.texto,
  });
  const mudar = (novos: Partial<typeof campos>) => setCampos((c) => ({ ...c, ...novos }));

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    aoSalvar(campos);
  }

  return (
    <form className="formulario" onSubmit={salvar}>
      <h1>Editar lição</h1>
      <div>
        <label htmlFor="licao-titulo">Título</label>
        <input id="licao-titulo" value={campos.titulo} onChange={(e) => mudar({ titulo: e.target.value })} maxLength={200} autoComplete="off" />
      </div>
      <div>
        <label htmlFor="licao-data">Dia da aula</label>
        <input id="licao-data" type="date" value={campos.data ?? ""} onChange={(e) => mudar({ data: e.target.value || null })} />
      </div>
      <div>
        <label htmlFor="licao-leitura">Leitura bíblica</label>
        <input id="licao-leitura" value={campos.leitura} onChange={(e) => mudar({ leitura: e.target.value })} maxLength={200} placeholder="João 3:1-16" autoComplete="off" />
      </div>
      <div>
        <label htmlFor="licao-aureo">Texto áureo</label>
        <AreaTexto id="licao-aureo" valor={campos.texto_aureo} aoMudar={(texto_aureo) => mudar({ texto_aureo })} maxLength={1000} />
      </div>
      <div>
        <label htmlFor="licao-texto">Texto da lição</label>
        <AreaTexto id="licao-texto" valor={campos.texto} aoMudar={(texto) => mudar({ texto })} maxLength={100_000} />
      </div>
      <div className="dialogo-acoes">
        <button type="button" className="botao perigo afastado" onClick={aoExcluir}>Excluir</button>
        <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
        <button className="botao principal" disabled={!campos.titulo.trim() || salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
      </div>
    </form>
  );
}
