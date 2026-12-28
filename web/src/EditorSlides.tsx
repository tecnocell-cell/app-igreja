import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { obterMensagem, renovarCopia } from "./acervo";
import { api, FUNDOS, textoDoErro, type CamposSlide, type Fundo, type MensagemCompleta, type ModoDaImagem, type SlideMensagem } from "./api";
import { AreaTexto, Confirmar, Dialogo, Icone } from "./componentes";
import { reduzirImagem } from "./reduzirImagem";
import { aguardarSalvamentos, textoDoEstado, useSalvamento } from "./salvamento";
import { nomeDoSlide, Previa } from "./SlideTela";

const MODOS: Record<ModoDaImagem, string> = {
  fundo: "Atrás do texto",
  lado: "Ao lado do texto",
  inteira: "Só a imagem, sem texto",
};

export function EditorSlides({ id }: { id: string }) {
  const { fila, estado } = useSalvamento(id);
  const [mensagem, setMensagem] = useState<MensagemCompleta>();
  const [erroCarga, setErroCarga] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [atualId, setAtualId] = useState<string>();
  const [temIa, setTemIa] = useState<boolean>();
  const [criando, setCriando] = useState<"ia" | "topicos">();
  const [ocupado, setOcupado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [janela, setJanela] = useState<"refazer" | "excluir">();
  const tira = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const controle = new AbortController();
    aguardarSalvamentos()
      .then(() => obterMensagem(id, controle.signal))
      .then(
        (r) => !controle.signal.aborted && setMensagem(r.dados),
        (e) => !controle.signal.aborted && setErroCarga(textoDoErro(e)),
      );
    api.recursos().then(
      (r) => setTemIa(r.ia),
      () => {
        // Sem servidor não dá para criar slides; os botões mostram o erro se forem usados.
      },
    );
    return () => controle.abort();
  }, [id, tentativa]);

  const slides = mensagem?.slides ?? [];
  const indice = Math.max(0, slides.findIndex((s) => s.id === atualId));
  const atual = slides[indice];

  useEffect(() => {
    tira.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [atual?.id, indice]);

  if (!mensagem) {
    return (
      <main className="pagina vazio">
        {erroCarga ? (
          <>
            <h1>{erroCarga}</h1>
            <button
              type="button"
              className="botao principal"
              onClick={() => {
                setErroCarga("");
                setTentativa((n) => n + 1);
              }}
            >
              Tentar de novo
            </button>
            <Link className="botao" to="/mensagens">Ver mensagens</Link>
          </>
        ) : (
          <p className="discreto">Carregando…</p>
        )}
      </main>
    );
  }

  const trocarSlides = (mudar: (slides: SlideMensagem[]) => SlideMensagem[]) =>
    setMensagem((m) => m && { ...m, slides: mudar(m.slides) });

  function editar(campos: Partial<CamposSlide>) {
    if (!atual) return;
    trocarSlides((lista) => lista.map((s) => (s.id === atual.id ? { ...s, ...campos } : s)));
    fila.slide(atual.id, campos);
  }

  async function executar(acao: () => Promise<void>, falha: string) {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      await acao();
      void renovarCopia(id);
    } catch (e) {
      setErro(`${falha} ${textoDoErro(e)}`);
    } finally {
      setOcupado(false);
    }
  }

  async function rascunhar(comIa: boolean) {
    setJanela(undefined);
    setCriando(comIa ? "ia" : "topicos");
    await executar(async () => {
      const antigos = slides;
      const novos = await api.rascunharSlides(id, comIa);
      antigos.forEach((s) => fila.descartar("s", s.id));
      trocarSlides(() => novos);
      setAtualId(novos[0]?.id);
    }, "Os slides não foram criados.");
    setCriando(undefined);
  }

  async function porImagem(arquivo: File) {
    // A pessoa pode abrir outro slide enquanto a foto sobe: ela entra no slide em que foi escolhida.
    const alvo = atual!;
    setEnviando(true);
    await executar(async () => {
      const { id: imagem } = await api.enviarImagemDoSlide(id, await reduzirImagem(arquivo, 1920, 880_000));
      const campos = { imagem, imagem_modo: alvo.imagem_modo ?? "fundo" };
      trocarSlides((lista) => lista.map((s) => (s.id === alvo.id ? { ...s, ...campos } : s)));
      fila.slide(alvo.id, campos);
    }, "A imagem não entrou no slide.");
    setEnviando(false);
  }

  const adicionar = () =>
    executar(async () => {
      const novo = await api.criarSlide(id, { fundo: atual?.fundo ?? "mata", topico_id: atual?.topico_id ?? null });
      // Entra logo depois do slide que está aberto.
      const ordem = slides.map((s) => s.id);
      ordem.splice(atual ? indice + 1 : 0, 0, novo.id);
      trocarSlides((lista) => ordenar([...lista, novo], ordem));
      setAtualId(novo.id);
      await api.reordenarSlides(id, ordem);
    }, "O slide não foi adicionado.");

  const mover = (passo: 1 | -1) =>
    executar(async () => {
      const ordem = slides.map((s) => s.id);
      ordem.splice(indice + passo, 0, ...ordem.splice(indice, 1));
      await api.reordenarSlides(id, ordem);
      setAtualId(atual!.id);
      trocarSlides((lista) => ordenar(lista, ordem));
    }, "A nova ordem não foi salva.");

  const excluir = () => {
    setJanela(undefined);
    return executar(async () => {
      await api.excluirSlide(atual!.id);
      fila.descartar("s", atual!.id);
      trocarSlides((lista) => lista.filter((s) => s.id !== atual!.id));
      setAtualId((slides[indice + 1] ?? slides[indice - 1])?.id);
    }, "O slide não foi excluído.");
  };

  const opcoes = (
    <OpcoesDeRascunho temIa={temIa} temTopicos={mensagem.topicos.length > 0} ocupado={ocupado} aoEscolher={rascunhar} />
  );

  return (
    <>
      <header className="barra">
        <Link className="voltar" to={`/mensagens/${id}`}>
          <Icone nome="voltar" /> Mensagem
        </Link>
        <span className={`estado estado-${estado.tipo}`} role="status">{textoDoEstado(estado)}</span>
      </header>

      <main className="pagina pagina-slides">
        <header className="lista-topo">
          <h1>Slides</h1>
          {atual && !criando && (
            <button type="button" className="botao" disabled={ocupado} onClick={() => setJanela("refazer")}>Refazer todos</button>
          )}
        </header>
        <p className="discreto">{mensagem.titulo}</p>
        {erro && <p className="aviso" role="alert">{erro}</p>}

        {criando ? (
          <p className="criando" role="status">
            {criando === "ia"
              ? "A IA está lendo os tópicos e preparando os slides. Costuma levar até um minuto."
              : "Criando os slides…"}
          </p>
        ) : !atual ? (
          <section className="sem-slides">
            <p>Os slides acompanham os tópicos no telão. Comece com um rascunho e ajuste o que quiser.</p>
            {opcoes}
            <button type="button" className="botao" disabled={ocupado} onClick={adicionar}>Começar com um slide vazio</button>
          </section>
        ) : (
          <div className="editor-slides">
            <ol className="tira" ref={tira}>
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-current={s.id === atual.id ? "true" : undefined}
                    aria-label={`Slide ${i + 1}: ${nomeDoSlide(s, i)}`}
                    onClick={() => setAtualId(s.id)}
                  >
                    <span aria-hidden="true">{i + 1}</span>
                    <Previa slide={s} />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className="tira-novo" disabled={ocupado} onClick={adicionar}>
                  <Icone nome="mais" /> Slide
                </button>
              </li>
            </ol>

            <section className="slide-aberto" aria-label={`Slide ${indice + 1} de ${slides.length}`}>
              <Previa slide={atual} />
              <div className="slide-acoes">
                <span className="discreto">{indice + 1} de {slides.length}</span>
                <button type="button" className="botao-icone" disabled={ocupado || indice === 0} onClick={() => mover(-1)} aria-label="Mover slide para antes">
                  <Icone nome="voltar" />
                </button>
                <button type="button" className="botao-icone" disabled={ocupado || indice === slides.length - 1} onClick={() => mover(1)} aria-label="Mover slide para depois">
                  <Icone nome="avancar" />
                </button>
                <button type="button" className="botao-icone" disabled={ocupado} onClick={() => setJanela("excluir")} aria-label="Excluir slide">
                  <Icone nome="lixeira" />
                </button>
              </div>

              <div>
                <label htmlFor="s-titulo">Título</label>
                <input id="s-titulo" value={atual.titulo} maxLength={200} autoComplete="off" onChange={(e) => editar({ titulo: e.target.value })} />
              </div>
              <div>
                <label htmlFor="s-texto">Texto</label>
                <AreaTexto id="s-texto" valor={atual.texto} maxLength={600} placeholder="Uma frase curta se lê melhor de longe" aoMudar={(texto) => editar({ texto })} />
              </div>
              <div>
                <label htmlFor="s-subtitulo">Subtítulo</label>
                <input id="s-subtitulo" value={atual.subtitulo} maxLength={200} autoComplete="off" placeholder="Ex.: João 3:16" onChange={(e) => editar({ subtitulo: e.target.value })} />
              </div>
              <fieldset className="imagem-do-slide">
                <legend>Imagem</legend>
                <div className="dialogo-acoes">
                  <label className="botao arquivo">
                    <Icone nome="imagem" /> {enviando ? "Enviando…" : atual.imagem ? "Trocar imagem" : "Pôr uma imagem"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={ocupado}
                      onChange={(e) => {
                        const arquivo = e.target.files?.[0];
                        e.target.value = "";
                        if (arquivo) void porImagem(arquivo);
                      }}
                    />
                  </label>
                  {atual.imagem && <button type="button" className="botao" disabled={ocupado} onClick={() => editar({ imagem: null })}>Tirar</button>}
                </div>
                {atual.imagem ? (
                  <div>
                    <label htmlFor="s-modo">Onde a imagem aparece</label>
                    <select id="s-modo" value={atual.imagem_modo ?? "fundo"} onChange={(e) => editar({ imagem_modo: e.target.value as ModoDaImagem })}>
                      {(Object.entries(MODOS) as [ModoDaImagem, string][]).map(([modo, nome]) => <option key={modo} value={modo}>{nome}</option>)}
                    </select>
                  </div>
                ) : (
                  <p className="discreto">Uma foto sua, em PNG, JPG ou WebP.</p>
                )}
              </fieldset>
              <fieldset className="fundos">
                <legend>Fundo</legend>
                {(Object.entries(FUNDOS) as [Fundo, string][]).map(([fundo, nome]) => (
                  <label key={fundo}>
                    <input type="radio" name="fundo" value={fundo} checked={atual.fundo === fundo} onChange={() => editar({ fundo })} />
                    <span className={`amostra fundo-${fundo}`} aria-hidden="true">Aa</span>
                    {nome}
                  </label>
                ))}
              </fieldset>
              <button
                type="button"
                className="botao-texto"
                disabled={slides.every((s) => s.fundo === atual.fundo)}
                onClick={() => {
                  const { fundo } = atual;
                  slides.forEach((s) => s.fundo !== fundo && fila.slide(s.id, { fundo }));
                  trocarSlides((lista) => lista.map((s) => ({ ...s, fundo })));
                }}
              >
                Usar este fundo em todos
              </button>
              <div>
                <label htmlFor="s-topico">Aparece no tópico</label>
                <select id="s-topico" value={atual.topico_id ?? ""} onChange={(e) => editar({ topico_id: e.target.value || null })}>
                  <option value="">Nenhum (mostrar pela janela do telão)</option>
                  {mensagem.topicos.map((t, i) => <option key={t.id} value={t.id}>{i + 1}. {t.titulo || "Sem título"}</option>)}
                </select>
              </div>
            </section>
          </div>
        )}
      </main>

      {janela === "refazer" && (
        <Dialogo rotulo="Refazer todos os slides" aoFechar={() => setJanela(undefined)}>
          <h2>Refazer todos os slides</h2>
          <p>Os {slides.length} slides atuais serão trocados por novos, e suas mudanças neles se perdem. Não dá para desfazer.</p>
          {opcoes}
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setJanela(undefined)}>Cancelar</button>
          </div>
        </Dialogo>
      )}
      {janela === "excluir" && atual && (
        <Confirmar titulo="Excluir este slide?" acao="Excluir slide" aoFechar={() => setJanela(undefined)} aoConfirmar={() => void excluir()}>
          “{nomeDoSlide(atual, indice)}” será apagado. O tópico continua na mensagem.
        </Confirmar>
      )}
    </>
  );
}

function ordenar(lista: SlideMensagem[], ids: string[]) {
  const posicao = new Map(ids.map((id, i) => [id, i]));
  const lugar = (s: SlideMensagem) => posicao.get(s.id) ?? ids.length;
  return [...lista].sort((a, b) => lugar(a) - lugar(b));
}

function OpcoesDeRascunho({ temIa, temTopicos, ocupado, aoEscolher }: {
  temIa: boolean | undefined;
  temTopicos: boolean;
  ocupado: boolean;
  aoEscolher: (comIa: boolean) => void;
}) {
  if (!temTopicos) return <p className="discreto">Para criar um rascunho, adicione tópicos à mensagem antes.</p>;
  return (
    <div className="opcoes-rascunho">
      {temIa && (
        <div>
          <button type="button" className="botao principal" disabled={ocupado} onClick={() => aoEscolher(true)}>Criar com IA</button>
          <p className="discreto">Resume cada tópico em poucas palavras e sugere o fundo. Os tópicos são enviados à IA; as suas notas, não.</p>
        </div>
      )}
      <div>
        <button type="button" className={temIa ? "botao" : "botao principal"} disabled={ocupado} onClick={() => aoEscolher(false)}>Criar pelos tópicos</button>
        <p className="discreto">Um slide por tópico, com o título, o versículo e a frase-chave.</p>
      </div>
      {temIa === false && <p className="discreto">Os rascunhos por IA não estão ligados neste servidor.</p>}
    </div>
  );
}
