import type { MensagemCompleta } from "./api";

/**
 * Cópia das mensagens neste aparelho (IndexedDB), para ler e editar sem internet.
 * Nada aqui lança erro: sem armazenamento (janela anônima, disco cheio), o app segue dependendo do servidor.
 */

export type Campos = Record<string, unknown>;
/** "m" é a própria mensagem; "t" e "s", um tópico e um slide dela. */
export type Tipo = "m" | "t" | "s";
export interface Pendente {
  chave: string;
  conta: string;
  tipo: Tipo;
  mensagemId: string;
  id: string;
  campos: Campos;
}
type Loja = "mensagens" | "pendentes" | "valores";

export const esperar = <T>(pedido: IDBRequest<T>) =>
  new Promise<T>((ok, falha) => {
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falha(pedido.error);
  });

/** Um banco do aparelho. A função devolvida roda numa transação e responde undefined se o armazenamento falhar. */
export function criarBanco<Lojas extends string>(nome: string, preparar: (db: IDBDatabase) => void) {
  let abertura: Promise<IDBDatabase> | undefined;
  const abrir = () =>
    (abertura ??= new Promise<IDBDatabase>((ok, falha) => {
      const pedido = indexedDB.open(nome, 1);
      pedido.onupgradeneeded = () => preparar(pedido.result);
      pedido.onsuccess = () => {
        // Uma versão futura do app, aberta em outra aba, precisa poder atualizar o banco.
        pedido.result.onversionchange = () => {
          pedido.result.close();
          abertura = undefined;
        };
        ok(pedido.result);
      };
      pedido.onerror = () => falha(pedido.error);
    }));
  return async function usar<T>(lojas: Lojas[], modo: IDBTransactionMode, fn: (loja: (nome: Lojas) => IDBObjectStore) => Promise<T>): Promise<T | undefined> {
    try {
      const tx = (await abrir()).transaction(lojas, modo);
      const fim = new Promise<void>((ok, falha) => {
        tx.oncomplete = () => ok();
        tx.onabort = tx.onerror = () => falha(tx.error);
      });
      const [resultado] = await Promise.all([fn((nomeDaLoja) => tx.objectStore(nomeDaLoja)), fim]);
      return resultado;
    } catch (erro) {
      console.warn("Armazenamento do aparelho:", erro);
      return undefined;
    }
  };
}
const usar = criarBanco<Loja>("pregador", (db) => {
  db.createObjectStore("mensagens", { keyPath: "id" });
  db.createObjectStore("pendentes", { keyPath: "chave" });
  db.createObjectStore("valores");
});

/** Aplica sobre a mensagem o que foi digitado e ainda não chegou ao servidor. */
export function comPendencias(mensagem: MensagemCompleta, pendentes: Pick<Pendente, "tipo" | "id" | "campos">[]): MensagemCompleta {
  return pendentes.reduce((m, p) => {
    if (p.tipo === "m") return { ...m, ...p.campos };
    const mudar = <T extends { id: string }>(lista: T[]) => lista.map((i) => (i.id === p.id ? { ...i, ...p.campos } : i));
    return p.tipo === "t" ? { ...m, topicos: mudar(m.topicos) } : { ...m, slides: mudar(m.slides) };
  }, mensagem);
}

const todosPendentes = (loja: (nome: Loja) => IDBObjectStore) => esperar<Pendente[]>(loja("pendentes").getAll());

export const local = {
  lerMensagem: (id: string) =>
    usar(["mensagens"], "readonly", (loja) => esperar<MensagemCompleta | undefined>(loja("mensagens").get(id))),
  lerMensagens: () => usar(["mensagens"], "readonly", (loja) => esperar<MensagemCompleta[]>(loja("mensagens").getAll())),

  /** Guarda o que veio do servidor, com as edições pendentes por cima, e devolve o resultado. */
  async guardarMensagem(mensagem: MensagemCompleta, conta: string) {
    const guardada = await usar(["mensagens", "pendentes"], "readwrite", async (loja) => {
      const pendentes = (await todosPendentes(loja)).filter((p) => p.conta === conta && p.mensagemId === mensagem.id);
      const completa = comPendencias(mensagem, pendentes);
      loja("mensagens").put(completa);
      return completa;
    });
    return guardada ?? mensagem;
  },

  apagarMensagem: (id: string) =>
    usar(["mensagens", "pendentes"], "readwrite", async (loja) => {
      loja("mensagens").delete(id);
      for (const p of await todosPendentes(loja)) if (p.mensagemId === id) loja("pendentes").delete(p.chave);
    }),

  /** Registra uma edição antes de enviá-la. Devolve true se ela está a salvo no aparelho. */
  async juntarPendente(novo: Pendente) {
    const ok = await usar(["mensagens", "pendentes"], "readwrite", async (loja) => {
      const antigo = await esperar<Pendente | undefined>(loja("pendentes").get(novo.chave));
      loja("pendentes").put({ ...novo, campos: { ...antigo?.campos, ...novo.campos } });
      const mensagem = await esperar<MensagemCompleta | undefined>(loja("mensagens").get(novo.mensagemId));
      if (mensagem) loja("mensagens").put(comPendencias(mensagem, [novo]));
      return true;
    });
    return ok === true;
  },

  /** Tira da fila só o que foi enviado; o que mudou enquanto isso continua pendente. */
  resolverPendente: (chave: string, enviados: Campos) =>
    usar(["pendentes"], "readwrite", async (loja) => {
      const atual = await esperar<Pendente | undefined>(loja("pendentes").get(chave));
      if (!atual) return;
      const restam = Object.entries(atual.campos).filter(([campo, valor]) => !(campo in enviados) || enviados[campo] !== valor);
      if (restam.length) loja("pendentes").put({ ...atual, campos: Object.fromEntries(restam) });
      else loja("pendentes").delete(chave);
    }),

  lerPendentes: async (conta: string) =>
    ((await usar(["pendentes"], "readonly", todosPendentes)) ?? []).filter((p) => p.conta === conta),

  lerValor: <T>(chave: string) =>
    usar(["valores"], "readonly", (loja) => esperar<T | undefined>(loja("valores").get(chave))),
  guardarValor: (chave: string, valor: unknown) =>
    usar(["valores"], "readwrite", async (loja) => void loja("valores").put(valor, chave)),
  apagarValor: (chave: string) => usar(["valores"], "readwrite", async (loja) => void loja("valores").delete(chave)),

  /** Apaga as cópias. As edições não enviadas ficam: pertencem a uma conta e saem quando ela entrar de novo. */
  limpar: () =>
    usar(["mensagens", "valores"], "readwrite", async (loja) => {
      loja("mensagens").clear();
      loja("valores").clear();
    }),
};
