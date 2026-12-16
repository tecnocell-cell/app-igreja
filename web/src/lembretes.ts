import { api } from "./api";

/** Notificações deste aparelho. Funcionam com o app fechado, mas dependem do navegador e de HTTPS. */

export type SituacaoLembretes = "ligado" | "desligado" | "bloqueado" | "instalar" | "sem-suporte";

// O iPad se apresenta como Mac; a tela de toque é o que o distingue.
const ehApple = () => /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// `ready` nunca termina se não houver service worker, como no modo de desenvolvimento.
const registro = () => navigator.serviceWorker?.getRegistration();

export async function situacaoLembretes(): Promise<SituacaoLembretes> {
  const reg = await registro();
  if (!reg || !("PushManager" in window) || !("Notification" in window)) return ehApple() ? "instalar" : "sem-suporte";
  if (Notification.permission === "denied") return "bloqueado";
  return Notification.permission === "granted" && (await reg.pushManager.getSubscription()) ? "ligado" : "desligado";
}

function lerChave(base64url: string) {
  const binario = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binario, (c) => c.charCodeAt(0));
}

/** Pede permissão e registra o aparelho. Precisa ser chamada por um toque da pessoa. */
export async function ligarLembretes(chave: string): Promise<SituacaoLembretes> {
  if ((await Notification.requestPermission()) !== "granted") return situacaoLembretes();
  const reg = (await registro())!;
  // Uma inscrição antiga pode ser de outro servidor e não aceitaria esta chave.
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const inscricao = await reg.pushManager
    .subscribe({ userVisibleOnly: true, applicationServerKey: lerChave(chave) })
    .catch(() => {
      throw new Error("O navegador não conseguiu ativar as notificações. Tente de novo.");
    });
  const { p256dh = "", auth = "" } = inscricao.toJSON().keys ?? {};
  try {
    await api.ligarLembretes({ endpoint: inscricao.endpoint, p256dh, auth });
  } catch (erro) {
    // Sem o registro no servidor o aparelho não receberia nada; melhor não parecer ligado.
    await inscricao.unsubscribe();
    throw erro;
  }
  return "ligado";
}

export async function desligarLembretes() {
  const inscricao = await (await registro())?.pushManager?.getSubscription();
  if (!inscricao) return;
  await inscricao.unsubscribe();
  await api.desligarLembretes(inscricao.endpoint);
}
