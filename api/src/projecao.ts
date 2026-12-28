import { randomInt } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";

type Verso = { numero: number; texto: string };
export type Conteudo =
  | { tipo: "capa" }
  | { tipo: "topico"; topico_id: string }
  | { tipo: "slide"; slide_id: string }
  | { tipo: "versiculo"; referencia: string; versos: Verso[] }
  | Hino
  | Imagem;
/** Uma estrofe ou o coro, como o telão mostra. */
type Hino = { tipo: "hino"; titulo: string; coro: boolean; texto: string };
/** Uma página do panorama da igreja (api/material/panorama), pelo nome do arquivo. */
type Imagem = { tipo: "imagem"; imagem: string; legenda: string };
export interface Estado {
  apagado: boolean;
  conteudo: Conteudo;
}

/** O que o telão recebe. Só entra aqui o que a igreja pode ver: notas e observações nunca saem por este caminho. */
export type Slide =
  | { tipo: "apagado" }
  | { tipo: "capa"; titulo: string; texto_base: string }
  | { tipo: "topico"; titulo: string; versiculo_base: string; frase_chave: string }
  | { tipo: "slide"; titulo: string; subtitulo: string; texto: string; fundo: string; imagem?: string; imagem_modo?: string }
  | { tipo: "versiculo"; referencia: string; versos: Verso[] }
  | Hino
  | Imagem;

interface Linha {
  id: string;
  codigo: string;
  versao: number;
  mensagem_id: string | null;
  topico_atual_id: string | null;
  slide_atual_id: string | null;
  estado: { apagado?: boolean; referencia?: string; versos?: Verso[]; hino?: Omit<Hino, "tipo">; imagem?: Omit<Imagem, "tipo"> };
  capa_titulo: string | null;
  texto_base: string | null;
  titulo: string | null;
  versiculo_base: string | null;
  frase_chave: string | null;
  slide: { titulo: string; subtitulo: string; texto: string; fundo: string; imagem?: string; imagem_modo?: string } | null;
}

const VALIDADE = "interval '12 hours'";
const VALENDO = "s.ativa AND s.expira_em > now()";
const CONSULTA = `
  SELECT s.id, s.codigo, s.versao, s.mensagem_id, s.topico_atual_id, s.slide_atual_id, s.estado,
         m.titulo AS capa_titulo, m.texto_base, t.titulo, t.versiculo_base, t.frase_chave,
         CASE WHEN sl.id IS NOT NULL THEN
           jsonb_build_object('titulo', sl.titulo, 'subtitulo', sl.subtitulo, 'texto', sl.texto, 'fundo', sl.fundo)
             || CASE WHEN sl.imagem IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('imagem', sl.imagem, 'imagem_modo', sl.imagem_modo) END
         END AS slide
    FROM sessoes_projecao s
    LEFT JOIN mensagens m ON m.id = s.mensagem_id
    LEFT JOIN topicos t ON t.id = s.topico_atual_id
    LEFT JOIN slides sl ON sl.id = s.slide_atual_id
   WHERE ${VALENDO}`;

function conteudoDe(l: Linha): Conteudo {
  if (l.estado.hino) return { tipo: "hino", ...l.estado.hino };
  if (l.estado.imagem) return { tipo: "imagem", ...l.estado.imagem };
  if (l.estado.versos) return { tipo: "versiculo", referencia: l.estado.referencia ?? "", versos: l.estado.versos };
  if (l.slide_atual_id) return { tipo: "slide", slide_id: l.slide_atual_id };
  // Se o slide for excluído durante a projeção, o telão passa ao tópico dele.
  return l.topico_atual_id ? { tipo: "topico", topico_id: l.topico_atual_id } : { tipo: "capa" };
}

export function paraTelao(l: Linha): { versao: number; slide: Slide } {
  const conteudo = conteudoDe(l);
  // Sem mensagem, não há capa: a tela fica preta até o primeiro hino.
  const slide: Slide = l.estado.apagado || (conteudo.tipo === "capa" && l.capa_titulo === null)
    ? { tipo: "apagado" }
    : conteudo.tipo === "versiculo" || conteudo.tipo === "hino" || conteudo.tipo === "imagem"
      ? conteudo
      : conteudo.tipo === "slide"
        ? { tipo: "slide", ...l.slide! }
        : conteudo.tipo === "topico"
        ? { tipo: "topico", titulo: l.titulo!, versiculo_base: l.versiculo_base!, frase_chave: l.frase_chave! }
        : { tipo: "capa", titulo: l.capa_titulo!, texto_base: l.texto_base ?? "" };
  return { versao: l.versao, slide };
}

export const paraControle = (l: Linha, telas: number) => ({
  codigo: l.codigo,
  mensagem_id: l.mensagem_id,
  versao: l.versao,
  telas,
  apagado: l.estado.apagado ?? false,
  conteudo: conteudoDe(l),
});

const novoCodigo = () => String(randomInt(1_000_000)).padStart(6, "0");

export function criarProjecoes(db: Db) {
  const doUsuario = async (ex: Executor, usuarioId: string) =>
    (await ex.query<Linha>(`${CONSULTA} AND s.usuario_id = $1`, [usuarioId]))[0];

  return {
    porId: async (id: string) => (await db.query<Linha>(`${CONSULTA} AND s.id = $1`, [id]))[0],
    porCodigo: async (codigo: string) => (await db.query<Linha>(`${CONSULTA} AND s.codigo = $1`, [codigo]))[0],
    doUsuario: (usuarioId: string) => doUsuario(db, usuarioId),

    /** Retoma a projeção da pessoa, trocando a mensagem se for outra, ou cria uma nova. Sem mensagem, só retoma ou cria. */
    iniciar(usuarioId: string, mensagemId: string | null) {
      return db.tx(async (tx) => {
        // Uma por vez, para dois toques não criarem duas projeções.
        await tx.query("SELECT id FROM usuarios WHERE id = $1 FOR UPDATE", [usuarioId]);
        if (mensagemId) {
          const [mensagem] = await tx.query("SELECT id FROM mensagens WHERE id = $1 AND usuario_id = $2", [mensagemId, usuarioId]);
          if (!mensagem) throw new ErroHttp(404, "Mensagem não encontrada");
        }
        await tx.query("UPDATE sessoes_projecao SET ativa = false WHERE ativa AND expira_em <= now()");

        const atual = await doUsuario(tx, usuarioId);
        if (atual && (!mensagemId || atual.mensagem_id === mensagemId)) return atual;
        if (atual) {
          await tx.query(
            `UPDATE sessoes_projecao
                SET mensagem_id = $2, topico_atual_id = NULL, slide_atual_id = NULL, estado = '{}', versao = versao + 1, expira_em = now() + ${VALIDADE}
              WHERE id = $1`,
            [atual.id, mensagemId],
          );
          return (await doUsuario(tx, usuarioId))!;
        }
        for (let i = 0; i < 20; i++) {
          const [criada] = await tx.query(
            `INSERT INTO sessoes_projecao (usuario_id, mensagem_id, codigo, expira_em)
             VALUES ($1, $2, $3, now() + ${VALIDADE}) ON CONFLICT DO NOTHING RETURNING id`,
            [usuarioId, mensagemId, novoCodigo()],
          );
          if (criada) return (await doUsuario(tx, usuarioId))!;
        }
        throw new ErroHttp(503, "Não consegui gerar um código. Tente de novo.");
      });
    },

    async mostrar(usuarioId: string, { apagado, conteudo }: Estado) {
      const slideId = conteudo.tipo === "slide" ? conteudo.slide_id : null;
      const topicoId = conteudo.tipo === "topico" ? conteudo.topico_id : null;
      const estado =
        conteudo.tipo === "versiculo"
          ? { apagado, referencia: conteudo.referencia, versos: conteudo.versos }
          : conteudo.tipo === "hino"
            ? { apagado, hino: { titulo: conteudo.titulo, coro: conteudo.coro, texto: conteudo.texto } }
            : conteudo.tipo === "imagem"
              ? { apagado, imagem: { imagem: conteudo.imagem, legenda: conteudo.legenda } }
              : { apagado };
      const [mudou] = await db.query(
        `UPDATE sessoes_projecao s
            SET slide_atual_id = $4,
                topico_atual_id = coalesce($2, (SELECT topico_id FROM slides WHERE id = $4)),
                estado = $3::jsonb, versao = versao + 1, expira_em = now() + ${VALIDADE}
          WHERE s.usuario_id = $1 AND ${VALENDO}
            AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM topicos t WHERE t.id = $2 AND t.mensagem_id = s.mensagem_id))
            AND ($4::uuid IS NULL OR EXISTS (SELECT 1 FROM slides x WHERE x.id = $4 AND x.mensagem_id = s.mensagem_id))
        RETURNING s.id`,
        [usuarioId, topicoId, JSON.stringify(estado), slideId],
      );
      const linha = await doUsuario(db, usuarioId);
      if (!linha) throw new ErroHttp(404, "A projeção terminou.");
      if (!mudou) throw new ErroHttp(409, "Isto não é da mensagem que está no telão.");
      return linha;
    },

    async encerrar(usuarioId: string) {
      const [linha] = await db.query<{ id: string }>(
        "UPDATE sessoes_projecao SET ativa = false WHERE usuario_id = $1 AND ativa RETURNING id",
        [usuarioId],
      );
      return linha?.id;
    },
  };
}
