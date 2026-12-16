import { ErroHttp } from "./erros.js";

/**
 * Conta tentativas por chave dentro de uma janela de tempo. Fica na memória do processo:
 * basta para um servidor só; com vários, precisaria ir para o banco.
 */
export class Limite {
  private contagens = new Map<string, { total: number; ate: number }>();

  constructor(
    private readonly maximo: number,
    private readonly janelaMs: number,
  ) {}

  /** Conta antes de conferir a senha, para tentativas simultâneas não passarem juntas. */
  contar(chave: string) {
    const agora = Date.now();
    if (this.contagens.size > 10_000) {
      for (const [k, c] of this.contagens) if (c.ate <= agora) this.contagens.delete(k);
    }
    const atual = this.contagens.get(chave);
    if (!atual || atual.ate <= agora) {
      this.contagens.set(chave, { total: 1, ate: agora + this.janelaMs });
    } else if (atual.total >= this.maximo) {
      const minutos = Math.ceil((atual.ate - agora) / 60_000);
      throw new ErroHttp(429, `Muitas tentativas. Espere ${minutos} min e tente de novo.`);
    } else {
      atual.total++;
    }
  }

  zerar(chave: string) {
    this.contagens.delete(chave);
  }
}
