import { useCallback, useEffect, useState } from "react";
import { textoDoErro } from "./api";

/** Lê do servidor ao abrir e depois de cada mudança. `buscar` precisa ser estável (useCallback ou do próprio módulo). */
export function useDados<T>(buscar: (signal: AbortSignal) => Promise<T>) {
  const [dados, setDados] = useState<T>();
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    buscar(controle.signal).then(
      (d) => !controle.signal.aborted && setDados(d),
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    );
    return () => controle.abort();
  }, [buscar, versao]);
  const recarregar = useCallback(() => setVersao((n) => n + 1), []);
  /** Faz a mudança e lê de novo; o erro aparece no topo da página. */
  const fazer = useCallback(async (acao: () => Promise<unknown>) => {
    try {
      await acao();
      setErro("");
    } catch (e) {
      setErro(textoDoErro(e));
    }
    recarregar();
  }, [recarregar]);
  return { dados, setDados, erro, setErro, recarregar, fazer };
}

const dois = (n: number) => String(n).padStart(2, "0");
/** O dia no calendário do aparelho, como "2026-12-29". */
export const diaDe = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const horaDe = (d: Date) => `${dois(d.getHours())}:${dois(d.getMinutes())}`;
export const hoje = () => diaDe(new Date());
const curto = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
/** "2026-12-29" vira "29 de dez. de 2026", sem mudar de dia pelo fuso. */
export const dataEmTexto = (dia: string) => curto.format(new Date(`${dia}T12:00`));
