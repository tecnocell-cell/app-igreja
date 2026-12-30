import { useState } from "react";
import { api, type Problema } from "./api";
import { Topo } from "./Casca";
import { Dialogo } from "./componentes";
import { useEnvio } from "./Conta";
import { copiar } from "./copiar";
import { useDados } from "./useDados";
import { usePendencias } from "./Pendencias";

/** Abre de qualquer tela. O endereço da tela e o aparelho seguem junto. */
export function ContarProblema({ aoFechar }: { aoFechar: () => void }) {
  const [texto, setTexto] = useState("");
  const [foi, setFoi] = useState(false);
  const [tela] = useState(() => location.pathname);
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Contar um problema" aoFechar={aoFechar}>
      <h2>Contar um problema</h2>
      {foi ? (
        <>
          <p role="status">Obrigado! Quem cuida do app já foi avisado.</p>
          <div className="dialogo-acoes"><button type="button" className="botao principal" onClick={aoFechar}>Fechar</button></div>
        </>
      ) : (
        <form className="formulario" onSubmit={(e) => void enviar(e, async () => { await api.contarProblema(texto, tela); setFoi(true); })}>
          <div>
            <label htmlFor="problema-texto">O que aconteceu?</label>
            <textarea id="problema-texto" rows={5} required minLength={3} maxLength={2000} placeholder="Ex.: toquei em Salvar e nada mudou. Também vale contar o que ficou difícil de entender." value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <p className="discreto">Seguem junto o seu nome, a página em que você está e o tipo do aparelho. Não escreva aqui assuntos pessoais de ninguém.</p>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Enviar</button></div>
        </form>
      )}
    </Dialogo>
  );
}

const quando = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ORIGENS = { pessoa: "Alguém contou", tela: "Falha numa página", servidor: "Falha no servidor" } as const;

/** Um texto para mandar a quem conserta. Sem o nome de quem contou. */
export const emTexto = (lista: Problema[]) =>
  lista.map((p) => [`[${ORIGENS[p.origem]}] ${p.texto}`, `Página: ${p.tela || "não informada"} · ${p.aparelho} · ${p.vezes}x · última vez em ${p.ultima_em}`, p.detalhe].filter(Boolean).join("\n")).join("\n\n---\n\n");

export function TelaProblemas() {
  const { dados, erro, fazer } = useDados(api.problemas);
  const { atualizar } = usePendencias();
  const [aba, setAba] = useState<"abertos" | "resolvidos">("abertos");
  const [copiado, setCopiado] = useState("");
  const abertos = dados?.filter((p) => !p.resolvido_em) ?? [];
  const vistos = aba === "abertos" ? abertos : (dados?.filter((p) => p.resolvido_em) ?? []);
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo="Problemas contados" sobre="O que as pessoas contaram que não deu certo e as falhas que o app percebeu sozinho."
        acoes={abertos.length > 0 && <button type="button" className="botao" onClick={() => void copiar(emTexto(abertos)).then((ok) => setCopiado(ok ? "Copiado, sem o nome de quem contou." : "Não deu para copiar neste navegador."))}>Copiar tudo</button>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {copiado && <p className="nota" role="status">{copiado}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          <div className="abas" role="group" aria-label="Mostrar">
            <button type="button" aria-pressed={aba === "abertos"} onClick={() => setAba("abertos")}>Por resolver ({abertos.length})</button>
            <button type="button" aria-pressed={aba === "resolvidos"} onClick={() => setAba("resolvidos")}>Resolvidos</button>
          </div>
          {!vistos.length ? <p className="discreto">{aba === "abertos" ? "Nenhum problema por resolver." : "Nada resolvido ainda."}</p> : (
            <ul className="problemas">
              {vistos.map((p) => (
                <li key={p.id}>
                  <p className="problema-topo"><span className={p.origem === "pessoa" ? "etiqueta alerta" : "etiqueta"}>{ORIGENS[p.origem]}</span>{p.vezes > 1 && <span className="discreto">{p.vezes} vezes</span>}<span className="discreto">{quando.format(new Date(p.ultima_em))}</span></p>
                  <p className="problema-texto">{p.texto}</p>
                  <p className="discreto">{[p.nome, p.tela, p.aparelho].filter(Boolean).join(" · ")}</p>
                  {p.detalhe && <details><summary>Detalhe técnico</summary><pre>{p.detalhe}</pre></details>}
                  <button type="button" className="botao" onClick={() => void fazer(() => api.resolverProblema(p.id, !p.resolvido_em)).then(atualizar)}>{p.resolvido_em ? "Abrir de novo" : "Já resolvi"}</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
