import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { ouvirFluxo } from "../src/fluxo.ts";

/** Faz o papel do EventSource do navegador, comandado pelo teste. */
class FonteFalsa extends EventTarget {
  static todas: FonteFalsa[] = [];
  onerror?: () => void;
  fechada = false;
  constructor(readonly url: string) {
    super();
    FonteFalsa.todas.push(this);
  }
  close() {
    this.fechada = true;
  }
  receber(evento: string, dados: unknown = {}) {
    this.dispatchEvent(new MessageEvent(evento, { data: JSON.stringify(dados) }));
  }
}

const ultima = () => FonteFalsa.todas.at(-1)!;
/** Avança o relógio e deixa as promessas pendentes terminarem. */
async function passar(ms: number) {
  mock.timers.tick(ms);
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

let parar: () => void;
let registro: string[];
let resposta: () => Promise<boolean>;

beforeEach(() => {
  mock.timers.enable({ apis: ["setTimeout"] });
  FonteFalsa.todas = [];
  registro = [];
  resposta = async () => true;
  Object.assign(globalThis, {
    EventSource: FonteFalsa,
    window: new EventTarget(),
    document: Object.assign(new EventTarget(), { visibilityState: "visible" }),
  });
  parar = ouvirFluxo({
    url: "/x",
    eventos: { slide: ({ n }: { n: number }) => registro.push(`slide ${n}`) },
    aoMudarConexao: (c) => registro.push(c ? "conectou" : "caiu"),
    existe: () => resposta(),
    aoTerminar: () => registro.push("terminou"),
  });
});
afterEach(() => {
  parar();
  mock.timers.reset();
});

test("entrega os avisos e se reconecta depois de uma queda", async () => {
  ultima().receber("slide", { n: 1 });
  ultima().onerror!();
  assert.equal(ultima().fechada, true);
  await passar(500);
  assert.equal(FonteFalsa.todas.length, 2);
  ultima().receber("slide", { n: 2 });
  assert.deepEqual(registro, ["conectou", "slide 1", "caiu", "conectou", "slide 2"]);
});

test("continua tentando com o servidor fora, sem passar de 5 s entre tentativas", async () => {
  resposta = async () => {
    throw new Error("fora do ar");
  };
  ultima().onerror!();
  for (let i = 0; i < 20; i++) await passar(5000);
  assert.equal(FonteFalsa.todas.length, 1);
  resposta = async () => true;
  await passar(5000);
  assert.equal(FonteFalsa.todas.length, 2);
  ultima().receber("pulso");
  assert.equal(registro.at(-1), "conectou");
});

test("percebe a conexão que morreu sem avisar", async () => {
  ultima().receber("slide", { n: 1 });
  await passar(20_000);
  ultima().receber("pulso");
  await passar(20_000);
  assert.equal(registro.includes("caiu"), false);
  await passar(15_000);
  assert.equal(registro.at(-1), "caiu");
  await passar(500);
  assert.equal(FonteFalsa.todas.length, 2);
});

test("volta na hora quando a rede volta", async () => {
  resposta = async () => {
    throw new Error("sem rede");
  };
  ultima().onerror!();
  for (let i = 0; i < 5; i++) await passar(5000);
  resposta = async () => true;
  window.dispatchEvent(new Event("online"));
  await passar(0);
  assert.equal(FonteFalsa.todas.length, 2);
});

test("para de vez quando a projeção termina", async () => {
  ultima().receber("fim");
  await passar(60_000);
  assert.deepEqual(registro, ["conectou", "terminou"]);
  assert.equal(FonteFalsa.todas.length, 1);
});

test("descobre ao reconectar que a projeção terminou", async () => {
  resposta = async () => false;
  ultima().onerror!();
  await passar(500);
  assert.deepEqual(registro, ["caiu", "terminou"]);
});
