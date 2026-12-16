import { useEffect, useState } from "react";

export interface Tempo {
  duracaoMin: number;
  /** Tempo já contado até a última pausa. */
  acumuladoMs: number;
  /** Quando voltou a contar; null se está parado. */
  iniciadoEm: number | null;
}

export type Fase = "normal" | "alerta" | "critico" | "estouro";

export const DURACAO_MAX = 300;

// Conta pela hora do relógio, e não por "ticks": o navegador atrasa temporizadores em segundo plano.
export const decorrido = (t: Tempo, agora: number) =>
  t.acumuladoMs + (t.iniciadoEm === null ? 0 : Math.max(0, agora - t.iniciadoEm));

export function faseDe(decorridoMs: number, duracaoMin: number): Fase {
  const fracao = decorridoMs / (duracaoMin * 60_000);
  if (fracao >= 1) return "estouro";
  if (fracao >= 0.8) return "critico";
  if (fracao >= 0.5) return "alerta";
  return "normal";
}

/** Quanto falta ("12:05") ou, depois do fim, quanto passou ("+01:30"). */
export function formatarTempo(decorridoMs: number, duracaoMin: number) {
  const restanteMs = duracaoMin * 60_000 - decorridoMs;
  const passou = restanteMs <= 0;
  const segundos = passou ? Math.floor(-restanteMs / 1000) : Math.ceil(restanteMs / 1000);
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${passou ? "+" : ""}${dois(Math.floor(segundos / 60))}:${dois(segundos % 60)}`;
}

const VALIDADE_MS = 6 * 60 * 60_000;
type Salvo = Tempo & { base: number; salvoEm: number };

/** Recupera o cronômetro se a página recarregar no meio da pregação; o de um culto passado é ignorado. */
export function recuperar(texto: string | null, duracaoMensagem: number, agora: number): Tempo {
  const novo: Tempo = { duracaoMin: duracaoMensagem, acumuladoMs: 0, iniciadoEm: null };
  if (!texto) return novo;
  try {
    const s = JSON.parse(texto) as Salvo;
    if (!(agora - s.salvoEm < VALIDADE_MS)) return novo;
    return {
      // Se a duração da mensagem mudou depois, ela vale mais que o ajuste antigo.
      duracaoMin: s.base === duracaoMensagem ? s.duracaoMin : duracaoMensagem,
      acumuladoMs: s.acumuladoMs,
      iniciadoEm: s.iniciadoEm,
    };
  } catch {
    return novo;
  }
}

export function useCronometro(mensagemId: string, duracaoMensagem: number) {
  const chave = `pregador:tempo:${mensagemId}`;
  const [tempo, setTempo] = useState(() => recuperar(localStorage.getItem(chave), duracaoMensagem, Date.now()));
  const [agora, setAgora] = useState(Date.now);
  const contando = tempo.iniciadoEm !== null;

  useEffect(() => {
    if (!contando) return;
    const relogio = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(relogio);
  }, [contando]);

  function mudar(novo: Tempo) {
    setTempo(novo);
    setAgora(Date.now());
    const salvo: Salvo = { ...novo, base: duracaoMensagem, salvoEm: Date.now() };
    try {
      localStorage.setItem(chave, JSON.stringify(salvo));
    } catch {
      // Armazenamento cheio ou bloqueado: o cronômetro segue, só não sobrevive a uma recarga.
    }
  }

  const decorridoMs = decorrido(tempo, agora);
  return {
    contando,
    decorridoMs,
    duracaoMin: tempo.duracaoMin,
    fase: faseDe(decorridoMs, tempo.duracaoMin),
    alternar: () =>
      mudar(
        contando
          ? { ...tempo, acumuladoMs: decorrido(tempo, Date.now()), iniciadoEm: null }
          : { ...tempo, iniciadoEm: Date.now() },
      ),
    zerar: () => mudar({ ...tempo, acumuladoMs: 0, iniciadoEm: null }),
    ajustarDuracao: (minutos: number) =>
      mudar({ ...tempo, duracaoMin: Math.min(DURACAO_MAX, Math.max(1, minutos)) }),
  };
}
