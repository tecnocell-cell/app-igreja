import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { marcacoesDo } from "./acervo";
import { api, textoDoErro, type Cor, type Verso } from "./api";
import { carregarLivro, lerReferencia, livros, nomeDoLivro, type Capitulos, type Local } from "./biblia";
import { BaixarEstudo } from "./BaixarEstudo";
import { Dialogo, Icone } from "./componentes";
import {
  destacarTermos, escreverReferencia, originalDoCapitulo, procurarNaBiblia,
  type Achado, type PalavraOriginal,
} from "./estudo";
import { Estudo, Interlinear, TextoKingJames } from "./EstudoVersiculo";
import { PainelPanorama } from "./PainelPanorama";
import {
  carregarVersao, emIngles, escreverLeitura, lerLeitura, trocarPrincipal, versoes,
  type Ao, type Leitura, type Versao,
} from "./versoes";

const cores: Cor[] = ["amarelo", "verde", "rosa"];
const inicio: Local = { livro: "JOH", capitulo: 1 };

const CHAVE_LEITURA = "pregador:leitura-biblia";
const listaDeVersoes = Object.keys(versoes) as Versao[];

const telaLarga = window.matchMedia("(min-width: 68rem)");
function useTelaLarga() {
  const [larga, setLarga] = useState(telaLarga.matches);
  useEffect(() => {
    const atualizar = () => setLarga(telaLarga.matches);
    telaLarga.addEventListener("change", atualizar);
    return () => telaLarga.removeEventListener("change", atualizar);
  }, []);
  return larga;
}

/** Textos do capítulo aberto, além da Bíblia Livre. O que não carregou fica de fora. */
interface Textos {
  capitulo: string;
  versos: Partial<Record<Versao, string[]>>;
  original?: PalavraOriginal[][];
}

/** O versículo numa versão; a King James tem marcas próprias. */
function TextoDaVersao({ versao, texto }: { versao: Versao; texto: string }) {
  return emIngles(versao) ? <TextoKingJames texto={texto} /> : texto;
}
const RESULTADOS_POR_VEZ = 60;

// Ao reabrir sem referência, volta para onde a pessoa estava lendo.
let ultimoLocal: Local | undefined;

const numeros = (quantos: number) => Array.from({ length: quantos }, (_, i) => i + 1);

// Mais que isso não se lê do fundo da igreja; aí se projeta um versículo por vez.
const MAXIMO_NO_TELAO = 700;

export function PainelBiblia({ referencia, aoFechar, noTelao, aoProjetar }: {
  referencia?: string;
  /** Sem ele, a Bíblia é uma tela do app, e não uma gaveta sobre o púlpito. */
  aoFechar?: () => void;
  /** Referência que está no telão agora. */
  noTelao?: string;
  /** Só existe com uma projeção em andamento. */
  aoProjetar?: (referencia: string, versos: Verso[]) => void;
}) {
  const [leitura, setLeitura] = useState<{ local: Local; capitulos: Capitulos }>();
  const [busca, setBusca] = useState("");
  const [aviso, setAviso] = useState("");
  const [falhou, setFalhou] = useState<Local>();
  const [selecionado, setSelecionado] = useState<number>();
  const [marcas, setMarcas] = useState<Record<number, Cor>>({});
  const [leituraEm, setLeituraEm] = useState(() => lerLeitura(localStorage.getItem(CHAVE_LEITURA)));
  const [textos, setTextos] = useState<Textos>();
  const [estudando, setEstudando] = useState(false);
  const [panorama, setPanorama] = useState(false);
  const [resultado, setResultado] = useState<{ busca: string; termos: string[]; achados: Achado[]; visiveis: number; versao: Versao }>();
  const [procurando, setProcurando] = useState(false);
  /** De onde a pessoa saiu ao seguir uma passagem do estudo. */
  const [origem, setOrigem] = useState<Local>();
  const navegar = useNavigate();
  const larga = useTelaLarga() && !aoFechar;
  const pedido = useRef(0);
  const texto = useRef<HTMLDivElement>(null);

  const ir = useCallback(async (local: Local) => {
    const este = ++pedido.current;
    setAviso("");
    setFalhou(undefined);
    let capitulos: Capitulos;
    try {
      capitulos = await carregarLivro(local.livro);
    } catch {
      if (este === pedido.current) setFalhou(local);
      return;
    }
    if (este !== pedido.current) return;

    const nome = nomeDoLivro(local.livro);
    const versos = capitulos[local.capitulo - 1];
    if (!versos) {
      setAviso(`${nome} tem ${capitulos.length} ${capitulos.length === 1 ? "capítulo" : "capítulos"}.`);
      return;
    }
    if (local.de !== undefined && (local.de < 1 || local.de > versos.length)) {
      setAviso(`${nome} ${local.capitulo} tem ${versos.length} versículos.`);
      local = { livro: local.livro, capitulo: local.capitulo };
    }
    ultimoLocal = local;
    setSelecionado(undefined);
    setEstudando(false);
    setResultado(undefined);
    setOrigem(undefined);
    setLeitura({ local, capitulos });
  }, []);

  useEffect(() => {
    const lida = referencia?.trim() ? lerReferencia(referencia) : undefined;
    void ir(lida ?? ultimoLocal ?? inicio).then(() => {
      if (referencia?.trim() && !lida) setAviso(`Não reconheci “${referencia}”. Busque ou escolha abaixo.`);
    });
    return () => void pedido.current++;
  }, [referencia, ir]);

  const local = leitura?.local;

  useEffect(() => {
    if (!local) return;
    const alvo = local.de && document.getElementById(`versiculo-${local.de}`);
    if (alvo) alvo.scrollIntoView({ block: "start" });
    else texto.current?.scrollTo(0, 0);
  }, [local]);

  // Os outros textos chegam depois e empurram o versículo para baixo.
  useEffect(() => {
    if (local?.de) document.getElementById(`versiculo-${local.de}`)?.scrollIntoView({ block: "start" });
  }, [textos, local]);

  const livro = local?.livro;
  const capitulo = local?.capitulo;
  useEffect(() => {
    if (!livro || !capitulo) return;
    const controle = new AbortController();
    setMarcas({});
    marcacoesDo(livro, capitulo, controle.signal).then(
      (lista) => {
        if (!controle.signal.aborted) setMarcas(Object.fromEntries(lista.map((m) => [m.versiculo, m.cor])));
      },
      () => {
        // O texto não depende do servidor; sem ele, só os destaques ficam de fora.
        if (!controle.signal.aborted) setAviso("Sem conexão: seus destaques não aparecem agora.");
      },
    );
    return () => controle.abort();
  }, [livro, capitulo]);

  useEffect(() => {
    if (!livro || !capitulo) return;
    let atual = true;
    const pedidos = [leituraEm.principal, leituraEm.ao].filter((v): v is Versao | "original" => v !== "" && v !== "livre");
    const novos: Textos = { capitulo: `${livro} ${capitulo}`, versos: {} };
    void (async () => {
      const falhas: string[] = [];
      await Promise.all(
        pedidos.map(async (v) => {
          try {
            if (v === "original") novos.original = await originalDoCapitulo(livro, capitulo);
            else novos.versos[v] = (await carregarVersao(v, livro))[capitulo - 1];
          } catch {
            falhas.push(v === "original" ? "O original" : versoes[v].nome);
          }
        }),
      );
      if (!atual) return;
      setTextos(novos);
      if (falhas.length) {
        setAviso(`${falhas.join(" e ")}: não carregou. Sem internet, só aparece o que já foi aberto ou baixado.`);
      }
    })();
    return () => void (atual = false);
  }, [livro, capitulo, leituraEm]);

  function trocarLeitura(nova: Leitura) {
    setAviso("");
    setLeituraEm(nova);
    localStorage.setItem(CHAVE_LEITURA, escreverLeitura(nova));
  }

  /** Segue uma passagem sem perder o lugar de onde a pessoa saiu. */
  function seguir(destino: Local) {
    const partida = local && { ...local, de: ativo, ate: ativo };
    void ir(destino).then(() => setOrigem(partida));
  }

  async function procurarPalavras(texto: string) {
    const este = ++pedido.current;
    setAviso("");
    setProcurando(true);
    const versao = leituraEm.principal;
    try {
      const { achados, termos } = await procurarNaBiblia(texto, versao);
      if (este === pedido.current) setResultado({ busca: texto.replace(/["“”]/g, "").trim(), termos, achados, visiveis: RESULTADOS_POR_VEZ, versao });
    } catch {
      if (este === pedido.current) setAviso("A busca não funcionou. Sem internet, ela precisa dos textos já baixados.");
    } finally {
      setProcurando(false);
    }
  }

  async function criarMensagem(nome: string) {
    setAviso("");
    try {
      const { id } = await api.criar(nome, nome);
      await navegar(`/mensagens/${id}`);
    } catch (e) {
      setEstudando(false);
      setAviso(`A mensagem não foi criada. ${textoDoErro(e)}`);
    }
  }

  function buscar(evento: FormEvent) {
    evento.preventDefault();
    if (!busca.trim()) return;
    // Entre aspas é sempre palavra: "atos" também é nome de livro.
    const lida = /^["“]/.test(busca.trim()) ? undefined : lerReferencia(busca);
    // Recolhe o teclado do celular para o texto aparecer.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (!lida) return void procurarPalavras(busca.trim());
    setBusca("");
    void ir(lida);
  }

  async function marcar(versiculo: number, cor: Cor | undefined) {
    if (!livro || !capitulo) return;
    setAviso("");
    try {
      await api.marcar(livro, capitulo, versiculo, cor);
      // Atualiza a cópia do aparelho.
      marcacoesDo(livro, capitulo).catch(() => {});
      if (ultimoLocal?.livro !== livro || ultimoLocal.capitulo !== capitulo) return;
      setMarcas((m) => {
        const { [versiculo]: _, ...resto } = m;
        return cor ? { ...resto, [versiculo]: cor } : resto;
      });
      setSelecionado(undefined);
    } catch (e) {
      setAviso(`O destaque não foi salvo. ${textoDoErro(e)}`);
    }
  }

  const versos = leitura?.capitulos[leitura.local.capitulo - 1] ?? [];
  const ativo = selecionado ?? local?.de;
  const doCapitulo = textos && textos.capitulo === `${livro} ${capitulo}` ? textos : undefined;
  const textoDe = (versao: Versao, n: number) => (versao === "livre" ? versos : doCapitulo?.versos[versao])?.[n - 1];
  // Enquanto o texto escolhido não chega, ou sem ele no aparelho, fica a Bíblia Livre.
  const principal: Versao = leituraEm.principal === "livre" || doCapitulo?.versos[leituraEm.principal] ? leituraEm.principal : "livre";
  // O telão e o estudo são em português, mesmo com a leitura em inglês.
  const emPortugues: Versao = emIngles(principal) ? "livre" : principal;
  const textoAtivo = ativo ? textoDe(emPortugues, ativo) : undefined;
  const noAlvo = (n: number) => local?.de !== undefined && n >= local.de && n <= (local.ate ?? local.de);

  function botaoProjetar(de: number, ate: number) {
    if (!aoProjetar || !local) return null;
    const escolhidos = versos
      .map((_, i) => ({ numero: i + 1, texto: textoDe(emPortugues, i + 1) ?? "" }))
      .filter((v) => v.texto && v.numero >= de && v.numero <= ate);
    const tamanho = escolhidos.reduce((soma, v) => soma + v.texto.length, 0);
    if (!escolhidos.length || (escolhidos.length > 1 && tamanho > MAXIMO_NO_TELAO)) return null;
    const ultimo = escolhidos.at(-1)!.numero;
    const numeracao = ultimo > de ? `${de}-${ultimo}` : `${de}`;
    const nome = `${nomeDoLivro(local.livro)} ${local.capitulo}:${numeracao}`;
    const projetado = noTelao === nome;
    return (
      <button type="button" className="botao principal" disabled={projetado} onClick={() => aoProjetar(nome, escolhidos)}>
        <Icone nome="telao" /> {projetado ? `${numeracao} no telão` : `Projetar ${numeracao}`}
      </button>
    );
  }

  const conteudo = (
    <>
      <div className="gaveta-topo">
        <form className="gaveta-busca" onSubmit={buscar}>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="João 3:16 ou uma palavra"
            aria-label="Buscar referência ou palavra"
            autoComplete="off"
            enterKeyHint="search"
          />
          <button className="botao" disabled={procurando}>{procurando ? "Buscando…" : "Buscar"}</button>
          {aoFechar && (
            <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar Bíblia">
              <Icone nome="fechar" />
            </button>
          )}
        </form>

        {leitura && local && !resultado && (
          <div className="gaveta-escolha">
            <select
              aria-label="Livro"
              value={local.livro}
              onChange={(e) => void ir({ livro: e.target.value, capitulo: 1 })}
            >
              {livros.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            </select>
            <select
              aria-label="Capítulo"
              value={local.capitulo}
              onChange={(e) => void ir({ livro: local.livro, capitulo: Number(e.target.value) })}
            >
              {numeros(leitura.capitulos.length).map((n) => <option key={n} value={n}>Cap. {n}</option>)}
            </select>
            <select
              aria-label="Versículo"
              value={local.de ?? ""}
              onChange={(e) => {
                const n = Number(e.target.value) || undefined;
                void ir({ livro: local.livro, capitulo: local.capitulo, de: n, ate: n });
              }}
            >
              <option value="">Vers.</option>
              {numeros(versos.length).map((n) => <option key={n} value={n}>Vers. {n}</option>)}
            </select>
            <div className="escolha-leitura">
              <select
                aria-label="Bíblia"
                value={leituraEm.principal}
                onChange={(e) => trocarLeitura(trocarPrincipal(leituraEm, e.target.value as Versao))}
              >
                {listaDeVersoes.map((v) => <option key={v} value={v}>{versoes[v].nome}</option>)}
              </select>
              <select
                aria-label="Comparar com"
                value={leituraEm.ao}
                onChange={(e) => trocarLeitura({ ...leituraEm, ao: e.target.value as Ao })}
              >
                <option value="">Sem comparação</option>
                {listaDeVersoes.filter((v) => v !== leituraEm.principal).map((v) => (
                  <option key={v} value={v}>Com {versoes[v].nome}</option>
                ))}
                <option value="original">Com o original</option>
              </select>
            </div>
          </div>
        )}
        {origem && !resultado && (
          <button type="button" className="botao-texto" onClick={() => void ir(origem)}>
            <Icone nome="voltar" /> Voltar a {escreverReferencia(origem)}
          </button>
        )}
        {resultado && (
          <button type="button" className="botao-texto" onClick={() => setResultado(undefined)}>
            <Icone nome="voltar" /> Voltar à leitura
          </button>
        )}
        {!resultado && local?.de !== undefined && botaoProjetar(local.de, local.ate ?? local.de)}
        {aviso && <p className="aviso" role="status">{aviso}</p>}
      </div>

      <div className="gaveta-texto" ref={texto}>
        {falhou && (
          <div className="aviso" role="alert">
            <span>O texto de {nomeDoLivro(falhou.livro)} não carregou.</span>
            <button type="button" className="botao" onClick={() => void ir(falhou)}>Tentar de novo</button>
          </div>
        )}
        {!leitura && !falhou && <p className="discreto">Carregando…</p>}
        {resultado && (
          <div className="achados">
            <h2 role="status">
              {resultado.achados.length === 0 && `Nada encontrado para “${resultado.busca}”`}
              {resultado.achados.length === 1 && `1 versículo com “${resultado.busca}”`}
              {resultado.achados.length > 1 && `${resultado.achados.length.toLocaleString("pt-BR")} versículos com “${resultado.busca}”`}
            </h2>
            {!resultado.achados.length && (
              <p className="discreto">
                {emIngles(resultado.versao)
                  ? "A busca está na King James, em inglês. Para buscar em português, troque o texto da leitura."
                  : resultado.versao === "almeida"
                    ? "A Almeida de 1911 usa a grafia antiga, como “elle” e “sancto”. Para buscar com a grafia de hoje, troque o texto da leitura."
                    : "Confira a grafia ou tente menos palavras."}
              </p>
            )}
            <ul className="ligadas">
              {resultado.achados.slice(0, resultado.visiveis).map((a) => (
                <li key={`${a.livro} ${a.capitulo}:${a.de}`}>
                  <button type="button" onClick={() => { setBusca(""); void ir(a); }}>
                    <strong>{escreverReferencia(a)}</strong>{" "}
                    <span lang={emIngles(resultado.versao) ? "en" : undefined}>
                      {destacarTermos(a.texto, resultado.termos).map((p, i) => (p.achado ? <b key={i}>{p.texto}</b> : p.texto))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {resultado.achados.length > resultado.visiveis && (
              <button
                type="button"
                className="botao"
                onClick={() => setResultado({ ...resultado, visiveis: resultado.visiveis + RESULTADOS_POR_VEZ })}
              >
                Mostrar mais
              </button>
            )}
          </div>
        )}
        {leitura && local && !resultado && (
          <>
            <div className="leitura-titulo">
              <h2>{nomeDoLivro(local.livro)} {local.capitulo}</h2>
              <button type="button" className="botao" onClick={() => setPanorama(true)}>
                <Icone nome="lista" /> Panorama
              </button>
            </div>
            {(principal === "jfaal" || leituraEm.ao === "jfaal") && (
              <p className="discreto aviso-versao">
                A Almeida atualizada foi escrita com ajuda de inteligência artificial. Confira em outra Bíblia antes de pregar.
              </p>
            )}
            {leituraEm.ao && leituraEm.ao !== "original" && leituraEm.ao !== principal && textoDe(leituraEm.ao, 1) && (
              <p className="colunas-titulo"><span>{versoes[principal].nome}</span><span>{versoes[leituraEm.ao].nome}</span></p>
            )}
            <ol>
              {versos.map((_, i) => {
                const n = i + 1;
                const verso = <TextoDaVersao versao={principal} texto={textoDe(principal, n) ?? ""} />;
                const ao = leituraEm.ao;
                const aoLado = ao && ao !== "original" && ao !== principal ? textoDe(ao, n) : undefined;
                const palavras = ao === "original" ? doCapitulo?.original?.[i] : undefined;
                return (
                  <li key={n} id={`versiculo-${n}`} className={noAlvo(n) ? "versiculo alvo" : "versiculo"}>
                    <button
                      type="button"
                      aria-expanded={selecionado === n}
                      onClick={() => setSelecionado(selecionado === n ? undefined : n)}
                      className={[larga && ativo === n && "em-estudo", aoLado && "com-paralelo"].filter(Boolean).join(" ") || undefined}
                    >
                      <span><sup>{n}</sup> {marcas[n] ? <mark className={marcas[n]}>{verso}</mark> : verso}</span>
                      {aoLado && ao && ao !== "original" && (
                        <span className="paralelo"><TextoDaVersao versao={ao} texto={aoLado} /></span>
                      )}
                      {palavras && <Interlinear livro={local.livro} palavras={palavras} />}
                    </button>
                    {selecionado === n && (
                      <div className="cores">
                        {!larga && (
                          <button type="button" className="botao" onClick={() => setEstudando(true)}>
                            <Icone nome="biblia" /> Estudar
                          </button>
                        )}
                        {botaoProjetar(n, n)}
                        {cores.map((cor) => (
                          <button
                            key={cor}
                            type="button"
                            className={`cor ${cor}`}
                            aria-label={`Destacar em ${cor}`}
                            aria-pressed={marcas[n] === cor}
                            onClick={() => void marcar(n, cor)}
                          />
                        ))}
                        {marcas[n] && (
                          <button type="button" className="botao" onClick={() => void marcar(n, undefined)}>
                            Tirar destaque
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="gaveta-capitulos">
              {local.capitulo > 1 && (
                <button type="button" className="botao" onClick={() => void ir({ livro: local.livro, capitulo: local.capitulo - 1 })}>
                  <Icone nome="voltar" /> Capítulo {local.capitulo - 1}
                </button>
              )}
              {local.capitulo < leitura.capitulos.length && (
                <button type="button" className="botao seguinte" onClick={() => void ir({ livro: local.livro, capitulo: local.capitulo + 1 })}>
                  Capítulo {local.capitulo + 1} <Icone nome="avancar" />
                </button>
              )}
            </div>
            <p className="credito">
              Bíblia Livre, © 2018 Diego Santos, Mario Sérgio e Marco Teles.{" "}
              <a href="/biblia/LICENCA.txt" target="_blank" rel="noreferrer">Licença CC BY 3.0 BR</a>
              <br />
              Biblica® Open Nova Bíblia Viva™, © 2007, 2010 Biblica, Inc., CC BY-SA 4.0. Almeida atualizada: JFAAL, © Marcos Cristiano Alves Ferreira, setembro de 2024, CC BY 3.0 BR. Almeida de 1911 e King James de 1769, domínio público. Original e dicionário: <a href="https://www.stepbible.org" target="_blank" rel="noreferrer">STEP Bible</a>,
              CC BY 4.0. Passagens ligadas: <a href="https://www.openbible.info" target="_blank" rel="noreferrer">OpenBible.info</a>, CC BY.{" "}
              <a href="/estudo/LICENCA.txt" target="_blank" rel="noreferrer">Fontes e mudanças</a>
            </p>
            {!aoFechar && <BaixarEstudo />}
          </>
        )}
      </div>
    </>
  );
  const estudo = local && ativo && textoAtivo && (
    <Estudo
      key={`${local.livro} ${local.capitulo}:${ativo}`}
      livro={local.livro}
      capitulo={local.capitulo}
      versiculo={ativo}
      texto={textoAtivo}
      ir={seguir}
      aoCriarMensagem={aoFechar ? undefined : () => void criarMensagem(`${nomeDoLivro(local.livro)} ${local.capitulo}:${ativo}`)}
    />
  );
  const visaoGeral = panorama && local && (
    <PainelPanorama livro={local.livro} ir={seguir} aoFechar={() => setPanorama(false)} />
  );
  const janela = estudando && !larga && estudo && (
    <Dialogo rotulo="Estudo do versículo" classe="gaveta gaveta-estudo" aoFechar={() => setEstudando(false)}>
      <button type="button" className="botao-icone estudo-fechar" onClick={() => setEstudando(false)} aria-label="Fechar estudo">
        <Icone nome="fechar" />
      </button>
      {estudo}
    </Dialogo>
  );
  return aoFechar ? (
    <Dialogo rotulo="Bíblia" classe="gaveta" aoFechar={aoFechar}>{conteudo}{janela}{visaoGeral}</Dialogo>
  ) : (
    <>
      <main className={larga ? "biblia-tela com-estudo" : "biblia-tela"}>
        {conteudo}
        {larga && (
          <aside className="estudo-lado" aria-label="Estudo do versículo">
            {estudo || (
              <p className="discreto">
                Toque num versículo para ver a explicação, a King James, as palavras originais e as passagens ligadas a ele.
              </p>
            )}
          </aside>
        )}
      </main>
      {janela}
      {visaoGeral}
    </>
  );
}
