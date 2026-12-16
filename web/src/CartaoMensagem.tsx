import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, textoDoErro, type Fundo, type MensagemResumo } from "./api";
import { Dialogo } from "./componentes";

const data = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

const SEM_SLIDES: Fundo[] = ["mata", "noite", "alvorada", "mar", "vinho", "pedra"];
/** O fundo do primeiro slide. Sem slides, um cenário fixo para a mensagem ser reconhecida na lista. */
export function capaDe(m: { id: string; capa?: Fundo | null }): Fundo {
  return m.capa ?? SEM_SLIDES[parseInt(m.id.slice(0, 6), 16) % SEM_SLIDES.length]!;
}

export const resumoDe = (m: MensagemResumo) =>
  `${m.total_topicos} ${m.total_topicos === 1 ? "tópico" : "tópicos"}, ${m.duracao_minutos} min`;

export function CartaoMensagem({ mensagem: m }: { mensagem: MensagemResumo }) {
  return (
    <li>
      <Link className="cartao" to={`/mensagens/${m.id}`}>
        <span className={`cartao-capa fundo-${capaDe(m)}`} aria-hidden="true" />
        <span className="cartao-texto">
          <strong>{m.titulo}</strong>
          <span className="cartao-base">{m.texto_base || "Sem texto base"}</span>
          <span className="cartao-dados">
            {resumoDe(m)} <time dateTime={m.atualizado_em}>editada em {data.format(new Date(m.atualizado_em))}</time>
          </span>
        </span>
      </Link>
    </li>
  );
}

export function NovaMensagem({ aoFechar }: { aoFechar: () => void }) {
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
      const nova = await api.criar(titulo);
      await navegar(`/mensagens/${nova.id}`);
    } catch (e) {
      setErro(textoDoErro(e));
      setCriando(false);
    }
  }

  return (
    <Dialogo rotulo="Nova mensagem" aoFechar={aoFechar}>
      <h2>Nova mensagem</h2>
      <form className="formulario" onSubmit={criar}>
        <div>
          <label htmlFor="nova-titulo">Título</label>
          <input id="nova-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} autoComplete="off" autoFocus />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <Link className="botao afastado" to="/importar">Importar pronta</Link>
          <button className="botao principal" disabled={!titulo.trim() || criando}>Criar</button>
        </div>
      </form>
    </Dialogo>
  );
}
