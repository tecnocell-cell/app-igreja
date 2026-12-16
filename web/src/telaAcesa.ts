import { useEffect } from "react";

/** Impede a tela de apagar sozinha durante a pregação ou a projeção. */
export function useTelaAcesa() {
  useEffect(() => {
    let trava: WakeLockSentinel | undefined;
    let saiu = false;
    const pedir = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        // Só existe em HTTPS ou localhost, e o aparelho pode negar com bateria fraca.
        const nova = await navigator.wakeLock?.request("screen");
        if (saiu) void nova?.release();
        else trava = nova;
      } catch {
        // Sem a trava, vale o tempo de tela do próprio aparelho.
      }
    };
    void pedir();
    // O navegador solta a trava quando o app vai para segundo plano.
    document.addEventListener("visibilitychange", pedir);
    return () => {
      saiu = true;
      document.removeEventListener("visibilitychange", pedir);
      void trava?.release();
    };
  }, []);
}
