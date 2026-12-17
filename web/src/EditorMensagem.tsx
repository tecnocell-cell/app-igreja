import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { listarMensagens, obterMensagem, renovarCopia } from "./acervo";
import { DatasDaMensagem } from "./Agenda";
import {
  api,
  ErroApi,
  textoDoErro,
  type CamposMensagem,
  type CamposTopico,
  type MensagemCompleta,
  type Topico,
} from "./api";
import { capaDe } from "./CartaoMensagem";
import { CartaoTopico } from "./CartaoTopico";
import { AreaTexto, Confirmar, Icone } from "./componentes";
import { semRepetir } from "./historico";
import { ResumoDaImportacao } from "./ImportarPregacao";
import { local } from "./local";
import { aguardarSalvamentos, textoDoEstado, useSalvamento } from "./salvamento";
import { hifenizar } from "./silabas";

type Exclusao = { tipo: "mensagem" } | { tipo: "topico"; topico: Topico };

const temConteudo = (t: Topico) =>
  [t.titulo, t.versiculo_base, t.observacao, t.aplicacao, t.ilustracao, t.frase_chave, t.notas].some((v) => v.trim());

export function EditorMensagem({ id }: { id: string }) {
  const navegar = useNavigate();
  const importada = (useLocation().state as { importada?: "ia" | "texto" | "tema" } | null)?.importada;
  const { fila, estado } = useSalvamento(id);
  const [mensagem, setMensagem] = useState<MensagemCompleta>();
  const [erroCarga, setErroCarga] = useState<{ texto: string; sumiu: boolean }>();
  const [erroAcao, setErroAcao] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [abertoId, setAbertoId] = useState<string>();
  const [minutos, setMinutos] = useState("");
  const [series, setSeries] = useState<string[]>([]);
  const [exclusao, setExclusao] = useState<Exclusao>();
  const [adicionando, setAdicionando] = useState(false);
  const focarTopico = useRef<string>(undefined);
  // Reordenações em sequência rápida vão uma por vez, para a última ser a que vale.
  const filaOrdem = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const controle = new AbortController();
    aguardarSalvamentos()
      .then(() => obterMensagem(id, controle.signal))
      .then(
        ({ dados: m }) => {
          if (controle.signal.aborted) return;
          setMensagem(m);
          setMinutos(String(m.duracao_minutos));
          setErroCarga(undefined);
        },
        (e) => {
          if (controle.signal.aborted) return;
          const sumiu = e instanceof ErroApi && (e.status === 404 || e.status === 400);
          setErroCarga({ texto: sumiu ? "Esta mensagem não existe mais." : textoDoErro(e), sumiu });
        },
      );
    return () => controle.abort();
  }, [id, tentativa]);

  useEffect(() => {
    listarMensagens("").then(
      (r) => setSeries(semRepetir(r.dados.filter((m) => m.id !== id).map((m) => m.serie ?? ""))),
      () => {
        // As sugestões são um complemento: dá para digitar o nome da série.
      },
    );
  }, [id]);

  useEffect(() => {
    if (!focarTopico.current) return;
    document.getElementById(`titulo-${focarTopico.current}`)?.focus();
    focarTopico.current = undefined;
  }, [mensagem?.topicos.length]);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!mensagem) {
    return (
      <main className="pagina vazio">
        {erroCarga ? (
          <>
            <h1>{erroCarga.texto}</h1>
            {!erroCarga.sumiu && (
              <button type="button" className="botao principal" onClick={() => setTentativa((n) => n + 1)}>
                Tentar de novo
              </button>
            )}
            <Link className="botao" to="/mensagens">Ver mensagens</Link>
          </>
        ) : (
          <p className="discreto">Carregando…</p>
        )}
      </main>
    );
  }

  const { topicos } = mensagem;

  function mudarMensagem(campos: Partial<CamposMensagem>) {
    setMensagem((m) => m && { ...m, ...campos });
    fila.mensagem(campos);
  }

  function mudarTopico(topicoId: string, campos: Partial<CamposTopico>) {
    setMensagem((m) => m && { ...m, topicos: m.topicos.map((t) => (t.id === topicoId ? { ...t, ...campos } : t)) });
    fila.topico(topicoId, campos);
  }

  function mudarMinutos(valor: string) {
    setMinutos(valor);
    const n = Number(valor);
    if (Number.isInteger(n) && n >= 1 && n <= 300) mudarMensagem({ duracao_minutos: n });
  }

  function mover(de: number, para: number) {
    const nova = arrayMove(topicos, de, para);
    setMensagem((m) => m && { ...m, topicos: arrayMove(m.topicos, de, para) });
    setErroAcao("");
    filaOrdem.current = filaOrdem.current.then(async () => {
      try {
        await api.reordenar(id, nova.map((t) => t.id));
        void renovarCopia(id);
      } catch (e) {
        setErroAcao(`A nova ordem não foi salva. ${textoDoErro(e)}`);
        // Volta à ordem que o servidor tem, sem mexer no texto que está sendo digitado.
        const real = await api.obter(id).catch(() => undefined);
        if (!real) return;
        const posicao = new Map(real.topicos.map((t, i) => [t.id, i]));
        const lugar = (t: Topico) => posicao.get(t.id) ?? real.topicos.length;
        setMensagem((m) => m && { ...m, topicos: [...m.topicos].sort((a, b) => lugar(a) - lugar(b)) });
      }
    });
  }

  function aoSoltar({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    mover(
      topicos.findIndex((t) => t.id === active.id),
      topicos.findIndex((t) => t.id === over.id),
    );
  }

  async function adicionar() {
    setAdicionando(true);
    setErroAcao("");
    try {
      await filaOrdem.current;
      const novo = await api.criarTopico(id);
      focarTopico.current = novo.id;
      setAbertoId(novo.id);
      setMensagem((m) => m && { ...m, topicos: [...m.topicos, novo] });
      void renovarCopia(id);
    } catch (e) {
      setErroAcao(`O tópico não foi criado. ${textoDoErro(e)}`);
    } finally {
      setAdicionando(false);
    }
  }

  async function excluirTopico(topico: Topico) {
    setExclusao(undefined);
    setErroAcao("");
    try {
      await filaOrdem.current;
      await api.excluirTopico(topico.id);
      fila.descartar("t", topico.id);
      setMensagem((m) => m && { ...m, topicos: m.topicos.filter((t) => t.id !== topico.id) });
      void renovarCopia(id);
    } catch (e) {
      setErroAcao(`O tópico não foi excluído. ${textoDoErro(e)}`);
    }
  }

  async function excluirMensagem() {
    setExclusao(undefined);
    setErroAcao("");
    try {
      await api.excluir(id);
      fila.descartar("m", id);
      topicos.forEach((t) => fila.descartar("t", t.id));
      await local.apagarMensagem(id);
      await navegar("/mensagens", { replace: true });
    } catch (e) {
      setErroAcao(`A mensagem não foi excluída. ${textoDoErro(e)}`);
    }
  }

  const nomeDe = (alvo: string | number) => {
    const i = topicos.findIndex((t) => t.id === alvo);
    return { nome: topicos[i]?.titulo || `Tópico ${i + 1}`, lugar: i + 1 };
  };
  const anuncios: Announcements = {
    onDragStart: ({ active }) => `${nomeDe(active.id).nome} selecionado.`,
    onDragOver: ({ active, over }) =>
      over ? `${nomeDe(active.id).nome} sobre a posição ${nomeDe(over.id).lugar} de ${topicos.length}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${nomeDe(active.id).nome} solto na posição ${nomeDe(over.id).lugar}.` : "Movimento cancelado.",
    onDragCancel: () => "Movimento cancelado.",
  };

  return (
    <>
      <header className="barra">
        <Link className="voltar" to="/mensagens">
          <Icone nome="voltar" /> Mensagens
        </Link>
        <span className={`estado estado-${estado.tipo}`} role="status">
          {textoDoEstado(estado)}
        </span>
        {topicos.length > 0 && (
          <Link className="botao principal" to={`/mensagens/${id}/pregar`}>Pregar</Link>
        )}
      </header>

      <main className="pagina">
        {importada && (
          <ResumoDaImportacao
            origem={importada}
            topicos={topicos}
            aoFechar={() => void navegar(".", { replace: true, state: null })}
          />
        )}
        <div className="cabecalho">
          <div className={`capa fundo-${capaDe({ id, capa: mensagem.slides[0]?.fundo })}`}>
            {/* Cresce com o título, que numa linha só apareceria cortado. */}
            <AreaTexto
              id="titulo-mensagem"
              className="titulo-mensagem"
              aria-label="Título da mensagem"
              aria-invalid={!mensagem.titulo.trim()}
              rows={1}
              valor={mensagem.titulo}
              maxLength={200}
              placeholder="Título da mensagem"
              aoMudar={(titulo) => mudarMensagem({ titulo: titulo.replace(/\s*\n\s*/g, " ") })}
            />
            <input
              className="capa-base"
              aria-label="Texto base"
              value={mensagem.texto_base}
              maxLength={200}
              autoComplete="off"
              placeholder="Texto base, como 2 Coríntios 12:1-10"
              onChange={(e) => mudarMensagem({ texto_base: e.target.value })}
            />
          </div>
          {!mensagem.titulo.trim() && (
            <p className="aviso">O título não pode ficar vazio. Enquanto isso, vale o último salvo.</p>
          )}
          <div className="cabecalho-dupla">
            <div className="campo">
              <label htmlFor="duracao">Duração (min)</label>
              <input
                id="duracao"
                type="number"
                inputMode="numeric"
                min={1}
                max={300}
                value={minutos}
                onChange={(e) => mudarMinutos(e.target.value)}
                onBlur={() => setMinutos(String(mensagem.duracao_minutos))}
              />
            </div>
            <div className="campo campo-serie">
              <label htmlFor="serie">Série</label>
              <input
                id="serie"
                list="series"
                value={mensagem.serie ?? ""}
                maxLength={100}
                autoComplete="off"
                placeholder="Nenhuma"
                onChange={(e) => mudarMensagem({ serie: e.target.value })}
              />
              <datalist id="series">{series.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
            {mensagem.serie?.trim() && (
              <Link className="botao" to={`/mensagens?serie=${encodeURIComponent(mensagem.serie.trim())}`}>Ver a série</Link>
            )}
          </div>
          <DatasDaMensagem id={id} />
        </div>

        <h2>Tópicos</h2>
        {erroAcao && <p className="aviso" role="alert">{erroAcao}</p>}
        {topicos.length === 0 && (
          <p className="discreto">Divida a mensagem em tópicos. No púlpito, cada um vira uma tela.</p>
        )}

        <DndContext
          sensors={sensores}
          collisionDetection={closestCenter}
          onDragEnd={aoSoltar}
          accessibility={{
            announcements: anuncios,
            screenReaderInstructions: {
              draggable:
                "Pressione espaço para pegar o tópico, setas para mover, espaço para soltar e Esc para cancelar.",
            },
          }}
        >
          <SortableContext items={topicos.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            <ol className="topicos">
              {topicos.map((t, i) => (
                <CartaoTopico
                  key={t.id}
                  topico={t}
                  posicao={i}
                  total={topicos.length}
                  aberto={t.id === abertoId}
                  aoAlternar={() => setAbertoId(t.id === abertoId ? undefined : t.id)}
                  aoMudar={(campos) => mudarTopico(t.id, campos)}
                  aoMover={(para) => mover(i, para)}
                  aoExcluir={() =>
                    temConteudo(t) ? setExclusao({ tipo: "topico", topico: t }) : void excluirTopico(t)
                  }
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>

        <button type="button" className="botao principal adicionar" onClick={adicionar} disabled={adicionando}>
          <Icone nome="mais" /> Adicionar tópico
        </button>

        <section className="atalho-slides">
          <h2>Slides</h2>
          <p className="discreto">
            {mensagem.slides.length
              ? `${mensagem.slides.length === 1 ? "1 slide pronto" : `${mensagem.slides.length} slides prontos`} para o telão.`
              : "Sem slides, o telão mostra o título, o versículo e a frase-chave de cada tópico."}
          </p>
          <Link className="botao" to={`/mensagens/${id}/slides`}>
            <Icone nome="telao" /> {mensagem.slides.length ? "Editar slides" : "Criar slides"}
          </Link>
        </section>

        <section className="atalho-slides">
          <h2>Levar para fora</h2>
          <p className="discreto">Imprima, salve em PDF ou abra no Word e no PowerPoint.</p>
          <Link className="botao" to={`/mensagens/${id}/exportar`}>
            <Icone nome="exportar" /> Exportar
          </Link>
        </section>

        {mensagem.texto_original && (
          <details className="original">
            <summary>Texto original da importação</summary>
            <p>{hifenizar(mensagem.texto_original)}</p>
            <Link className="botao" to="/importar" state={{ texto: mensagem.texto_original }}>Importar de novo</Link>
          </details>
        )}

        <footer className="rodape">
          <button type="button" className="botao perigo-leve" onClick={() => setExclusao({ tipo: "mensagem" })}>
            <Icone nome="lixeira" /> Excluir mensagem
          </button>
        </footer>
      </main>

      {exclusao?.tipo === "mensagem" && (
        <Confirmar
          titulo="Excluir esta mensagem?"
          acao="Excluir mensagem"
          aoFechar={() => setExclusao(undefined)}
          aoConfirmar={() => void excluirMensagem()}
        >
          “{mensagem.titulo}” e todos os seus tópicos serão apagados. Não dá para desfazer.
        </Confirmar>
      )}
      {exclusao?.tipo === "topico" && (
        <Confirmar
          titulo="Excluir este tópico?"
          acao="Excluir tópico"
          aoFechar={() => setExclusao(undefined)}
          aoConfirmar={() => void excluirTopico(exclusao.topico)}
        >
          “{exclusao.topico.titulo || "Sem título"}” será apagado com todas as anotações. Não dá para desfazer.
        </Confirmar>
      )}
    </>
  );
}
