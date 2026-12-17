import {
  api,
  contaAtual,
  semServidor,
  type Compromisso,
  type Marcacao,
  type MensagemCompleta,
  type MensagemResumo,
} from "./api";
import { local } from "./local";

/** Leituras que tentam o servidor e, sem ele, usam o que está guardado no aparelho. */

// Com sinal ruim o pedido pode ficar pendurado; depois disto, vale a cópia do aparelho.
const PRAZO = 5000;

type ComOrigem<T> = { dados: T; doAparelho: boolean };

async function comReserva<T>(servidor: () => Promise<T>, reserva: () => Promise<T | undefined>): Promise<ComOrigem<T>> {
  try {
    return { dados: await servidor(), doAparelho: false };
  } catch (erro) {
    if (!semServidor(erro)) throw erro;
    const dados = await reserva();
    if (dados === undefined) throw erro;
    return { dados, doAparelho: true };
  }
}

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const resumir = ({ topicos, slides, texto_original: _, ...m }: MensagemCompleta): MensagemResumo => ({
  ...m,
  total_topicos: topicos.length,
  capa: slides[0]?.fundo ?? null,
});

export async function listarMensagens(busca: string, signal?: AbortSignal): Promise<ComOrigem<MensagemResumo[]>> {
  const resultado = await comReserva(
    () => api.listar(busca, signal, PRAZO),
    async () => {
      const guardadas = await local.lerMensagens();
      const termo = semAcento(busca);
      return guardadas
        ?.map(resumir)
        .filter((m) => semAcento(`${m.titulo}\n${m.texto_base}\n${m.serie ?? ""}`).includes(termo))
        .sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em));
    },
  );
  if (!busca && !resultado.doAparelho) void sincronizar(resultado.dados);
  return resultado;
}

export function obterMensagem(id: string, signal?: AbortSignal): Promise<ComOrigem<MensagemCompleta>> {
  return comReserva(
    async () => guardar(await api.obter(id, signal, PRAZO)),
    () => local.lerMensagem(id),
  );
}

const guardar = (m: MensagemCompleta) => local.guardarMensagem(m, contaAtual()?.id ?? "");

/** Refaz a cópia depois de criar, excluir ou reordenar itens. */
export const renovarCopia = (id: string) =>
  api.obter(id).then(guardar, () => {
    // Sem servidor agora: a próxima visita à lista percebe a diferença e atualiza.
  });

let sincronizando = false;
/** Deixa no aparelho uma cópia atual de todas as mensagens, buscando só as que mudaram. */
async function sincronizar(lista: MensagemResumo[]) {
  if (sincronizando) return;
  sincronizando = true;
  try {
    const guardadas = await local.lerMensagens();
    if (!guardadas) return;
    const versoes = new Map(guardadas.map((m) => [m.id, m.atualizado_em]));
    const existem = new Set(lista.map((m) => m.id));
    for (const { id } of guardadas) if (!existem.has(id)) await local.apagarMensagem(id);

    const faltam = lista.filter((m) => versoes.get(m.id) !== m.atualizado_em);
    const trabalhador = async () => {
      for (let m = faltam.shift(); m; m = faltam.shift()) await guardar(await api.obter(m.id));
    };
    await Promise.all([trabalhador(), trabalhador(), trabalhador()]);
    await guardarMarcacoes();
    await local.guardarValor("agenda", await api.agenda());
  } catch {
    // A conexão caiu no meio: o que já foi guardado vale, e o resto fica para a próxima vez.
  } finally {
    sincronizando = false;
  }
}

type MarcacoesGuardadas = Record<string, Marcacao[]>;
const MARCACOES = "marcacoes";

async function guardarMarcacoes() {
  const porCapitulo: MarcacoesGuardadas = {};
  for (const { livro, capitulo, versiculo, cor } of await api.todasAsMarcacoes()) {
    (porCapitulo[`${livro}.${capitulo}`] ??= []).push({ versiculo, cor });
  }
  await local.guardarValor(MARCACOES, porCapitulo);
}

export async function marcacoesDo(livro: string, capitulo: number, signal?: AbortSignal) {
  const chave = `${livro}.${capitulo}`;
  const resultado = await comReserva(
    () => api.marcacoes(livro, capitulo, signal, PRAZO),
    async () => {
      const todas = await local.lerValor<MarcacoesGuardadas>(MARCACOES);
      return todas && (todas[chave] ?? []);
    },
  );
  if (!resultado.doAparelho) {
    const todas = (await local.lerValor<MarcacoesGuardadas>(MARCACOES)) ?? {};
    await local.guardarValor(MARCACOES, { ...todas, [chave]: resultado.dados });
  }
  return resultado.dados;
}

export async function lerAgenda(signal?: AbortSignal) {
  const resultado = await comReserva(
    () => api.agenda(signal, PRAZO),
    () => local.lerValor<Compromisso[]>("agenda"),
  );
  if (!resultado.doAparelho) await local.guardarValor("agenda", resultado.dados);
  return resultado;
}

/** Quantas mensagens e se a Bíblia já abrem sem internet. */
export async function guardadoNoAparelho() {
  const [mensagens, biblia] = await Promise.all([
    local.lerMensagens(),
    "caches" in window ? caches.match("/biblia/REV.json", { ignoreSearch: true }) : undefined,
  ]);
  return { mensagens: mensagens?.length ?? 0, biblia: biblia !== undefined };
}
