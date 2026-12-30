import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, semServidor, textoDoErro, type Lugar, type Reuniao, type ReuniaoAberta } from "./api";
import { Secao, Topo } from "./Casca";
import { abrirNovaReuniao, esquecerLista, lerReunioes, prepararNomes, useChamadas } from "./chamadas";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { formatarCelular } from "./Ficha";
import { baixarCsv, Confirmar } from "./Igreja";
import { dataEmTexto, hoje, useDados } from "./useDados";
import { useAosPoucos } from "./useAosPoucos";
import { EstadoDaChamada, useLista } from "./useLista";

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const totalDa = (r: Pick<Reuniao, "presentes" | "visitantes" | "outros">) => r.presentes + r.visitantes + r.outros;
export const mediaDas = (l: Reuniao[]) => (l.length ? Math.round(l.reduce((t, r) => t + totalDa(r), 0) / l.length) : 0);
/** Uma escolha só para congregação e departamento: "congregação" ou "congregação/departamento". */
const opcoesDe = (lugares: Lugar[]) =>
  lugares.flatMap((l) => [
    ...(l.geral ? [{ valor: l.id, nome: l.nome }] : []),
    ...l.departamentos.map((d) => ({ valor: `${l.id}/${d.id}`, nome: `${d.nome} · ${l.nome}` })),
  ]);
const separar = (valor: string) => {
  const [congregacao, departamento] = valor.split("/");
  return { congregacao_id: congregacao!, departamento_id: departamento ?? null };
};
const lugarDa = (r: Reuniao) => (r.departamento_id ? `${r.congregacao_id}/${r.departamento_id}` : r.congregacao_id);

export function TelaPresenca() {
  const minha = useConta().vinculo!.congregacao.id;
  const { dados, erro } = useDados(lerReunioes);
  const { semRede } = useChamadas();
  const [escolhido, setEscolhido] = useState<string>();
  const [criando, setCriando] = useState(false);
  const [todas, setTodas] = useState<{ lugar: string; lista: Reuniao[] }>();
  const [falha, setFalha] = useState("");
  const opcoes = opcoesDe(dados?.lugares ?? []);
  const lugar = escolhido ?? opcoes.find((o) => o.valor.startsWith(minha))?.valor ?? opcoes[0]?.valor;
  // Os nomes ficam no aparelho para o culto em que a internet falhar.
  useEffect(() => {
    if (!lugar) return;
    const { congregacao_id, departamento_id } = separar(lugar);
    void prepararNomes(congregacao_id, departamento_id);
  }, [lugar]);
  const ultimas = dados?.reunioes.filter((r) => lugarDa(r) === lugar) ?? [];
  const reunioes = todas && todas.lugar === lugar ? todas.lista : ultimas;
  const [naTela, verMais] = useAosPoucos(reunioes);
  async function verAntigas(l: string) {
    const { congregacao_id, departamento_id } = separar(l);
    setFalha("");
    await api.todasAsReunioes(congregacao_id, departamento_id).then((lista) => setTodas({ lugar: l, lista }), (e) => setFalha(textoDoErro(e)));
  }
  const contadas = reunioes.filter((r) => totalDa(r) > 0);
  const maior = Math.max(1, ...contadas.map(totalDa));
  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        titulo="Presença"
        sobre="Quem veio a cada culto e reunião."
        acoes={dados && <button type="button" className="botao principal" onClick={() => setCriando(true)}><Icone nome="mais" /> Marcar presença</button>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {semRede && <EstadoDaChamada />}
      {!dados || !lugar ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          {opcoes.length > 1 && (
            <div className="busca-pessoas">
              <select aria-label="Congregação ou departamento" value={lugar} onChange={(e) => setEscolhido(e.target.value)}>
                {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.nome}</option>)}
              </select>
            </div>
          )}
          {contadas.length > 0 && (
            <dl className="numeros">
              <div><dt>Última reunião</dt><dd>{totalDa(contadas[0]!)}</dd></div>
              <div><dt>Média das últimas {Math.min(8, contadas.length)}</dt><dd>{mediaDas(contadas.slice(0, 8))}</dd></div>
              <div><dt>Maior número</dt><dd>{maior}</dd></div>
            </dl>
          )}
          <Secao titulo="Reuniões">
            {!reunioes.length ? <p className="discreto">Nenhuma reunião ainda. Toque em “Marcar presença” no dia do culto.</p> : (
              <>
                <ul className="reunioes">
                  {naTela.map((r) => (
                    <li key={r.id}>
                      <Link to={`/presenca/${r.id}`}>
                        <span className="reuniao-nome"><strong>{r.titulo}</strong><span className="discreto">{dataEmTexto(r.data)}</span></span>
                        <span className="reuniao-barra" aria-hidden="true"><span style={{ width: `${(totalDa(r) / maior) * 100}%` }} /></span>
                        <span className="reuniao-total"><strong>{totalDa(r)}</strong> {r.visitantes > 0 && <span className="discreto miudo">{r.visitantes === 1 ? "1 visitante" : `${r.visitantes} visitantes`}</span>}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {verMais}
                {falha && <p className="aviso" role="alert">{falha}</p>}
                <div className="pessoas-acoes">
                  {todas?.lugar !== lugar && ultimas.length >= 60 && <button type="button" className="botao" onClick={() => void verAntigas(lugar)}>Buscar as mais antigas</button>}
                  <button type="button" className="botao" onClick={() => baixarCsv("presenca.csv", ["Data", "Reunião", "Lugar", "Da igreja", "Visitantes", "Sem cadastro", "Total"], reunioes.map((r) => [r.data, r.titulo, r.onde, String(r.presentes), String(r.visitantes), String(r.outros), String(totalDa(r))]))}>Baixar planilha</button>
                </div>
              </>
            )}
          </Secao>
          <QuemFaltou key={lugar} lugar={lugar} />
          {criando && <NovaReuniao opcoes={opcoes} lugar={lugar} aoFechar={() => setCriando(false)} />}
        </>
      )}
    </main>
  );
}

function QuemFaltou({ lugar }: { lugar: string }) {
  const { congregacao_id, departamento_id } = separar(lugar);
  const buscar = useCallback((signal: AbortSignal) => api.ausentes(congregacao_id, departamento_id, signal).catch((e) => { if (semServidor(e)) return undefined; throw e; }), [congregacao_id, departamento_id]);
  const { dados, erro } = useDados(buscar);
  if (erro) return <p className="aviso" role="alert">{erro}</p>;
  if (!dados) return null;
  return (
    <Secao titulo={`Faltaram às últimas ${dados.precisa} reuniões`}>
      {dados.reunioes < dados.precisa ? <p className="discreto">Esta lista aparece depois de {dados.precisa} reuniões com a presença marcada. Até agora: {dados.reunioes}.</p>
        : !dados.pessoas.length ? <p className="discreto">Ninguém faltou a todas elas.</p> : (
          <>
            <p className="discreto">Uma ligação ou visita faz diferença. Quem entrou na igreja há pouco tempo não aparece aqui.</p>
            <ul className="pessoas">
              {dados.pessoas.map((p) => (
                <li key={p.id}>
                  <div><strong>{p.nome}</strong><span className="discreto">{p.ultima ? `Veio pela última vez em ${dataEmTexto(p.ultima)}` : "Sem presença marcada ainda"}</span></div>
                  {p.celular && <a className="botao" href={`https://wa.me/55${p.celular}`} target="_blank" rel="noreferrer" aria-label={`Chamar ${p.nome} no WhatsApp`}>WhatsApp {formatarCelular(p.celular)}</a>}
                </li>
              ))}
            </ul>
          </>
        )}
    </Secao>
  );
}

function NovaReuniao({ opcoes, lugar, aoFechar }: { opcoes: { valor: string; nome: string }[]; lugar: string; aoFechar: () => void }) {
  const ir = useNavigate();
  const [onde, setOnde] = useState(lugar);
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState(hoje());
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Marcar presença" aoFechar={aoFechar}>
      <h2>Marcar presença</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { const id = await abrirNovaReuniao({ ...separar(onde), titulo, data }, opcoes.find((o) => o.valor === onde)?.nome ?? ""); void ir(`/presenca/${id}`); })}>
        <div>
          <label htmlFor="r-titulo">Culto ou reunião</label>
          <input id="r-titulo" list="r-nomes" required maxLength={120} placeholder="Ex.: Culto de domingo" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          <datalist id="r-nomes">{["Culto de domingo", "Escola Bíblica Dominical", "Culto de ensino", "Culto de oração", "Santa Ceia", "Ensaio", "Reunião"].map((t) => <option key={t} value={t} />)}</datalist>
        </div>
        <div><label htmlFor="r-data">Dia</label><input id="r-data" type="date" required max={hoje()} value={data} onChange={(e) => setData(e.target.value)} /></div>
        {opcoes.length > 1 && <div><label htmlFor="r-onde">Onde</label><select id="r-onde" value={onde} onChange={(e) => setOnde(e.target.value)}>{opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.nome}</option>)}</select></div>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Abrir a lista</button></div>
      </form>
    </Dialogo>
  );
}

export function TelaReuniao({ id }: { id: string }) {
  const ir = useNavigate();
  const { dados, setDados, erro, setErro, mudar } = useLista("reuniao", id, "/presenca");
  const [busca, setBusca] = useState("");
  const [corrigindo, setCorrigindo] = useState(false);

  if (!dados) return <main className="pagina pagina-larga igreja">{erro ? <p className="aviso" role="alert">{erro}</p> : <p className="discreto">Carregando…</p>}</main>;
  const { reuniao, pessoas } = dados;
  const presentes = pessoas.filter((p) => p.presente).length;
  const termo = semAcento(busca.trim());
  const vistas = termo ? pessoas.filter((p) => semAcento(p.nome).includes(termo)) : pessoas;

  const marcar = (pessoa: string, veio: boolean) => mudar({ pessoa, veio });
  const contar = (numeros: Partial<Pick<Reuniao, "visitantes" | "outros">>) => mudar({ numeros });
  /** Corrigir o nome e o dia pede internet. */
  async function salvar(m: Pick<Reuniao, "titulo" | "data">) {
    const antes = reuniao;
    const por = (r: Reuniao) => setDados((d): ReuniaoAberta | undefined => d && { ...d, reuniao: r });
    por({ ...reuniao, ...m });
    try {
      await api.editarReuniao(id, m);
      setErro("");
    } catch (e) {
      por(antes);
      setErro(textoDoErro(e));
    }
  }
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo={reuniao.titulo} sobre={`${dataEmTexto(reuniao.data)} · ${reuniao.onde}`} acoes={<><Link className="botao" to="/presenca">Todas as reuniões</Link><button type="button" className="botao" onClick={() => setCorrigindo(true)}>Corrigir</button></>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="contagem">
        <p className="contagem-total" role="status"><strong>{totalDa({ ...reuniao, presentes })}</strong> no total</p>
        <p><strong>{presentes}</strong> da igreja, de {pessoas.length}</p>
        <Contador nome="Visitantes" valor={reuniao.visitantes} aoMudar={(visitantes) => contar({ visitantes })} />
        <Contador nome="Outros sem cadastro" valor={reuniao.outros} aoMudar={(outros) => contar({ outros })} />
      </div>
      {dados.visitantes_cadastrados > reuniao.visitantes && (
        <p className="nota">Há {dados.visitantes_cadastrados === 1 ? "1 visitante cadastrado" : `${dados.visitantes_cadastrados} visitantes cadastrados`} neste dia. <button type="button" className="botao-texto" onClick={() => contar({ visitantes: dados.visitantes_cadastrados })}>Usar este número</button></p>
      )}
      {!pessoas.length ? <p className="discreto">Ninguém cadastrado aqui ainda. Use os contadores acima.</p> : (
        <>
          <div className="busca-pessoas"><input type="search" aria-label="Buscar pessoa" placeholder="Buscar pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
          <p className="discreto">Toque no nome de quem veio. Fica salvo na hora.</p>
          <EstadoDaChamada />
          {vistas.length === 0 ? <p className="discreto">Ninguém com este nome. Se a pessoa não tem cadastro, conte em “Outros sem cadastro”.</p> : (
            <ul className="chamada">
              {vistas.map((p) => (
                <li key={p.id}><button type="button" aria-pressed={p.presente} onClick={() => marcar(p.id, !p.presente)}><span className="chamada-marca" aria-hidden="true">{p.presente && <Icone nome="certo" />}</span>{p.nome}</button></li>
              ))}
            </ul>
          )}
        </>
      )}
      {corrigindo && (
        <CorrigirReuniao reuniao={reuniao} aoFechar={() => setCorrigindo(false)} aoSalvar={(m) => { setCorrigindo(false); void salvar(m); }}
          aoApagar={async () => { try { await api.excluirReuniao(id); await esquecerLista(id); void ir("/presenca", { replace: true }); } catch (e) { setCorrigindo(false); setErro(textoDoErro(e)); } }} />
      )}
    </main>
  );
}

function CorrigirReuniao({ reuniao, aoFechar, aoSalvar, aoApagar }: { reuniao: Reuniao; aoFechar: () => void; aoSalvar: (m: { titulo: string; data: string }) => void; aoApagar: () => Promise<void> }) {
  const [titulo, setTitulo] = useState(reuniao.titulo);
  const [data, setData] = useState(reuniao.data);
  return (
    <Dialogo rotulo="Corrigir a reunião" aoFechar={aoFechar}>
      <h2>Corrigir a reunião</h2>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); aoSalvar({ titulo, data }); }}>
        <div><label htmlFor="c-titulo">Culto ou reunião</label><input id="c-titulo" required maxLength={120} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></div>
        <div><label htmlFor="c-data">Dia</label><input id="c-data" type="date" required max={hoje()} value={data} onChange={(e) => setData(e.target.value)} /></div>
        <div className="dialogo-acoes">
          <Confirmar rotulo="Apagar" pergunta="Apagar esta reunião e a presença marcada nela? Não dá para desfazer." aoConfirmar={() => void aoApagar()} />
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal">Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}

function Contador({ nome, valor, aoMudar }: { nome: string; valor: number; aoMudar: (n: number) => void }) {
  return (
    <div className="contador" role="group" aria-label={nome}>
      <span>{nome}</span>
      <button type="button" className="botao" aria-label={`Tirar um: ${nome}`} disabled={!valor} onClick={() => aoMudar(valor - 1)}>−</button>
      <strong>{valor}</strong>
      <button type="button" className="botao" aria-label={`Somar um: ${nome}`} onClick={() => aoMudar(valor + 1)}>+</button>
    </div>
  );
}
