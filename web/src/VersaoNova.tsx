import { useEffect, useRef, useState } from "react";

/**
 * Avisa que há versão nova baixada. Ela só entra quando a pessoa toca em "Atualizar" ou fecha o app:
 * recarregar sozinho não pode acontecer no púlpito, e por isso este aviso só fica nas telas do menu.
 */
export function VersaoNova() {
  const [espera, setEspera] = useState<ServiceWorker>();
  const [atualizando, setAtualizando] = useState(false);
  const pediu = useRef(false);

  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    let registro: ServiceWorkerRegistration | undefined;
    const controle = new AbortController();
    const { signal } = controle;

    // Na primeira visita não há versão antiga no comando, e nada a avisar.
    const conferir = () => {
      if (!signal.aborted) setEspera(sw.controller ? (registro?.waiting ?? undefined) : undefined);
    };
    const acompanhar = () => {
      registro?.installing?.addEventListener("statechange", conferir, { signal });
    };
    void sw.ready.then((r) => {
      if (signal.aborted) return;
      registro = r;
      conferir();
      acompanhar();
      r.addEventListener("updatefound", acompanhar, { signal });
    });
    // Num celular o app fica aberto por dias; ao voltar para ele, procura versão nova.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registro?.update().catch(() => {});
    }, { signal });
    sw.addEventListener("controllerchange", () => {
      if (pediu.current) location.reload();
      else conferir();
    }, { signal });
    return () => controle.abort();
  }, []);

  if (!espera) return null;

  function atualizar() {
    pediu.current = true;
    setAtualizando(true);
    espera!.postMessage({ type: "SKIP_WAITING" });
  }

  return (
    <div className="versao-nova" role="status">
      <span>Há uma versão nova do Pregador.</span>
      <button type="button" className="botao principal" disabled={atualizando} onClick={atualizar}>
        {atualizando ? "Atualizando…" : "Atualizar"}
      </button>
    </div>
  );
}
