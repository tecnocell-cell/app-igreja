import type { z } from "zod";
import { acessoDe } from "./acessos.js";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { edicaoDaVisita, edicaoDoConvertido, ETAPAS, MOTIVOS_DE_VISITA, novoConvertido, visitaPastoral } from "./esquemasCuidado.js";
import { hoje } from "./financas.js";
import type { Vinculo } from "./igrejas.js";
import { exigirLugar, lugaresDe, pessoasDoLugar } from "./lugares.js";

/*
 * O cuidado com as pessoas.
 * - Visitas pastorais: só o pastor presidente e quem dirige a congregação. Não aparecem na busca nem na página da pessoa.
 * - Novos convertidos: quem cuida do cadastro vê todos da congregação; o responsável, só os que acompanha.
 */

const NOME = "coalesce(nullif(f.nome_completo, ''), nullif(u.nome, ''), 'Sem nome')";
/** Sem nenhuma anotação por este tempo, o responsável é lembrado. */
export const DIAS_SEM_CONTATO = 14;

interface Quem { id: string; vinculo: Vinculo }
async function exigirPessoa(ex: Executor, igreja: string, congregacao: string, pessoa: string) {
  const [p] = await ex.query("SELECT 1 FROM membros WHERE usuario_id = $1 AND igreja_id = $2 AND congregacao_id = $3 AND situacao <> 'pendente'", [pessoa, igreja, congregacao]);
  if (!p) throw new ErroHttp(404, "Esta pessoa não é desta congregação.");
}

export interface VisitaPastoral {
  id: string; congregacao_id: string; usuario_id: string | null; nome: string; celular: string; endereco: string;
  motivo: (typeof MOTIVOS_DE_VISITA)[number]; prevista: string | null; feita_em: string | null; visitou: string; anotacao: string;
}

export function criarVisitasPastorais(db: Db, quem: Quem) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  const minhas = async () => (await lugaresDe(db, igreja.id, (c, d) => !d && pode.dirige(c))).map(({ id, nome }) => ({ id, nome }));

  async function exigir(id: string) {
    const [v] = await db.query<{ congregacao_id: string; usuario_id: string | null }>("SELECT congregacao_id, usuario_id FROM visitas_pastorais WHERE id = $1 AND igreja_id = $2", [id, igreja.id]);
    if (!v || !pode.dirige(v.congregacao_id)) throw new ErroHttp(404, "Visita não encontrada.");
    return v;
  }
  type Dados = z.output<typeof edicaoDaVisita>;
  const valores = (v: Dados) => [v.usuario_id, v.usuario_id ? "" : v.nome, v.usuario_id ? "" : v.celular, v.usuario_id ? "" : v.endereco, v.motivo, v.prevista, v.feita_em, v.visitou, v.anotacao];
  const inserir = async (tx: Executor, congregacao: string, v: Dados) => {
    const [nova] = await tx.query<{ id: string }>(
      `INSERT INTO visitas_pastorais (igreja_id, congregacao_id, autor_id, usuario_id, nome, celular, endereco, motivo, prevista, feita_em, visitou, anotacao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::date, $10::date, $11, $12) RETURNING id`, [igreja.id, congregacao, quem.id, ...valores(v)]);
    return nova!;
  };
  const marcarProxima = async (tx: Executor, congregacao: string, v: Dados) => {
    if (v.voltar_em) await inserir(tx, congregacao, { ...v, prevista: v.voltar_em, feita_em: null, visitou: "", anotacao: "", voltar_em: null });
  };

  return {
    async listar() {
      const congregacoes = await minhas();
      if (!congregacoes.length) throw new ErroHttp(403, "As visitas pastorais são do pastor presidente e de quem dirige a congregação.");
      const visitas = await db.query<VisitaPastoral>(
        `SELECT v.id, v.congregacao_id, v.usuario_id, CASE WHEN v.usuario_id IS NULL THEN v.nome ELSE ${NOME} END AS nome,
                CASE WHEN v.usuario_id IS NULL THEN v.celular ELSE coalesce(f.celular, '') END AS celular,
                CASE WHEN v.usuario_id IS NULL THEN v.endereco ELSE concat_ws(', ', nullif(f.logradouro, ''), nullif(f.numero, ''), nullif(f.bairro, '')) END AS endereco,
                v.motivo, to_char(v.prevista, 'YYYY-MM-DD') AS prevista, to_char(v.feita_em, 'YYYY-MM-DD') AS feita_em, v.visitou, v.anotacao
           FROM visitas_pastorais v LEFT JOIN usuarios u ON u.id = v.usuario_id LEFT JOIN fichas f ON f.usuario_id = v.usuario_id
          WHERE v.igreja_id = $1 AND v.congregacao_id = ANY($2::uuid[])
          ORDER BY v.feita_em IS NOT NULL, v.feita_em DESC, v.prevista NULLS FIRST, v.criado_em LIMIT 1000`, [igreja.id, congregacoes.map((c) => c.id)]);
      return { visitas, congregacoes };
    },
    async pessoas(c: string) {
      if (!pode.dirige(c)) throw new ErroHttp(403, "Você não dirige esta congregação.");
      return pessoasDoLugar(db, igreja.id, c, null);
    },
    async criar({ congregacao_id, ...v }: z.output<typeof visitaPastoral>) {
      if (!pode.dirige(congregacao_id)) throw new ErroHttp(403, "Você não dirige esta congregação.");
      await exigirLugar(db, igreja.id, congregacao_id, null);
      return db.tx(async (tx) => {
        if (v.usuario_id) await exigirPessoa(tx, igreja.id, congregacao_id, v.usuario_id);
        const nova = await inserir(tx, congregacao_id, v);
        await marcarProxima(tx, congregacao_id, v);
        return nova;
      });
    },
    async editar(id: string, v: Dados) {
      const { congregacao_id, usuario_id } = await exigir(id);
      await db.tx(async (tx) => {
        // Quem mudou de congregação continua na visita antiga.
        if (v.usuario_id && v.usuario_id !== usuario_id) await exigirPessoa(tx, igreja.id, congregacao_id, v.usuario_id);
        await tx.query(
          `UPDATE visitas_pastorais SET usuario_id = $2, nome = $3, celular = $4, endereco = $5, motivo = $6, prevista = $7::date, feita_em = $8::date, visitou = $9, anotacao = $10 WHERE id = $1`, [id, ...valores(v)]);
        await marcarProxima(tx, congregacao_id, v);
      });
    },
    async excluir(id: string) {
      await exigir(id);
      await db.query("DELETE FROM visitas_pastorais WHERE id = $1", [id]);
    },
  };
}

export interface Convertido {
  id: string; congregacao_id: string; usuario_id: string | null; nome: string; celular: string; decidiu_em: string;
  etapa: (typeof ETAPAS)[number]; batizado_em: string | null; responsavel_id: string | null; responsavel: string | null; observacao: string;
  /** Dias desde a última anotação ou, sem nenhuma, desde o cadastro. */
  parado_ha: number;
}
const NOME_DA_ETAPA: Record<(typeof ETAPAS)[number], string> = {
  decisao: "Decisão", discipulado: "Em discipulado", batismo: "Preparando o batismo", membro: "Recebido como membro", encerrado: "Acompanhamento encerrado",
};
const ANDANDO = "c.etapa IN ('decisao', 'discipulado', 'batismo')";
const ULTIMO_PASSO = "coalesce((SELECT max(x.em) FROM convertido_passos x WHERE x.convertido_id = c.id), c.criado_em)";

export function criarConvertidos(db: Db, quem: Quem) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);

  async function exigir(id: string) {
    const [c] = await db.query<{ congregacao_id: string; usuario_id: string | null; visitante_id: string | null; responsavel_id: string | null; etapa: string }>(
      "SELECT congregacao_id, usuario_id, visitante_id, responsavel_id, etapa FROM convertidos WHERE id = $1 AND igreja_id = $2", [id, igreja.id]);
    const cuido = !!c && pode.cuidaCadastro(c.congregacao_id);
    if (!c || (!cuido && c.responsavel_id !== quem.id)) throw new ErroHttp(404, "Cadastro não encontrado.");
    return { ...c, cuido };
  }
  async function exigirEquipe(id: string) {
    const c = await exigir(id);
    if (!c.cuido) throw new ErroHttp(403, "Isto é com a secretaria e com quem dirige a congregação.");
    return c;
  }
  async function exigirAtivo(ex: Executor, congregacao: string, pessoa: string) {
    const [p] = await ex.query("SELECT 1 FROM membros WHERE usuario_id = $1 AND igreja_id = $2 AND congregacao_id = $3 AND situacao = 'ativo'", [pessoa, igreja.id, congregacao]);
    if (!p) throw new ErroHttp(404, "Quem acompanha precisa ser desta congregação.");
  }
  async function semRepetir(ex: Executor, usuario: string, menos: string | null) {
    const [ja] = await ex.query("SELECT 1 FROM convertidos WHERE usuario_id = $1 AND id IS DISTINCT FROM $2::uuid", [usuario, menos]);
    if (ja) throw new ErroHttp(409, "Esta pessoa já está no acompanhamento.");
  }
  const anotar = (ex: Executor, id: string, texto: string) => ex.query("INSERT INTO convertido_passos (convertido_id, autor_id, texto) VALUES ($1, $2, $3)", [id, quem.id, texto]);

  return {
    /** Quem não cuida de nenhum recebe a lista vazia: a página abre para todos, porque o aviso pode chegar antes de o menu mudar. */
    async listar() {
      const congregacoes = (await lugaresDe(db, igreja.id, (c, d) => !d && pode.cuidaCadastro(c))).map(({ id, nome }) => ({ id, nome }));
      const convertidos = await db.query<Convertido>(
        `SELECT c.id, c.congregacao_id, c.usuario_id, c.nome, c.celular, to_char(c.decidiu_em, 'YYYY-MM-DD') AS decidiu_em, c.etapa,
                to_char(c.batizado_em, 'YYYY-MM-DD') AS batizado_em, c.responsavel_id, nullif(${NOME}, 'Sem nome') AS responsavel, c.observacao,
                floor(extract(epoch FROM now() - ${ULTIMO_PASSO}) / 86400)::int AS parado_ha
           FROM convertidos c LEFT JOIN usuarios u ON u.id = c.responsavel_id LEFT JOIN fichas f ON f.usuario_id = c.responsavel_id
          WHERE c.igreja_id = $1 AND (c.congregacao_id = ANY($2::uuid[]) OR c.responsavel_id = $3) ORDER BY c.decidiu_em DESC, c.criado_em DESC LIMIT 1000`,
        [igreja.id, congregacoes.map((c) => c.id), quem.id]);
      return { convertidos, congregacoes };
    },
    async pessoas(c: string) {
      if (!pode.cuidaCadastro(c)) throw new ErroHttp(403, "Você não cuida do cadastro desta congregação.");
      return pessoasDoLugar(db, igreja.id, c, null);
    },
    /** Devolve quem deve ser avisado de que vai acompanhar alguém. */
    async criar(d: z.output<typeof novoConvertido>) {
      if (!pode.cuidaCadastro(d.congregacao_id)) throw new ErroHttp(403, "Você não cuida do cadastro desta congregação.");
      await exigirLugar(db, igreja.id, d.congregacao_id, null);
      const id = await db.tx(async (tx) => {
        if (d.responsavel_id) await exigirAtivo(tx, d.congregacao_id, d.responsavel_id);
        if (d.usuario_id) {
          await exigirPessoa(tx, igreja.id, d.congregacao_id, d.usuario_id);
          await semRepetir(tx, d.usuario_id, null);
        }
        if (d.visitante_id) {
          const [v] = await tx.query("SELECT 1 FROM visitantes WHERE id = $1 AND igreja_id = $2 AND congregacao_id = $3", [d.visitante_id, igreja.id, d.congregacao_id]);
          if (!v) throw new ErroHttp(404, "Visitante não encontrado nesta congregação.");
          if ((await tx.query("SELECT 1 FROM convertidos WHERE visitante_id = $1", [d.visitante_id])).length) throw new ErroHttp(409, "Esta pessoa já está no acompanhamento.");
          await tx.query("UPDATE visitantes SET situacao = 'em_contato' WHERE id = $1 AND situacao = 'novo'", [d.visitante_id]);
        }
        const [novo] = await tx.query<{ id: string }>(
          `INSERT INTO convertidos (igreja_id, congregacao_id, usuario_id, visitante_id, nome, celular, decidiu_em, responsavel_id, observacao)
           VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8, $9) RETURNING id`,
          [igreja.id, d.congregacao_id, d.usuario_id, d.visitante_id, d.nome, d.celular, d.decidiu_em, d.responsavel_id, d.observacao]);
        return novo!.id;
      });
      return { id, avisar: d.responsavel_id && d.responsavel_id !== quem.id ? d.responsavel_id : null };
    },
    async editar(id: string, m: z.output<typeof edicaoDoConvertido>) {
      const c = await exigir(id);
      if (!c.cuido && Object.keys(m).some((k) => k !== "etapa" && k !== "batizado_em")) throw new ErroHttp(403, "O cadastro é corrigido pela secretaria. Você pode mudar a etapa e anotar as conversas.");
      const trocou = !!m.responsavel_id && m.responsavel_id !== c.responsavel_id;
      await db.tx(async (tx) => {
        if (trocou) await exigirAtivo(tx, c.congregacao_id, m.responsavel_id!);
        if (m.usuario_id && m.usuario_id !== c.usuario_id) {
          await exigirPessoa(tx, igreja.id, c.congregacao_id, m.usuario_id);
          await semRepetir(tx, m.usuario_id, id);
        }
        // Os nomes das colunas vêm do esquema, que recusa qualquer outro.
        const nomes = Object.keys(m) as (keyof typeof m)[];
        await tx.query(`UPDATE convertidos SET ${nomes.map((n, i) => `${n} = $${i + 2}`).join(", ")} WHERE id = $1`, [id, ...nomes.map((n) => m[n])]);
        if (m.etapa && m.etapa !== c.etapa) {
          await anotar(tx, id, `Etapa: ${NOME_DA_ETAPA[m.etapa]}.`);
          if (m.etapa === "membro" && c.visitante_id) await tx.query("UPDATE visitantes SET situacao = 'membro' WHERE id = $1", [c.visitante_id]);
        }
      });
      return { avisar: trocou && m.responsavel_id !== quem.id ? m.responsavel_id! : null };
    },
    async passos(id: string) {
      await exigir(id);
      return db.query<{ id: string; texto: string; em: string; autor: string | null }>(
        "SELECT p.id, p.texto, p.em, nullif(u.nome, '') AS autor FROM convertido_passos p LEFT JOIN usuarios u ON u.id = p.autor_id WHERE p.convertido_id = $1 ORDER BY p.em DESC LIMIT 200", [id]);
    },
    async novoPasso(id: string, texto: string) {
      await exigir(id);
      await anotar(db, id, texto);
    },
    async excluir(id: string) {
      await exigirEquipe(id);
      await db.query("DELETE FROM convertidos WHERE id = $1", [id]);
    },
  };
}

/** Quem sai do app ou muda de congregação deixa de acompanhar os outros. O acompanhamento da própria pessoa vai com ela. */
export async function deixarAcompanhamentos(tx: Executor, usuario: string, para: string | null) {
  await tx.query("UPDATE convertidos SET responsavel_id = NULL WHERE responsavel_id = $1", [usuario]);
  if (para) await tx.query("UPDATE convertidos SET congregacao_id = $2, responsavel_id = NULL WHERE usuario_id = $1", [usuario, para]);
}

/** Os números do menu: visitas que já deviam ter sido feitas, convertidos sem ninguém e os meus sem notícia. */
export async function pendenciasDoCuidado(db: Db, quem: Quem, congregacoes: string[]) {
  const pode = acessoDe(quem.id, quem.vinculo);
  const [n] = await db.query<{ visitas: number; convertidos: number }>(
    `SELECT (SELECT count(*)::int FROM visitas_pastorais WHERE congregacao_id = ANY($1::uuid[]) AND feita_em IS NULL AND (prevista IS NULL OR prevista <= $3::date)) AS visitas,
            (SELECT count(*)::int FROM convertidos c WHERE ${ANDANDO} AND ((c.responsavel_id IS NULL AND c.congregacao_id = ANY($2::uuid[]))
               OR (c.responsavel_id = $4 AND ${ULTIMO_PASSO} < now() - interval '${DIAS_SEM_CONTATO} days'))) AS convertidos`,
    [congregacoes.filter(pode.dirige), congregacoes.filter(pode.cuidaCadastro), hoje(), quem.id]);
  return n!;
}

/** O que a igreja guarda sobre a própria pessoa, para a cópia dos dados dela. */
export async function cuidadoComAPessoa(db: Db, usuario: string) {
  return {
    visitas_pastorais: await db.query("SELECT motivo, to_char(prevista, 'YYYY-MM-DD') AS prevista, to_char(feita_em, 'YYYY-MM-DD') AS feita_em, visitou, anotacao FROM visitas_pastorais WHERE usuario_id = $1 ORDER BY criado_em", [usuario]),
    novo_convertido: await db.query(
      `SELECT to_char(c.decidiu_em, 'YYYY-MM-DD') AS decidiu_em, c.etapa, to_char(c.batizado_em, 'YYYY-MM-DD') AS batizado_em, c.observacao,
              (SELECT coalesce(json_agg(json_build_object('texto', p.texto, 'em', p.em) ORDER BY p.em), '[]'::json) FROM convertido_passos p WHERE p.convertido_id = c.id) AS anotacoes
         FROM convertidos c WHERE c.usuario_id = $1`, [usuario]),
    dias_em_que_nao_pode_servir: await db.query("SELECT to_char(de, 'YYYY-MM-DD') AS de, to_char(ate, 'YYYY-MM-DD') AS ate FROM indisponibilidades WHERE usuario_id = $1 ORDER BY de", [usuario]),
  };
}
