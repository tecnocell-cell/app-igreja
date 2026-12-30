import type { z } from "zod";
import type { Db } from "./db.js";
import { acessoDe } from "./acessos.js";
import { ErroHttp } from "./erros.js";
import type { edicaoVisitante, novoVisitante, visitanteDoSite } from "./esquemasConvivencia.js";
import type { Vinculo } from "./igrejas.js";
import { exigirLugar, lugaresDe } from "./lugares.js";

export interface Visitante {
  id: string;
  congregacao_id: string;
  nome: string;
  celular: string;
  bairro: string;
  como_conheceu: string;
  convidado_por: string;
  observacao: string;
  situacao: "novo" | "em_contato" | "frequentando" | "membro" | "encerrado";
  responsavel_id: string | null;
  responsavel: string | null;
  primeira_visita: string;
  ultima_visita: string;
  visitas: number;
  do_site: boolean;
  /** Quando alguém falou com a pessoa pela última vez. */
  ultimo_contato: string | null;
}

/** Quem cuida do cadastro da congregação e a recepção dela. */
export function criarVisitantes(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);

  async function exigir(id: string) {
    const [v] = await db.query<{ congregacao_id: string }>("SELECT congregacao_id FROM visitantes WHERE id = $1 AND igreja_id = $2", [id, igreja.id]);
    if (!v || !pode.recebe(v.congregacao_id)) throw new ErroHttp(404, "Visitante não encontrado.");
    return v;
  }
  const anotar = (id: string, texto: string) => db.query("INSERT INTO visitante_contatos (visitante_id, autor_id, texto) VALUES ($1, $2, $3)", [id, quem.id, texto]);

  return {
    async listar() {
      const lugares = (await lugaresDe(db, igreja.id, (c, d) => !d && pode.recebe(c))).map(({ id, nome }) => ({ id, nome }));
      if (!lugares.length) throw new ErroHttp(403, "Os visitantes ficam com a recepção, a secretaria e quem dirige a congregação.");
      const visitantes = await db.query<Visitante>(
        `SELECT v.id, v.congregacao_id, v.nome, v.celular, v.bairro, v.como_conheceu, v.convidado_por, v.observacao, v.situacao, v.responsavel_id,
                nullif(u.nome, '') AS responsavel, to_char(v.primeira_visita, 'YYYY-MM-DD') AS primeira_visita,
                to_char(v.ultima_visita, 'YYYY-MM-DD') AS ultima_visita, v.visitas, v.do_site,
                (SELECT max(c.em) FROM visitante_contatos c WHERE c.visitante_id = v.id AND c.autor_id IS NOT NULL) AS ultimo_contato
           FROM visitantes v LEFT JOIN usuarios u ON u.id = v.responsavel_id
          WHERE v.igreja_id = $1 AND v.congregacao_id = ANY($2::uuid[])
          ORDER BY v.ultima_visita DESC, v.criado_em DESC LIMIT 10000`,
        [igreja.id, lugares.map((l) => l.id)],
      );
      return { visitantes, congregacoes: lugares };
    },

    async criar(v: z.infer<typeof novoVisitante>) {
      if (!pode.recebe(v.congregacao_id)) throw new ErroHttp(403, "Você não cadastra visitantes nesta congregação.");
      await exigirLugar(db, igreja.id, v.congregacao_id, null);
      const [ja] = v.celular ? await db.query<{ nome: string }>("SELECT nome FROM visitantes WHERE congregacao_id = $1 AND celular = $2 LIMIT 1", [v.congregacao_id, v.celular]) : [];
      if (ja) throw new ErroHttp(409, `Este celular já é de ${ja.nome}. Abra o cadastro e toque em "Veio de novo".`);
      const [novo] = await db.query<{ id: string }>(
        `INSERT INTO visitantes (igreja_id, congregacao_id, nome, celular, bairro, como_conheceu, convidado_por, observacao, primeira_visita, ultima_visita)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9) RETURNING id`,
        [igreja.id, v.congregacao_id, v.nome, v.celular, v.bairro, v.como_conheceu, v.convidado_por, v.observacao, v.visita],
      );
      return novo!;
    },

    async editar(id: string, m: z.infer<typeof edicaoVisitante>) {
      await exigir(id);
      const { cuido, ...campos } = m;
      const nomes = Object.keys(campos) as (keyof typeof campos)[];
      // Os nomes das colunas vêm do esquema, que recusa qualquer outro.
      const mudancas = nomes.map((n, i) => `${n} = $${i + 2}`);
      const valores: unknown[] = nomes.map((n) => campos[n]);
      if (cuido !== undefined) {
        mudancas.push(`responsavel_id = $${valores.length + 2}`);
        valores.push(cuido ? quem.id : null);
      }
      await db.query(`UPDATE visitantes SET ${mudancas.join(", ")} WHERE id = $1`, [id, ...valores]);
    },

    async voltou(id: string, data: string) {
      await exigir(id);
      const [v] = await db.query(
        `UPDATE visitantes SET visitas = visitas + 1, ultima_visita = greatest(ultima_visita, $2::date), primeira_visita = least(primeira_visita, $2::date)
          WHERE id = $1 AND ultima_visita <> $2::date RETURNING id`,
        [id, data],
      );
      if (!v) throw new ErroHttp(409, "A visita deste dia já está registrada.");
    },

    async contatos(id: string) {
      await exigir(id);
      return db.query<{ id: string; texto: string; em: string; autor: string | null }>(
        `SELECT c.id, c.texto, c.em, nullif(u.nome, '') AS autor FROM visitante_contatos c LEFT JOIN usuarios u ON u.id = c.autor_id
          WHERE c.visitante_id = $1 ORDER BY c.em DESC LIMIT 200`,
        [id],
      );
    },
    async novoContato(id: string, texto: string) {
      await exigir(id);
      await anotar(id, texto);
      await db.query("UPDATE visitantes SET situacao = 'em_contato' WHERE id = $1 AND situacao = 'novo'", [id]);
    },

    /** Apaga tudo o que a igreja guardou da pessoa. No histórico fica só que alguém foi apagado. */
    async excluir(id: string) {
      const { congregacao_id } = await exigir(id);
      if (!pode.cuidaCadastro(congregacao_id)) throw new ErroHttp(403, "Só a secretaria e quem dirige a congregação apagam um visitante.");
      await db.tx(async (tx) => {
        await tx.query("DELETE FROM visitantes WHERE id = $1", [id]);
        await tx.query("INSERT INTO auditoria (igreja_id, autor_id, acao, detalhes) VALUES ($1, $2, 'visitante_excluido', $3::jsonb)", [igreja.id, quem.id, JSON.stringify({ congregacao: congregacao_id })]);
      });
    },
  };
}

// ── Pelo site, sem conta ────────────────────────────────────────────────────

export const congregacoesDoSite = (db: Db, igreja: string) =>
  db.query<{ id: string; nome: string }>("SELECT id, nome FROM congregacoes WHERE igreja_id = $1 ORDER BY sede DESC, nome", [igreja]);

/** A congregação escolhida no formulário ou, sem escolha, a sede. */
export async function congregacaoDoFormulario(db: Db, igreja: string, escolhida: string | null) {
  const lista = await congregacoesDoSite(db, igreja);
  const c = escolhida ? lista.find((x) => x.id === escolhida) : lista[0];
  if (!c) throw new ErroHttp(404, "Congregação não encontrada.");
  return c;
}

/** Quanto o site aceita num dia. Protege o banco de quem enviar formulários sem parar, de vários endereços. */
const MAXIMO_POR_DIA = 300;
export async function conferirVolume(db: Db, igreja: string, tabela: "visitantes" | "pedidos_oracao") {
  const doSite = tabela === "visitantes" ? "do_site" : "autor_id IS NULL";
  const [t] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${tabela} WHERE igreja_id = $1 AND ${doSite} AND criado_em > now() - interval '1 day'`, [igreja]);
  if (t!.n >= MAXIMO_POR_DIA) throw new ErroHttp(429, "Recebemos muitos envios hoje. Tente de novo amanhã ou fale com a igreja.");
}

export async function visitanteChegou(db: Db, igreja: string, v: z.infer<typeof visitanteDoSite>) {
  const congregacao = await congregacaoDoFormulario(db, igreja, v.congregacao_id);
  await conferirVolume(db, igreja, "visitantes");
  const [ja] = v.celular
    ? await db.query<{ id: string }>("SELECT id FROM visitantes WHERE congregacao_id = $1 AND celular = $2 ORDER BY criado_em LIMIT 1", [congregacao.id, v.celular])
    : [];
  if (ja) {
    // Quem preenche de novo não muda o cadastro que já existe: qualquer um poderia digitar o celular de outra pessoa.
    await db.query(
      `UPDATE visitantes SET visitas = visitas + CASE WHEN ultima_visita < $2::date THEN 1 ELSE 0 END, ultima_visita = greatest(ultima_visita, $2::date) WHERE id = $1`,
      [ja.id, v.visita],
    );
    const recado = v.recado && `: “${v.recado}”`;
    await db.query(
      `INSERT INTO visitante_contatos (visitante_id, texto)
       SELECT $1, $2 WHERE (SELECT count(*) FROM visitante_contatos WHERE visitante_id = $1 AND autor_id IS NULL AND em > now() - interval '1 day') < 3`,
      [ja.id, `Preencheu o formulário do site de novo, com o nome ${v.nome}${recado}`],
    );
    return { congregacao, novo: false };
  }
  await db.query(
    `INSERT INTO visitantes (igreja_id, congregacao_id, nome, celular, bairro, como_conheceu, observacao, primeira_visita, ultima_visita, do_site)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, true)`,
    [igreja, congregacao.id, v.nome, v.celular, v.bairro, v.como_conheceu, v.recado, v.visita],
  );
  return { congregacao, novo: true };
}
