import { useCallback, useEffect, useState } from "react";
import { api, textoDoErro, type Explicacao } from "./api";
import { nomeDoLivro, type Local } from "./biblia";
import { Icone } from "./componentes";
import {
  carregarLexico, emHebraico, escreverReferencia, kingJames, MAXIMO_DE_OCORRENCIAS, ondeAparece, originalDoCapitulo, referenciasDe,
  type Lexico, type PalavraOriginal,
} from "./estudo";
import { TextoFormatado } from "./TextoFormatado";

type Situacao<T> = { dados?: T; falhou?: boolean };

/** `carregar` precisa ser estável (useCallback): é ele que diz quando recomeçar. */
function useCarga<T>(carregar: () => Promise<T>): [Situacao<T>, () => void] {
  const [situacao, setSituacao] = useState<Situacao<T>>({});
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let atual = true;
    setSituacao({});
    carregar().then(
      (dados) => atual && setSituacao({ dados }),
      () => atual && setSituacao({ falhou: true }),
    );
    return () => void (atual = false);
  }, [carregar, vez]);
  return [situacao, () => setVez((v) => v + 1)];
}

function Falhou({ tentar }: { tentar: () => void }) {
  return (
    <div className="aviso" role="alert">
      <span>Não carregou. Sem internet, só aparece o que já foi aberto ou baixado.</span>
      <button type="button" className="botao" onClick={tentar}>Tentar de novo</button>
    </div>
  );
}

/** Os colchetes da edição marcam o que os tradutores acrescentaram; impressa, ela usa itálico. */
export function TextoKingJames({ texto }: { texto: string }) {
  return <span lang="en">{texto.split(/\[([^\]]*)\]/).map((p, i) => (i % 2 ? <i key={i}>{p}</i> : p))}</span>;
}

/** Palavra a palavra, com a pronúncia e o sentido embaixo. */
export function Interlinear({ livro, palavras, aberta, aoTocar }: {
  livro: string;
  palavras: PalavraOriginal[];
  aberta?: number;
  aoTocar?: (indice: number) => void;
}) {
  const hebraico = emHebraico(livro);
  return (
    <span className="interlinear" dir={hebraico ? "rtl" : "ltr"}>
      {palavras.map(({ forma, som, sentido, emIngles }, i) => {
        const conteudo = (
          <>
            <span className="original-forma" lang={hebraico ? "he" : "grc"}>{forma}</span>
            <span className="original-som" dir="ltr">{som}</span>
            <span className="original-sentido" dir="ltr" lang={emIngles ? "en" : undefined}>
              {emIngles ? <i>{sentido}</i> : sentido}
            </span>
          </>
        );
        return aoTocar ? (
          <button key={i} type="button" aria-expanded={aberta === i} onClick={() => aoTocar(i)}>{conteudo}</button>
        ) : (
          <span key={i}>{conteudo}</span>
        );
      })}
    </span>
  );
}

function Palavra({ palavra, lexico, ir }: { palavra: PalavraOriginal; lexico: Lexico; ir: (local: Local) => void }) {
  const { forma, som, numero } = palavra;
  const verbete = lexico[numero];
  const comum = !verbete || verbete[4] > MAXIMO_DE_OCORRENCIAS;
  const [onde, tentar] = useCarga(useCallback(async () => (comum ? [] : ondeAparece(numero)), [comum, numero]));
  if (!verbete) return <p className="palavra discreto">{forma} ({som}) não está no dicionário.</p>;
  const [base, pronuncia, portugues, ingles, vezes] = verbete;
  return (
    <div className="palavra">
      <p><strong className="original-forma" lang={numero.startsWith("H") ? "he" : "grc"}>{base}</strong> <i>{pronuncia}</i></p>
      <dl>
        {portugues.length > 0 && <div><dt>Costuma aparecer como</dt><dd>{portugues.join(", ")}</dd></div>}
        <div><dt>Sentido básico, em inglês</dt><dd lang="en">{ingles}</dd></div>
        <div><dt>Número de Strong</dt><dd>{numero.slice(0, 5)}</dd></div>
        <div><dt>Na Bíblia</dt><dd>{vezes === 1 ? "em 1 versículo" : `em ${vezes.toLocaleString("pt-BR")} versículos`}{comum && ", comum demais para listar"}</dd></div>
      </dl>
      {onde.falhou && <Falhou tentar={tentar} />}
      {vezes > 1 && onde.dados && onde.dados.length > 0 && (
        <details>
          <summary>Ver onde aparece</summary>
          {onde.dados.map(({ livro, locais }) => (
            <div key={livro} className="ocorrencias">
              <h4>{nomeDoLivro(livro)}</h4>
              {locais.map((l) => (
                <button key={`${l.capitulo}:${l.de}`} type="button" onClick={() => ir(l)}>{l.capitulo}:{l.de}</button>
              ))}
            </div>
          ))}
        </details>
      )}
    </div>
  );
}

function ExplicacaoDoVersiculo({ livro, capitulo, versiculo }: { livro: string; capitulo: number; versiculo: number }) {
  const [guardada, tentar] = useCarga(
    useCallback(() => api.explicacao(livro, capitulo, versiculo), [livro, capitulo, versiculo]),
  );
  const [nova, setNova] = useState<Explicacao>();
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");

  async function explicar() {
    setGerando(true);
    setErro("");
    try {
      setNova(await api.explicar(livro, capitulo, versiculo));
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setGerando(false);
    }
  }

  const explicacao = nova ?? guardada.dados?.explicacao;
  if (explicacao) {
    return (
      <>
        <TextoFormatado texto={explicacao.simples} />
        <details><summary>Ver detalhes</summary><TextoFormatado texto={explicacao.detalhes} /></details>
        <details><summary>Contexto histórico</summary><TextoFormatado texto={explicacao.contexto} /></details>
        <p className="discreto miudo">Escrito por inteligência artificial. Confira antes de pregar.</p>
      </>
    );
  }
  if (guardada.falhou) {
    return (
      <div className="aviso" role="alert">
        <span>A explicação precisa de conexão.</span>
        <button type="button" className="botao" onClick={tentar}>Tentar de novo</button>
      </div>
    );
  }
  if (!guardada.dados) return <p className="discreto">Carregando…</p>;
  if (!guardada.dados.pode_gerar) {
    return <p className="discreto">A explicação usa inteligência artificial, que ainda não está ligada neste servidor. O restante do estudo funciona sem ela.</p>;
  }
  return (
    <>
      <p className="discreto">Uma explicação simples, com detalhes e contexto histórico, escrita por inteligência artificial.</p>
      <button type="button" className="botao principal" disabled={gerando} onClick={() => void explicar()}>
        {gerando ? "Escrevendo…" : "Explicar este versículo"}
      </button>
      {gerando && <p className="discreto" role="status">Pode levar cerca de um minuto.</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  );
}

/** Tudo sobre um versículo. Use uma `key` por versículo para recomeçar ao trocar. */
export function Estudo({ livro, capitulo, versiculo, texto, ir, aoCriarMensagem }: {
  livro: string;
  capitulo: number;
  versiculo: number;
  texto: string;
  ir: (local: Local) => void;
  /** Fora do púlpito, o versículo pode virar uma mensagem nova. */
  aoCriarMensagem?: () => void;
}) {
  const [aberta, setAberta] = useState<number>();
  const [textos, tentarTextos] = useCarga(
    useCallback(async () => {
      const [ingles, palavras, lexico] = await Promise.all([kingJames(livro), originalDoCapitulo(livro, capitulo), carregarLexico()]);
      return { ingles: ingles[capitulo - 1]?.[versiculo - 1] ?? "", palavras: palavras[versiculo - 1] ?? [], lexico };
    }, [livro, capitulo, versiculo]),
  );
  const [ligadas, tentarLigadas] = useCarga(
    useCallback(() => referenciasDe(livro, capitulo, versiculo), [livro, capitulo, versiculo]),
  );
  const palavraAberta = aberta === undefined ? undefined : textos.dados?.palavras[aberta];

  return (
    <div className="estudo">
      <h2>{nomeDoLivro(livro)} {capitulo}:{versiculo}</h2>
      <p className="estudo-texto">{texto}</p>
      {aoCriarMensagem && (
        <button type="button" className="botao" onClick={aoCriarMensagem}><Icone nome="mais" /> Criar mensagem com este texto</button>
      )}

      <section>
        <h3>Explicação</h3>
        <ExplicacaoDoVersiculo livro={livro} capitulo={capitulo} versiculo={versiculo} />
      </section>

      {textos.falhou && <Falhou tentar={tentarTextos} />}
      {textos.dados && (
        <>
          <section>
            <h3>King James, 1769</h3>
            <p><TextoKingJames texto={textos.dados.ingles} /></p>
          </section>
          <section>
            <h3>{emHebraico(livro) ? "Original hebraico" : "Original grego"}</h3>
            <p className="discreto miudo">
              Toque numa palavra para saber mais. Em itálico, o sentido em inglês, quando não há uma palavra certa no versículo em português.
              {emHebraico(livro) && " O hebraico se lê da direita para a esquerda."}
            </p>
            <Interlinear
              livro={livro}
              palavras={textos.dados.palavras}
              aberta={aberta}
              aoTocar={(i) => setAberta(aberta === i ? undefined : i)}
            />
            {palavraAberta && <Palavra key={palavraAberta.numero} palavra={palavraAberta} lexico={textos.dados.lexico} ir={ir} />}
          </section>
        </>
      )}

      <section>
        <h3>Passagens ligadas</h3>
        {ligadas.falhou && <Falhou tentar={tentarLigadas} />}
        {ligadas.dados?.length === 0 && <p className="discreto">Nenhuma passagem ligada a este versículo.</p>}
        <ul className="ligadas">
          {ligadas.dados?.map((p) => (
            <li key={escreverReferencia(p)}>
              <button type="button" onClick={() => ir(p)}><strong>{escreverReferencia(p)}</strong> <span>{p.texto}</span></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
