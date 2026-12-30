import type { z } from "zod";
import { acessoDe } from "./acessos.js";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import type { intervalo } from "./esquemasRegistros.js";
import { criarFinancas, hoje } from "./financas.js";
import type { Vinculo } from "./igrejas.js";
import { SO_A_PROXIMA, visaoDoMural } from "./mural.js";
import type { Horario } from "./site.js";

/*
 * O que junta as partes do app: a agenda única, a busca, a história de cada pessoa e o resumo de quem dirige.
 * Nada aqui abre dados novos: cada parte entra com a mesma regra da página dela.
 */

export interface ItemDaAgendaGeral {
  tipo: "evento" | "escala" | "pregacao";
  id: string;
  titulo: string;
  inicio: string;
  local: string;
  onde: string;
  /** Na escala, a tarefa de quem está olhando; na pregação, a mensagem. */
  detalhe: string;
  /** O evento tem inscrição, e por isso uma página própria. */
  inscricao: boolean;
}
export interface Achado { tipo: "pessoa" | "visitante" | "familia" | "documento" | "ata" | "bem" | "turma" | "evento" | "mensagem" | "hino"; id: string; titulo: string; detalhe: string; /** O hinário do hino; o número do bem. */ extra: string }

/** Sem acento e em minúsculas, igual no PGlite e no PostgreSQL, sem depender de extensão. */
const liso = (coluna: string) => `translate(lower(${coluna}), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')`;
const alisar = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const NOME = "coalesce(nullif(f.nome_completo, ''), nullif(u.nome, ''), 'Sem nome')";
/** Quantos de cada tipo aparecem na busca. */
const POR_TIPO = 6;

export function criarVisaoGeral(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acessoDe(quem.id, quem.vinculo);
  const congregacoes = () => db.query<{ id: string; nome: string }>("SELECT id, nome FROM congregacoes WHERE igreja_id = $1 ORDER BY sede DESC, nome", [igreja.id]);

  return {
    async agenda({ de, ate }: z.output<typeof intervalo>) {
      const { visivel, parametros } = visaoDoMural(quem);
      const [eventos, escalas, pregacoes, [ig]] = await Promise.all([
        db.query<ItemDaAgendaGeral>(
          `SELECT 'evento' AS tipo, p.id, p.titulo, p.inicio, p.local, coalesce(nullif(concat_ws(' · ', d.nome, c.nome), ''), 'Toda a igreja') AS onde, '' AS detalhe,
                  EXISTS (SELECT 1 FROM eventos_inscricao e WHERE e.publicacao_id = p.id) AS inscricao
             FROM publicacoes p LEFT JOIN congregacoes c ON c.id = p.congregacao_id LEFT JOIN departamentos d ON d.id = p.departamento_id
            WHERE ${visivel} AND p.tipo = 'evento' AND p.inicio >= $5 AND p.inicio < $6 ORDER BY p.inicio LIMIT 300`,
          [...parametros, de, ate],
        ),
        // Só as escalas em que a pessoa está e não recusou: a lista inteira continua na página Escalas.
        db.query<ItemDaAgendaGeral>(
          `SELECT 'escala' AS tipo, e.id, e.titulo, e.inicio, '' AS local, concat_ws(' · ', d.nome, c.nome) AS onde, string_agg(p.tarefa, ', ' ORDER BY p.ordem) AS detalhe, false AS inscricao
             FROM escala_pessoas p JOIN escalas e ON e.id = p.escala_id JOIN congregacoes c ON c.id = e.congregacao_id LEFT JOIN departamentos d ON d.id = e.departamento_id
            WHERE e.igreja_id = $1 AND p.usuario_id = $2 AND p.resposta <> 'recusada' AND e.inicio >= $3 AND e.inicio < $4
            GROUP BY e.id, d.nome, c.nome ORDER BY e.inicio LIMIT 300`,
          [igreja.id, quem.id, de, ate],
        ),
        pode.prepara
          ? db.query<ItemDaAgendaGeral>(
            `SELECT 'pregacao' AS tipo, c.id, c.titulo, c.inicio, c.local, '' AS onde, coalesce(m.titulo, '') AS detalhe, false AS inscricao
               FROM compromissos c LEFT JOIN mensagens m ON m.id = c.mensagem_id WHERE c.usuario_id = $1 AND c.inicio >= $2 AND c.inicio < $3 ORDER BY c.inicio LIMIT 300`,
            [quem.id, de, ate],
          )
          : [],
        db.query<{ horarios: Horario[] | null }>("SELECT site->'horarios' AS horarios FROM igrejas WHERE id = $1", [igreja.id]),
      ]);
      return { itens: [...eventos, ...escalas, ...pregacoes], cultos: ig?.horarios ?? [], publica: pode.presidente || quem.vinculo.funcoes.some((f) => f.funcao === "dirigente" || f.funcao === "lider") };
    },

    async buscar(texto: string): Promise<Achado[]> {
      const termo = alisar(texto);
      const numeros = texto.replace(/\D/g, "");
      const todas = await congregacoes();
      const onde = (regra: (c: string) => boolean) => todas.filter((c) => regra(c.id)).map((c) => c.id);
      const cadastro = onde(pode.cuidaCadastro);
      const visitas = onde(pode.recebe);
      const bens = onde(pode.cuidaDoPatrimonio);
      const { visivel, parametros } = visaoDoMural(quem);
      type Linha = Omit<Achado, "tipo">;
      const procurar = async (tipo: Achado["tipo"], sql: string, valores: unknown[]): Promise<Achado[]> => (await db.query<Linha>(sql, valores)).map((l) => ({ tipo, ...l }));
      const partes = await Promise.all([
        cadastro.length ? procurar("pessoa",
          `SELECT u.id, ${NOME} AS titulo, m.cargo || ' · ' || c.nome || CASE WHEN m.situacao = 'desativado' THEN ' · Membresia encerrada' ELSE '' END AS detalhe, '' AS extra
             FROM membros m JOIN usuarios u ON u.id = m.usuario_id JOIN congregacoes c ON c.id = m.congregacao_id LEFT JOIN fichas f ON f.usuario_id = u.id
            WHERE m.igreja_id = $1 AND m.congregacao_id = ANY($2::uuid[]) AND m.situacao <> 'pendente'
              AND (position($3 in ${liso("concat_ws(' ', u.nome, f.nome_completo, u.email)")}) > 0 OR (length($4) >= 4 AND position($4 in coalesce(f.celular, '')) > 0))
            ORDER BY m.situacao = 'desativado', 2 LIMIT ${POR_TIPO}`, [igreja.id, cadastro, termo, numeros]) : [],
        visitas.length ? procurar("visitante",
          `SELECT v.id, v.nome AS titulo, 'Última visita em ' || to_char(v.ultima_visita, 'DD/MM/YYYY') AS detalhe, '' AS extra FROM visitantes v
            WHERE v.igreja_id = $1 AND v.congregacao_id = ANY($2::uuid[]) AND v.situacao IN ('novo', 'em_contato', 'frequentando')
              AND (position($3 in ${liso("v.nome")}) > 0 OR (length($4) >= 4 AND position($4 in v.celular) > 0))
            ORDER BY v.ultima_visita DESC LIMIT ${POR_TIPO}`, [igreja.id, visitas, termo, numeros]) : [],
        cadastro.length ? procurar("familia",
          `SELECT x.id, x.nome AS titulo, c.nome AS detalhe, '' AS extra FROM familias x JOIN congregacoes c ON c.id = x.congregacao_id
            WHERE x.igreja_id = $1 AND x.congregacao_id = ANY($2::uuid[]) AND position($3 in ${liso("x.nome")}) > 0 ORDER BY x.nome LIMIT ${POR_TIPO}`, [igreja.id, cadastro, termo]) : [],
        cadastro.length ? procurar("documento",
          `SELECT d.id, d.nome AS titulo, d.numero || '/' || d.ano || CASE WHEN d.cancelado_em IS NULL THEN '' ELSE ' · Cancelado' END AS detalhe, d.tipo AS extra FROM documentos d
            WHERE d.igreja_id = $1 AND d.congregacao_id = ANY($2::uuid[]) AND (position($3 in ${liso("d.nome")}) > 0 OR d.numero || '/' || d.ano = $3)
            ORDER BY d.ano DESC, d.numero DESC LIMIT ${POR_TIPO}`, [igreja.id, cadastro, termo]) : [],
        cadastro.length ? procurar("ata",
          `SELECT a.id, a.titulo, to_char(a.data, 'DD/MM/YYYY') || CASE WHEN a.numero IS NULL THEN ' · Rascunho' ELSE ' · Nº ' || a.numero END AS detalhe, '' AS extra FROM atas a
            WHERE a.igreja_id = $1 AND a.congregacao_id = ANY($2::uuid[]) AND (position($3 in ${liso("a.titulo")}) > 0 OR (length($3) >= 4 AND position($3 in ${liso("a.texto")}) > 0))
            ORDER BY a.data DESC LIMIT ${POR_TIPO}`, [igreja.id, cadastro, termo]) : [],
        bens.length ? procurar("bem",
          `SELECT b.id, b.nome AS titulo, concat_ws(' · ', 'Nº ' || b.numero, nullif(b.local, ''), c.nome) AS detalhe, b.numero::text AS extra FROM patrimonio b JOIN congregacoes c ON c.id = b.congregacao_id
            WHERE b.igreja_id = $1 AND b.congregacao_id = ANY($2::uuid[]) AND b.baixa_em IS NULL AND position($3 in ${liso("b.nome")}) > 0 ORDER BY b.numero LIMIT ${POR_TIPO}`, [igreja.id, bens, termo]) : [],
        procurar("turma",
          `SELECT t.id, t.nome AS titulo, c.nome AS detalhe, '' AS extra FROM ebd_turmas t JOIN congregacoes c ON c.id = t.congregacao_id
            WHERE t.igreja_id = $1 AND (t.congregacao_id = ANY($2::uuid[]) OR EXISTS (SELECT 1 FROM ebd_professores p WHERE p.turma_id = t.id AND p.usuario_id = $4))
              AND position($3 in ${liso("t.nome")}) > 0 ORDER BY t.ativa DESC, t.nome LIMIT ${POR_TIPO}`, [igreja.id, onde(pode.cuidaDaEscola), termo, quem.id]),
        procurar("evento",
          `SELECT p.id, p.titulo, to_char(p.inicio AT TIME ZONE p.fuso, 'DD/MM/YYYY') AS detalhe,
                  CASE WHEN EXISTS (SELECT 1 FROM eventos_inscricao e WHERE e.publicacao_id = p.id) THEN 'inscricao' ELSE to_char(p.inicio AT TIME ZONE p.fuso, 'YYYY-MM-DD') END AS extra
             FROM publicacoes p WHERE ${visivel} AND p.tipo = 'evento' AND ${SO_A_PROXIMA} AND position($5 in ${liso("p.titulo")}) > 0 ORDER BY p.inicio DESC LIMIT ${POR_TIPO}`, [...parametros, termo]),
        pode.prepara ? procurar("mensagem",
          `SELECT id, titulo, texto_base AS detalhe, '' AS extra FROM mensagens WHERE usuario_id = $1 AND position($2 in ${liso("concat_ws(' ', titulo, texto_base)")}) > 0
            ORDER BY atualizado_em DESC LIMIT ${POR_TIPO}`, [quem.id, termo]) : [],
        procurar("hino",
          `SELECT h.id, h.titulo, concat_ws(' · ', h.numero, x.nome) AS detalhe, x.id::text AS extra FROM hinos h JOIN hinarios x ON x.id = h.hinario_id
            WHERE x.igreja_id = $1 AND (position($2 in ${liso("h.titulo")}) > 0 OR h.numero::text = $2) ORDER BY h.numero LIMIT ${POR_TIPO}`, [igreja.id, termo]),
      ]);
      return partes.flat();
    },

    /** O que a pessoa viveu na igreja. Contribuições e pedidos de oração ficam de fora: cada um tem a sua regra, mais fechada. */
    async historia(id: string) {
      const [p] = await db.query<{ congregacao_id: string; desde: string }>(
        "SELECT congregacao_id, to_char(entrou_em, 'YYYY-MM-DD') AS desde FROM membros WHERE usuario_id = $1 AND igreja_id = $2", [id, igreja.id]);
      if (!p || !pode.cuidaCadastro(p.congregacao_id)) throw new ErroHttp(404, "Pessoa não encontrada.");
      const minhas = (await congregacoes()).filter((c) => pode.cuidaCadastro(c.id)).map((c) => c.id);
      const [familia, [presenca], ultimas, turmas, escalas, documentos] = await Promise.all([
        db.query(
          `SELECT fa.id, fa.nome, q.usuario_id, q.parentesco, CASE WHEN q.usuario_id IS NULL THEN q.nome ELSE ${NOME} END AS pessoa
             FROM familia_pessoas eu JOIN familias fa ON fa.id = eu.familia_id JOIN familia_pessoas q ON q.familia_id = fa.id
             LEFT JOIN usuarios u ON u.id = q.usuario_id LEFT JOIN fichas f ON f.usuario_id = q.usuario_id
            WHERE eu.usuario_id = $1 AND fa.congregacao_id = ANY($2::uuid[]) ORDER BY q.ordem`, [id, minhas]),
        // Conta desde que a pessoa entrou, e só as reuniões da congregação inteira.
        db.query<{ reunioes: number; veio: number }>(
          `SELECT count(*)::int AS reunioes, (count(*) FILTER (WHERE veio))::int AS veio FROM (
             SELECT r.data, EXISTS (SELECT 1 FROM reuniao_presentes x WHERE x.reuniao_id = r.id AND x.usuario_id = $1) AS veio
               FROM reunioes r WHERE r.congregacao_id = $2 AND r.departamento_id IS NULL AND r.data > $3::date - 90 AND r.data <= $3::date) t
            WHERE veio OR data >= $4::date`, [id, p.congregacao_id, hoje(), p.desde]),
        db.query(
          `SELECT r.id, r.titulo, to_char(r.data, 'YYYY-MM-DD') AS data, coalesce(d.nome, '') AS departamento FROM reuniao_presentes x JOIN reunioes r ON r.id = x.reuniao_id
             LEFT JOIN departamentos d ON d.id = r.departamento_id WHERE x.usuario_id = $1 AND r.congregacao_id = ANY($2::uuid[]) ORDER BY r.data DESC, r.criado_em DESC LIMIT 5`, [id, minhas]),
        db.query(
          `SELECT t.id, t.nome, a.saiu_em IS NULL AND t.ativa AS atual,
                  (SELECT count(*)::int FROM ebd_aulas x WHERE x.turma_id = t.id AND ((a.entrou_em <= x.data AND (a.saiu_em IS NULL OR a.saiu_em > x.data))
                     OR EXISTS (SELECT 1 FROM ebd_presencas q WHERE q.aula_id = x.id AND q.aluno_id = a.id))) AS aulas,
                  (SELECT count(*)::int FROM ebd_presencas q WHERE q.aluno_id = a.id) AS presencas
             FROM ebd_alunos a JOIN ebd_turmas t ON t.id = a.turma_id WHERE a.usuario_id = $1 AND t.congregacao_id = ANY($2::uuid[]) ORDER BY 3 DESC, t.nome`, [id, minhas]),
        db.query(
          `SELECT e.id, e.titulo, e.inicio, x.tarefa, x.resposta, coalesce(d.nome, '') AS departamento FROM escala_pessoas x JOIN escalas e ON e.id = x.escala_id
             LEFT JOIN departamentos d ON d.id = e.departamento_id WHERE x.usuario_id = $1 AND e.congregacao_id = ANY($2::uuid[]) ORDER BY e.inicio DESC LIMIT 8`, [id, minhas]),
        db.query(
          `SELECT id, tipo, numero, ano, to_char(data, 'YYYY-MM-DD') AS data, cancelado_em IS NOT NULL AS cancelado FROM documentos
            WHERE usuario_id = $1 AND congregacao_id = ANY($2::uuid[]) ORDER BY ano DESC, numero DESC LIMIT 20`, [id, minhas]),
      ]);
      return { familia, presenca: presenca!, ultimas, turmas, escalas, documentos };
    },

    /** Para o Início de quem dirige: o pastor presidente vê a igreja toda; o dirigente, a congregação dele. */
    async resumo() {
      const minhas = (await congregacoes()).filter((c) => pode.dirige(c.id));
      if (!minhas.length) throw new ErroHttp(403, "O resumo é de quem dirige a congregação.");
      const ids = minhas.map((c) => c.id);
      const dia = hoje();
      const [[n], aniversarios] = await Promise.all([
        db.query<{ membros: number; novos: number; visitantes: number; sem_contato: number; reunioes: number; media: number | null; media_antes: number | null }>(
          `WITH r AS (SELECT x.data, x.visitantes + x.outros + (SELECT count(*) FROM reuniao_presentes p WHERE p.reuniao_id = x.id) AS total
                        FROM reunioes x WHERE x.congregacao_id = ANY($1::uuid[]) AND x.departamento_id IS NULL AND x.data > $2::date - 60 AND x.data <= $2::date)
           SELECT (SELECT count(*)::int FROM membros WHERE congregacao_id = ANY($1::uuid[]) AND situacao = 'ativo') AS membros,
                  (SELECT count(*)::int FROM membros WHERE congregacao_id = ANY($1::uuid[]) AND situacao = 'ativo' AND entrou_em > $2::date - 30) AS novos,
                  (SELECT count(*)::int FROM visitantes WHERE congregacao_id = ANY($1::uuid[]) AND ultima_visita > $2::date - 30) AS visitantes,
                  (SELECT count(*)::int FROM visitantes WHERE congregacao_id = ANY($1::uuid[]) AND situacao = 'novo') AS sem_contato,
                  (SELECT count(*)::int FROM r WHERE data > $2::date - 30) AS reunioes,
                  (SELECT round(avg(total))::int FROM r WHERE data > $2::date - 30) AS media,
                  (SELECT round(avg(total))::int FROM r WHERE data <= $2::date - 30) AS media_antes`, [ids, dia]),
        // Quem nasceu em 29 de fevereiro aparece no dia 1º de março quando o ano não tem o dia 29.
        db.query<{ id: string; nome: string; data: string }>(
          `SELECT u.id, ${NOME} AS nome, to_char(d.dia, 'YYYY-MM-DD') AS data
             FROM generate_series($2::date::timestamp, $2::date::timestamp + interval '6 days', interval '1 day') AS d(dia)
             JOIN fichas f ON to_char(f.nascimento, 'MM-DD') = to_char(d.dia, 'MM-DD')
                  OR (to_char(f.nascimento, 'MM-DD') = '02-29' AND to_char(d.dia, 'MM-DD') = '03-01' AND to_char(d.dia - interval '1 day', 'MM-DD') = '02-28')
             JOIN membros m ON m.usuario_id = f.usuario_id AND m.situacao = 'ativo' JOIN usuarios u ON u.id = f.usuario_id
            WHERE m.congregacao_id = ANY($1::uuid[]) ORDER BY d.dia, 2 LIMIT 30`, [ids, dia]),
      ]);
      const financas = criarFinancas(db, quem);
      const mes = dia.slice(0, 7);
      const totais: Awaited<ReturnType<typeof financas.consolidado>>["total"][] = [];
      // O presidente recebe a igreja inteira de uma vez, já sem contar em dobro o que passou de um caixa a outro.
      for (const alvo of pode.financasGerais ? [null] : ids) totais.push((await financas.consolidado(mes, alvo)).total);
      const soma = (c: "entradas" | "saidas" | "saldo_final") => totais.reduce((t, x) => t + x[c], 0);
      return {
        lugar: pode.presidente ? igreja.nome : minhas.map((c) => c.nome).join(", "),
        ...n!, aniversarios, caixa: { mes, entradas: soma("entradas"), saidas: soma("saidas"), saldo: soma("saldo_final") },
      };
    },
  };
}
