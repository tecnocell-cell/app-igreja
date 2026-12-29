import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { RascunhoDeSlide } from "./ia.js";
import type { Importada } from "./importacao.js";

export interface Mensagem {
  id: string;
  titulo: string;
  texto_base: string;
  duracao_minutos: number;
  serie: string;
  criado_em: Date;
  atualizado_em: Date;
}

export interface Topico {
  id: string;
  mensagem_id: string;
  ordem: number;
  titulo: string;
  versiculo_base: string;
  observacao: string;
  aplicacao: string;
  ilustracao: string;
  frase_chave: string;
  notas: string;
  criado_em: Date;
  atualizado_em: Date;
}

export interface Slide {
  id: string;
  mensagem_id: string;
  topico_id: string | null;
  ordem: number;
  titulo: string;
  subtitulo: string;
  texto: string;
  fundo: string;
  imagem: string | null;
  imagem_modo: string;
  criado_em: Date;
  atualizado_em: Date;
}
export type MensagemCompleta = Mensagem & { texto_original: string; topicos: Topico[]; slides: Slide[] };

/** Tópicos e slides são listas ordenadas dentro da mensagem, com as mesmas regras. */
type Lista = "topicos" | "slides";
type Item = Topico | Slide;

const MAXIMO_DE_IMAGENS = 100;

const mensagemNaoEncontrada = () => new ErroHttp(404, "Mensagem não encontrada");
const itemNaoEncontrado = (lista: Lista) =>
  new ErroHttp(404, lista === "topicos" ? "Tópico não encontrado" : "Slide não encontrado");

const COLUNAS_MENSAGEM = "id, titulo, texto_base, duracao_minutos, serie, criado_em, atualizado_em";

type Campos = Record<string, unknown>;

/**
 * Monta "coluna = $n". Os nomes de coluna vêm dos esquemas estritos (esquemas.ts),
 * nunca direto do corpo da requisição.
 */
function atribuicoes(campos: Campos, primeiro: number) {
  const entradas = Object.entries(campos).filter(([, valor]) => valor !== undefined);
  return {
    sql: entradas.map(([coluna], i) => `${coluna} = $${i + primeiro}`).join(", "),
    valores: entradas.map(([, valor]) => valor),
  };
}

function insercao(tabela: string, campos: Campos, retorno = "*") {
  const entradas = Object.entries(campos).filter(([, valor]) => valor !== undefined);
  const colunas = entradas.map(([coluna]) => coluna).join(", ");
  const marcas = entradas.map((_, i) => `$${i + 1}`).join(", ");
  return {
    sql: `INSERT INTO ${tabela} (${colunas}) VALUES (${marcas}) RETURNING ${retorno}`,
    valores: entradas.map(([, valor]) => valor),
  };
}

/** Trava a mensagem para que criar, excluir e reordenar tópicos não se atropelem. */
async function travarMensagem(tx: Executor, id: string, usuarioId: string) {
  const [linha] = await tx.query("SELECT id FROM mensagens WHERE id = $1 AND usuario_id = $2 FOR UPDATE", [id, usuarioId]);
  if (!linha) throw mensagemNaoEncontrada();
}

const tocarMensagem = (tx: Executor, id: string) =>
  tx.query("UPDATE mensagens SET atualizado_em = now() WHERE id = $1", [id]);

const itensDe = <T extends Item>(ex: Executor, lista: Lista, mensagemId: string) =>
  ex.query<T>(`SELECT * FROM ${lista} WHERE mensagem_id = $1 ORDER BY ordem`, [mensagemId]);

async function conferirTopico(ex: Executor, topicoId: unknown, mensagemId: string) {
  if (!topicoId) return;
  const [topico] = await ex.query("SELECT id FROM topicos WHERE id = $1 AND mensagem_id = $2", [topicoId, mensagemId]);
  if (!topico) throw itemNaoEncontrado("topicos");
}

async function conferirImagem(ex: Executor, imagemId: unknown, mensagemId: string) {
  if (!imagemId) return;
  const [imagem] = await ex.query("SELECT id FROM mensagem_imagens WHERE id = $1 AND mensagem_id = $2", [imagemId, mensagemId]);
  if (!imagem) throw new ErroHttp(404, "Imagem não encontrada. Envie de novo.");
}

/** O telão não entra com senha: o identificador, que ninguém adivinha, é o que dá acesso à foto. */
export async function lerImagemDoSlide(db: Db, id: string) {
  const [i] = await db.query<{ dados: Uint8Array; tipo: string }>("SELECT dados, tipo FROM mensagem_imagens WHERE id = $1", [id]);
  return i && { dados: Buffer.from(i.dados), tipo: i.tipo };
}

/** Dados de um só usuário: o que é de outra pessoa se comporta como se não existisse. */
export function criarRepositorio(db: Db, usuarioId: string) {
  function criarItem<T extends Item>(lista: Lista, mensagemId: string, campos: Campos) {
    return db.tx(async (tx) => {
      await travarMensagem(tx, mensagemId, usuarioId);
      await conferirTopico(tx, campos.topico_id, mensagemId);
      await conferirImagem(tx, campos.imagem, mensagemId);
      const [ultimo] = await tx.query<{ ordem: number }>(
        `SELECT coalesce(max(ordem), 0)::int AS ordem FROM ${lista} WHERE mensagem_id = $1`,
        [mensagemId],
      );
      const { sql, valores } = insercao(lista, { ...campos, mensagem_id: mensagemId, ordem: ultimo!.ordem + 1 });
      const [item] = await tx.query<T>(sql, valores);
      await tocarMensagem(tx, mensagemId);
      return item!;
    });
  }

  function editarItem<T extends Item>(lista: Lista, id: string, campos: Campos) {
    return db.tx(async (tx) => {
      if (campos.imagem) {
        // Antes de gravar: uma imagem que não existe quebraria a gravação com um erro sem explicação.
        const [alvo] = await tx.query<Item>(`SELECT * FROM ${lista} WHERE id = $1 AND mensagem_id IN (SELECT id FROM mensagens WHERE usuario_id = $2)`, [id, usuarioId]);
        if (!alvo) throw itemNaoEncontrado(lista);
        await conferirImagem(tx, campos.imagem, alvo.mensagem_id);
      }
      const { sql, valores } = atribuicoes(campos, 3);
      const [item] = await tx.query<T>(
        `UPDATE ${lista} SET ${sql}, atualizado_em = now()
          WHERE id = $1 AND mensagem_id IN (SELECT id FROM mensagens WHERE usuario_id = $2) RETURNING *`,
        [id, usuarioId, ...valores],
      );
      if (!item) throw itemNaoEncontrado(lista);
      await conferirTopico(tx, campos.topico_id, item.mensagem_id);
      await tocarMensagem(tx, item.mensagem_id);
      return item;
    });
  }

  function excluirItem(lista: Lista, id: string) {
    return db.tx(async (tx) => {
      const [alvo] = await tx.query<Item>(`SELECT * FROM ${lista} WHERE id = $1`, [id]);
      if (!alvo) throw itemNaoEncontrado(lista);
      await travarMensagem(tx, alvo.mensagem_id, usuarioId);
      // A ordem pode ter mudado enquanto esperávamos a trava; por isso vem do DELETE.
      const [apagado] = await tx.query<Item>(`DELETE FROM ${lista} WHERE id = $1 RETURNING *`, [id]);
      if (!apagado) throw itemNaoEncontrado(lista);
      await tx.query(`UPDATE ${lista} SET ordem = ordem - 1 WHERE mensagem_id = $1 AND ordem > $2`, [
        apagado.mensagem_id,
        apagado.ordem,
      ]);
      await tocarMensagem(tx, apagado.mensagem_id);
    });
  }

  function reordenar<T extends Item>(lista: Lista, mensagemId: string, ids: string[]) {
    return db.tx(async (tx) => {
      await travarMensagem(tx, mensagemId, usuarioId);
      const atuais = new Set((await itensDe(tx, lista, mensagemId)).map((t) => t.id));
      const pedidos = new Set(ids);
      const mesmos = ids.length === atuais.size && pedidos.size === ids.length && ids.every((i) => atuais.has(i));
      if (!mesmos) throw new ErroHttp(409, "A lista mudou em outro aparelho. Recarregue a mensagem.");
      await tx.query(
        `UPDATE ${lista} t SET ordem = n.ordem::int
           FROM unnest($2::uuid[]) WITH ORDINALITY AS n (id, ordem)
          WHERE t.id = n.id AND t.mensagem_id = $1`,
        [mensagemId, ids],
      );
      await tocarMensagem(tx, mensagemId);
      return itensDe<T>(tx, lista, mensagemId);
    });
  }

  return {
    listarMensagens(busca: string) {
      const padrao = `%${busca.replace(/[\\%_]/g, "\\$&")}%`;
      return db.query<Mensagem & { total_topicos: number; capa: string | null }>(
        `SELECT ${COLUNAS_MENSAGEM}, (SELECT count(*)::int FROM topicos t WHERE t.mensagem_id = m.id) AS total_topicos,
                (SELECT s.fundo FROM slides s WHERE s.mensagem_id = m.id ORDER BY s.ordem LIMIT 1) AS capa
           FROM mensagens m
          WHERE m.usuario_id = $2 AND (m.titulo ILIKE $1 OR m.texto_base ILIKE $1 OR m.serie ILIKE $1)
          ORDER BY m.atualizado_em DESC`,
        [padrao, usuarioId],
      );
    },

    async obterMensagem(id: string): Promise<MensagemCompleta> {
      const [mensagem] = await db.query<Mensagem & { texto_original: string }>(
        `SELECT ${COLUNAS_MENSAGEM}, texto_original FROM mensagens WHERE id = $1 AND usuario_id = $2`,
        [id, usuarioId],
      );
      if (!mensagem) throw mensagemNaoEncontrada();
      return {
        ...mensagem,
        topicos: await itensDe<Topico>(db, "topicos", id),
        slides: await itensDe<Slide>(db, "slides", id),
      };
    },

    async criarMensagem(campos: Campos) {
      const { sql, valores } = insercao("mensagens", { ...campos, usuario_id: usuarioId }, COLUNAS_MENSAGEM);
      const [mensagem] = await db.query<Mensagem>(sql, valores);
      return { ...mensagem!, texto_original: "", topicos: [] as Topico[], slides: [] as Slide[] };
    },

    /** Grava a pregação importada inteira, ou nada. */
    async importarMensagem({ topicos, ...campos }: Importada & { duracao_minutos?: number; esboco?: string }, slides: RascunhoDeSlide[], texto_original: string) {
      const id = await db.tx(async (tx) => {
        const nova = insercao("mensagens", { ...campos, texto_original, usuario_id: usuarioId }, "id");
        const [{ id } = { id: "" }] = await tx.query<{ id: string }>(nova.sql, nova.valores);
        for (const [lista, itens] of [["topicos", topicos], ["slides", slides]] as const) {
          for (const [i, item] of itens.entries()) {
            const { sql, valores } = insercao(lista, { ...item, mensagem_id: id, ordem: i + 1 }, "id");
            await tx.query(sql, valores);
          }
        }
        return id;
      });
      return this.obterMensagem(id);
    },

    /** As mensagens que nasceram de esboços da coleção particular. */
    esbocosUsados() {
      return db.query<{ esboco: string; id: string; titulo: string }>(
        "SELECT esboco, id, titulo FROM mensagens WHERE usuario_id = $1 AND esboco IS NOT NULL ORDER BY criado_em",
        [usuarioId],
      );
    },

    async anotacoesDoPulpito() {
      const linhas = await db.query<{ chave: string; dados: object }>("SELECT chave, dados FROM pulpito_anotacoes WHERE usuario_id = $1", [usuarioId]);
      return Object.fromEntries(linhas.map((l) => [l.chave, l.dados]));
    },

    /** Muda só os campos enviados, para dois aparelhos não apagarem um o que o outro anotou. */
    async anotarNoPulpito(chave: string, campos: object) {
      const [linha] = await db.query<{ dados: object }>(
        `INSERT INTO pulpito_anotacoes (usuario_id, chave, dados) VALUES ($1, $2, jsonb_strip_nulls($3::jsonb))
         ON CONFLICT (usuario_id, chave) DO UPDATE SET dados = jsonb_strip_nulls(pulpito_anotacoes.dados || $3::jsonb)
         RETURNING dados`,
        [usuarioId, chave, JSON.stringify(campos)],
      );
      return linha!.dados;
    },

    async editarMensagem(id: string, campos: Campos) {
      const { sql, valores } = atribuicoes(campos, 3);
      const [mensagem] = await db.query<Mensagem>(
        `UPDATE mensagens SET ${sql}, atualizado_em = now()
          WHERE id = $1 AND usuario_id = $2 RETURNING ${COLUNAS_MENSAGEM}`,
        [id, usuarioId, ...valores],
      );
      if (!mensagem) throw mensagemNaoEncontrada();
      return mensagem;
    },

    async excluirMensagem(id: string) {
      const [linha] = await db.query("DELETE FROM mensagens WHERE id = $1 AND usuario_id = $2 RETURNING id", [
        id,
        usuarioId,
      ]);
      if (!linha) throw mensagemNaoEncontrada();
    },

    criarTopico: (mensagemId: string, campos: Campos) => criarItem<Topico>("topicos", mensagemId, campos),
    editarTopico: (id: string, campos: Campos) => editarItem<Topico>("topicos", id, campos),
    excluirTopico: (id: string) => excluirItem("topicos", id),
    reordenarTopicos: (mensagemId: string, ids: string[]) => reordenar<Topico>("topicos", mensagemId, ids),

    criarSlide: (mensagemId: string, campos: Campos) => criarItem<Slide>("slides", mensagemId, campos),
    editarSlide: (id: string, campos: Campos) => editarItem<Slide>("slides", id, campos),
    excluirSlide: (id: string) => excluirItem("slides", id),
    reordenarSlides: (mensagemId: string, ids: string[]) => reordenar<Slide>("slides", mensagemId, ids),

    novaImagem(mensagemId: string, dados: Buffer, tipo: string) {
      return db.tx(async (tx) => {
        await travarMensagem(tx, mensagemId, usuarioId);
        // As que saíram dos slides há mais de um dia não voltam: abrem espaço para as novas.
        await tx.query(
          `DELETE FROM mensagem_imagens i WHERE i.mensagem_id = $1 AND i.criado_em < now() - interval '1 day'
              AND NOT EXISTS (SELECT 1 FROM slides s WHERE s.imagem = i.id)`,
          [mensagemId],
        );
        const [nova] = await tx.query<{ id: string }>(
          `INSERT INTO mensagem_imagens (mensagem_id, dados, tipo)
           SELECT $1, $2, $3 WHERE (SELECT count(*) FROM mensagem_imagens WHERE mensagem_id = $1) < ${MAXIMO_DE_IMAGENS} RETURNING id`,
          [mensagemId, dados, tipo],
        );
        if (!nova) throw new ErroHttp(400, `Cada mensagem guarda até ${MAXIMO_DE_IMAGENS} imagens.`);
        return nova;
      });
    },

    /** Troca todos os slides de uma vez: ou entram todos os novos, ou ficam os antigos. */
    substituirSlides(mensagemId: string, novos: RascunhoDeSlide[]) {
      return db.tx(async (tx) => {
        await travarMensagem(tx, mensagemId, usuarioId);
        await tx.query("DELETE FROM slides WHERE mensagem_id = $1", [mensagemId]);
        // Um tópico pode ter sido excluído enquanto a IA escrevia.
        const topicos = new Set((await itensDe(tx, "topicos", mensagemId)).map((t) => t.id));
        for (const [i, slide] of novos.entries()) {
          const topico_id = slide.topico_id && topicos.has(slide.topico_id) ? slide.topico_id : null;
          const { sql, valores } = insercao("slides", { ...slide, topico_id, mensagem_id: mensagemId, ordem: i + 1 });
          await tx.query(sql, valores);
        }
        await tocarMensagem(tx, mensagemId);
        return itensDe<Slide>(tx, "slides", mensagemId);
      });
    },

    todasAsMarcacoes() {
      return db.query<{ livro: string; capitulo: number; versiculo: number; cor: string }>(
        "SELECT livro, capitulo, versiculo, cor FROM marcacoes WHERE usuario_id = $1 ORDER BY livro, capitulo, versiculo",
        [usuarioId],
      );
    },

    marcacoesDoCapitulo(livro: string, capitulo: number) {
      return db.query<{ versiculo: number; cor: string }>(
        "SELECT versiculo, cor FROM marcacoes WHERE usuario_id = $1 AND livro = $2 AND capitulo = $3 ORDER BY versiculo",
        [usuarioId, livro, capitulo],
      );
    },

    async marcar(livro: string, capitulo: number, versiculo: number, cor: string) {
      await db.query(
        `INSERT INTO marcacoes (usuario_id, livro, capitulo, versiculo, cor) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (usuario_id, livro, capitulo, versiculo) DO UPDATE SET cor = excluded.cor`,
        [usuarioId, livro, capitulo, versiculo, cor],
      );
    },

    async desmarcar(livro: string, capitulo: number, versiculo: number) {
      await db.query(
        "DELETE FROM marcacoes WHERE usuario_id = $1 AND livro = $2 AND capitulo = $3 AND versiculo = $4",
        [usuarioId, livro, capitulo, versiculo],
      );
    },
  };
}
