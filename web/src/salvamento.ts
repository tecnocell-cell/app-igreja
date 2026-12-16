import { useEffect, useState, useSyncExternalStore } from "react";
import {
  api,
  contaAtual,
  ErroApi,
  semServidor,
  textoDoErro,
  type CamposMensagem,
  type CamposSlide,
  type CamposTopico,
  type Opcoes,
} from "./api";
import { local, type Campos, type Pendente, type Tipo } from "./local";

export type Estado =
  | { tipo: "salvo" }
  | { tipo: "salvando" }
  /** Sem conexão, mas guardado no aparelho: será enviado sozinho. */
  | { tipo: "aparelho" }
  | { tipo: "erro"; texto: string };

export const textoDoEstado = (e: Estado) =>
  e.tipo === "erro"
    ? `Não salvo: ${e.texto}`
    : { salvo: "Salvo", salvando: "Salvando…", aparelho: "Salvo só neste aparelho" }[e.tipo];

type Registro = Pick<Pendente, "tipo" | "mensagemId" | "id">;

const ESPERA = 700;
const NOVA_TENTATIVA = 5000;
const ESPERA_AO_CARREGAR = 3000;

const emVoo = new Set<Promise<unknown>>();
const filas = new Set<Salvamento>();
const chaveDe = ({ tipo, id }: Pick<Registro, "tipo" | "id">) => `${tipo}:${id}`;

function enviar({ tipo, id }: Registro, campos: Campos, opcoes?: Opcoes): Promise<unknown> {
  if (tipo === "t") return api.editarTopico(id, campos, opcoes);
  if (tipo === "s") return api.editarSlide(id, campos, opcoes);
  // O título não pode ficar vazio no servidor; enquanto está vazio na tela, vale o último salvo.
  const { titulo, ...resto } = campos;
  const validos = typeof titulo === "string" && titulo.trim() ? campos : resto;
  return Object.keys(validos).length ? api.editar(id, validos, opcoes) : Promise.resolve();
}

/** Dados recusados (4xx) não passam a valer repetindo. O 401 passa: basta a pessoa entrar de novo. */
const recusado = (erro: unknown) =>
  erro instanceof ErroApi && erro.status >= 400 && erro.status < 500 && erro.status !== 401 && erro.status !== 429;

/**
 * Espera os envios em curso e manda o que ficou no aparelho de outra vez, para uma tela nova não carregar
 * dados antigos. Tem prazo: sem rede a tela abre assim mesmo, com a cópia do aparelho.
 */
export async function aguardarSalvamentos() {
  void enviarGuardados();
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const prazo = new Promise((ok) => (relogio = setTimeout(ok, ESPERA_AO_CARREGAR)));
  await Promise.race([Promise.allSettled(emVoo), prazo]);
  clearTimeout(relogio);
}

let enviandoGuardados: Promise<void> | undefined;
/** Envia o que foi editado sem conexão e ficou no aparelho depois de o app ser fechado. */
export function enviarGuardados(): Promise<void> {
  const conta = contaAtual()?.id;
  if (enviandoGuardados) return enviandoGuardados;
  if (!conta || !navigator.onLine) return Promise.resolve();
  const envio = enviarPendentesDe(conta).finally(() => {
    emVoo.delete(envio);
    enviandoGuardados = undefined;
  });
  enviandoGuardados = envio;
  emVoo.add(envio);
  return envio;
}

async function enviarPendentesDe(conta: string) {
  for (const p of await local.lerPendentes(conta)) {
    // Quem está com a tela aberta cuida do próprio envio.
    if ([...filas].some((f) => f.cuidaDe(p.chave))) continue;
    try {
      await enviar(p, p.campos);
    } catch (erro) {
      if (!recusado(erro)) return;
    }
    await local.resolverPendente(p.chave, p.campos);
  }
}

/**
 * Fila de salvamento automático de uma mensagem, com seus tópicos e slides.
 * Junta as alterações por registro, envia depois de uma pausa na digitação e mantém
 * na fila o que falhou, para tentar de novo.
 */
export class Salvamento {
  private pendentes = new Map<string, { registro: Registro; campos: Campos }>();
  private enviando = new Set<string>();
  private envios = 0;
  private gravacoes = 0;
  private ultimaGravacao = Promise.resolve();
  private aSalvoNoAparelho = true;
  private emUso = false;
  private relogio: ReturnType<typeof setTimeout> | undefined;
  private ouvintes = new Set<() => void>();
  private estado: Estado = { tipo: "salvo" };

  constructor(private readonly mensagemId: string) {}

  mensagem(campos: Partial<CamposMensagem>) {
    this.juntar("m", this.mensagemId, campos);
  }
  topico(id: string, campos: Partial<CamposTopico>) {
    this.juntar("t", id, campos);
  }
  slide(id: string, campos: Partial<CamposSlide>) {
    this.juntar("s", id, campos);
  }

  /** Esquece o que faltava salvar de um registro que foi excluído. */
  descartar(tipo: Tipo, id: string) {
    const chave = chaveDe({ tipo, id });
    const pendente = this.pendentes.get(chave);
    if (!pendente) return;
    this.pendentes.delete(chave);
    void local.resolverPendente(chave, pendente.campos);
    if (!this.temPendencia()) this.mudar({ tipo: "salvo" });
  }

  private juntar(tipo: Tipo, id: string, campos: Campos) {
    const registro = { tipo, id, mensagemId: this.mensagemId };
    const chave = chaveDe(registro);
    this.pendentes.set(chave, { registro, campos: { ...this.pendentes.get(chave)?.campos, ...campos } });
    this.gravacoes++;
    this.ultimaGravacao = local.juntarPendente({ ...registro, chave, conta: contaAtual()?.id ?? "", campos }).then((ok) => {
      this.gravacoes--;
      this.aSalvoNoAparelho = ok;
    });
    this.mudar({ tipo: "salvando" });
    this.agendar(ESPERA);
  }

  private agendar(ms: number) {
    clearTimeout(this.relogio);
    this.relogio = setTimeout(() => this.enviarTudo(), ms);
  }

  /** `saindo` usa keepalive para o navegador terminar o envio mesmo com a página fechando. */
  enviarTudo(saindo = false) {
    // Um envio por vez, para um texto antigo não chegar depois do novo. O envio em curso
    // agenda o próximo ao terminar; só quem está saindo da tela não pode esperar.
    if (!this.pendentes.size || (this.envios > 0 && !saindo)) return;
    const envio = this.enviarLote(saindo).finally(() => emVoo.delete(envio));
    emVoo.add(envio);
  }

  private async enviarLote(saindo: boolean): Promise<void> {
    clearTimeout(this.relogio);
    this.envios++;
    const lote = [...this.pendentes];
    this.pendentes.clear();
    lote.forEach(([chave]) => this.enviando.add(chave));
    // Sem rede, as novas tentativas não ficam piscando na tela.
    if (this.estado.tipo !== "aparelho") this.mudar({ tipo: "salvando" });

    let falha: unknown;
    await Promise.all(
      lote.map(async ([chave, { registro, campos }]) => {
        try {
          await enviar(registro, campos, saindo ? { keepalive: true } : undefined);
          await local.resolverPendente(chave, campos);
        } catch (erro) {
          falha = erro;
          if (recusado(erro)) return void (await local.resolverPendente(chave, campos));
          const maisNovo = this.pendentes.get(chave);
          this.pendentes.set(chave, { registro, campos: { ...campos, ...maisNovo?.campos } });
        }
      }),
    );
    this.envios--;
    if (!this.envios) this.enviando.clear();

    if (falha) {
      this.mudar(
        semServidor(falha) && this.aSalvoNoAparelho ? { tipo: "aparelho" } : { tipo: "erro", texto: textoDoErro(falha) },
      );
    }
    if (this.pendentes.size) this.agendar(falha ? NOVA_TENTATIVA : ESPERA);
    else if (!falha && this.envios === 0) this.mudar({ tipo: "salvo" });
  }

  private mudar(estado: Estado) {
    this.estado = estado;
    this.ouvintes.forEach((avisar) => avisar());
  }

  ouvir = (avisar: () => void) => {
    this.ouvintes.add(avisar);
    return () => void this.ouvintes.delete(avisar);
  };
  ler = () => this.estado;
  temPendencia = () => this.envios > 0 || this.pendentes.size > 0;
  cuidaDe = (chave: string) => this.pendentes.has(chave) || this.enviando.has(chave);
  /** Fechar agora perderia texto: ainda não chegou ao servidor nem ao aparelho. */
  perderiaTexto = () => this.temPendencia() && (this.gravacoes > 0 || !this.aSalvoNoAparelho);

  abrir() {
    this.emUso = true;
    filas.add(this);
  }
  /** Ao sair da tela, manda o que falta. O que falhar continua no aparelho, e `enviarGuardados` assume. */
  async encerrar() {
    this.emUso = false;
    this.enviarTudo(true);
    await Promise.allSettled([...emVoo, this.ultimaGravacao]);
    // Sem cópia no aparelho, só esta fila tem o texto: ela continua tentando.
    if (this.emUso || (this.temPendencia() && !this.aSalvoNoAparelho)) return;
    clearTimeout(this.relogio);
    filas.delete(this);
  }
}

export function useSalvamento(mensagemId: string) {
  const [fila] = useState(() => new Salvamento(mensagemId));
  const estado = useSyncExternalStore(fila.ouvir, fila.ler);

  useEffect(() => {
    fila.abrir();
    // No celular, trocar de app pode ser o último aviso antes de o sistema encerrar a página.
    const aoEsconder = () => {
      if (document.visibilityState === "hidden") fila.enviarTudo(true);
    };
    const aoFechar = (evento: BeforeUnloadEvent) => {
      if (fila.perderiaTexto()) evento.preventDefault();
    };
    const aoVoltarRede = () => fila.enviarTudo();
    document.addEventListener("visibilitychange", aoEsconder);
    window.addEventListener("beforeunload", aoFechar);
    window.addEventListener("online", aoVoltarRede);
    return () => {
      document.removeEventListener("visibilitychange", aoEsconder);
      window.removeEventListener("beforeunload", aoFechar);
      window.removeEventListener("online", aoVoltarRede);
      void fila.encerrar();
    };
  }, [fila]);

  return { fila, estado };
}
