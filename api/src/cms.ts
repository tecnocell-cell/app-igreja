import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import { aparencia, conteudo, RESERVADOS, type Aparencia, type Conteudo } from "./esquemasSite.js";
import { FOTOS_PRONTAS, lerFoto, paginasProntas, type FotoPronta } from "./siteProntas.js";
import type { z } from "zod";
import type { edicaoPagina, novaPagina } from "./esquemasSite.js";

/* As páginas, as notícias e as imagens do site. Quem chama já conferiu que a pessoa cuida do site. */

/** Aumente quando o site pronto mudar: as páginas que a igreja ainda não editou recebem o desenho novo, uma vez. */
const VERSAO_DO_SITE = 6;
/** Páginas que nasceram numa versão: chegam também a quem já tinha o site pronto, uma vez. */
const NASCEU_NA_VERSAO: Record<string, number> = { visitante: 6, oracao: 6 };
const ACOLHIDA = "Templo com famílias chegando";
const MAXIMO_DE_IMAGENS = 300;
const MAXIMO_DE_PAGINAS = 500;
/** Por página. As mais antigas saem. */
const MAXIMO_DE_VERSOES = 30;

/** O que o visitante vê antes de alguém abrir o painel pela primeira vez. */
export const INICIO_PADRAO: Conteudo = conteudo.parse({
  titulo: "Início",
  blocos: [
    {
      // Título e texto vazios: o tema mostra o nome da igreja e a apresentação.
      id: "capa", tipo: "capa", rotulo: "Seja bem-vindo",
      botoes: [{ texto: "Horários dos cultos", link: "/site#cultos" }, { texto: "Como chegar", link: "mapa" }],
    },
    { id: "cultos", tipo: "horarios", rotulo: "Venha nos visitar", titulo: "Horários dos cultos" },
    { id: "agenda", tipo: "eventos", rotulo: "Programe-se", titulo: "Próximos eventos", fundo: "alternado", quantidade: 12 },
    { id: "contato", tipo: "contato", rotulo: "Fale conosco", titulo: "Contato" },
  ],
});

export interface PaginaPublica extends Conteudo {
  tipo: "inicio" | "pagina" | "noticia";
  slug: string;
  publicado_em: string | null;
}
export interface PaginaNaLista {
  id: string;
  tipo: PaginaPublica["tipo"];
  slug: string;
  titulo: string;
  no_menu: boolean;
  no_ar: boolean;
  /** Há mudanças salvas que os visitantes ainda não veem. */
  alterada: boolean;
  publicado_em: string | null;
  atualizado_em: string;
}

export interface VersaoDaPagina {
  id: string;
  em: string;
  /** Nulo no que já estava no ar antes de o app guardar versões. */
  autor: string | null;
  blocos: number;
  no_ar: boolean;
}

export const lerAparencia = (guardada: unknown): Aparencia => aparencia.catch(aparencia.parse({})).parse(guardada ?? {});

export async function lerPagina(db: Db, igreja: string, tipo: PaginaPublica["tipo"], slug: string): Promise<PaginaPublica | undefined> {
  const [p] = await db.query<{ publicado: Conteudo; publicado_em: string | null }>(
    "SELECT publicado, publicado_em FROM site_paginas WHERE igreja_id = $1 AND tipo = $2 AND slug = $3 AND publicado IS NOT NULL",
    [igreja, tipo, slug],
  );
  if (p) return { ...p.publicado, tipo, slug, publicado_em: p.publicado_em };
  return tipo === "inicio" ? { ...INICIO_PADRAO, tipo, slug, publicado_em: null } : undefined;
}

export const lerMenu = (db: Db, igreja: string) =>
  db.query<{ slug: string; titulo: string }>(
    `SELECT slug, publicado->>'titulo' AS titulo FROM site_paginas
      WHERE igreja_id = $1 AND tipo = 'pagina' AND no_menu AND publicado IS NOT NULL ORDER BY ordem, criado_em`,
    [igreja],
  );

/** Os endereços das páginas publicadas: um botão que aponta para um rascunho some do site. */
export const lerNoAr = async (db: Db, igreja: string) =>
  (await db.query<{ slug: string }>("SELECT slug FROM site_paginas WHERE igreja_id = $1 AND tipo = 'pagina' AND publicado IS NOT NULL", [igreja])).map((p) => p.slug);

export const lerNoticias = (db: Db, igreja: string, limite = 60) =>
  db.query<{ slug: string; titulo: string; resumo: string; capa: Conteudo["capa"]; publicado_em: string }>(
    `SELECT slug, publicado->>'titulo' AS titulo, publicado->>'resumo' AS resumo, publicado->'capa' AS capa, publicado_em
       FROM site_paginas WHERE igreja_id = $1 AND tipo = 'noticia' AND publicado IS NOT NULL
      ORDER BY publicado_em DESC, id LIMIT $2`,
    [igreja, limite],
  );

export async function lerImagem(db: Db, id: string) {
  const [i] = await db.query<{ dados: Uint8Array; tipo: string }>("SELECT dados, tipo FROM site_imagens WHERE id = $1", [id]);
  return i && { dados: Buffer.from(i.dados), tipo: i.tipo };
}

/** "Quem Somos Nós?" vira "quem-somos-nos". */
export const slugDe = (titulo: string) =>
  titulo.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 70).replace(/^-+|-+$/g, "") || "pagina";

const LISTA = `id, tipo, slug, rascunho->>'titulo' AS titulo, no_menu, publicado IS NOT NULL AS no_ar,
  publicado IS NOT NULL AND publicado <> rascunho AS alterada, publicado_em, atualizado_em`;
const repetido = (e: unknown) => (e as { code?: string }).code === "23505";

/** `autor`: quem está mexendo, para o histórico. Vazio quando é o próprio servidor. */
export function criarCms(db: Db, igreja: string, pastaWeb?: string, autor?: string) {
  const registrar = (ex: Executor, acao: string, detalhes: object = {}) =>
    ex.query("INSERT INTO auditoria (igreja_id, autor_id, acao, detalhes) VALUES ($1, $2, $3, $4::jsonb)", [igreja, autor ?? null, acao, JSON.stringify(detalhes)]);
  const nomeDe = (p: { tipo: string; titulo: string }) => (p.tipo === "inicio" ? "Página inicial" : p.titulo);

  /** Guarda o que foi ao ar. Na primeira vez, guarda também o que estava antes. */
  async function guardarVersao(tx: Executor, id: string, antes: Conteudo | null, dados: Conteudo) {
    const nova = (c: Conteudo, quem: string | null) =>
      tx.query(
        `INSERT INTO site_versoes (pagina_id, conteudo, autor_id)
         SELECT $1, $2::jsonb, $3 WHERE $2::jsonb IS DISTINCT FROM (SELECT conteudo FROM site_versoes WHERE pagina_id = $1 ORDER BY em DESC LIMIT 1)`,
        [id, JSON.stringify(c), quem],
      );
    const [alguma] = await tx.query("SELECT 1 FROM site_versoes WHERE pagina_id = $1 LIMIT 1", [id]);
    if (antes && !alguma) await nova(antes, null);
    await nova(dados, autor ?? null);
    await tx.query("DELETE FROM site_versoes WHERE pagina_id = $1 AND id NOT IN (SELECT id FROM site_versoes WHERE pagina_id = $1 ORDER BY em DESC LIMIT $2)", [id, MAXIMO_DE_VERSOES]);
  }

  /**
   * Cria as páginas prontas que faltam. O que a igreja já escreveu não muda.
   * Com `soUmaVez`, vale para cada versão do site pronto, e página apagada não volta.
   */
  const criarProntas = (soUmaVez = false) =>
    db.tx(async (tx) => {
      // Uma de cada vez: duas telas abertas juntas não criam tudo em dobro.
      const [{ site_versao } = { site_versao: 0 }] = await tx.query<{ site_versao: number }>("SELECT site_versao FROM igrejas WHERE id = $1 FOR UPDATE", [igreja]);
      if (soUmaVez && site_versao >= VERSAO_DO_SITE) return;
      await tx.query("UPDATE igrejas SET site_versao = $2 WHERE id = $1", [igreja, VERSAO_DO_SITE]);
      const ja = await tx.query<{ tipo: string; slug: string }>("SELECT tipo, slug FROM site_paginas WHERE igreja_id = $1", [igreja]);
      const departamentos = await tx.query<{ nome: string }>("SELECT nome FROM departamentos WHERE igreja_id = $1 ORDER BY nome", [igreja]);
      const fotos: Partial<Record<FotoPronta, string>> = {};
      await trocarFotosAntigas(tx);
      for (const nome of FOTOS_PRONTAS) {
        const titulo = nome === "acolhida" ? ACOLHIDA : `Fundo ${nome}`;
        const [guardada] = await tx.query<{ id: string }>("SELECT id FROM site_imagens WHERE igreja_id = $1 AND nome = $2 LIMIT 1", [igreja, titulo]);
        const dados = guardada ? undefined : await lerFoto(pastaWeb, nome);
        const id = guardada?.id ?? (dados && (await novaImagem(titulo, dados, "image/webp", tx)).id);
        if (id) fotos[nome] = id;
      }
      const prontas = paginasProntas(fotos, departamentos.map((d) => d.nome));
      const existe = (p: { tipo: string; slug: string }) => ja.some((x) => x.tipo === p.tipo && x.slug === p.slug);
      // Só a página inicial (que já existia antes das prontas) não quer dizer que a igreja apagou as outras: ela nunca as recebeu.
      const jaRecebeu = prontas.some((p) => p.tipo !== "inicio" && existe(p));
      for (const [i, p] of prontas.entries()) {
        const dados = JSON.stringify(p.conteudo);
        if (existe(p)) {
          // As que ninguém editou ainda recebem o desenho novo; rascunho continua rascunho.
          if (soUmaVez || p.tipo === "inicio") {
            await tx.query(
              `UPDATE site_paginas SET rascunho = $4::jsonb, publicado = CASE WHEN publicado IS NOT NULL THEN $4::jsonb END
                WHERE igreja_id = $1 AND tipo = $2 AND slug = $3 AND atualizado_em = criado_em`,
              [igreja, p.tipo, p.slug, dados],
            );
          }
          continue;
        }
        if (soUmaVez && jaRecebeu && !((NASCEU_NA_VERSAO[p.slug] ?? 0) > site_versao)) continue;
        await tx.query(
          `INSERT INTO site_paginas (igreja_id, tipo, slug, rascunho, publicado, publicado_em, no_menu, ordem)
           VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, CASE WHEN $5::jsonb IS NOT NULL THEN now() END, $6, $7)
           ON CONFLICT DO NOTHING`,
          [igreja, p.tipo, p.slug, dados, p.no_ar ? dados : null, p.no_menu, i],
        );
      }
    });

  /** Duas fotos que o app já trouxe: a das cruzes e a do entardecer escuro. Saem de todas as páginas, até das editadas; o endereço novo evita a cópia guardada no aparelho. */
  async function trocarFotosAntigas(tx: Executor) {
    const antigas = await tx.query<{ id: string }>("SELECT id FROM site_imagens WHERE igreja_id = $1 AND nome IN ('Fundo vinho', 'Fundo entardecer')", [igreja]);
    const dados = antigas.length ? await lerFoto(pastaWeb, "acolhida") : undefined;
    if (!dados) return;
    for (const { id } of antigas) {
      const [nova] = await tx.query<{ id: string }>("UPDATE site_imagens SET id = gen_random_uuid(), nome = $2, dados = $3, tamanho = $4 WHERE id = $1 RETURNING id", [id, ACOLHIDA, dados, dados.length]);
      const trocar = (coluna: string) => `replace(replace(replace(${coluna}::text, $2, $3), 'Três cruzes no alto de um monte ao entardecer', $4), 'O sol se pondo atrás de um monte', $4)::jsonb`;
      await tx.query(`UPDATE site_paginas SET rascunho = ${trocar("rascunho")}, publicado = ${trocar("publicado")} WHERE igreja_id = $1`, [igreja, id, nova!.id, "Famílias chegando a um templo de portas abertas"]);
    }
  }

  async function novaImagem(nome: string, dados: Buffer, tipo: string, ex: Executor = db) {
    const [nova] = await ex.query<{ id: string }>(
      `INSERT INTO site_imagens (igreja_id, nome, tipo, dados, tamanho)
       SELECT $1, $2, $3, $4, $5 WHERE (SELECT count(*) FROM site_imagens WHERE igreja_id = $1) < ${MAXIMO_DE_IMAGENS} RETURNING id`,
      [igreja, nome || "Imagem", tipo, dados, dados.length],
    );
    if (!nova) throw new ErroHttp(400, `O site guarda até ${MAXIMO_DE_IMAGENS} imagens. Apague as que não usa mais.`);
    return nova;
  }

  async function abrir(id: string) {
    const [p] = await db.query<PaginaNaLista & { rascunho: Conteudo; publicado: Conteudo | null }>(
      `SELECT ${LISTA}, rascunho, publicado FROM site_paginas WHERE id = $1 AND igreja_id = $2`,
      [id, igreja],
    );
    if (!p) throw new ErroHttp(404, "Página não encontrada.");
    return p;
  }

  return {
    async listar() {
      await criarProntas(true);
      return db.query<PaginaNaLista>(
        `SELECT ${LISTA} FROM site_paginas WHERE igreja_id = $1
          ORDER BY tipo = 'inicio' DESC, CASE WHEN tipo = 'pagina' THEN ordem END, coalesce(publicado_em, criado_em) DESC, id`,
        [igreja],
      );
    },
    abrir,
    criarProntas: () => criarProntas(),
    preparar: () => criarProntas(true),

    async criar({ tipo, conteudo: dados, no_menu }: z.infer<typeof novaPagina>) {
      const [{ total } = { total: 0 }] = await db.query<{ total: number }>("SELECT count(*)::int AS total FROM site_paginas WHERE igreja_id = $1", [igreja]);
      if (total >= MAXIMO_DE_PAGINAS) throw new ErroHttp(400, "O site chegou ao limite de páginas. Apague as antigas.");
      const partida = slugDe(dados.titulo);
      // Título repetido ganha um número no endereço.
      for (let n = RESERVADOS.includes(partida) ? 2 : 1; ; n++) {
        const [nova] = await db.query<{ id: string }>(
          `INSERT INTO site_paginas (igreja_id, tipo, slug, rascunho, no_menu, ordem)
           VALUES ($1, $2, $3, $4::jsonb, $5, (SELECT coalesce(max(ordem), 0) + 1 FROM site_paginas WHERE igreja_id = $1))
           ON CONFLICT (igreja_id, tipo, slug) DO NOTHING RETURNING id`,
          [igreja, tipo, n === 1 ? partida : `${partida}-${n}`, JSON.stringify(dados), no_menu && tipo === "pagina"],
        );
        if (nova) return nova;
      }
    },

    async salvar(id: string, { conteudo: dados, slug, no_menu, publicar }: z.infer<typeof edicaoPagina>) {
      const antes = await abrir(id);
      const inicio = antes.tipo === "inicio";
      try {
        await db.tx(async (tx) => {
          await tx.query(
            `UPDATE site_paginas SET rascunho = $3::jsonb, slug = $4, no_menu = $5, atualizado_em = now(),
                    publicado = CASE WHEN $6 THEN $3::jsonb ELSE publicado END,
                    publicado_em = CASE WHEN $6 THEN coalesce(publicado_em, now()) ELSE publicado_em END
              WHERE id = $1 AND igreja_id = $2`,
            [id, igreja, JSON.stringify(dados), inicio ? "" : (slug ?? antes.slug), antes.tipo === "pagina" && (no_menu ?? antes.no_menu), publicar],
          );
          if (!publicar) return;
          await guardarVersao(tx, id, antes.publicado, dados);
          await registrar(tx, "site_publicou", { pagina: nomeDe({ tipo: antes.tipo, titulo: dados.titulo }) });
        });
      } catch (e) {
        if (repetido(e)) throw new ErroHttp(409, "Já existe outra página com este endereço.");
        throw e;
      }
      // O menu e o rodapé montados à mão acompanham o endereço novo.
      if (antes.tipo === "pagina" && slug && slug !== antes.slug) {
        await db.query("UPDATE igrejas SET aparencia = replace(aparencia::text, $2, $3)::jsonb WHERE id = $1", [igreja, `"/site/${antes.slug}"`, `"/site/${slug}"`]);
      }
      return abrir(id);
    },

    async tirarDoAr(id: string) {
      const p = await abrir(id);
      if (p.tipo === "inicio") throw new ErroHttp(400, "A página inicial fica sempre no ar.");
      await db.query("UPDATE site_paginas SET publicado = NULL WHERE id = $1 AND igreja_id = $2", [id, igreja]);
      await registrar(db, "site_tirou_do_ar", { pagina: nomeDe(p) });
    },

    async excluir(id: string) {
      const p = await abrir(id);
      if (p.tipo === "inicio") throw new ErroHttp(400, "A página inicial não pode ser excluída.");
      await db.query("DELETE FROM site_paginas WHERE id = $1 AND igreja_id = $2", [id, igreja]);
      await registrar(db, "site_excluiu", { pagina: nomeDe(p) });
    },

    /** O que já foi publicado nesta página, do mais novo para o mais antigo. */
    async versoes(id: string) {
      await abrir(id);
      return db.query<VersaoDaPagina>(
        `SELECT v.id, v.em, coalesce(nullif(u.nome, ''), u.email) AS autor, jsonb_array_length(v.conteudo->'blocos') AS blocos,
                p.publicado IS NOT NULL AND v.em = max(v.em) OVER () AS no_ar
           FROM site_versoes v JOIN site_paginas p ON p.id = v.pagina_id LEFT JOIN usuarios u ON u.id = v.autor_id
          WHERE v.pagina_id = $1 ORDER BY v.em DESC`,
        [id],
      );
    },
    /** O conteúdo guardado. As imagens apagadas desde então saem, para a página não ficar com um buraco. */
    async versao(id: string, versao: string): Promise<Conteudo> {
      await abrir(id);
      const [v] = await db.query<{ conteudo: unknown }>("SELECT conteudo FROM site_versoes WHERE id = $1 AND pagina_id = $2", [versao, id]);
      if (!v) throw new ErroHttp(404, "Esta versão não está mais guardada.");
      const ha = new Set((await db.query<{ id: string }>("SELECT id FROM site_imagens WHERE igreja_id = $1", [igreja])).map((i) => i.id));
      const c = conteudo.parse(v.conteudo);
      const ver = <T extends { id: string } | null>(i: T) => (i && ha.has(i.id) ? i : null);
      return {
        ...c,
        capa: ver(c.capa),
        blocos: c.blocos.map((b) =>
          b.tipo === "capa" || b.tipo === "imagem_texto" ? { ...b, imagem: ver(b.imagem) }
            : b.tipo === "cartoes" ? { ...b, itens: b.itens.map((i) => ({ ...i, imagem: ver(i.imagem) })) }
              : b.tipo === "galeria" ? { ...b, imagens: b.imagens.filter((i) => ha.has(i.id)) } : b),
      };
    },

    /** A ordem das páginas no menu. */
    ordenar: (ids: string[]) =>
      db.query(
        `UPDATE site_paginas p SET ordem = o.n FROM unnest($2::uuid[]) WITH ORDINALITY AS o (id, n)
          WHERE p.id = o.id AND p.igreja_id = $1 AND p.tipo = 'pagina'`,
        [igreja, ids],
      ),

    /** Só muda o que veio: cabeçalho, rodapé e tema são telas diferentes. */
    salvarAparencia: (campos: object) =>
      db.tx(async (tx) => {
        const [ig] = await tx.query<{ aparencia: unknown }>("SELECT aparencia FROM igrejas WHERE id = $1 FOR UPDATE", [igreja]);
        await tx.query("UPDATE igrejas SET aparencia = $2::jsonb WHERE id = $1", [igreja, JSON.stringify(aparencia.parse({ ...lerAparencia(ig?.aparencia), ...campos }))]);
        await registrar(tx, "site_aparencia", { partes: Object.keys(campos) });
      }),

    imagens: () =>
      db.query<{ id: string; nome: string; tamanho: number; criado_em: string; paginas: { id: string; titulo: string }[] }>(
        `SELECT i.id, i.nome, i.tamanho, i.criado_em,
                (SELECT coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'titulo', CASE WHEN p.tipo = 'inicio' THEN 'Página inicial' ELSE p.rascunho->>'titulo' END) ORDER BY p.tipo = 'inicio' DESC, p.ordem), '[]')
                   FROM site_paginas p WHERE p.igreja_id = i.igreja_id
                    AND (strpos(p.rascunho::text, i.id::text) > 0 OR strpos(p.publicado::text, i.id::text) > 0)) AS paginas
           FROM site_imagens i WHERE i.igreja_id = $1 ORDER BY i.criado_em DESC, i.id`,
        [igreja],
      ),

    novaImagem: (nome: string, dados: Buffer, tipo: string) => novaImagem(nome, dados, tipo),
    async renomearImagem(id: string, nome: string) {
      const [i] = await db.query("UPDATE site_imagens SET nome = $3 WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja, nome]);
      if (!i) throw new ErroHttp(404, "Imagem não encontrada.");
    },

    async excluirImagem(id: string) {
      const apagadas = await db.query(
        `DELETE FROM site_imagens i WHERE i.id = $1 AND i.igreja_id = $2
            AND NOT EXISTS (SELECT 1 FROM site_paginas p WHERE p.igreja_id = $2
                             AND (strpos(p.rascunho::text, $1::text) > 0 OR strpos(p.publicado::text, $1::text) > 0)) RETURNING i.id`,
        [id, igreja],
      );
      if (!apagadas.length) throw new ErroHttp(409, "Esta imagem está em uma página. Troque a imagem lá antes de apagar.");
    },
  };
}

/** O site de cada igreja fica pronto sozinho: quando o servidor liga e quando uma igreja é criada. */
export async function prepararSites(db: Db, pastaWeb: string) {
  const igrejas = await db.query<{ id: string }>("SELECT id FROM igrejas WHERE site_versao < $1", [VERSAO_DO_SITE]);
  for (const { id } of igrejas) await criarCms(db, id, pastaWeb).preparar();
}
