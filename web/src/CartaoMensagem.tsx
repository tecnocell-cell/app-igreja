import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, textoDoErro, type Compromisso, type Fundo, type MensagemResumo } from "./api";
import { Dialogo } from "./componentes";
import { jaPassou, pregacoesDe } from "./historico";

const data = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

const dataComAno = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

const SEM_SLIDES: Fundo[] = ["mata", "noite", "alvorada", "mar", "vinho", "pedra"];
/** O fundo do primeiro slide. Sem slides, um cenário fixo para a mensagem ser reconhecida na lista. */
export function capaDe(m: { id: string; capa?: Fundo | null }): Fundo {
  return m.capa ?? SEM_SLIDES[parseInt(m.id.slice(0, 6), 16) % SEM_SLIDES.length]!;
}

export const resumoDe = (m: MensagemResumo) =>
  `${m.total_topicos} ${m.total_topicos === 1 ? "tópico" : "tópicos"}, ${m.duracao_minutos} min`;

/** "Pregada 2 vezes, a última em 3 de mai. de 2026, Igreja Central", ou a próxima data, se ainda não foi. */
function situacaoNaAgenda(agenda: Compromisso[], id: string) {
  const feitas = pregacoesDe(agenda, id);
  const ultima = feitas.at(-1);
  const lugar = (c: Compromisso) => `${dataComAno.format(new Date(c.inicio))}${c.local && `, ${c.local}`}`;
  if (ultima) return feitas.length === 1 ? `Pregada em ${lugar(ultima)}` : `Pregada ${feitas.length} vezes, a última em ${lugar(ultima)}`;
  const proxima = agenda.find((c) => c.mensagem_id === id && !jaPassou(c));
  return proxima && `Marcada para ${lugar(proxima)}`;
}

export function CartaoMensagem({ mensagem: m, agenda }: { mensagem: MensagemResumo; agenda?: Compromisso[] }) {
  const situacao = agenda && situacaoNaAgenda(agenda, m.id);
  return (
    <li>
      <Link className="cartao" to={`/mensagens/${m.id}`}>
        <span className={`cartao-capa fundo-${capaDe(m)}`} aria-hidden="true" />
        <span className="cartao-texto">
          <strong>{m.titulo}</strong>
          <span className="cartao-base">{m.texto_base || "Sem texto base"}</span>
          {m.serie && <span className="cartao-serie">Série: {m.serie}</span>}
          {situacao && <span className="cartao-dados">{situacao}</span>}
          <span className="cartao-dados">
            {resumoDe(m)} <time dateTime={m.atualizado_em}>editada em {data.format(new Date(m.atualizado_em))}</time>
          </span>
        </span>
      </Link>
    </li>
  );
}

export function NovaMensagem({ serie = "", aoFechar }: { serie?: string; aoFechar: () => void }) {
  const navegar = useNavigate();
  const [titulo, setTitulo] = useState("");
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState("");

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    if (!titulo.trim() || criando) return;
    setCriando(true);
    setErro("");
    try {
      const nova = await api.criar(titulo, "", serie);
      await navegar(`/mensagens/${nova.id}`);
    } catch (e) {
      setErro(textoDoErro(e));
      setCriando(false);
    }
  }

  return (
    <Dialogo rotulo="Nova mensagem" aoFechar={aoFechar}>
      <h2>Nova mensagem</h2>
      {serie && <p className="discreto">Ela entra na série “{serie}”.</p>}
      <form className="formulario" onSubmit={criar}>
        <div>
          <label htmlFor="nova-titulo">Título</label>
          <input id="nova-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} autoComplete="off" autoFocus />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button className="botao principal" disabled={!titulo.trim() || criando}>Criar</button>
        </div>
        <div className="outros-jeitos">
          <p className="discreto">Ou comece de outro jeito:</p>
          <Link className="botao" to="/criar">Pelo tema</Link>
          <Link className="botao" to="/importar">Importar pronta</Link>
        </div>
      </form>
    </Dialogo>
  );
}
