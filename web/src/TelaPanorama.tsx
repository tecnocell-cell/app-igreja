import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router";
import { guardarPlano, lerPlano } from "./acervo";
import { textoDoErro, type Plano } from "./api";
import { CreditoPanorama, FichaDoLivro, QuadroDoPanorama } from "./BlocosPanorama";
import { EtapaGuiada, TelaoSepuder } from "./EtapaGuiada";
import { usePanoramaDoPdf } from "./panoramaDoPdf";
import { Dialogo, Icone } from "./componentes";
import { dataCurta, dataLonga, hojeLocal, montarDatas, reordenarDatas } from "./cronograma";
import { ConviteDoLivro } from "./TelaLivroDeEstudos";
import { ConviteDaArvore } from "./TelaGenealogia";
import { CartaoDosMapas } from "./TelaMapas";
import { carregarPanorama, comecoDoTrecho, corDaEtapa, nomeDaEtapa, sequencia, type Ordem, type Panorama as Dados } from "./panorama";

const CHAVE_ORDEM = "pregador:ordem-panorama";
const ORDENS: Record<Ordem, string> = { biblia: "Ordem da Bíblia", fatos: "Ordem dos fatos" };
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const SEM_PLANO: Plano = { ordem: "biblia", dias: [], datas: {}, feitas: [] };

const comDatas = (plano: Plano) => Object.keys(plano.datas).length > 0;
/** Com cronograma, vale a ordem dele, para a lista, as datas e o "Continuar" andarem juntos em qualquer aparelho. */
const ordemEscolhida = (plano?: Plano): Ordem => plano && comDatas(plano) ? plano.ordem : (localStorage.getItem(CHAVE_ORDEM) as Ordem | null) ?? plano?.ordem ?? "biblia";

/** O conteúdo vem do aparelho; o andamento, da conta. Sem saber o andamento, não dá para marcar: apagaria o que já foi feito. */
function usePanorama() {
  const [dados, setDados] = useState<Dados>();
  const [plano, setPlano] = useState<Plano>();
  const [aviso, setAviso] = useState("");
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    const { signal } = controle;
    setFalhou(false);
    carregarPanorama().then((d) => !signal.aborted && setDados(d), () => !signal.aborted && setFalhou(true));
    lerPlano(signal).then(
      (p) => {
        if (signal.aborted) return;
        setPlano(p ?? SEM_PLANO);
        setAviso("");
      },
      () => !signal.aborted && setAviso("Sem conexão: o seu andamento não aparece agora, mas você pode ler tudo."),
    );
    return () => controle.abort();
  }, [tentativa]);

  function salvar(novo: Plano) {
    setPlano(novo);
    guardarPlano(novo).then(
      (enviado) => setAviso(enviado ? "" : "Sem conexão: guardado neste aparelho. Vai para a sua conta quando você voltar aqui com internet."),
      (e) => setAviso(`O andamento não foi salvo. ${textoDoErro(e)}`),
    );
  }

  return { dados, plano, salvar, aviso, falhou, tentar: () => setTentativa((t) => t + 1) };
}

function Avisos({ aviso, falhou, tentar }: { aviso: string; falhou: boolean; tentar: () => void }) {
  return (
    <>
      {falhou && (
        <div className="aviso" role="alert">
          <span>O panorama não carregou.</span>
          <button type="button" className="botao" onClick={tentar}>Tentar de novo</button>
        </div>
      )}
      {aviso && <p className="nota" role="status">{aviso}</p>}
    </>
  );
}

export function Panorama() {
  const pdf = usePanoramaDoPdf();
  const { dados, plano, salvar, ...avisos } = usePanorama();
  const [, setEscolha] = useState<Ordem>();
  const [montando, setMontando] = useState(false);
  const ordem = ordemEscolhida(plano);

  function trocar(nova: Ordem) {
    setEscolha(nova);
    localStorage.setItem(CHAVE_ORDEM, nova);
    if (dados && plano && comDatas(plano) && nova !== plano.ordem) {
      salvar({ ...plano, ordem: nova, datas: reordenarDatas(sequencia(dados, nova), plano.datas) });
    }
  }

  const hoje = hojeLocal();
  const total = dados ? Object.keys(dados.etapas).length : 0;
  const temDatas = plano !== undefined && comDatas(plano);
  const proxima = dados && plano && sequencia(dados, ordem).find((id) => !plano.feitas.includes(id));
  const atrasadas = plano ? Object.values(plano.datas).filter((d) => d < hoje).length : 0;

  return (
    <main className="pagina pagina-larga panorama-tela">
      <header className="panorama-capa">
        <h1><span>Panorama</span> bíblico</h1>
        <p>A Bíblia inteira, do começo ao fim, com os temas de cada livro.</p>
      </header>
      <Avisos {...avisos} />
      <ConviteDoLivro />
      <CartaoDosMapas />
      <ConviteDaArvore />
      {!dados && !avisos.falhou && <p className="discreto">Carregando…</p>}
      {dados && (
        <>
          {plano && (
            <section className="andamento">
              <p><strong>{plano.feitas.length} de {total}</strong> etapas estudadas</p>
              <progress max={total} value={plano.feitas.length} aria-label="Etapas estudadas" />
              {proxima ? (
                <p>
                  {plano.feitas.length ? "Próxima" : "Primeira"}: {nomeDaEtapa(dados.etapas[proxima]!)}
                  {plano.datas[proxima] && `, ${dataCurta(plano.datas[proxima])}`}
                </p>
              ) : <p>Você terminou o panorama.</p>}
              {atrasadas > 0 && <p>{atrasadas === 1 ? "1 etapa passou da data." : `${atrasadas} etapas passaram da data.`}</p>}
              <div className="andamento-acoes">
                {proxima && <Link className="botao principal" to={`/panorama/${proxima}`}>{plano.feitas.length ? "Continuar" : "Começar"}</Link>}
                {proxima && (
                  <button type="button" className="botao" onClick={() => setMontando(true)}>
                    <Icone nome="agenda" /> {temDatas ? "Mudar cronograma" : "Montar cronograma"}
                  </button>
                )}
              </div>
            </section>
          )}
          <details className="como-estudar" open={!plano?.feitas.length}>
            <summary>Como estudar o panorama</summary>
            <ol>
              <li><strong>Siga as etapas em ordem.</strong> O botão “{plano?.feitas.length ? "Continuar" : "Começar"}” sempre leva para a próxima que falta.</li>
              <li><strong>Em cada etapa, faça os passos de cima para baixo:</strong> conheça o livro, entenda a história, veja as ilustrações e leia os trechos na Bíblia.</li>
              <li><strong>No fim, marque como estudada.</strong> O app guarda onde você parou, em qualquer aparelho.</li>
              <li><strong>Quer um ritmo?</strong> Monte um cronograma: o app distribui as etapas pelos dias que você escolher.</li>
            </ol>
          </details>

          <div className="abas">
            {(Object.keys(ORDENS) as Ordem[]).map((o) => (
              <button key={o} type="button" aria-pressed={ordem === o} onClick={() => trocar(o)}>{ORDENS[o]}</button>
            ))}
          </div>
          <p className="discreto">
            {ordem === "biblia"
              ? "Dos primeiros passos até o Apocalipse, livro por livro, com os temas de cada um."
              : "Os livros na época em que os fatos aconteceram ou em que foram escritos. Datas aproximadas; as de Jó, Joel e Obadias são incertas."}
            {temDatas && " As datas do cronograma acompanham a ordem escolhida."}
          </p>

          {dados.ordens[ordem].map((parte) => (
            <section key={parte.titulo} className={`parte ${corDaEtapa(parte.etapas[0]!)}`}>
              <div className="parte-topo">
                <h2>{parte.titulo}</h2>
                {parte.quando && <p>{parte.quando}</p>}
              </div>
              <ol className="etapas">
                {parte.etapas.map((id) => {
                  const etapa = dados.etapas[id]!;
                  const feita = plano?.feitas.includes(id);
                  const data = plano?.datas[id];
                  const temas = etapa.quadros.map((q) => dados.quadros.find((x) => x.id === q)!.titulo);
                  return (
                    <li key={id} className={id === proxima ? "etapa-proxima" : undefined}>
                      <Link to={`/panorama/${id}`} aria-current={id === proxima ? "step" : undefined}>
                        <span className={feita ? "etapa-marca feita" : "etapa-marca"}>{feita && <Icone nome="feito" />}</span>
                        <span>
                          <strong>{nomeDaEtapa(etapa)}{feita && <span className="so-leitor"> (estudada)</span>}</strong>
                          {id === proxima && <span className="etapa-aqui">{plano?.feitas.length ? "Continue daqui" : "Comece aqui"}</span>}
                          {etapa.livro && !pdf && <span>{dados.livros[etapa.livro]!.tema}</span>}
                          {temas.length > 0 && !pdf && <span className="etapa-temas">{temas.join(", ")}</span>}
                          {etapa.livro && pdf?.livros[etapa.livro] && (
                            <span className="etapa-temas">{pdf.livros[etapa.livro]!.temas.filter((t) => t.titulo).slice(0, 3).map((t) => t.titulo.replace(/\s*\([^)]*\)\s*$/, "")).join(", ")}</span>
                          )}
                        </span>
                        {data && <span className={data < hoje ? "etapa-data passou" : "etapa-data"}>{dataCurta(data)}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          <CreditoPanorama />
        </>
      )}
      {montando && dados && plano && (
        <MontarCronograma dados={dados} plano={plano} ordem={ordem} aoSalvar={salvar} aoFechar={() => setMontando(false)} />
      )}
    </main>
  );
}

function MontarCronograma({ dados, plano, ordem: inicial, aoSalvar, aoFechar }: {
  dados: Dados;
  plano: Plano;
  ordem: Ordem;
  aoSalvar: (plano: Plano) => void;
  aoFechar: () => void;
}) {
  const [ordem, setOrdem] = useState(inicial);
  const [dias, setDias] = useState(plano.dias.length ? plano.dias : [1, 3, 5]);
  const [inicio, setInicio] = useState(hojeLocal());
  const datas = inicio ? montarDatas(sequencia(dados, ordem), plano.feitas, inicio, dias) : {};
  const fim = Object.values(datas).at(-1);

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (!fim) return;
    localStorage.setItem(CHAVE_ORDEM, ordem);
    aoSalvar({ ...plano, ordem, dias, datas });
    aoFechar();
  }

  return (
    <Dialogo rotulo="Cronograma de estudos" aoFechar={aoFechar}>
      <h2>Cronograma de estudos</h2>
      <form className="formulario" onSubmit={salvar}>
        <div>
          <label htmlFor="plano-ordem">Sequência</label>
          <select id="plano-ordem" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)}>
            {(Object.keys(ORDENS) as Ordem[]).map((o) => <option key={o} value={o}>{ORDENS[o]}</option>)}
          </select>
        </div>
        <fieldset className="dias-semana">
          <legend>Dias de estudo</legend>
          {DIAS.map((nome, dia) => (
            <label key={nome}>
              <input
                type="checkbox"
                checked={dias.includes(dia)}
                onChange={(e) => setDias(e.target.checked ? [...dias, dia].sort() : dias.filter((d) => d !== dia))}
              />
              {nome}
            </label>
          ))}
        </fieldset>
        <div>
          <label htmlFor="plano-inicio">Começar em</label>
          <input id="plano-inicio" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} required />
        </div>
        <p className="discreto" aria-live="polite">
          {fim ? `Uma etapa por dia de estudo. Termina em ${dataLonga(fim)}.` : "Escolha ao menos um dia da semana e a data de início."}
        </p>
        <div className="dialogo-acoes">
          {Object.keys(plano.datas).length > 0 && (
            <button type="button" className="botao afastado" onClick={() => { aoSalvar({ ...plano, dias: [], datas: {} }); aoFechar(); }}>
              Tirar datas
            </button>
          )}
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={!fim}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

/** O item tocado ao abrir uma passagem, para voltar a ele. A altura não serve: os versículos chegam depois e empurram a página. */
let tocado: { id: string; n: number } | undefined;
const botoesDaEtapa = () => [...document.querySelectorAll<HTMLElement>(".etapa-tela .panorama li button")];

export function TelaEtapa({ id }: { id: string }) {
  const { dados, plano, salvar, ...avisos } = usePanorama();
  const pdf = usePanoramaDoPdf();
  // Com o e-book, as páginas dele tomam o lugar dos quadros escritos para o app; estes ficam só onde o e-book não tem ilustração.
  const comPaginas = !!pdf?.paginas[id]?.length;
  const navegar = useNavigate();
  const voltou = useNavigationType() === "POP";
  const { key } = useLocation();
  const posicionada = useRef(false);

  useLayoutEffect(() => {
    if (!dados || posicionada.current) return;
    posicionada.current = true;
    const alvo = voltou && tocado?.id === id ? botoesDaEtapa()[tocado.n] : undefined;
    if (alvo) alvo.scrollIntoView({ block: "center" });
    else window.scrollTo(0, 0);
    tocado = undefined;
  }, [dados, id, voltou, key]);

  const etapa = dados?.etapas[id];
  const ordem = ordemEscolhida(plano);
  const lista = dados ? sequencia(dados, ordem) : [];
  const n = lista.indexOf(id);
  const feita = plano?.feitas.includes(id) ?? false;

  function abrir(referencia: string) {
    tocado = { id, n: botoesDaEtapa().indexOf(document.activeElement as HTMLElement) };
    void navegar(`/biblia?ref=${encodeURIComponent(comecoDoTrecho(referencia))}`, { state: { voltar: "ao panorama" } });
  }

  function marcar() {
    if (!plano) return;
    const feitas = feita ? plano.feitas.filter((f) => f !== id) : [...plano.feitas, id];
    const { [id]: _, ...datas } = plano.datas;
    salvar({ ...plano, feitas, datas });
  }

  const vizinha = (passo: number) => {
    const outra = lista[n + passo];
    return n >= 0 && outra ? { id: outra, nome: nomeDaEtapa(dados!.etapas[outra]!) } : undefined;
  };
  const [antes, depois] = [vizinha(-1), vizinha(1)];

  const cristoLivroALivro = dados && (
    <ul className="ligadas">
      {dados.ordens.biblia.slice(1, 6).flatMap((p) => p.etapas).map((livro) => (
        <li key={livro}>
          <button type="button" onClick={() => void navegar(`/panorama/${livro}`)}>
            <strong>{nomeDaEtapa(dados.etapas[livro]!)}</strong> {pdf?.livros[livro]?.jesus || dados.livros[livro]!.cristo}
          </button>
        </li>
      ))}
    </ul>
  );
  const quadros = etapa?.quadros.map((q) => <QuadroDoPanorama key={q} quadro={dados!.quadros.find((x) => x.id === q)!} abrir={abrir} />);

  return (
    <main className={`pagina pagina-larga etapa-tela ${corDaEtapa(id)}`}>
      <Link className="voltar" to="/panorama"><Icone nome="voltar" /> Panorama</Link>
      <Avisos {...avisos} />
      {!dados && !avisos.falhou && <p className="discreto">Carregando…</p>}
      {dados && !etapa && <p className="discreto">Esta etapa não existe.</p>}
      {dados && etapa && (
        <>
          <header>
            <p className="discreto etapa-passo">Etapa {n + 1} de {lista.length}{plano?.datas[id] && `, ${dataCurta(plano.datas[id])}`}</p>
            <h1 className={etapa.livro ? "so-leitor" : "faixa faixa-nome"}>{nomeDaEtapa(etapa)}</h1>
          </header>
          <div className="estudo panorama">
            {pdf === undefined && <p className="discreto">Carregando…</p>}
            {pdf && (
              <TelaoSepuder>
                <EtapaGuiada
                  id={id}
                  livro={etapa.livro}
                  pdf={pdf}
                  abrir={abrir}
                  extra={id === "cristo" ? { titulo: "Livro por livro", dica: "Toque num livro para abrir a etapa dele.", conteudo: cristoLivroALivro } : undefined}
                  aprofundar={!comPaginas && etapa.quadros.length > 0 ? quadros : undefined}
                />
              </TelaoSepuder>
            )}
            {pdf === null && (
              <>
                {etapa.livro && <FichaDoLivro livro={etapa.livro} dados={dados.livros[etapa.livro]!} abrir={abrir} />}
                {id === "cristo" && <section><h3>Livro por livro</h3>{cristoLivroALivro}</section>}
                {quadros}
              </>
            )}
          </div>
          <ConviteDoLivro livro={etapa.livro ?? id} />
          <ConviteDaArvore livro={etapa.livro ?? id} />
          {plano && (
            <section className="concluir-etapa">
              {feita ? (
                <p>Você já estudou esta etapa.</p>
              ) : (
                <p><strong>Terminou os passos?</strong> Marque a etapa como estudada{depois ? ` e siga para ${depois.nome}` : ""}.</p>
              )}
              <div className="andamento-acoes">
                {!feita && depois && (
                  <button type="button" className="botao principal" onClick={() => { marcar(); void navegar(`/panorama/${depois.id}`); }}>
                    <Icone nome="feito" /> Marcar e ir para {depois.nome}
                  </button>
                )}
                <button type="button" className={feita || depois ? "botao" : "botao principal"} onClick={marcar}>
                  {feita ? "Desmarcar" : depois ? "Só marcar como estudada" : <><Icone nome="feito" /> Marcar como estudada</>}
                </button>
              </div>
            </section>
          )}
          <nav className="etapa-vizinhas" aria-label="Outras etapas">
            {antes && <Link className="botao" to={`/panorama/${antes.id}`}><Icone nome="voltar" /> {antes.nome}</Link>}
            {depois && <Link className="botao seguinte" to={`/panorama/${depois.id}`}>{depois.nome} <Icone nome="avancar" /></Link>}
          </nav>
          <CreditoPanorama />
        </>
      )}
    </main>
  );
}
