import {
  api,
  contaAtual,
  semServidor,
  type Compromisso,
  type Licao,
  type Marcacao,
  type MensagemCompleta,
  type MensagemResumo,
  type Plano,
  type Revista,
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

/** `pendente` é o que foi marcado sem conexão e ainda vai para o servidor. */
type PlanoGuardado = { plano: Plano | null; pendente?: boolean };

export async function lerPlano(signal?: AbortSignal): Promise<Plano | null> {
  const guardado = await local.lerValor<PlanoGuardado>("plano");
  if (guardado?.pendente && guardado.plano) {
    void enviarPlano(guardado.plano);
    return guardado.plano;
  }
  const { dados, doAparelho } = await comReserva(
    () => api.plano(signal, PRAZO),
    async () => guardado?.plano,
  );
  if (!doAparelho) await local.guardarValor("plano", { plano: dados });
  return dados;
}

let filaDoPlano: Promise<unknown> = Promise.resolve();
/** Em fila, para uma marcação antiga não chegar depois da nova. Devolve false se ficou só no aparelho. */
function enviarPlano(plano: Plano): Promise<boolean> {
  const envio = filaDoPlano.then(async () => {
    try {
      await api.guardarPlano(plano);
    } catch (erro) {
      if (semServidor(erro)) return false;
      throw erro;
    }
    const atual = await local.lerValor<PlanoGuardado>("plano");
    if (JSON.stringify(atual?.plano) === JSON.stringify(plano)) await local.guardarValor("plano", { plano });
    return true;
  });
  filaDoPlano = envio.catch(() => {
    // Quem pediu o envio mostra o erro; a fila segue.
  });
  return envio;
}

export async function guardarPlano(plano: Plano) {
  await local.guardarValor("plano", { plano, pendente: true });
  return enviarPlano(plano);
}

type LicoesGuardadas = Record<string, Licao>;

export async function lerRevistas(signal?: AbortSignal) {
  const resultado = await comReserva(
    () => api.revistas(signal, PRAZO),
    () => local.lerValor<Revista[]>("revistas"),
  );
  if (!resultado.doAparelho) {
    await local.guardarValor("revistas", resultado.dados);
    void guardarLicoes(resultado.dados);
  }
  return resultado;
}

let guardandoLicoes = false;
/** Deixa as lições no aparelho, para a aula não depender da internet da igreja. Busca só as que mudaram. */
async function guardarLicoes(revistas: Revista[]) {
  if (guardandoLicoes) return;
  guardandoLicoes = true;
  try {
    const antes = (await local.lerValor<LicoesGuardadas>("licoes")) ?? {};
    const agora: LicoesGuardadas = {};
    for (const { id, atualizado_em } of revistas.flatMap((r) => r.licoes)) {
      const guardada = antes[id];
      agora[id] = guardada?.atualizado_em === atualizado_em ? guardada : await api.licao(id);
    }
    await local.guardarValor("licoes", agora);
  } catch {
    // A conexão caiu no meio: a próxima visita à Escola tenta de novo.
  } finally {
    guardandoLicoes = false;
  }
}

export const obterLicao = (id: string, signal?: AbortSignal) =>
  comReserva(
    () => api.licao(id, signal, PRAZO),
    async () => (await local.lerValor<LicoesGuardadas>("licoes"))?.[id],
  );

/** Quantas mensagens e se a Bíblia já abrem sem internet. */
export async function guardadoNoAparelho() {
  const [mensagens, biblia] = await Promise.all([
    local.lerMensagens(),
    "caches" in window ? caches.match("/biblia/REV.json", { ignoreSearch: true }) : undefined,
  ]);
  return { mensagens: mensagens?.length ?? 0, biblia: biblia !== undefined };
}
