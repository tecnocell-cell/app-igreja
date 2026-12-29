/**
 * Copia um texto. O recurso novo do navegador só existe em endereço com cadeado (HTTPS); na rede da igreja, sem ele,
 * vale o jeito antigo, com um campo escondido.
 */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const campo = document.createElement("textarea");
    campo.value = texto;
    campo.readOnly = true;
    campo.style.cssText = "position:fixed;top:0;opacity:0";
    // Com uma janela aberta, o resto da página não aceita foco.
    const onde = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body;
    const antes = document.activeElement as HTMLElement | null;
    onde.append(campo);
    campo.select();
    const deu = document.execCommand("copy");
    campo.remove();
    antes?.focus();
    return deu;
  }
}

/** Endereços que só abrem no próprio computador ou na mesma rede Wi-Fi. */
export const soNaRede = (maquina: string) =>
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(maquina) || /\.(local|lan|home)$/.test(maquina);
