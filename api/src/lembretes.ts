import * as webpush from "web-push";
import type { Db } from "./db.js";
import { cobrarConfirmacoes, lembrarEscalas } from "./escalas.js";
import { avisarInscritos } from "./eventos.js";
import { lembrarEventos } from "./mural.js";

export interface Inscricao {
  endpoint: string;
  p256dh: string;
  auth: string;
}
export interface Aviso {
  titulo: string;
  corpo: string;
  url: string;
}
type Resultado = "enviado" | "sumiu" | "falhou";
export type Enviar = (inscricao: Inscricao, aviso: Aviso) => Promise<Resultado>;
interface Chaves {
  publicKey: string;
  privateKey: string;
}

interface Devido {
  id: string;
  usuario_id: string;
  mensagem_id: string | null;
  titulo: string;
  local: string;
  inicio: Date;
  fuso: string;
}

/** As chaves identificam este servidor nos serviços de notificação. Trocá-las invalidaria todos os aparelhos. */
async function lerChaves(db: Db): Promise<Chaves> {
  await db.query("INSERT INTO configuracoes (chave, valor) VALUES ('vapid', $1::jsonb) ON CONFLICT DO NOTHING", [
    JSON.stringify(webpush.generateVAPIDKeys()),
  ]);
  const [linha] = await db.query<{ valor: Chaves }>("SELECT valor FROM configuracoes WHERE chave = 'vapid'");
  return linha!.valor;
}

const enviarDeVerdade =
  (chaves: Chaves, contato: string): Enviar =>
  async ({ endpoint, p256dh, auth }, aviso) => {
    try {
      await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(aviso), {
        vapidDetails: { subject: contato, ...chaves },
        TTL: 60 * 60,
        urgency: "high",
        timeout: 10_000,
      });
      return "enviado";
    } catch (erro) {
      const status = erro instanceof webpush.WebPushError ? erro.statusCode : 0;
      if (status === 404 || status === 410) return "sumiu";
      console.error(`Lembrete não entregue: ${status || (erro as Error).message}`);
      return "falhou";
    }
  };

export function quando(inicio: Date, fuso: string) {
  const opcoes = { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" } as const;
  return new Intl.DateTimeFormat("pt-BR", { ...opcoes, timeZone: fuso }).format(inicio);
}

export async function criarLembretes(db: Db, contato: string, enviarFalso?: Enviar) {
  const chaves = await lerChaves(db);
  const enviar = enviarFalso ?? enviarDeVerdade(chaves, contato);

  /** Avisa todos os aparelhos da pessoa e esquece os que cancelaram. */
  async function avisar(usuarioId: string, aviso: Aviso) {
    const inscricoes = await db.query<Inscricao>("SELECT endpoint, p256dh, auth FROM inscricoes_push WHERE usuario_id = $1", [
      usuarioId,
    ]);
    const resultados = await Promise.all(inscricoes.map((i) => enviar(i, aviso)));
    const sumiram = inscricoes.filter((_, i) => resultados[i] === "sumiu").map((i) => i.endpoint);
    if (sumiram.length) await db.query("DELETE FROM inscricoes_push WHERE endpoint = ANY($1::text[])", [sumiram]);
    return {
      enviados: resultados.filter((r) => r === "enviado").length,
      falharam: resultados.filter((r) => r === "falhou").length,
    };
  }

  return {
    chavePublica: chaves.publicKey,
    avisar,

    async inscrever(usuarioId: string, { endpoint, p256dh, auth }: Inscricao) {
      await db.query(
        `INSERT INTO inscricoes_push (endpoint, usuario_id, p256dh, auth) VALUES ($1, $2, $3, $4)
         ON CONFLICT (endpoint) DO UPDATE SET usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth`,
        [endpoint, usuarioId, p256dh, auth],
      );
    },
    async desinscrever(usuarioId: string, endpoint: string) {
      await db.query("DELETE FROM inscricoes_push WHERE endpoint = $1 AND usuario_id = $2", [endpoint, usuarioId]);
    },

    /** Manda o que está na hora. Um lembrete atrasado (servidor desligado) ainda vale enquanto o culto não começou. */
    async enviarDevidos() {
      // Marcar antes de enviar garante que dois processos não mandem o mesmo lembrete.
      const devidos = await db.query<Devido>(
        `UPDATE compromissos SET lembrete_enviado_em = now()
          WHERE lembrete_enviado_em IS NULL AND lembrete_minutos IS NOT NULL AND inicio > now()
            AND inicio - lembrete_minutos * interval '1 minute' <= now()
        RETURNING id, usuario_id, mensagem_id, titulo, local, inicio, fuso`,
      );
      for (const c of devidos) {
        const { enviados, falharam } = await avisar(c.usuario_id, {
          titulo: c.titulo,
          corpo: [quando(c.inicio, c.fuso), c.local].filter(Boolean).join(" · "),
          url: c.mensagem_id ? `/mensagens/${c.mensagem_id}` : "/agenda",
        });
        // Ninguém recebeu por falha passageira: tenta de novo na próxima volta.
        if (!enviados && falharam) await db.query("UPDATE compromissos SET lembrete_enviado_em = NULL WHERE id = $1", [c.id]);
      }
      return devidos.length + (await lembrarEscalas(db, avisar)) + (await cobrarConfirmacoes(db, avisar)) + (await lembrarEventos(db, avisar)) + (await avisarInscritos(db, avisar));
    },
  };
}

export type Lembretes = Awaited<ReturnType<typeof criarLembretes>>;
