export interface OpcoesFluxo {
  url: string;
  /** Um tratador por tipo de aviso do servidor. */
  eventos: Record<string, (dados: never) => void>;
  aoMudarConexao: (conectado: boolean) => void;
  /** Pergunta ao servidor se ainda há o que ouvir; lança erro se não conseguir perguntar. */
  existe: () => Promise<boolean>;
  /** A projeção terminou; o fluxo não tenta mais. */
  aoTerminar: () => void;
}

// O servidor manda um pulso a cada 15 s. Dois perdidos e a conexão está morta, mesmo parecendo aberta.
const SILENCIO_MAXIMO = 35_000;
const ESPERA_MINIMA = 500;
const ESPERA_MAXIMA = 5_000;

/**
 * Recebe avisos ao vivo e se reconecta sozinho. O EventSource também tenta, mas desiste de vez quando o
 * servidor responde com erro (reiniciando, por exemplo) e não percebe uma conexão que morreu calada.
 */
export function ouvirFluxo({ url, eventos, aoMudarConexao, existe, aoTerminar }: OpcoesFluxo): () => void {
  let fonte: EventSource | undefined;
  let vigia: ReturnType<typeof setTimeout> | undefined;
  let proxima: ReturnType<typeof setTimeout> | undefined;
  let espera = ESPERA_MINIMA;
  let conectado = false;
  let parado = false;
  let perguntando = false;

  const parar = () => {
    parado = true;
    fonte?.close();
    clearTimeout(vigia);
    clearTimeout(proxima);
    window.removeEventListener("online", tentarJa);
    document.removeEventListener("visibilitychange", aoVoltar);
  };
  const terminar = () => {
    parar();
    aoTerminar();
  };
  const cair = () => {
    if (parado) return;
    fonte?.close();
    clearTimeout(vigia);
    conectado = false;
    aoMudarConexao(false);
    clearTimeout(proxima);
    proxima = setTimeout(tentar, espera);
    espera = Math.min(espera * 2, ESPERA_MAXIMA);
  };

  function abrir() {
    const esta = new EventSource(url);
    fonte = esta;
    const vivo = () => {
      clearTimeout(vigia);
      vigia = setTimeout(cair, SILENCIO_MAXIMO);
    };
    vivo();
    esta.onerror = () => {
      if (fonte === esta) cair();
    };
    const ouvir = (nome: string, tratar: (dados: never) => void) =>
      esta.addEventListener(nome, (e) => {
        if (parado || fonte !== esta) return;
        vivo();
        // Só conta como conectado quando chega algo: abrir não garante que o caminho deixa passar.
        if (!conectado) {
          conectado = true;
          espera = ESPERA_MINIMA;
          aoMudarConexao(true);
        }
        tratar(JSON.parse((e as MessageEvent<string>).data) as never);
      });
    ouvir("fim", terminar);
    for (const [nome, tratar] of Object.entries({ pulso: () => {}, ...eventos })) ouvir(nome, tratar);
  }

  async function tentar() {
    if (perguntando || parado) return;
    perguntando = true;
    try {
      const ha = await existe();
      if (parado) return;
      if (ha) abrir();
      else terminar();
    } catch {
      cair();
    } finally {
      perguntando = false;
    }
  }
  function tentarJa() {
    if (conectado || parado) return;
    clearTimeout(proxima);
    espera = ESPERA_MINIMA;
    fonte?.close();
    void tentar();
  }
  function aoVoltar() {
    if (document.visibilityState === "visible") tentarJa();
  }

  window.addEventListener("online", tentarJa);
  document.addEventListener("visibilitychange", aoVoltar);
  abrir();
  return parar;
}
