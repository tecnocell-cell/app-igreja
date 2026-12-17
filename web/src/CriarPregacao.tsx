import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, ErroApi, textoDoErro, type PedidoDeCriacao } from "./api";
import { AreaTexto, Icone } from "./componentes";

const TEMPOS = [10, 15, 20, 30, 40, 50, 60];
const VAZIO: PedidoDeCriacao = { tema: "", texto: "", publico: "", objetivo: "", minutos: 30 };

/** Pede à IA um rascunho de pregação a partir do tema ou do texto bíblico. */
export function CriarPregacao() {
  const navegar = useNavigate();
  const [pedido, setPedido] = useState(VAZIO);
  const [temIa, setTemIa] = useState<boolean>();
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState("");
  const naTela = useRef(true);

  useEffect(() => {
    naTela.current = true;
    api.recursos().then(
      (r) => setTemIa(r.ia),
      (e) => setErro(textoDoErro(e)),
    );
    return () => void (naTela.current = false);
  }, []);

  const mudar = (campos: Partial<PedidoDeCriacao>) => setPedido((p) => ({ ...p, ...campos }));

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    setErro("");
    setCriando(true);
    try {
      const nova = await api.criarPeloTema(pedido);
      if (naTela.current) await navegar(`/mensagens/${nova.id}`, { replace: true, state: { importada: "tema" } });
    } catch (e) {
      const semResposta = e instanceof ErroApi && e.status === 0;
      setErro(
        `O rascunho não foi criado. ${textoDoErro(e)}` +
          (semResposta ? " Antes de tentar de novo, veja se ele já aparece na lista de mensagens." : ""),
      );
      setCriando(false);
    }
  }

  const pronto = /\p{L}/u.test(pedido.tema + pedido.texto) && temIa;

  return (
    <>
      <header className="barra">
        <Link className="voltar" to="/mensagens">
          <Icone nome="voltar" /> Mensagens
        </Link>
      </header>
      <main className="pagina">
        <h1>Criar pelo tema</h1>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {criando ? (
          <p className="criando" role="status">
            A IA está preparando o rascunho. Pode levar alguns minutos. Deixe esta tela aberta.
          </p>
        ) : (
          <form className="formulario" onSubmit={(e) => void criar(e)}>
            <p>Diga o tema ou o texto bíblico. O app prepara um rascunho em tópicos, com slides, para você revisar e deixar do seu jeito.</p>
            {temIa === false && (
              <p className="nota" role="status">
                A IA não está ligada neste servidor, e sem ela não dá para criar o rascunho. Quem cuida do servidor precisa colocar a chave.
              </p>
            )}
            <div>
              <label htmlFor="criar-tema">Tema</label>
              <input id="criar-tema" value={pedido.tema} maxLength={300} autoComplete="off" placeholder="Daniel na cova dos leões" onChange={(e) => mudar({ tema: e.target.value })} />
            </div>
            <div>
              <label htmlFor="criar-texto">Texto bíblico</label>
              <input id="criar-texto" value={pedido.texto} maxLength={200} autoComplete="off" placeholder="Daniel 6:10-23" onChange={(e) => mudar({ texto: e.target.value })} />
              <p className="dica discreto">Se deixar em branco, a IA escolhe um que combine com o tema.</p>
            </div>
            <div className="formulario-dupla">
              <div>
                <label htmlFor="criar-publico">Público</label>
                <input id="criar-publico" value={pedido.publico} maxLength={200} autoComplete="off" placeholder="Jovens" onChange={(e) => mudar({ publico: e.target.value })} />
              </div>
              <div>
                <label htmlFor="criar-tempo">Tempo</label>
                <select id="criar-tempo" value={pedido.minutos} onChange={(e) => mudar({ minutos: Number(e.target.value) })}>
                  {TEMPOS.map((t) => <option key={t} value={t}>{t} min</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="criar-objetivo">Objetivo</label>
              <AreaTexto id="criar-objetivo" valor={pedido.objetivo} maxLength={500} placeholder="Mostrar que Deus cuida de quem é fiel" aoMudar={(objetivo) => mudar({ objetivo })} />
            </div>
            <div>
              <button className="botao principal" disabled={!pronto}>Criar rascunho</button>
              <p className="dica discreto">
                O que você escrever aqui é enviado à Anthropic, a empresa da IA. Não coloque nomes nem casos particulares. Os
                versículos que abrem cada tópico vêm da Bíblia do app.
              </p>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
