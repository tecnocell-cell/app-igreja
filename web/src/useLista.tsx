import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router";
import type { AulaAberta, ReuniaoAberta } from "./api";
import { abrirLista, anotar, aplicar, comoAnotacao, esquecerFalha, guardarCopia, perderiaMarcas, useChamadas, type TipoDeLista } from "./chamadas";
import type { Campos } from "./local";
import { useDados } from "./useDados";

type Abertas = { reuniao: ReuniaoAberta; aula: AulaAberta };

/** Uma lista de presença aberta. Marcar aparece na hora e vale também sem internet. */
export function useLista<T extends TipoDeLista>(tipo: T, id: string, rota: string) {
  const ir = useNavigate();
  const { trocas, falha } = useChamadas();
  const buscar = useCallback((signal: AbortSignal) => abrirLista(tipo, id, signal), [tipo, id]);
  const lista = useDados<Abertas[T]>(buscar);
  const { dados, setDados, recarregar, setErro } = lista;
  const outra = trocas[id];
  useEffect(() => {
    if (outra) void ir(`${rota}/${outra}`, { replace: true });
  }, [outra, ir, rota]);
  // O servidor não aceitou alguma marca: a tela volta a mostrar o que ele tem.
  useEffect(() => {
    if (!falha) return;
    setErro(falha);
    esquecerFalha();
    recarregar();
  }, [falha, recarregar, setErro]);
  useEffect(() => {
    if (dados) void guardarCopia(dados);
  }, [dados]);
  useEffect(() => {
    const aoFechar = (e: BeforeUnloadEvent) => { if (perderiaMarcas()) e.preventDefault(); };
    window.addEventListener("beforeunload", aoFechar);
    return () => window.removeEventListener("beforeunload", aoFechar);
  }, []);
  const mudar = (m: { pessoa: string; veio: boolean } | { numeros: Campos }) => {
    setErro("");
    setDados((d) => d && aplicar(d, [comoAnotacao(m)]));
    void anotar(tipo, id, m);
  };
  return { ...lista, mudar };
}

/** Diz se o que foi marcado já chegou. */
export function EstadoDaChamada() {
  const { faltam, semRede } = useChamadas();
  if (semRede) {
    return (
      <p className="nota sem-internet" role="status">
        <strong>Sem internet.</strong> Pode continuar marcando. {faltam > 0 && `${faltam === 1 ? "1 anotação está guardada" : `${faltam} anotações estão guardadas`} neste aparelho e ${faltam === 1 ? "segue sozinha" : "seguem sozinhas"} quando a internet voltar. Não saia da sua conta até lá.`}
      </p>
    );
  }
  return <p className="discreto chamada-estado" role="status">{faltam > 0 ? "Salvando…" : "Tudo salvo."}</p>;
}
