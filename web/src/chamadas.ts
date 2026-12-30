import { useSyncExternalStore } from "react";
import { api, contaAtual, ErroApi, semServidor, textoDoErro, type AulaAberta, type Lugar, type Reuniao, type ReuniaoAberta, type TurmaAberta, type TurmaNaLista } from "./api";
import { criarBanco, esperar, local, type Campos } from "./local";

/*
 * A presença dos cultos e a chamada da Escola Bíblica, com ou sem internet. Cada toque é anotado no aparelho antes de
 * seguir para o servidor; o que não chegou fica na fila e é enviado sozinho.
 */

export type TipoDeLista = "reuniao" | "aula";
type Abertas = { reuniao: ReuniaoAberta; aula: AulaAberta };
type AlgumaAberta = ReuniaoAberta | AulaAberta;
/** "criar" abre a lista no servidor; "numeros" são os contadores; "marca" é uma pessoa. */
export interface Anotacao {
  chave: string;
  conta: string;
  tipo: TipoDeLista;
  lista: string;
  acao: "criar" | "numeros" | "marca";
  pessoa?: string;
  campos: Campos;
  /** Muda a cada toque: o envio de um toque antigo não apaga o novo. */
  vez: string;
}

/** Num endereço sem cadeado o navegador não oferece `randomUUID`. */
export function novoId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
}

// Um banco à parte: mudar o das mensagens exigiria fechar as outras abas do app.
const usar = criarBanco<"fila">("pregador-chamadas", (db) => void db.createObjectStore("fila", { keyPath: "chave" }));
/** Só quando o aparelho não deixa guardar nada (janela anônima, disco cheio). */
const naMemoria = new Map<string, Anotacao>();
const chaveDe = (a: Pick<Anotacao, "tipo" | "lista" | "acao" | "pessoa">) => [a.tipo, a.lista, a.acao, a.pessoa ?? ""].join(":");

const guardar = async (a: Anotacao) => {
  const ok = await usar(["fila"], "readwrite", async (loja) => {
    const antes = await esperar<Anotacao | undefined>(loja("fila").get(a.chave));
    loja("fila").put({ ...a, campos: { ...antes?.campos, ...a.campos } });
    return true;
  });
  if (!ok) naMemoria.set(a.chave, { ...a, campos: { ...naMemoria.get(a.chave)?.campos, ...a.campos } });
};
const resolver = async (a: Anotacao) => {
  if (naMemoria.get(a.chave)?.vez === a.vez) naMemoria.delete(a.chave);
  await usar(["fila"], "readwrite", async (loja) => {
    const atual = await esperar<Anotacao | undefined>(loja("fila").get(a.chave));
    if (atual?.vez === a.vez) loja("fila").delete(a.chave);
  });
};
export async function lerAnotacoes(lista?: string): Promise<Anotacao[]> {
  const conta = contaAtual()?.id;
  const guardadas = (await usar(["fila"], "readonly", (loja) => esperar<Anotacao[]>(loja("fila").getAll()))) ?? [];
  return [...guardadas, ...naMemoria.values()].filter((a) => a.conta === conta && (lista === undefined || a.lista === lista));
}

interface Estado { faltam: number; semRede: boolean; falha: string; trocas: Record<string, string> }
let estado: Estado = { faltam: 0, semRede: false, falha: "", trocas: {} };
const ouvintes = new Set<() => void>();
function mudar(m: Partial<Estado>) {
  estado = { ...estado, ...m };
  ouvintes.forEach((avisar) => avisar());
}
const ouvir = (avisar: () => void) => { ouvintes.add(avisar); return () => void ouvintes.delete(avisar); };
export const estadoDasChamadas = () => estado;
export const useChamadas = () => useSyncExternalStore(ouvir, estadoDasChamadas);
export const esquecerFalha = () => mudar({ falha: "" });

/** O que foi anotado por cima do que veio do servidor. */
export function aplicar<T extends AlgumaAberta>(aberta: T, anotacoes: Pick<Anotacao, "acao" | "pessoa" | "campos">[]): T {
  const marcas = new Map<string, boolean>();
  let numeros: Campos = {};
  for (const a of anotacoes) {
    if (a.acao === "marca") marcas.set(a.pessoa!, a.campos.veio as boolean);
    if (a.acao === "numeros") numeros = { ...numeros, ...a.campos };
  }
  const pintar = <P extends { id: string; presente: boolean }>(l: P[]) => l.map((p) => (marcas.has(p.id) ? { ...p, presente: marcas.get(p.id)! } : p));
  return ("reuniao" in aberta
    ? { ...aberta, reuniao: { ...aberta.reuniao, ...numeros }, pessoas: pintar(aberta.pessoas) }
    : { ...aberta, aula: { ...aberta.aula, ...numeros }, alunos: pintar(aberta.alunos) }) as T;
}

// ——— As cópias no aparelho. Saem quando a pessoa sai da conta. ———

const GUARDADAS = 20;
const idDa = (a: AlgumaAberta) => ("reuniao" in a ? a.reuniao.id : a.aula.id);
let filaDoIndice: Promise<unknown> = Promise.resolve();
export function guardarCopia(aberta: AlgumaAberta) {
  const id = idDa(aberta);
  const envio = local.guardarValor(`lista:${id}`, aberta);
  filaDoIndice = filaDoIndice.then(async () => {
    const indice = ((await local.lerValor<string[]>("listas")) ?? []);
    if (indice[0] === id) return;
    const novo = [id, ...indice.filter((x) => x !== id)];
    for (const velho of novo.splice(GUARDADAS)) await local.apagarValor(`lista:${velho}`);
    await local.guardarValor("listas", novo);
  });
  return envio;
}
const copiaDe = <T extends AlgumaAberta>(id: string) => local.lerValor<T>(`lista:${id}`);
/** Lê do servidor e guarda; sem ele, vale o que está no aparelho. */
async function comCopia<T>(chave: string, buscar: () => Promise<T>): Promise<T> {
  try {
    const dados = await buscar();
    await local.guardarValor(chave, dados);
    return dados;
  } catch (erro) {
    const guardado = semServidor(erro) ? await local.lerValor<T>(chave) : undefined;
    if (guardado === undefined) throw erro;
    return guardado;
  }
}

// ——— Envio ———

const PRAZO = 10_000;
const NOVA_TENTATIVA = 15_000;
const recusado = (e: unknown) => e instanceof ErroApi && e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);

async function enviarUma(a: Anotacao) {
  if (a.acao === "criar") {
    const { id } = a.tipo === "reuniao"
      ? await api.novaReuniao({ ...(a.campos as unknown as NovaReuniao), id: a.lista }, { prazo: PRAZO })
      : await api.novaAula(a.campos.turma as string, a.campos.data as string, a.campos.licao as string, a.lista, { prazo: PRAZO });
    if (id !== a.lista) await trocar(a.lista, id);
  } else if (a.acao === "numeros") await (a.tipo === "reuniao" ? api.editarReuniao : api.editarAula)(a.lista, a.campos, { prazo: PRAZO });
  else await (a.tipo === "reuniao" ? api.marcarPresenca : api.marcarAluno)(a.lista, a.pessoa!, a.campos.veio as boolean, { prazo: PRAZO });
}
/** A chamada daquele dia já tinha sido aberta por outra pessoa: o que foi marcado aqui passa para ela. */
async function trocar(de: string, para: string) {
  mudar({ trocas: { ...estado.trocas, [de]: para } });
  await local.guardarValor(`troca:${de}`, para);
  for (const a of await lerAnotacoes(de)) {
    if (a.acao === "criar") continue;
    const nova = { ...a, lista: para };
    await guardar({ ...nova, chave: chaveDe(nova) });
    await resolver(a);
  }
}

let semSessao = false;
/** Uma passada pela fila. Devolve false se o servidor não respondeu. */
async function umaVolta(): Promise<boolean> {
  const tentar = async (a: Anotacao) => {
    try {
      await enviarUma(a);
    } catch (erro) {
      if (!recusado(erro)) throw erro;
      mudar({ falha: textoDoErro(erro) });
      // A lista não pôde ser aberta: as marcas dela não têm para onde ir.
      if (a.acao === "criar") for (const x of await lerAnotacoes(a.lista)) await resolver(x);
    }
    await resolver(a);
  };
  try {
    for (const a of await lerAnotacoes()) if (a.acao === "criar") await tentar(a);
    const fila = await lerAnotacoes();
    // Alguns de cada vez: rápido, sem afogar o Wi-Fi da igreja.
    while (fila.length) {
      const feitos = await Promise.allSettled(fila.splice(0, 5).map(tentar));
      const ruim = feitos.find((r) => r.status === "rejected");
      if (ruim) throw (ruim as PromiseRejectedResult).reason;
      mudar({ faltam: (await lerAnotacoes()).length, semRede: false });
    }
    semSessao = false;
    return true;
  } catch (erro) {
    semSessao = erro instanceof ErroApi && erro.status === 401;
    return false;
  }
}

/** Duas abas abertas não podem enviar juntas: um toque antigo chegaria depois do novo. */
const comTrava = <T>(fn: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request("chamadas", fn) as Promise<T>) : fn());

let enviando: Promise<void> | undefined;
let deNovo = false;
let relogio: ReturnType<typeof setTimeout> | undefined;
export function enviarChamadas(): Promise<void> {
  deNovo = true;
  if (!contaAtual()) return Promise.resolve();
  enviando ??= (async () => {
    clearTimeout(relogio);
    let chegou = true;
    while (deNovo && chegou) {
      deNovo = false;
      chegou = await comTrava(umaVolta);
    }
    const faltam = (await lerAnotacoes()).length;
    mudar({ faltam, semRede: !chegou && faltam > 0 });
    if (faltam) {
      relogio = setTimeout(() => void enviarChamadas(), NOVA_TENTATIVA);
      (relogio as { unref?: () => void }).unref?.();
    }
  })().finally(() => {
    enviando = undefined;
    // Um toque entre a última volta e aqui não pode ficar esperando.
    if (deNovo && !estado.semRede) void enviarChamadas();
  });
  return enviando;
}
/** Para quem não pode esperar para sempre: abrir uma tela ou sair da conta. */
export const enviarChamadasComPrazo = (ms: number) => Promise.race([enviarChamadas(), new Promise<void>((ok) => setTimeout(ok, ms))]);

export const perderiaMarcas = () => naMemoria.size > 0;
/** Antes de sair da conta. Com a sessão vencida não há o que esperar: as marcas ficam aqui até a pessoa entrar de novo. */
export const faltaEnviar = async () => !semSessao && (await lerAnotacoes()).length > 0;

type Mudanca = { pessoa: string; veio: boolean } | { numeros: Campos };
export const comoAnotacao = (m: Mudanca): Pick<Anotacao, "acao" | "pessoa" | "campos"> =>
  "pessoa" in m ? { acao: "marca", pessoa: m.pessoa, campos: { veio: m.veio } } : { acao: "numeros", campos: m.numeros };
export async function anotar(tipo: TipoDeLista, id: string, m: Mudanca) {
  const a = { ...comoAnotacao(m), tipo, lista: estado.trocas[id] ?? id };
  mudar({ faltam: estado.faltam + 1 });
  await guardar({ ...a, chave: chaveDe(a), conta: contaAtual()?.id ?? "", vez: novoId() });
  void enviarChamadas();
}
/** A lista foi apagada: o que faltava enviar dela não vale mais. */
export async function esquecerLista(id: string) {
  for (const a of await lerAnotacoes(id)) await resolver(a);
  await local.apagarValor(`lista:${id}`);
  await local.guardarValor("listas", ((await local.lerValor<string[]>("listas")) ?? []).filter((x) => x !== id));
  void enviarChamadas();
}

export async function abrirLista<T extends TipoDeLista>(tipo: T, pedido: string, signal?: AbortSignal): Promise<Abertas[T]> {
  let id = (await local.lerValor<string>(`troca:${pedido}`)) ?? pedido;
  const nascendo = async () => (await lerAnotacoes(id)).some((a) => a.acao === "criar");
  if (await nascendo()) {
    await enviarChamadasComPrazo(3_000);
    id = estado.trocas[id] ?? id;
  }
  const antes = await lerAnotacoes(id);
  let aberta: AlgumaAberta | undefined;
  if (!(await nascendo())) {
    try {
      aberta = await (tipo === "reuniao" ? api.abrirReuniao(id, signal) : api.abrirAula(id, signal));
    } catch (erro) {
      if (!semServidor(erro) || signal?.aborted) throw erro;
      mudar({ semRede: true });
    }
  }
  if (!aberta) {
    aberta = await copiaDe<AlgumaAberta>(id);
    if (!aberta) throw new ErroApi(0, "Sem internet, e esta lista ainda não foi aberta neste aparelho.");
  }
  // Lido antes e depois do pedido: o que foi enviado nesse meio-tempo pode não estar na resposta.
  const pronta = aplicar(aplicar(aberta, antes), await lerAnotacoes(id));
  await guardarCopia(pronta);
  return pronta as Abertas[T];
}

// ——— Presença dos cultos e reuniões ———

type NovaReuniao = Pick<Reuniao, "congregacao_id" | "departamento_id" | "titulo" | "data">;
const nomesDe = (c: string, d: string | null) => `nomes:${c}:${d ?? ""}`;
const SEM_NOMES = "Sem internet, e este aparelho ainda não tem a lista de nomes. Abra esta página uma vez com internet: dali em diante funciona sem ela.";

/** Traz os nomes para o aparelho enquanto há internet. */
export async function prepararNomes(c: string, d: string | null) {
  await comCopia(nomesDe(c, d), () => api.pessoasDaReuniao(c, d)).catch(() => {});
}
export async function abrirNovaReuniao(r: NovaReuniao, onde: string): Promise<string> {
  const id = novoId();
  try {
    return (await api.novaReuniao({ ...r, id }, { prazo: PRAZO })).id;
  } catch (erro) {
    if (!semServidor(erro)) throw erro;
  }
  const pessoas = await local.lerValor<{ id: string; nome: string }[]>(nomesDe(r.congregacao_id, r.departamento_id));
  if (!pessoas) throw new ErroApi(0, SEM_NOMES);
  await nascer("reuniao", id, r, {
    reuniao: { ...r, id, onde, presentes: 0, visitantes: 0, outros: 0 }, visitantes_cadastrados: 0, pessoas: pessoas.map((p) => ({ ...p, presente: false })),
  });
  return id;
}
async function nascer(tipo: TipoDeLista, id: string, campos: object, aberta: AlgumaAberta) {
  await guardarCopia(aberta);
  const a = { tipo, lista: id, acao: "criar" as const, campos: campos as Campos };
  await guardar({ ...a, chave: chaveDe(a), conta: contaAtual()?.id ?? "", vez: novoId() });
  void enviarChamadas();
}

export async function lerReunioes(): Promise<{ lugares: Lugar[]; reunioes: Reuniao[] }> {
  const dados = await comCopia("reunioes", () => api.reunioes());
  // As que nasceram aqui e ainda não chegaram, e as que mudaram sem internet.
  const doAparelho = new Set((await lerAnotacoes()).filter((a) => a.tipo === "reuniao").map((a) => a.lista));
  const minhas: Reuniao[] = [];
  for (const id of doAparelho) {
    const copia = await copiaDe<ReuniaoAberta>(id);
    if (copia) minhas.push({ ...copia.reuniao, presentes: copia.pessoas.filter((p) => p.presente).length });
  }
  const reunioes = [...minhas, ...dados.reunioes.filter((r) => !minhas.some((m) => m.id === r.id))].sort((a, b) => b.data.localeCompare(a.data));
  return { ...dados, reunioes };
}

// ——— Escola Bíblica ———

export async function lerTurmas(): Promise<{ lugares: { id: string; nome: string }[]; turmas: TurmaNaLista[] }> {
  return comCopia("turmas", () => api.turmas());
}
export const lerTurma = (id: string) => comCopia<TurmaAberta>(`turma:${id}`, () => api.abrirTurma(id));
/** Uma de cada vez, sem pressa: é só para o caso de a internet cair. */
export async function prepararTurmas(turmas: TurmaNaLista[]) {
  for (const t of turmas.slice(0, 30)) {
    try {
      await local.guardarValor(`turma:${t.id}`, await api.abrirTurma(t.id));
    } catch {
      return;
    }
  }
}
export async function abrirNovaAula(turma: string, data: string, licao: string): Promise<string> {
  const id = novoId();
  try {
    return (await api.novaAula(turma, data, licao, id, { prazo: PRAZO })).id;
  } catch (erro) {
    if (!semServidor(erro)) throw erro;
  }
  const t = await local.lerValor<TurmaAberta>(`turma:${turma}`);
  if (!t) throw new ErroApi(0, SEM_NOMES);
  // A chamada daquele dia que já passou por este aparelho abre de novo.
  for (const outra of [...t.aulas.map((a) => a.id), ...(await lerAnotacoes()).filter((a) => a.acao === "criar").map((a) => a.lista)]) {
    const copia = await copiaDe<AulaAberta>(outra);
    if (copia?.aula?.turma_id === turma && copia.aula.data === data) return outra;
  }
  await nascer("aula", id, { turma, data, licao }, {
    aula: { id, turma_id: turma, data, licao, visitantes: 0, biblias: 0, revistas: 0, oferta: 0 },
    turma: { id: turma, nome: t.turma.nome, onde: t.turma.onde },
    alunos: t.alunos.map(({ id: aluno, nome }) => ({ id: aluno, nome, presente: false })),
  });
  return id;
}
