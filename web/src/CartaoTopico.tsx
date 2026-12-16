import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { CamposTopico, Topico } from "./api";
import { AreaTexto, Icone } from "./componentes";

const longos: { campo: keyof CamposTopico; rotulo: string; dica: string; max: number }[] = [
  { campo: "frase_chave", rotulo: "Frase-chave", dica: "A frase que a igreja deve levar para casa", max: 500 },
  { campo: "observacao", rotulo: "Observação", dica: "O que o texto diz", max: 20_000 },
  { campo: "aplicacao", rotulo: "Aplicação", dica: "O que fazer com isso", max: 20_000 },
  { campo: "ilustracao", rotulo: "Ilustração", dica: "História ou exemplo", max: 20_000 },
  { campo: "notas", rotulo: "Notas", dica: "Só para você", max: 20_000 },
];

export function CartaoTopico({ topico, posicao, total, aberto, aoAlternar, aoMudar, aoMover, aoExcluir }: {
  topico: Topico;
  posicao: number;
  total: number;
  aberto: boolean;
  aoAlternar: () => void;
  aoMudar: (campos: Partial<CamposTopico>) => void;
  aoMover: (para: number) => void;
  aoExcluir: () => void;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: topico.id,
  });
  const nome = topico.titulo || `Tópico ${posicao + 1}`;
  const campoId = (campo: string) => `${campo}-${topico.id}`;

  return (
    <li
      ref={setNodeRef}
      className={`topico${isDragging ? " arrastando" : ""}`}
      // Translate (e não Transform) para o cartão não esticar ao passar por outro de altura diferente.
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <div className="topico-topo">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="botao-icone alca"
          {...attributes}
          {...listeners}
          aria-label={`Arrastar ${nome}`}
        >
          <Icone nome="arrastar" />
        </button>
        <button type="button" className="topico-resumo" onClick={aoAlternar} aria-expanded={aberto}>
          <span className="topico-numero">{posicao + 1}</span>
          <span className="topico-textos">
            <span className={topico.titulo ? "topico-titulo" : "topico-titulo sem-titulo"}>
              {topico.titulo || "Sem título"}
            </span>
            {topico.versiculo_base && <span className="topico-versiculo"><Icone nome="biblia" /> {topico.versiculo_base}</span>}
            {!aberto && topico.frase_chave && (
              <span className="topico-frase">
                <mark>{topico.frase_chave}</mark>
              </span>
            )}
          </span>
        </button>
        <div className="topico-setas">
          <button
            type="button"
            className="botao-icone"
            disabled={posicao === 0}
            onClick={() => aoMover(posicao - 1)}
            aria-label={`Subir ${nome}`}
          >
            <Icone nome="subir" />
          </button>
          <button
            type="button"
            className="botao-icone"
            disabled={posicao === total - 1}
            onClick={() => aoMover(posicao + 1)}
            aria-label={`Descer ${nome}`}
          >
            <Icone nome="descer" />
          </button>
        </div>
      </div>

      {aberto && (
        <div className="topico-campos">
          <div className="dupla">
            <div className="campo">
              <label htmlFor={campoId("titulo")}>Título</label>
              <input
                id={campoId("titulo")}
                value={topico.titulo}
                maxLength={200}
                autoComplete="off"
                onChange={(e) => aoMudar({ titulo: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor={campoId("versiculo_base")}>Versículo base</label>
              <input
                id={campoId("versiculo_base")}
                value={topico.versiculo_base}
                maxLength={200}
                autoComplete="off"
                placeholder="Ex.: João 10:11"
                onChange={(e) => aoMudar({ versiculo_base: e.target.value })}
              />
            </div>
          </div>
          {longos.map(({ campo, rotulo, dica, max }) => (
            <div className={`campo campo-${campo}`} key={campo}>
              <label htmlFor={campoId(campo)}>{rotulo}</label>
              <AreaTexto
                id={campoId(campo)}
                valor={topico[campo]}
                maxLength={max}
                placeholder={dica}
                aoMudar={(valor) => aoMudar({ [campo]: valor })}
              />
            </div>
          ))}
          <button type="button" className="botao perigo-leve" onClick={aoExcluir}>
            <Icone nome="lixeira" /> Excluir tópico
          </button>
        </div>
      )}
    </li>
  );
}
