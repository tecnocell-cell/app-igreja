import { useEffect, useState } from "react";
import { api, textoDoErro } from "./api";
import { desligarLembretes, ligarLembretes, situacaoLembretes, type SituacaoLembretes } from "./lembretes";

const explicacoes: Record<SituacaoLembretes, string> = {
  ligado: "Este aparelho recebe as notificações, mesmo com o app fechado.",
  desligado: "Receba aqui os avisos e os eventos da igreja assim que forem publicados.",
  bloqueado: "As notificações do Pregador estão bloqueadas. Libere nas configurações do navegador ou do aparelho.",
  instalar: "No iPhone e no iPad, as notificações só funcionam com o app instalado: no Safari, toque em Compartilhar e em Adicionar à Tela de Início.",
  "sem-suporte": "Este navegador não recebe notificações. Ative em outro aparelho.",
};

/** Liga as notificações deste aparelho: avisos e agenda da igreja e, para quem prega, os lembretes. */
export function Notificacoes() {
  const [situacao, setSituacao] = useState<SituacaoLembretes>();
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => void situacaoLembretes().then(setSituacao), []);

  async function executar(acao: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await acao();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setSituacao(await situacaoLembretes());
      setOcupado(false);
    }
  }
  const testar = async () => {
    await api.testarLembrete();
    setAviso("Enviei um teste. Ele deve aparecer em instantes.");
  };

  if (!situacao) return null;
  return (
    <section className="lembretes">
      <h2>Notificações</h2>
      <p className="discreto">{explicacoes[situacao]}</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {situacao === "desligado" && (
        <button
          type="button"
          className="botao"
          disabled={ocupado}
          onClick={() =>
            executar(async () => {
              const { chave_push } = await api.recursos();
              if (!chave_push) throw new Error("As notificações não estão configuradas neste servidor.");
              if ((await ligarLembretes(chave_push)) === "ligado") await testar();
            })
          }
        >
          Receber neste aparelho
        </button>
      )}
      {situacao === "ligado" && (
        <div className="lembretes-acoes">
          <button type="button" className="botao" disabled={ocupado} onClick={() => executar(testar)}>Enviar teste</button>
          <button type="button" className="botao" disabled={ocupado} onClick={() => executar(desligarLembretes)}>Desligar</button>
        </div>
      )}
    </section>
  );
}
