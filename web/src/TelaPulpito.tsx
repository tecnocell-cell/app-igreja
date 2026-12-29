import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { api, textoDoErro } from "./api";
import { Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { podePreparar, useConta } from "./Conta";
import { PainelBiblia } from "./PainelBiblia";
import { abrirColecao, buscarEsbocos, semanaAtual, type ColecaoDeEsbocos, type Esboco, type EsbocoUsado, type SemanaDoPlano, type Volume } from "./pulpito";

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

function Moldura({ aba, children }: { aba: "esbocos" | "plano" | "chamado"; children: (c: ColecaoDeEsbocos) => ReactNode }) {
  const { colecao, erro, tentar } = useColecao();
  const abas = [["esbocos", "/pulpito", "Esboços"], ["plano", "/pulpito/plano", `Plano ${colecao?.plano.ano ?? ""}`], ["chamado", "/pulpito/chamado", "Fui chamado"]] as const;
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
      {colecao && children(colecao)}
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

const POR_VEZ = 60;

export function TelaPulpito() {
  return <Moldura aba="esbocos">{(c) => <Esbocos colecao={c} />}</Moldura>;
}

function Esbocos({ colecao: { volumes, esbocos } }: { colecao: ColecaoDeEsbocos }) {
  const [parametros, setParametros] = useSearchParams();
  const usados = useUsados();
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
                <small>{esbocos.filter((e) => e.vol === v.n).length} esboços</small>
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

export function TelaPlanoDoPulpito() {
  return <Moldura aba="plano">{(c) => <Plano colecao={c} />}</Moldura>;
}

function Plano({ colecao }: { colecao: ColecaoDeEsbocos }) {
  const usados = useUsados();
  const prepara = podePreparar(useConta());
  const [marcando, setMarcando] = useState<SemanaDoPlano>();
  const por = useMemo(() => new Map(colecao.esbocos.map((e) => [e.n, e])), [colecao]);
  const { meses, semanas, ano } = colecao.plano;
  const hoje = hojeLocal();
  const atual = semanaAtual(semanas, hoje);
  const mesAberto = atual ? Number(atual.data.slice(5, 7)) : 0;
  const licao = (rotulo: string, n: string) => <p><span>{rotulo}</span> <Link to={`/pulpito/esboco/${n}`}>{por.get(n)!.titulo}</Link></p>;

  const semana = (s: SemanaDoPlano) => {
    const e = por.get(s.domingo)!;
    const usado = usados.get(s.domingo);
    return (
      <li key={s.semana} className={s === atual ? "plano-semana atual" : s.data < hoje ? "plano-semana passada" : "plano-semana"}>
        <span className="data-bloco" aria-hidden="true"><strong>{Number(s.data.slice(8))}</strong> {MESES[Number(s.data.slice(5, 7)) - 1]!.slice(0, 3).toLowerCase()}</span>
        <div>
          <p className="plano-ocasiao">{s.ocasiao}{s === atual && (s.data === hoje ? " · hoje" : " · próximo domingo do plano")}</p>
          <h3><Link to={`/pulpito/esboco/${e.n}`}>{e.titulo}</Link></h3>
          <p className="discreto">{e.ref}</p>
          <div className="plano-licoes">{licao("Célula", s.celula)}{licao("EBD", s.ebd)}</div>
        </div>
        {prepara && (usado
          ? <Link className="botao" to={`/mensagens/${usado.id}`}>Abrir a mensagem</Link>
          : <button type="button" className={s === atual ? "botao principal" : "botao"} onClick={() => setMarcando(s)}>Preparar</button>)}
      </li>
    );
  };

  return (
    <>
      <p>Um esboço para cada domingo de {ano}, com a lição da célula e a da EBD. “Preparar” cria a mensagem e já põe o culto na sua agenda.</p>
      {meses.map((m) => (
        <details key={m.mes} className="plano-mes" open={m.mes === mesAberto}>
          <summary><strong>{MESES[m.mes - 1]}</strong> <span>{m.serie}</span></summary>
          <p className="discreto">{m.texto}</p>
          <ul>{semanas.filter((s) => Number(s.data.slice(5, 7)) === m.mes).map(semana)}</ul>
        </details>
      ))}
      {marcando && <PrepararDomingo semana={marcando} esboco={por.get(marcando.domingo)!} aoFechar={() => setMarcando(undefined)} />}
    </>
  );
}

function PrepararDomingo({ semana, esboco, aoFechar }: { semana: SemanaDoPlano; esboco: Esboco; aoFechar: () => void }) {
  const [data, setData] = useState(semana.data);
  const [hora, setHora] = useState("19:00");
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
        titulo: semana.ocasiao, local: lugar, mensagem_id: id, inicio: dataDe(data, hora).toISOString(),
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone, lembrete_minutos: 1440,
      });
      navegar(`/mensagens/${id}`);
    } catch (e) {
      setErro(`${id ? "A mensagem foi criada, mas não entrou na agenda." : "A mensagem não foi criada."} ${textoDoErro(e)}`);
      setEnviando(false);
    }
  }
  return (
    <Dialogo rotulo="Preparar o domingo" aoFechar={aoFechar}>
      <h2>Preparar {diaLongo.format(dataDe(semana.data))}</h2>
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
  const usados = useUsados();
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
