import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { api, textoDoErro } from "./api";
import { Topo } from "./Casca";
import { AreaTexto, Dialogo, Icone } from "./componentes";
import { podePreparar, useConta } from "./Conta";
import { entregar } from "./Exportar";
import { local } from "./local";
import { PainelBiblia } from "./PainelBiblia";
import {
  abrirColecao, buscarEsbocos, chaveDaSemana, datasEspeciais, diaDeFeito, doPlano, mudarAnotacao, PARTES, planilhaDoPlano, semanaAtual, volumesDaBusca,
  type Anotacao, type Anotacoes, type ColecaoDeEsbocos, type Esboco, type EsbocoUsado, type MudancaDeAnotacao, type Parte, type SemanaDoPlano, type Volume,
} from "./pulpito";

function useColecao() {
  const versao = useConta().pulpito!;
  const [colecao, setColecao] = useState<ColecaoDeEsbocos>();
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vale = true;
    abrirColecao(versao).then(
      (c) => vale && (setColecao(c), setErro("")),
      (e) => vale && setErro(textoDoErro(e)),
    );
    return () => void (vale = false);
  }, [versao, tentativa]);
  return { colecao, erro, tentar: () => setTentativa((t) => t + 1) };
}

/** Qual mensagem já nasceu de cada esboço. Sem conexão, só não aparece o aviso. */
function useUsados() {
  const [usados, setUsados] = useState<Map<string, EsbocoUsado>>(new Map());
  useEffect(() => {
    const controle = new AbortController();
    api.esbocosUsados(controle.signal).then((l) => setUsados(new Map(l.map((u) => [u.esboco, u]))), () => {});
    return () => controle.abort();
  }, []);
  return usados;
}

const Usados = createContext<Map<string, EsbocoUsado>>(new Map());

type Mudar = (chave: string, campos: MudancaDeAnotacao) => Promise<boolean>;
/** O que a pessoa anotou. Sem conexão, mostra a cópia do aparelho e avisa que não dá para mudar. */
function useAnotacoes() {
  const [anotacoes, setAnotacoes] = useState<Anotacoes>();
  const [erro, setErro] = useState("");
  const vivas = useRef<Anotacoes>({});
  const guardar = useCallback((novas: Anotacoes) => {
    vivas.current = novas;
    setAnotacoes(novas);
    void local.guardarValor("pulpito-anotacoes", novas);
  }, []);
  useEffect(() => {
    const controle = new AbortController();
    api.anotacoesDoPulpito(controle.signal).then(guardar, async (e) => {
      if (controle.signal.aborted) return;
      const copia = await local.lerValor<Anotacoes>("pulpito-anotacoes");
      if (controle.signal.aborted) return;
      setErro(`${textoDoErro(e)} ${copia ? "Estas são as anotações guardadas neste aparelho." : "As suas anotações não apareceram."}`);
      if (copia) {
        vivas.current = copia;
        setAnotacoes(copia);
      }
    });
    return () => controle.abort();
  }, [guardar]);
  const mudar = useCallback<Mudar>(async (chave, campos) => {
    const antes = vivas.current[chave];
    guardar({ ...vivas.current, [chave]: mudarAnotacao(antes, campos) });
    try {
      await api.anotarNoPulpito(chave, campos);
      setErro("");
      return true;
    } catch (e) {
      // Desfaz só estes campos: outra marcação pode ter sido feita enquanto isso.
      const volta = Object.fromEntries(Object.keys(campos).map((c) => [c, antes?.[c as keyof Anotacao] ?? null]));
      guardar({ ...vivas.current, [chave]: mudarAnotacao(vivas.current[chave], volta) });
      setErro(`Não foi salvo. ${textoDoErro(e)}`);
      return false;
    }
  }, [guardar]);
  return { anotacoes, erro, mudar };
}

function Moldura({ aba, children }: { aba: "esbocos" | "plano" | "chamado" | "guia"; children: (c: ColecaoDeEsbocos) => ReactNode }) {
  const { colecao, erro, tentar } = useColecao();
  const usados = useUsados();
  const abas = [["esbocos", "/pulpito", "Esboços"], ["plano", "/pulpito/plano", `Plano ${colecao?.plano.ano ?? ""}`], ["chamado", "/pulpito/chamado", "Fui chamado"], ["guia", "/pulpito/guia", "Guia"]] as const;
  return (
    <main className="pagina pagina-larga colecao">
      <header className="colecao-capa">
        <h1>Púlpito Pronto</h1>
        <p>Mil esboços para preparar, adaptar e pregar. Só a sua conta vê esta página.</p>
        <nav aria-label="Púlpito Pronto">
          {abas.map(([id, para, nome]) => <Link key={id} to={para} aria-current={id === aba ? "page" : undefined}>{nome}</Link>)}
        </nav>
      </header>
      <Carga colecao={colecao} erro={erro} tentar={tentar} />
      {colecao && <Usados value={usados}>{children(colecao)}</Usados>}
    </main>
  );
}

function Carga({ colecao, erro, tentar }: { colecao?: ColecaoDeEsbocos; erro: string; tentar: () => void }) {
  if (colecao) return null;
  if (!erro) return <p className="discreto" role="status">Abrindo a coleção…</p>;
  return (
    <div className="aviso" role="alert">
      <span>{erro}</span>
      <button type="button" className="botao" onClick={tentar}>Tentar de novo</button>
    </div>
  );
}

function ListaDeEsbocos({ esbocos, usados, volumes }: { esbocos: Esboco[]; usados: Map<string, EsbocoUsado>; volumes?: Volume[] }) {
  return (
    <ul className="colecao-lista">
      {esbocos.map((e) => (
        <li key={e.n}>
          <Link to={`/pulpito/esboco/${e.n}`}>
            <span className="colecao-numero">{e.n}</span>
            <span className="colecao-item">
              <strong>{e.titulo}</strong>
              <span>{e.ref}{volumes && ` · ${volumes[e.vol - 1]!.nome}`}</span>
            </span>
            {usados.has(e.n) && <span className="colecao-usado">Já preparado</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** "60 esboços · 0201 a 0260 · 20–30 min" */
const resumoDoVolume = (lista: Esboco[]) => `${lista.length} esboços · ${lista[0]!.n} a ${lista.at(-1)!.n} · ${lista[0]!.tempo}`;

const POR_VEZ = 60;

export function TelaPulpito() {
  return <Moldura aba="esbocos">{(c) => <Esbocos colecao={c} />}</Moldura>;
}

function Esbocos({ colecao: { volumes, esbocos } }: { colecao: ColecaoDeEsbocos }) {
  const [parametros, setParametros] = useSearchParams();
  const usados = useContext(Usados);
  const busca = parametros.get("busca") ?? "";
  const volume = volumes.find((v) => String(v.n) === parametros.get("volume"));
  const [limite, setLimite] = useState(POR_VEZ);
  const achados = useMemo(() => {
    const base = volume ? esbocos.filter((e) => e.vol === volume.n) : esbocos;
    return busca.trim() ? buscarEsbocos(base, busca) : volume ? base : [];
  }, [esbocos, volume, busca]);
  useEffect(() => setLimite(POR_VEZ), [busca, volume]);

  function buscar(texto: string) {
    const novos = new URLSearchParams(parametros);
    if (texto) novos.set("busca", texto);
    else novos.delete("busca");
    setParametros(novos, { replace: true });
  }

  return (
    <>
      <div className="hinario-busca">
        <input
          className="busca"
          type="search"
          value={busca}
          onChange={(e) => buscar(e.target.value)}
          maxLength={100}
          placeholder={volume ? `Buscar em ${volume.nome}` : "Tema, passagem, palavra ou número"}
          aria-label="Buscar esboço"
        />
        {busca.trim() && <p className="discreto" role="status">{achados.length === 0 ? `Nada encontrado para “${busca}”.` : achados.length === 1 ? "1 esboço" : `${achados.length} esboços`}</p>}
      </div>
      {!volume && volumesDaBusca(volumes, busca).length > 0 && (
        <p className="colecao-temas">{volumesDaBusca(volumes, busca).map((v) => <Link key={v.n} className="botao" to={`/pulpito?volume=${v.n}`}>Ver o tema {v.nome}</Link>)}</p>
      )}
      {volume && (
        <div className="colecao-volume">
          <Link className="voltar" to="/pulpito"><Icone nome="voltar" /> Todos os temas</Link>
          <h2>{volume.nome}</h2>
          <p className="discreto">{volume.ocasiao}</p>
        </div>
      )}
      {!volume && !busca.trim() && (
        <ul className="colecao-volumes">
          {volumes.map((v) => (
            <li key={v.n}>
              <Link to={`/pulpito?volume=${v.n}`}>
                <strong>{v.nome}</strong>
                <span>{v.ocasiao}</span>
                <small>{resumoDoVolume(esbocos.filter((e) => e.vol === v.n))}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {volume && !busca.trim() && volume.subs.map((s) => (
        <section key={s} className="colecao-tema">
          <h3>{s}</h3>
          <ListaDeEsbocos esbocos={achados.filter((e) => e.sub === s)} usados={usados} />
        </section>
      ))}
      {busca.trim() && <ListaDeEsbocos esbocos={achados.slice(0, limite)} usados={usados} volumes={volume ? undefined : volumes} />}
      {busca.trim() && achados.length > limite && (
        <button type="button" className="botao" onClick={() => setLimite(limite + POR_VEZ)}>Mostrar mais {Math.min(POR_VEZ, achados.length - limite)}</button>
      )}
    </>
  );
}

export function TelaEsboco({ n }: { n: string }) {
  const { colecao, erro, tentar } = useColecao();
  const usado = useUsados().get(n);
  const { anotacoes, erro: erroDaNota, mudar } = useAnotacoes();
  const prepara = podePreparar(useConta());
  const navegar = useNavigate();
  const [passagem, setPassagem] = useState<string>();
  const [criando, setCriando] = useState(false);
  const [falha, setFalha] = useState("");
  const i = colecao ? colecao.esbocos.findIndex((e) => e.n === n) : -1;
  const e = colecao?.esbocos[i];

  async function usar() {
    setCriando(true);
    setFalha("");
    try {
      navegar(`/mensagens/${(await api.usarEsboco(n)).id}`);
    } catch (erro) {
      setFalha(`A mensagem não foi criada. ${textoDoErro(erro)}`);
      setCriando(false);
    }
  }

  if (!colecao || !e) {
    return (
      <main className="pagina colecao">
        <Topo titulo="Púlpito Pronto" voltar={{ para: "/pulpito", nome: "Esboços" }} />
        <Carga colecao={colecao} erro={erro} tentar={tentar} />
        {colecao && <p className="discreto">Este esboço não existe.</p>}
      </main>
    );
  }
  const volume = colecao.volumes[e.vol - 1]!;
  const ref = (r: string) => <button type="button" className="passagem" onClick={() => setPassagem(r)}>{r}</button>;
  const itens = (lista: string[]) => <ul>{lista.map((x) => <li key={x}>{x}</li>)}</ul>;
  const vizinho = (v: Esboco | undefined, rotulo: string, icone: "voltar" | "avancar") =>
    v?.vol === e.vol ? <Link className={`botao ${icone}`} to={`/pulpito/esboco/${v.n}`} title={v.titulo}>{icone === "voltar" && <Icone nome={icone} />} {rotulo} {icone === "avancar" && <Icone nome={icone} />}</Link> : <span />;
  return (
    <main className="pagina colecao">
      <Link className="voltar" to={`/pulpito?volume=${e.vol}`}><Icone nome="voltar" /> {volume.nome}</Link>
      <article className="esboco">
        <header>
          <p>Esboço {e.n} · {e.sub}</p>
          <h1>{e.titulo}</h1>
          <p>{ref(e.ref)} · {e.tempo} · {e.formato}</p>
        </header>
        <div className="esboco-acoes">
          {prepara && <button type="button" className="botao principal" disabled={criando} onClick={() => void usar()}>{criando ? "Preparando…" : usado ? "Usar de novo" : "Usar este esboço"}</button>}
          {usado && <Link className="botao" to={`/mensagens/${usado.id}`}>Abrir a mensagem</Link>}
          <button type="button" className="botao" onClick={() => window.print()}>Imprimir</button>
          {prepara && <p className="discreto">{usado ? "Você já preparou uma mensagem com este esboço." : "Cria uma mensagem sua, com tópicos e slides, para mudar à vontade. O esboço continua aqui como está."}</p>}
        </div>
        {falha && <p className="aviso" role="alert">{falha}</p>}
        <section><h2>Texto-base</h2><p className="esboco-ref">{ref(e.ref)}</p><p>{e.contexto}</p></section>
        <section><h2>Introdução</h2><p>{e.introducao}</p></section>
        <section>
          <h2>Pontos</h2>
          <ol className="esboco-pontos">
            {e.pontos.map((p) => <li key={p.titulo}><h3>{p.titulo}</h3><p className="esboco-ref">{ref(p.ref)}</p><p>{p.texto}</p></li>)}
          </ol>
        </section>
        <blockquote>{e.frase}</blockquote>
        <section><h2>Aplicação</h2>{itens(e.aplicacao)}</section>
        {e.perguntas && <section><h2>Perguntas para conversar</h2>{itens(e.perguntas)}</section>}
        {e.atividade && <section><h2>Atividade</h2>{itens(e.atividade)}</section>}
        <section><h2>Apelo</h2><p>{e.apelo}</p><p className="esboco-oracao"><strong>Oração final:</strong> {e.oracao}</p></section>
        <section className="esboco-notas">
          <Observacoes id="notas-do-esboco" rotulo="Minhas anotações" valor={anotacoes?.[`e${n}`]?.obs} desligado={!anotacoes} aoSalvar={(obs) => mudar(`e${n}`, { obs })} />
          {erroDaNota && <p className="aviso" role="alert">{erroDaNota}</p>}
        </section>
      </article>
      <nav className="esboco-vizinhos" aria-label="Outros esboços">
        {vizinho(colecao.esbocos[i - 1], "Anterior", "voltar")}
        {vizinho(colecao.esbocos[i + 1], "Próximo", "avancar")}
      </nav>
      {passagem && <PainelBiblia referencia={passagem} aoFechar={() => setPassagem(undefined)} />}
    </main>
  );
}

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const diaLongo = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
const dataDe = (dia: string, hora = "12:00") => new Date(`${dia}T${hora}`);
const hojeLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const ROTULOS: Record<Parte, { nome: string; feito: string; hora: string }> = {
  culto: { nome: "Culto", feito: "Pregado em", hora: "19:00" },
  celula: { nome: "Célula", feito: "Célula em", hora: "19:30" },
  ebd: { nome: "EBD", feito: "EBD em", hora: "09:00" },
};
const mesDe = (dia: string) => Number(dia.slice(5, 7));
const diaCurto = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;

export function TelaPlanoDoPulpito() {
  return <Moldura aba="plano">{(c) => <Plano colecao={c} />}</Moldura>;
}

interface LinhaDoPlano { s: SemanaDoPlano; a: Anotacao; partes: Record<Parte, Esboco> }

function Plano({ colecao }: { colecao: ColecaoDeEsbocos }) {
  const [parametros, setParametros] = useSearchParams();
  const planilha = parametros.get("ver") === "planilha";
  const { anotacoes, erro, mudar } = useAnotacoes();
  const [editando, setEditando] = useState<SemanaDoPlano>();
  const [preparando, setPreparando] = useState<{ s: SemanaDoPlano; parte: Parte; esboco: Esboco }>();
  const [falha, setFalha] = useState("");
  const { meses, semanas, ano, comoUsar } = colecao.plano;
  const hoje = hojeLocal();
  const atual = semanaAtual(semanas, hoje);
  const linhas = useMemo<LinhaDoPlano[]>(() => {
    const por = new Map(colecao.esbocos.map((e) => [e.n, e]));
    return semanas.map((s) => {
      const a = anotacoes?.[chaveDaSemana(s)] ?? {};
      const de = (p: Parte) => por.get(a[p] ?? doPlano(s, p)) ?? por.get(doPlano(s, p))!;
      return { s, a, partes: { culto: de("culto"), celula: de("celula"), ebd: de("ebd") } };
    });
  }, [colecao, semanas, anotacoes]);
  const [mesAberto, setMesAberto] = useState(atual ? mesDe(atual.data) : 1);

  function irPara(s: SemanaDoPlano) {
    setMesAberto(mesDe(s.data));
    setTimeout(() => document.getElementById(chaveDaSemana(s))?.scrollIntoView({ block: "center" }), 50);
  }
  async function baixar() {
    setFalha("");
    try {
      await entregar(new File([planilhaDoPlano(colecao, anotacoes ?? {})], `plano-${ano}.csv`, { type: "text/csv" }));
    } catch {
      setFalha("A planilha não foi baixada. Tente de novo.");
    }
  }
  const acoes = { colecao, hoje, atual, pronto: anotacoes !== undefined, mudar, aoEditar: setEditando, aoPreparar: setPreparando };

  return (
    <>
      <section className="plano-topo">
        <p>Um esboço para cada domingo de {ano}, com a lição da célula e a da EBD. Marque o que já foi feito, troque o que quiser e anote.</p>
        <dl className="plano-contas">
          {PARTES.map((p) => {
            const feitos = linhas.filter((l) => l.a[`${p}_em`]).length;
            return (
              <div key={p}>
                <dt>{p === "culto" ? "Cultos pregados" : p === "celula" ? "Lições de célula" : "Aulas de EBD"}</dt>
                <dd><strong>{feitos}</strong> de {linhas.length}</dd>
                <progress value={feitos} max={linhas.length} aria-hidden="true" />
              </div>
            );
          })}
        </dl>
        <div className="plano-barra">
          <div className="abas" role="group" aria-label="Como mostrar">
            <button type="button" aria-pressed={!planilha} onClick={() => setParametros({}, { replace: true })}>Por mês</button>
            <button type="button" aria-pressed={planilha} onClick={() => setParametros({ ver: "planilha" }, { replace: true })}>Planilha</button>
          </div>
          <button type="button" className="botao" onClick={() => void baixar()}>Baixar para o Excel</button>
          {planilha && <button type="button" className="botao" onClick={() => window.print()}>Imprimir</button>}
        </div>
        {(erro || falha) && <p className="aviso" role="alert">{erro || falha}</p>}
      </section>
      {planilha ? <Planilha linhas={linhas} meses={meses} {...acoes} /> : (
        <>
          <details className="plano-mes plano-datas">
            <summary><strong>Datas especiais</strong> <span>e como usar o plano</span></summary>
            <ul>
              {datasEspeciais(semanas).map((s) => (
                <li key={s.data}><button type="button" onClick={() => irPara(s)}><strong>{diaCurto(s.data)}</strong> {s.ocasiao}</button></li>
              ))}
            </ul>
            {comoUsar?.map((i) => <p key={i.titulo}><strong>{i.titulo}</strong> {i.texto}</p>)}
          </details>
          {meses.map((m) => {
            const doMes = linhas.filter((l) => mesDe(l.s.data) === m.mes);
            const chave = `m${ano}-${String(m.mes).padStart(2, "0")}`;
            return (
              <details key={m.mes} className="plano-mes" open={m.mes === mesAberto} onToggle={(ev) => {
                if (ev.currentTarget.open) setMesAberto(m.mes);
                else setMesAberto((aberto) => (aberto === m.mes ? 0 : aberto));
              }}>
                <summary>
                  <strong>{MESES[m.mes - 1]}</strong> <span>{m.serie}</span>
                  <small>{doMes.filter((l) => l.a.culto_em).length} de {doMes.length} pregados</small>
                </summary>
                <p className="discreto">{m.texto}</p>
                <ul>{doMes.map((l) => <Semana key={l.s.semana} {...l} {...acoes} />)}</ul>
                <div className="plano-notas">
                  <Observacoes id={chave} rotulo="Anotações do mês" valor={anotacoes?.[chave]?.obs} desligado={!anotacoes} aoSalvar={(obs) => mudar(chave, { obs })} />
                </div>
              </details>
            );
          })}
        </>
      )}
      {editando && <EditarSemana colecao={colecao} linha={linhas.find((l) => l.s === editando)!} mudar={mudar} aoFechar={() => setEditando(undefined)} />}
      {preparando && <Preparar {...preparando} aoFechar={() => setPreparando(undefined)} />}
    </>
  );
}

type AcoesDoPlano = {
  colecao: ColecaoDeEsbocos;
  hoje: string;
  atual?: SemanaDoPlano;
  /** Sem as anotações do servidor não dá para marcar: a tela mostraria o que não sabe. */
  pronto: boolean;
  mudar: Mudar;
  aoEditar: (s: SemanaDoPlano) => void;
  aoPreparar: (o: { s: SemanaDoPlano; parte: Parte; esboco: Esboco }) => void;
};

function Feito({ s, a, parte, hoje, pronto, mudar }: { s: SemanaDoPlano; a: Anotacao; parte: Parte } & Pick<AcoesDoPlano, "hoje" | "pronto" | "mudar">) {
  return (
    <input
      type="checkbox"
      checked={!!a[`${parte}_em`]}
      disabled={!pronto}
      onChange={(ev) => void mudar(chaveDaSemana(s), { [`${parte}_em`]: ev.target.checked ? diaDeFeito(s, hoje) : null })}
      aria-label={`${ROTULOS[parte].nome} de ${diaCurto(s.data)} já feito`}
    />
  );
}

function Semana({ s, a, partes, hoje, atual, pronto, mudar, aoEditar, aoPreparar }: LinhaDoPlano & AcoesDoPlano) {
  const usados = useContext(Usados);
  const prepara = podePreparar(useConta());
  return (
    <li id={chaveDaSemana(s)} className={s === atual ? "plano-semana atual" : "plano-semana"}>
      <span className="data-bloco" aria-hidden="true"><strong>{Number(s.data.slice(8))}</strong> {MESES[mesDe(s.data) - 1]!.slice(0, 3).toLowerCase()}</span>
      <div>
        <p className="plano-ocasiao">
          Semana {s.semana} · {s.ocasiao}{s === atual && (s.data === hoje ? " · hoje" : " · próximo domingo do plano")}
        </p>
        <ul className="plano-partes">
          {PARTES.map((p) => {
            const e = partes[p];
            const usado = usados.get(e.n);
            const feito = a[`${p}_em`];
            return (
              <li key={p} className={p}>
                <Feito {...{ s, a, hoje, pronto, mudar }} parte={p} />
                <div>
                  <small>{ROTULOS[p].nome}{a[p] && " · trocado por você"}</small>
                  <Link to={`/pulpito/esboco/${e.n}`}>{e.titulo}</Link>
                  <span>{e.ref} · nº {e.n}{feito && ` · feito em ${diaCurto(feito)}`}</span>
                </div>
                {prepara && (usado
                  ? <Link className="botao" to={`/mensagens/${usado.id}`}>Abrir</Link>
                  : <button type="button" className={s === atual && p === "culto" ? "botao principal" : "botao"} onClick={() => aoPreparar({ s, parte: p, esboco: e })}>Preparar</button>)}
              </li>
            );
          })}
        </ul>
        {a.obs && <p className="plano-obs">{a.obs}</p>}
        <button type="button" className="botao-texto" disabled={!pronto} onClick={() => aoEditar(s)}>Trocar ou anotar</button>
      </div>
    </li>
  );
}

function Planilha({ linhas, meses, colecao, hoje, atual, pronto, mudar, aoEditar }: { linhas: LinhaDoPlano[]; meses: ColecaoDeEsbocos["plano"]["meses"] } & AcoesDoPlano) {
  return (
    <div className="planilha-rolagem" tabIndex={0} role="region" aria-label="Planilha do plano">
      <table className="planilha">
        <thead>
          <tr><th>Semana</th><th>Domingo</th><th>Pregado em</th><th>Célula</th><th>EBD</th><th>Observações</th></tr>
        </thead>
        {meses.map((m) => (
          <tbody key={m.mes}>
            <tr className="planilha-mes"><th colSpan={6} scope="rowgroup"><span>{MESES[m.mes - 1]} · {m.serie}</span></th></tr>
            {linhas.filter((l) => mesDe(l.s.data) === m.mes).map(({ s, a, partes }) => {
              const chave = chaveDaSemana(s);
              const parte = (p: Parte) => (
                <><Link to={`/pulpito/esboco/${partes[p].n}`}>{partes[p].titulo}</Link><small>{p === "culto" && `${partes[p].ref} · `}nº {partes[p].n}{p === "culto" && ` · ${colecao.volumes[partes[p].vol - 1]!.nome}`}{a[p] && " · trocado"}</small></>
              );
              const licao = (p: Parte) => <div className="planilha-licao"><Feito {...{ s, a, hoje, pronto, mudar }} parte={p} /><div>{parte(p)}</div></div>;
              return (
                <tr key={chave} className={s === atual ? "atual" : undefined}>
                  <th scope="row"><button type="button" onClick={() => aoEditar(s)} disabled={!pronto} aria-label={`Editar a semana ${s.semana}`}>{s.semana}</button><span>{diaCurto(s.data)}</span></th>
                  <td><small>{s.ocasiao}</small>{parte("culto")}</td>
                  <td><CampoDeData valor={a.culto_em} desligado={!pronto} rotulo={`Pregado em, semana ${s.semana}`} aoSalvar={(v) => mudar(chave, { culto_em: v })} /></td>
                  <td>{licao("celula")}</td>
                  <td>{licao("ebd")}</td>
                  <td className="planilha-obs"><Observacoes id={`${chave}-obs`} rotulo={`Observações da semana ${s.semana}`} escondido valor={a.obs} desligado={!pronto} aoSalvar={(obs) => mudar(chave, { obs })} /></td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

/** Salva ao sair do campo: digitar a data passa por valores pela metade. */
function CampoDeData({ valor = "", rotulo, desligado, aoSalvar }: { valor?: string; rotulo: string; desligado: boolean; aoSalvar: (v: string | null) => Promise<boolean> }) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  return (
    <input type="date" className={texto ? undefined : "vazio"} value={texto} disabled={desligado} aria-label={rotulo} onChange={(ev) => setTexto(ev.target.value)}
      onBlur={(ev) => {
        if (!ev.target.validity.valid) return setTexto(valor);
        if (texto !== valor) void aoSalvar(texto || null);
      }} />
  );
}

function Observacoes({ id, rotulo, escondido, valor = "", desligado, aoSalvar }: {
  id: string; rotulo: string; escondido?: boolean; valor?: string; desligado: boolean; aoSalvar: (v: string | null) => Promise<boolean>;
}) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  const campo = (
    <AreaTexto id={id} valor={texto} aoMudar={setTexto} maxLength={4000} rows={1} disabled={desligado} aria-label={escondido ? rotulo : undefined}
      onBlur={() => texto.trim() !== valor && void aoSalvar(texto.trim() || null)} />
  );
  return escondido ? campo : <><label htmlFor={id}>{rotulo}</label>{campo}</>;
}

function EditarSemana({ colecao, linha: { s, a, partes }, mudar, aoFechar }: { colecao: ColecaoDeEsbocos; linha: LinhaDoPlano; mudar: Mudar; aoFechar: () => void }) {
  const [novo, setNovo] = useState<Anotacao>(a);
  const [trocando, setTrocando] = useState<Parte>();
  const [busca, setBusca] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const por = useMemo(() => new Map(colecao.esbocos.map((e) => [e.n, e])), [colecao]);
  const achados = useMemo(() => (busca.trim() ? buscarEsbocos(colecao.esbocos, busca).slice(0, 8) : []), [colecao, busca]);
  const por1 = (campos: MudancaDeAnotacao) => setNovo((n) => mudarAnotacao(n, campos));

  async function salvar(ev: FormEvent) {
    ev.preventDefault();
    const campos: MudancaDeAnotacao = {};
    for (const c of new Set([...Object.keys(a), ...Object.keys(novo)]) as Set<keyof Anotacao>) {
      const valor = c === "obs" ? novo.obs?.trim() : novo[c];
      if ((valor || undefined) !== a[c]) campos[c] = valor || null;
    }
    if (!Object.keys(campos).length) return aoFechar();
    setSalvando(true);
    if (await mudar(chaveDaSemana(s), campos)) return aoFechar();
    setErro("Não foi salvo. Confira a conexão e tente de novo.");
    setSalvando(false);
  }
  return (
    <Dialogo rotulo={`Semana ${s.semana}`} classe="editar-semana" aoFechar={aoFechar}>
      <h2>Semana {s.semana}, {diaLongo.format(dataDe(s.data))}</h2>
      <p className="discreto">{s.ocasiao}</p>
      <form className="formulario" onSubmit={salvar}>
        {PARTES.map((p) => {
          const e = por.get(novo[p] ?? doPlano(s, p)) ?? partes[p];
          return (
            <fieldset key={p}>
              <legend>{ROTULOS[p].nome}</legend>
              <p><strong>{e.titulo}</strong> {e.ref} · nº {e.n}</p>
              <div className="editar-acoes">
                <button type="button" className="botao" aria-expanded={trocando === p} onClick={() => { setTrocando(trocando === p ? undefined : p); setBusca(""); }}>Trocar</button>
                {novo[p] && <button type="button" className="botao" onClick={() => por1({ [p]: null })}>Voltar ao do plano</button>}
                <label>{ROTULOS[p].feito} <input type="date" value={novo[`${p}_em`] ?? ""} onChange={(ev) => por1({ [`${p}_em`]: ev.target.value })} /></label>
              </div>
              {trocando === p && (
                <div className="editar-troca">
                  <input type="search" autoFocus value={busca} maxLength={100} onChange={(ev) => setBusca(ev.target.value)} onKeyDown={(ev) => ev.key === "Enter" && ev.preventDefault()} placeholder="Tema, passagem ou número" aria-label="Buscar outro esboço" />
                  {busca.trim() && !achados.length && <p className="discreto">Nada encontrado.</p>}
                  <ul>
                    {achados.map((x) => (
                      <li key={x.n}><button type="button" onClick={() => { por1({ [p]: x.n === doPlano(s, p) ? null : x.n }); setTrocando(undefined); }}><strong>{x.titulo}</strong> {x.ref} · {colecao.volumes[x.vol - 1]!.nome}</button></li>
                    ))}
                  </ul>
                </div>
              )}
            </fieldset>
          );
        })}
        <label>Observações <textarea rows={3} maxLength={4000} value={novo.obs ?? ""} onChange={(ev) => setNovo({ ...novo, obs: ev.target.value })} placeholder="Lugar, quem pregou, o que lembrar" /></label>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </form>
    </Dialogo>
  );
}

function Preparar({ s, parte, esboco, aoFechar }: { s: SemanaDoPlano; parte: Parte; esboco: Esboco; aoFechar: () => void }) {
  const [data, setData] = useState(s.data);
  const [hora, setHora] = useState(ROTULOS[parte].hora);
  const [lugar, setLugar] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  /** Se só a agenda falhar, a nova tentativa não cria outra mensagem. */
  const [mensagem, setMensagem] = useState<string>();
  const navegar = useNavigate();
  async function salvar(ev: FormEvent) {
    ev.preventDefault();
    setEnviando(true);
    setErro("");
    let id = mensagem;
    try {
      id ??= (await api.usarEsboco(esboco.n)).id;
      setMensagem(id);
      await api.marcarCompromisso({
        titulo: parte === "culto" ? s.ocasiao : ROTULOS[parte].nome, local: lugar, mensagem_id: id, inicio: dataDe(data, hora).toISOString(),
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone, lembrete_minutos: 1440,
      });
      navegar(`/mensagens/${id}`);
    } catch (e) {
      setErro(`${id ? "A mensagem foi criada, mas não entrou na agenda." : "A mensagem não foi criada."} ${textoDoErro(e)}`);
      setEnviando(false);
    }
  }
  return (
    <Dialogo rotulo="Preparar" aoFechar={aoFechar}>
      <h2>Preparar {ROTULOS[parte].nome}, semana de {diaLongo.format(dataDe(s.data))}</h2>
      <p className="discreto">Cria a mensagem, com tópicos e slides, e já põe na sua agenda.</p>
      <p><strong>{esboco.titulo}</strong><br />{esboco.ref}</p>
      <form className="formulario" onSubmit={salvar}>
        <label>Dia <input type="date" value={data} onChange={(e) => setData(e.target.value)} required /></label>
        <label>Hora <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} required /></label>
        <label>Lugar <input value={lugar} onChange={(e) => setLugar(e.target.value)} maxLength={200} placeholder="Opcional" /></label>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>{enviando ? "Preparando…" : "Preparar"}</button>
        </div>
      </form>
    </Dialogo>
  );
}

export function TelaChamado() {
  return <Moldura aba="chamado">{(c) => <Chamado colecao={c} />}</Moldura>;
}

function Chamado({ colecao: { roteiros, volumes, esbocos } }: { colecao: ColecaoDeEsbocos }) {
  const [parametros] = useSearchParams();
  const usados = useContext(Usados);
  const n = Number(parametros.get("situacao"));
  const roteiro = roteiros.find((r) => r.volumes.includes(n)) ?? roteiros[0]!;
  const volume = volumes.find((v) => v.n === roteiro.volumes[0])!;
  return (
    <>
      <nav className="chamado-situacoes" aria-label="Situação">
        {roteiros.map((r) => {
          const v = volumes.find((x) => x.n === r.volumes[0])!;
          return <Link key={v.n} replace to={`/pulpito/chamado?situacao=${v.n}`} aria-current={r === roteiro ? "true" : undefined}>{v.nome}</Link>;
        })}
      </nav>
      <div className="chamado-colunas">
        <section className="chamado-roteiro">
          <h2>{roteiro.titulo}</h2>
          <p>{roteiro.intro}</p>
          <ol>{roteiro.passos.map((p) => <li key={p.titulo}><strong>{p.titulo}</strong>{p.tempo && <small>{p.tempo}</small>}<p>{p.texto}</p></li>)}</ol>
          <h3>Cuidados</h3>
          <ul>{roteiro.cuidados.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
        <div>
          <h2>Escolha a mensagem</h2>
          {volume.subs.map((s) => (
            <section key={s} className="colecao-tema">
              <h3>{s}</h3>
              <ListaDeEsbocos esbocos={esbocos.filter((e) => e.vol === volume.n && e.sub === s)} usados={usados} />
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

export function TelaGuia() {
  return <Moldura aba="guia">{(c) => <Guia partes={c.guia} />}</Moldura>;
}

function Guia({ partes }: { partes: ColecaoDeEsbocos["guia"] }) {
  if (!partes) return <p className="discreto">O guia não está no arquivo da coleção que foi copiado para este servidor.</p>;
  return (
    <div className="guia">
      {partes.map(({ titulo, intro, numerado, itens }) => {
        const lista = itens.map((i) => <li key={i.texto}>{i.titulo && <strong>{i.titulo}</strong>} {i.texto}</li>);
        return (
          <section key={titulo}>
            <h2>{titulo}</h2>
            {intro && <p>{intro}</p>}
            {itens.length > 0 && (numerado ? <ol>{lista}</ol> : <ul>{lista}</ul>)}
          </section>
        );
      })}
    </div>
  );
}
