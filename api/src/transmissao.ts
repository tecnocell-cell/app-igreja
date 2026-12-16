import type { Request, Response } from "express";
import { ErroHttp } from "./erros.js";

type Papel = "telao" | "controle";
interface Ouvinte {
  papel: Papel;
  /** Identifica o aparelho: ao reconectar, ele substitui a própria conexão antiga. */
  aparelho: string;
  res: Response;
  vistoEm: number;
}

const PULSO = 15_000;
const SILENCIO_MAXIMO = 40_000;
const MAXIMO_DE_TELAS = 20;

/**
 * Entrega avisos ao vivo (Server-Sent Events) aos aparelhos de cada projeção.
 * As conexões ficam na memória deste processo: com vários servidores, seria preciso LISTEN/NOTIFY.
 */
export class Transmissao {
  private canais = new Map<string, Set<Ouvinte>>();

  constructor(private readonly aoMudarTelas: (canal: string) => void) {
    setInterval(() => this.pulsar(), PULSO).unref();
  }

  abrir(canal: string, papel: Papel, aparelho: string, req: Request, res: Response) {
    const ouvintes = this.canais.get(canal) ?? new Set<Ouvinte>();
    for (const antigo of ouvintes) {
      if (antigo.papel === papel && antigo.aparelho === aparelho) this.soltar(canal, antigo);
    }
    if (papel === "telao" && this.telas(canal) >= MAXIMO_DE_TELAS) throw new ErroHttp(429, "Há telas demais conectadas.");

    const ouvinte: Ouvinte = { papel, aparelho, res, vistoEm: Date.now() };
    this.canais.set(canal, ouvintes.add(ouvinte));
    res.on("close", () => this.soltar(canal, ouvinte));
    req.socket.setNoDelay(true);
    // X-Accel-Buffering: sem isso o nginx segura os avisos.
    res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" });
    res.flushHeaders();
    if (papel === "telao") this.aoMudarTelas(canal);
  }

  private soltar(canal: string, ouvinte: Ouvinte) {
    const ouvintes = this.canais.get(canal);
    if (!ouvintes?.delete(ouvinte)) return;
    if (!ouvintes.size) this.canais.delete(canal);
    ouvinte.res.end();
    if (ouvinte.papel === "telao") this.aoMudarTelas(canal);
  }

  enviar(canal: string, papel: Papel, evento: string, dados: unknown) {
    for (const ouvinte of this.canais.get(canal) ?? []) {
      if (ouvinte.papel === papel) escrever(ouvinte.res, evento, dados);
    }
  }

  telas(canal: string) {
    return [...(this.canais.get(canal) ?? [])].filter((o) => o.papel === "telao").length;
  }

  /** O telão responde a cada pulso. Devolve false se o servidor já o tinha dado como perdido. */
  visto(canal: string, aparelho: string) {
    const ouvinte = [...(this.canais.get(canal) ?? [])].find((o) => o.papel === "telao" && o.aparelho === aparelho);
    if (ouvinte) ouvinte.vistoEm = Date.now();
    return ouvinte !== undefined;
  }

  encerrar(canal: string) {
    const ouvintes = this.canais.get(canal);
    this.canais.delete(canal);
    for (const { res } of ouvintes ?? []) {
      escrever(res, "fim", {});
      res.end();
    }
  }

  private pulsar() {
    for (const [canal, ouvintes] of this.canais) {
      for (const ouvinte of ouvintes) {
        // Sem rede, a conexão parece aberta por minutos; a falta de resposta revela que o telão sumiu.
        if (ouvinte.papel === "telao" && Date.now() - ouvinte.vistoEm > SILENCIO_MAXIMO) this.soltar(canal, ouvinte);
        else escrever(ouvinte.res, "pulso", {});
      }
    }
  }
}

export const escrever = (res: Response, evento: string, dados: unknown) =>
  void res.write(`event: ${evento}\ndata: ${JSON.stringify(dados)}\n\n`);
