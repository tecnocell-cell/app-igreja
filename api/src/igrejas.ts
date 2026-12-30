import { randomInt } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { criarLinkDeSenha } from "./contas.js";
import { deixarAcompanhamentos } from "./cuidado.js";
import { desligarDuasEtapas } from "./duasEtapas.js";
import { tirarDasProximasEscalas } from "./escalas.js";
import { ErroHttp } from "./erros.js";
import { tirarDosProximosEventos } from "./eventos.js";
import { apagarFamiliaDe, levarFamilia } from "./familias.js";
import { temLancamentos } from "./financas.js";
import { salvarFoto, VERSAO_DA_FOTO } from "./fotosDosMembros.js";
import { anotar, corrigir, TERMO_PADRAO, type DadosFicha } from "./fichas.js";

import { acesso, CARGOS, DE_CONGREGACAO, DE_DEPARTAMENTO, GERAIS, type Cargo, type Funcao, type FuncaoAtiva } from "./acessos.js";

export const SITUACOES = ["pendente", "ativo", "bloqueado", "desativado"] as const;
export type Situacao = (typeof SITUACOES)[number];

/** Cada igreja muda a lista depois. A migração 010 usa a mesma. */
export const DEPARTAMENTOS_INICIAIS = [
  "Infantil", "Adolescentes", "Jovens", "Círculo de Oração", "Escola Bíblica Dominical", "Missões",
];

export interface Vinculo {
  igreja: { id: string; nome: string };
  congregacao: { id: string; nome: string };
  cargo: Cargo;
  situacao: Situacao;
  /** Ficha preenchida e termo em vigor aceito. Sem isso, o app lembra a pessoa de completar. */
  ficha_completa: boolean;
  /** Dá aula em alguma turma da Escola Bíblica. */
  ensina: boolean;
  /** Acompanha algum novo convertido. */
  acompanha: boolean;
  funcoes: FuncaoAtiva[];
  /** Os departamentos de que a pessoa participa; `lider` quando lidera o da própria congregação. */
  departamentos: { id: string; nome: string; lider: boolean }[];
}

/** Sem letras e números que se confundem ao ditar ou copiar à mão. */
export function novoCodigo() {
  const alfabeto = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => alfabeto[randomInt(alfabeto.length)]).join("");
}
export const codigoLimpo = (codigo: string) => codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function vinculoDe(ex: Executor, usuarioId: string): Promise<Vinculo | null> {
  const [m] = await ex.query<{ cargo: Cargo; situacao: Situacao; ig: string; ign: string; co: string; con: string; ficha: boolean; ensina: boolean; acompanha: boolean }>(
    `SELECT m.cargo, m.situacao, i.id AS ig, i.nome AS ign, c.id AS co, c.nome AS con,
            EXISTS (SELECT 1 FROM fichas f WHERE f.usuario_id = m.usuario_id AND f.termo_aceito_em >= i.termo_em) AS ficha,
            EXISTS (SELECT 1 FROM ebd_professores p JOIN ebd_turmas t ON t.id = p.turma_id AND t.ativa WHERE p.usuario_id = m.usuario_id) AS ensina,
            EXISTS (SELECT 1 FROM convertidos x WHERE x.responsavel_id = m.usuario_id AND x.etapa IN ('decisao', 'discipulado', 'batismo')) AS acompanha
       FROM membros m JOIN igrejas i ON i.id = m.igreja_id JOIN congregacoes c ON c.id = m.congregacao_id
      WHERE m.usuario_id = $1`,
    [usuarioId],
  );
  if (!m) return null;
  const funcoes = (
    await ex.query<{ id: string; funcao: Funcao; ci: string | null; cn: string | null; di: string | null; dn: string | null }>(
      `SELECT f.id, f.funcao, c.id AS ci, c.nome AS cn, d.id AS di, d.nome AS dn
         FROM funcoes f LEFT JOIN congregacoes c ON c.id = f.congregacao_id LEFT JOIN departamentos d ON d.id = f.departamento_id
        WHERE f.usuario_id = $1 ORDER BY f.criado_em`,
      [usuarioId],
    )
  ).map((f) => ({
    id: f.id,
    funcao: f.funcao,
    congregacao: f.ci ? { id: f.ci, nome: f.cn! } : null,
    departamento: f.di ? { id: f.di, nome: f.dn! } : null,
  }));
  const participa = await ex.query<{ id: string; nome: string }>(
    `SELECT d.id, d.nome FROM membros_departamentos md JOIN departamentos d ON d.id = md.departamento_id
      WHERE md.usuario_id = $1 ORDER BY d.nome`,
    [usuarioId],
  );
  const lidera = (d: string) => funcoes.some((f) => f.funcao === "lider" && f.congregacao?.id === m.co && f.departamento?.id === d);
  // Quem lidera um departamento sem participar dele também o vê na lista.
  const extras = funcoes
    .filter((f) => f.funcao === "lider" && f.congregacao?.id === m.co && !participa.some((d) => d.id === f.departamento!.id))
    .map((f) => f.departamento!);
  const departamentos = [...participa, ...extras].map((d) => ({ ...d, lider: lidera(d.id) })).sort((a, b) => a.nome.localeCompare(b.nome));
  return { igreja: { id: m.ig, nome: m.ign }, congregacao: { id: m.co, nome: m.con }, cargo: m.cargo, situacao: m.situacao, ficha_completa: m.ficha, ensina: m.ensina, acompanha: m.acompanha, funcoes, departamentos };
}

/** Cria a igreja com a sede e os departamentos de sempre. */
export async function criarIgreja(ex: Executor, nome: string, conviteAdmin: string | null = null) {
  const [igreja] = await ex.query<{ id: string }>("INSERT INTO igrejas (nome, convite_admin) VALUES ($1, $2) RETURNING id", [nome, conviteAdmin]);
  const [sede] = await ex.query<{ id: string }>(
    "INSERT INTO congregacoes (igreja_id, nome, sede, convite) VALUES ($1, 'Sede', true, $2) RETURNING id",
    [igreja!.id, novoCodigo()],
  );
  for (const d of DEPARTAMENTOS_INICIAIS) await ex.query("INSERT INTO departamentos (igreja_id, nome) VALUES ($1, $2)", [igreja!.id, d]);
  return { igreja: igreja!.id, sede: sede!.id };
}

/** Para onde o código leva, e o termo que a pessoa aceita ao se cadastrar. O código de administração leva à sede. */
export async function lerConvite(ex: Executor, convite: string) {
  const [c] = await ex.query<{ igreja: string; congregacao: string; termo: string | null }>(
    `SELECT i.nome AS igreja, c.nome AS congregacao, i.termo FROM congregacoes c JOIN igrejas i ON i.id = c.igreja_id
      WHERE c.convite = $1 OR (c.sede AND i.convite_admin = $1)`,
    [codigoLimpo(convite)],
  );
  if (!c) throw new ErroHttp(404, CONVITE_ERRADO);
  return { ...c, termo: c.termo ?? TERMO_PADRAO };
}
const CONVITE_ERRADO = "Código de convite não encontrado. Confira com o pastor da sua congregação.";

/**
 * Liga a conta recém-criada a uma igreja, dentro da mesma transação. A primeira conta do sistema
 * cria a igreja; as outras precisam de um código.
 */
export async function vincularNovaConta(
  tx: Executor,
  usuarioId: string,
  { primeira, convite, igreja }: { primeira: boolean; convite?: string; igreja?: string },
) {
  const entrar = (igrejaId: string, congregacaoId: string, situacao: Situacao) =>
    tx.query("INSERT INTO membros (usuario_id, igreja_id, congregacao_id, situacao) VALUES ($1, $2, $3, $4)", [
      usuarioId, igrejaId, congregacaoId, situacao,
    ]);
  /** Quem abre uma igreja é o pastor presidente dela. */
  const presidir = async (igrejaId: string, sede: string) => {
    await entrar(igrejaId, sede, "ativo");
    await tx.query("UPDATE membros SET cargo = 'Pastor presidente' WHERE usuario_id = $1", [usuarioId]);
    await tx.query("INSERT INTO funcoes (igreja_id, usuario_id, funcao) VALUES ($1, $2, 'presidente')", [igrejaId, usuarioId]);
  };
  if (primeira) {
    const nova = await criarIgreja(tx, igreja || "Minha igreja");
    return presidir(nova.igreja, nova.sede);
  }
  const codigo = codigoLimpo(convite ?? "");
  if (!codigo) throw new ErroHttp(403, "Para criar a conta, peça o código de convite à sua congregação.");
  const [admin] = await tx.query<{ igreja: string; sede: string }>(
    `UPDATE igrejas i SET convite_admin = NULL FROM congregacoes c
      WHERE i.convite_admin = $1 AND c.igreja_id = i.id AND c.sede RETURNING i.id AS igreja, c.id AS sede`,
    [codigo],
  );
  if (admin) return presidir(admin.igreja, admin.sede);
  const [congregacao] = await tx.query<{ id: string; igreja_id: string }>("SELECT id, igreja_id FROM congregacoes WHERE convite = $1", [codigo]);
  if (!congregacao) throw new ErroHttp(404, CONVITE_ERRADO);
  return entrar(congregacao.igreja_id, congregacao.id, "pendente");
}

export interface Pessoa {
  id: string;
  /** null em quem está no cadastro e não usa o app. */
  email: string | null;
  nome: string;
  cargo: Cargo;
  situacao: Situacao;
  congregacao_id: string;
  entrou_em: string;
  departamentos: string[];
  funcoes: { id: string; funcao: Funcao; congregacao_id: string | null; departamento_id: string | null }[];
  /** null enquanto a pessoa não preencheu. */
  ficha: (DadosFicha & { atualizado_em: string }) | null;
  /** Versão da foto; null quando não há. */
  foto: string | null;
  saida_motivo: EdicaoPessoa["motivo_saida"] | null;
  saida_em: string | null;
  /** Usa a entrada em duas etapas. Só o pastor presidente fica sabendo. */
  duas_etapas?: boolean;
}
export interface EdicaoPessoa {
  cargo?: Cargo;
  situacao?: "ativo" | "bloqueado" | "desativado";
  /** Obrigatório para desativar: vai para o rol de membros. */
  motivo_saida?: "transferido" | "desligado" | "falecido" | "a_pedido" | "outro";
  congregacao_id?: string;
  departamentos?: string[];
}
export interface NovaFuncao {
  funcao: Exclude<Funcao, "presidente">;
  congregacao_id: string | null;
  departamento_id: string | null;
}

/** O que a pessoa conectada pode ver e mudar na igreja dela. Só para quem está ativo. */
export function criarAdministracao(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja } = quem.vinculo;
  const pode = acesso({ id: quem.id, congregacao: quem.vinculo.congregacao, funcoes: quem.vinculo.funcoes });
  const exigirPresidente = () => {
    if (!pode.administra) throw new ErroHttp(403, "Só o pastor presidente pode fazer isto.");
  };
  const naoAchou = (o: string) => new ErroHttp(404, `${o} não encontrado.`);
  const nomeRepetido = (erro: unknown, oque: string): never => {
    if ((erro as { code?: string }).code === "23505") throw new ErroHttp(409, `Já existe ${oque} com este nome.`);
    throw erro;
  };
  const registrar = (ex: Executor, acao: string, alvo: string | null, detalhes: object = {}) =>
    ex.query("INSERT INTO auditoria (igreja_id, autor_id, alvo_id, acao, detalhes) VALUES ($1, $2, $3, $4, $5::jsonb)", [
      igreja.id, quem.id, alvo, acao, JSON.stringify(detalhes),
    ]);
  /** A pessoa, se for desta igreja. */
  async function alvoDe(ex: Executor, id: string, travar = false) {
    const [alvo] = await ex.query<{ congregacao_id: string; situacao: Situacao; cargo: Cargo }>(
      `SELECT congregacao_id, situacao, cargo FROM membros WHERE usuario_id = $1 AND igreja_id = $2${travar ? " FOR UPDATE" : ""}`,
      [id, igreja.id],
    );
    const funcoes = alvo ? await ex.query<{ funcao: Funcao }>("SELECT funcao FROM funcoes WHERE usuario_id = $1", [id]) : [];
    // Quem tem função na igreja toda ou dirige uma congregação só é mudado pelo pastor presidente.
    const protegido = funcoes.some((f) => GERAIS.includes(f.funcao) || f.funcao === "dirigente");
    return alvo && { ...alvo, protegido };
  }

  const semConta = async (ex: Executor, id: string) => (await ex.query("SELECT 1 FROM usuarios WHERE id = $1 AND email IS NULL", [id])).length > 0;
  const chaveDoNome = (n: string) => n.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
  /** Os nomes que já estão na congregação, para não cadastrar a mesma pessoa duas vezes. */
  async function nomesDaCongregacao(ex: Executor, congregacao: string) {
    const lista = await ex.query<{ nome: string }>(
      "SELECT coalesce(f.nome_completo, u.nome) AS nome FROM membros m JOIN usuarios u ON u.id = m.usuario_id LEFT JOIN fichas f ON f.usuario_id = m.usuario_id WHERE m.igreja_id = $1 AND m.congregacao_id = $2",
      [igreja.id, congregacao],
    );
    return new Set(lista.map((p) => chaveDoNome(p.nome)));
  }
  async function porNoCadastro(ex: Executor, congregacao: string, cargo: Cargo, ficha: DadosFicha) {
    const [u] = await ex.query<{ id: string }>("INSERT INTO usuarios (nome) VALUES ($1) RETURNING id", [ficha.nome_completo.slice(0, 100)]);
    await ex.query("INSERT INTO membros (usuario_id, igreja_id, congregacao_id, cargo, situacao) VALUES ($1, $2, $3, $4, 'ativo')", [u!.id, igreja.id, congregacao, cargo]);
    await anotar(ex, u!.id, ficha);
    return u!.id;
  }
  async function exigirCadastro(ex: Executor, congregacao: string) {
    if (!pode.cuidaCadastro(congregacao)) throw naoAchou("Congregação");
    const [c] = await ex.query("SELECT 1 FROM congregacoes WHERE id = $1 AND igreja_id = $2", [congregacao, igreja.id]);
    if (!c) throw naoAchou("Congregação");
  }

  return {
    /** Quem não usa o app entra no cadastro pela secretaria, que confirma ter a autorização da pessoa ou do responsável. */
    async cadastrar({ congregacao_id: c, cargo, ficha, repetido }: { congregacao_id: string; cargo: Cargo; ficha: DadosFicha; repetido: boolean }) {
      return db.tx(async (tx) => {
        await exigirCadastro(tx, c);
        if (!repetido && (await nomesDaCongregacao(tx, c)).has(chaveDoNome(ficha.nome_completo))) throw new ErroHttp(409, "Já existe alguém com este nome nesta congregação.");
        const id = await porNoCadastro(tx, c, cargo, ficha);
        await registrar(tx, "cadastro", id, { congregacao: c });
        return { id };
      });
    },
    /** Uma lista inteira. Quem já está na congregação, com o mesmo nome, é pulado. */
    async importar({ congregacao_id: c, pessoas }: { congregacao_id: string; pessoas: { cargo: Cargo; ficha: DadosFicha }[] }) {
      return db.tx(async (tx) => {
        await exigirCadastro(tx, c);
        const nomes = await nomesDaCongregacao(tx, c);
        const pulados: string[] = [];
        let novos = 0;
        for (const { cargo, ficha } of pessoas) {
          const chave = chaveDoNome(ficha.nome_completo);
          if (nomes.has(chave)) { pulados.push(ficha.nome_completo); continue; }
          nomes.add(chave);
          await porNoCadastro(tx, c, cargo, ficha);
          novos++;
        }
        if (novos) await registrar(tx, "importacao", null, { quantos: novos, congregacao: c });
        return { novos, pulados };
      });
    },
    /** Só de quem não tem conta: um cadastro feito por engano, ou a pedido da pessoa. */
    async excluirCadastro(id: string) {
      await db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        if (!alvo || !pode.cuidaCadastro(alvo.congregacao_id)) throw naoAchou("Pessoa");
        if (!(await semConta(tx, id))) throw new ErroHttp(409, "Esta pessoa tem conta no app. Encerre a membresia, ou peça que ela mesma exclua a conta.");
        if (alvo.protegido && !pode.presidente) throw new ErroHttp(403, "Só o pastor presidente apaga o cadastro de quem dirige.");
        await tirarDosProximosEventos(tx, id);
        await apagarFamiliaDe(tx, id);
        await tx.query("DELETE FROM usuarios WHERE id = $1", [id]);
        await registrar(tx, "cadastro_apagado", null, { congregacao: alvo.congregacao_id });
      });
    },
    temConta: async (id: string) => !(await semConta(db, id)),

    async ver() {
      const congregacoes = await db.query<{ id: string; nome: string; sede: boolean; convite?: string; pessoas: number; dirigente: string | null }>(
        `SELECT c.id, c.nome, c.sede, c.convite,
                (SELECT count(*)::int FROM membros m WHERE m.congregacao_id = c.id AND m.situacao = 'ativo') AS pessoas,
                (SELECT coalesce(nullif(u.nome, ''), u.email) FROM funcoes f JOIN usuarios u ON u.id = f.usuario_id
                  WHERE f.congregacao_id = c.id AND f.funcao = 'dirigente') AS dirigente
           FROM congregacoes c WHERE c.igreja_id = $1 ORDER BY c.sede DESC, c.nome`,
        [igreja.id],
      );
      // O código de convite fica com quem cuida do cadastro daquela congregação.
      for (const c of congregacoes) if (!pode.cuidaCadastro(c.id)) delete c.convite;
      const departamentos = await db.query<{ id: string; nome: string; pessoas: number }>(
        `SELECT d.id, d.nome, (SELECT count(*)::int FROM membros_departamentos md WHERE md.departamento_id = d.id) AS pessoas
           FROM departamentos d WHERE d.igreja_id = $1 ORDER BY d.nome`,
        [igreja.id],
      );
      const [{ nome }] = (await db.query<{ nome: string }>("SELECT nome FROM igrejas WHERE id = $1", [igreja.id])) as [{ nome: string }];
      const [presidente] = await db.query<{ nome: string }>(
        `SELECT coalesce(nullif(u.nome, ''), u.email) AS nome FROM funcoes f JOIN usuarios u ON u.id = f.usuario_id
          WHERE f.igreja_id = $1 AND f.funcao = 'presidente'`,
        [igreja.id],
      );
      return { igreja: { id: igreja.id, nome, presidente: presidente?.nome ?? null }, congregacoes, departamentos };
    },

    async renomear(nome: string) {
      exigirPresidente();
      await db.query("UPDATE igrejas SET nome = $2 WHERE id = $1", [igreja.id, nome]);
    },

    async novaCongregacao(nome: string) {
      exigirPresidente();
      const [c] = await db.query<{ id: string }>("INSERT INTO congregacoes (igreja_id, nome, convite) VALUES ($1, $2, $3) RETURNING id", [
        igreja.id, nome, novoCodigo(),
      ]);
      return c!;
    },
    async renomearCongregacao(id: string, nome: string) {
      exigirPresidente();
      const [c] = await db.query("UPDATE congregacoes SET nome = $3 WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja.id, nome]);
      if (!c) throw naoAchou("Congregação");
    },
    async novoConvite(id: string) {
      if (!pode.cuidaCadastro(id)) throw naoAchou("Congregação");
      const [c] = await db.query<{ convite: string }>(
        "UPDATE congregacoes SET convite = $3 WHERE id = $1 AND igreja_id = $2 RETURNING convite",
        [id, igreja.id, novoCodigo()],
      );
      if (!c) throw naoAchou("Congregação");
      return c;
    },
    async excluirCongregacao(id: string) {
      exigirPresidente();
      const [c] = await db.query<{ sede: boolean; pessoas: number }>(
        "SELECT sede, (SELECT count(*)::int FROM membros WHERE congregacao_id = $1) AS pessoas FROM congregacoes WHERE id = $1 AND igreja_id = $2",
        [id, igreja.id],
      );
      if (!c) throw naoAchou("Congregação");
      if (c.sede) throw new ErroHttp(409, "A sede não pode ser excluída.");
      if (c.pessoas) throw new ErroHttp(409, "Passe as pessoas desta congregação para outra antes de excluir.");
      if (await temLancamentos(db, { congregacao: id })) throw new ErroHttp(409, "Esta congregação tem lançamentos nos caixas. O histórico financeiro não pode ser apagado.");
      await db.query("DELETE FROM congregacoes WHERE id = $1", [id]);
    },

    async novoDepartamento(nome: string) {
      exigirPresidente();
      try {
        const [d] = await db.query<{ id: string }>("INSERT INTO departamentos (igreja_id, nome) VALUES ($1, $2) RETURNING id", [igreja.id, nome]);
        return d!;
      } catch (e) {
        return nomeRepetido(e, "um departamento");
      }
    },
    async renomearDepartamento(id: string, nome: string) {
      exigirPresidente();
      try {
        const [d] = await db.query("UPDATE departamentos SET nome = $3 WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja.id, nome]);
        if (!d) throw naoAchou("Departamento");
      } catch (e) {
        nomeRepetido(e, "um departamento");
      }
    },
    async excluirDepartamento(id: string) {
      exigirPresidente();
      if (await temLancamentos(db, { departamento: id })) throw new ErroHttp(409, "Este departamento tem lançamentos nos caixas. O histórico financeiro não pode ser apagado.");
      const [d] = await db.query("DELETE FROM departamentos WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja.id]);
      if (!d) throw naoAchou("Departamento");
    },

    /** O cadastro geral vê todas as congregações; dirigente e secretário, as deles. Os outros, ninguém. */
    async pessoas(): Promise<Pessoa[]> {
      if (!pode.cadastroGeral && !pode.congregacoesDoCadastro.length) {
        throw new ErroHttp(403, "Só a secretaria e quem dirige a congregação veem a lista de pessoas.");
      }
      const filtro = "m.igreja_id = $1 AND ($2::uuid[] IS NULL OR m.congregacao_id = ANY($2::uuid[]))";
      const parametros = [igreja.id, pode.cadastroGeral ? null : pode.congregacoesDoCadastro];
      const pessoas = await db.query<Omit<Pessoa, "departamentos" | "funcoes">>(
        `SELECT u.id, u.email, u.nome, m.cargo, m.situacao, m.congregacao_id, m.entrou_em,
                CASE WHEN f.usuario_id IS NULL THEN NULL ELSE json_build_object(
                  'nome_completo', f.nome_completo, 'celular', f.celular, 'cep', f.cep, 'logradouro', f.logradouro,
                  'numero', f.numero, 'complemento', f.complemento, 'bairro', f.bairro, 'cidade', f.cidade, 'uf', f.uf,
                  'nascimento', to_char(f.nascimento, 'YYYY-MM-DD'), 'estado_civil', f.estado_civil,
                  'batismo', to_char(f.batismo, 'YYYY-MM-DD'), 'membresia', to_char(f.membresia, 'YYYY-MM-DD'),
                  'forma_recepcao', f.forma_recepcao, 'conversao', to_char(f.conversao, 'YYYY-MM-DD'),
                  'igreja_batismo', f.igreja_batismo, 'atualizado_em', f.atualizado_em) END AS ficha,
                m.saida_motivo, to_char(m.saida_em, 'YYYY-MM-DD') AS saida_em, ${VERSAO_DA_FOTO} AS foto
           FROM membros m JOIN usuarios u ON u.id = m.usuario_id LEFT JOIN fichas f ON f.usuario_id = m.usuario_id
           LEFT JOIN fotos_membros foto ON foto.usuario_id = m.usuario_id WHERE ${filtro}
          ORDER BY m.situacao = 'pendente' DESC, coalesce(nullif(u.nome, ''), u.email)`,
        parametros,
      );
      const ligacoes = await db.query<{ usuario_id: string; id: string }>(
        `SELECT md.usuario_id, md.departamento_id AS id FROM membros_departamentos md
           JOIN membros m ON m.usuario_id = md.usuario_id WHERE ${filtro}`,
        parametros,
      );
      const funcoes = await db.query<Pessoa["funcoes"][number] & { usuario_id: string }>(
        `SELECT f.usuario_id, f.id, f.funcao, f.congregacao_id, f.departamento_id FROM funcoes f
           JOIN membros m ON m.usuario_id = f.usuario_id WHERE ${filtro} ORDER BY f.criado_em`,
        parametros,
      );
      const comEtapas = pode.administra
        ? new Set((await db.query<{ id: string }>("SELECT d.usuario_id AS id FROM duas_etapas d JOIN membros m ON m.usuario_id = d.usuario_id WHERE m.igreja_id = $1 AND d.ativa_em IS NOT NULL", [igreja.id])).map((d) => d.id))
        : undefined;
      return pessoas.map((p) => ({
        ...p,
        ...(comEtapas && { duas_etapas: comEtapas.has(p.id) }),
        departamentos: ligacoes.filter((l) => l.usuario_id === p.id).map((l) => l.id),
        funcoes: funcoes.filter((f) => f.usuario_id === p.id).map(({ usuario_id: _, ...f }) => f),
      }));
    },

    async editarPessoa(id: string, mudanca: EdicaoPessoa) {
      const proprio = id === quem.id;
      if (proprio && Object.keys(mudanca).some((c) => c !== "departamentos")) {
        throw new ErroHttp(403, "Peça a outra pessoa da liderança para mudar o seu próprio cadastro.");
      }
      await db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        // Fora do alcance, a pessoa simplesmente não existe para quem pede.
        if (!alvo || (!proprio && !pode.cuidaCadastro(alvo.congregacao_id))) throw naoAchou("Pessoa");
        if (!proprio && alvo.protegido && !pode.presidente && (mudanca.cargo || mudanca.situacao || mudanca.congregacao_id)) {
          throw new ErroHttp(403, "Só o pastor presidente muda o cadastro de quem dirige ou tem função na igreja toda.");
        }
        if (mudanca.situacao && !pode.aprova(alvo.congregacao_id)) throw new ErroHttp(403, "Só quem dirige a congregação aprova ou suspende.");
        if (mudanca.situacao === "ativo" && alvo.situacao === "pendente") {
          const [ficha] = await tx.query("SELECT 1 FROM fichas WHERE usuario_id = $1", [id]);
          if (!ficha) throw new ErroHttp(409, "A pessoa ainda não preencheu a ficha. Aprove depois que ela completar.");
        }
        if (mudanca.motivo_saida && mudanca.situacao !== "desativado") throw new ErroHttp(400, "O motivo vale só para desativar.");
        if (mudanca.situacao === "desativado") {
          if (!mudanca.motivo_saida) throw new ErroHttp(400, "Informe o motivo da saída.");
          if (alvo.situacao === "pendente") throw new ErroHttp(409, "Um pedido de entrada se recusa; não se desativa.");
          // Membresia encerrada: as funções acabam junto. A ficha fica guardada.
          const saem = await tx.query<{ funcao: Funcao }>("DELETE FROM funcoes WHERE usuario_id = $1 RETURNING funcao", [id]);
          if (saem.length) await registrar(tx, "retirada_por_desativacao", id, { funcoes: saem.map((f) => f.funcao) });
        }
        if (mudanca.cargo === "Pastor presidente" && !pode.presidente) throw new ErroHttp(403, "Só o pastor presidente dá este cargo.");
        if (mudanca.congregacao_id && mudanca.congregacao_id !== alvo.congregacao_id) {
          if (!pode.transfere) throw new ErroHttp(403, "Só o pastor presidente ou a secretaria geral trocam alguém de congregação.");
          const [c] = await tx.query("SELECT 1 FROM congregacoes WHERE id = $1 AND igreja_id = $2", [mudanca.congregacao_id, igreja.id]);
          if (!c) throw naoAchou("Congregação");
          // As funções eram da congregação antiga; só as ferramentas de preparo vão junto.
          const saem = await tx.query<{ funcao: Funcao }>(
            `DELETE FROM funcoes WHERE usuario_id = $1 AND congregacao_id IS NOT NULL AND funcao <> 'pregador' RETURNING funcao`,
            [id],
          );
          await tx.query("UPDATE funcoes SET congregacao_id = $2 WHERE usuario_id = $1 AND funcao = 'pregador'", [id, mudanca.congregacao_id]);
          await registrar(tx, "transferencia", id, { de: alvo.congregacao_id, para: mudanca.congregacao_id, funcoes_retiradas: saem.map((f) => f.funcao) });
        }
        await tx.query(
          `UPDATE membros SET cargo = coalesce($2, cargo), situacao = coalesce($3, situacao), congregacao_id = coalesce($4, congregacao_id),
                  saida_motivo = CASE WHEN $3::text IS NULL THEN saida_motivo ELSE $5::text END,
                  saida_em = CASE WHEN $3::text IS NULL THEN saida_em WHEN $5::text IS NULL THEN NULL ELSE current_date END
            WHERE usuario_id = $1`,
          [id, mudanca.cargo ?? null, mudanca.situacao ?? null, mudanca.congregacao_id ?? null, mudanca.motivo_saida ?? null],
        );
        const mudouDeLugar = mudanca.congregacao_id && mudanca.congregacao_id !== alvo.congregacao_id;
        if (mudouDeLugar || (mudanca.situacao && mudanca.situacao !== "ativo")) await tirarDasProximasEscalas(tx, id);
        if (mudouDeLugar || (mudanca.situacao && mudanca.situacao !== "ativo")) await deixarAcompanhamentos(tx, id, mudouDeLugar ? mudanca.congregacao_id! : null);
        if (mudanca.situacao && mudanca.situacao !== "ativo") await tirarDosProximosEventos(tx, id);
        if (mudouDeLugar) await levarFamilia(tx, id, mudanca.congregacao_id!);
        if (mudanca.cargo && mudanca.cargo !== alvo.cargo) await registrar(tx, "cargo", id, { de: alvo.cargo, para: mudanca.cargo });
        if (mudanca.situacao && mudanca.situacao !== alvo.situacao) {
          await registrar(tx, "situacao", id, { de: alvo.situacao, para: mudanca.situacao, motivo: mudanca.motivo_saida ?? null });
        }
        if (mudanca.departamentos) {
          const ids = [...new Set(mudanca.departamentos)];
          const validos = await tx.query<{ id: string }>("SELECT id FROM departamentos WHERE igreja_id = $1 AND id = ANY($2::uuid[])", [igreja.id, ids]);
          if (validos.length !== ids.length) throw naoAchou("Departamento");
          await tx.query("DELETE FROM membros_departamentos WHERE usuario_id = $1", [id]);
          for (const d of ids) await tx.query("INSERT INTO membros_departamentos (usuario_id, departamento_id) VALUES ($1, $2)", [id, d]);
        }
      });
    },

    /** Nomeia alguém para uma função. O alcance tem de bater com a função, e a pessoa, com o lugar. */
    async nomear(id: string, nova: NovaFuncao) {
      const { funcao } = nova;
      const congregacao = GERAIS.includes(funcao) ? null : nova.congregacao_id;
      const departamento = DE_DEPARTAMENTO.includes(funcao) ? nova.departamento_id : null;
      if (DE_CONGREGACAO.includes(funcao) || DE_DEPARTAMENTO.includes(funcao)) {
        if (!congregacao) throw new ErroHttp(400, "Escolha a congregação.");
      }
      if (DE_DEPARTAMENTO.includes(funcao) && !departamento) throw new ErroHttp(400, "Escolha o departamento.");
      if (id === quem.id) throw new ErroHttp(403, "Peça a outra pessoa da liderança para mudar o seu próprio acesso.");
      await db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        if (!alvo || !pode.cuidaCadastro(alvo.congregacao_id)) throw naoAchou("Pessoa");
        if (!pode.nomeia(funcao, congregacao, id)) throw new ErroHttp(403, "Você não pode dar esta função neste lugar.");
        if (alvo.situacao !== "ativo") throw new ErroHttp(409, "Aprove a pessoa antes de dar uma função.");
        if (congregacao && congregacao !== alvo.congregacao_id) {
          throw new ErroHttp(409, "A pessoa é de outra congregação. Transfira-a antes de dar uma função lá.");
        }
        if (departamento) {
          const [d] = await tx.query("SELECT 1 FROM departamentos WHERE id = $1 AND igreja_id = $2", [departamento, igreja.id]);
          if (!d) throw naoAchou("Departamento");
        }
        try {
          await tx.query(
            `INSERT INTO funcoes (igreja_id, usuario_id, funcao, congregacao_id, departamento_id, nomeado_por)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [igreja.id, id, funcao, congregacao, departamento, quem.id],
          );
        } catch (e) {
          if ((e as { code?: string }).code !== "23505") throw e;
          throw new ErroHttp(409, funcao === "dirigente"
            ? "Esta congregação já tem dirigente. Tire a função de quem dirige antes."
            : funcao === "tesoureiro"
              ? "Este departamento já tem tesoureiro nesta congregação. Tire a função do atual antes."
              : "A pessoa já tem esta função.");
        }
        await registrar(tx, "nomeacao", id, { funcao, congregacao, departamento });
      });
    },

    async retirarFuncao(funcaoId: string) {
      await db.tx(async (tx) => {
        const [f] = await tx.query<{ usuario_id: string; funcao: Funcao; congregacao_id: string | null; departamento_id: string | null }>(
          "SELECT usuario_id, funcao, congregacao_id, departamento_id FROM funcoes WHERE id = $1 AND igreja_id = $2",
          [funcaoId, igreja.id],
        );
        const alvo = f && (await alvoDe(tx, f.usuario_id));
        if (!f || !alvo || !pode.cuidaCadastro(alvo.congregacao_id)) throw naoAchou("Função");
        if (f.funcao === "presidente") throw new ErroHttp(403, "Para passar a presidência, use \"Passar a presidência\".");
        if (!pode.nomeia(f.funcao, f.congregacao_id, f.usuario_id)) throw new ErroHttp(403, "Você não pode tirar esta função.");
        await tx.query("DELETE FROM funcoes WHERE id = $1", [funcaoId]);
        await registrar(tx, "retirada", f.usuario_id, { funcao: f.funcao, congregacao: f.congregacao_id, departamento: f.departamento_id });
      });
    },

    /** O pastor presidente passa a presidência; ele continua membro, com o cargo que tinha. */
    async passarPresidencia(id: string) {
      exigirPresidente();
      if (id === quem.id) throw new ErroHttp(409, "Você já é o pastor presidente.");
      await db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        if (!alvo) throw naoAchou("Pessoa");
        if (alvo.situacao !== "ativo") throw new ErroHttp(409, "A pessoa precisa estar com o cadastro ativo.");
        if (await semConta(tx, id)) throw new ErroHttp(409, "Esta pessoa ainda não tem conta no app. Envie o link para ela criar antes.");
        await tx.query("DELETE FROM funcoes WHERE igreja_id = $1 AND funcao = 'presidente'", [igreja.id]);
        await tx.query("INSERT INTO funcoes (igreja_id, usuario_id, funcao, nomeado_por) VALUES ($1, $2, 'presidente', $3)", [igreja.id, id, quem.id]);
        await tx.query("UPDATE membros SET cargo = 'Pastor presidente' WHERE usuario_id = $1", [id]);
        await tx.query("UPDATE membros SET cargo = 'Pastor' WHERE usuario_id = $1 AND cargo = 'Pastor presidente'", [quem.id]);
        await registrar(tx, "presidencia", id, { anterior: quem.id });
      });
    },

    /** A secretaria corrige a ficha de alguém da congregação que cuida. */
    async editarFicha(id: string, dados: DadosFicha) {
      if (id === quem.id) throw new ErroHttp(409, "A sua própria ficha você muda na tela Conta.");
      await db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        if (!alvo || !pode.cuidaCadastro(alvo.congregacao_id)) throw naoAchou("Pessoa");
        if (alvo.protegido && !pode.presidente) throw new ErroHttp(403, "A ficha de quem dirige só o pastor presidente corrige.");
        const mudou = await corrigir(tx, id, dados);
        if (!mudou) throw new ErroHttp(409, "A pessoa ainda não preencheu a ficha.");
        if (mudou.length) await registrar(tx, "ficha", id, { campos: mudou });
      });
    },
    /** A foto é vista por quem cuida do cadastro da pessoa, e por ela mesma. */
    async podeVerFoto(id: string) {
      const alvo = id === quem.id ? undefined : await alvoDe(db, id);
      if (id !== quem.id && (!alvo || !pode.cuidaCadastro(alvo.congregacao_id))) throw naoAchou("Pessoa");
    },
    async mudarFoto(id: string, base64: string | null) {
      if (id === quem.id) return salvarFoto(db, id, base64);
      return db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        if (!alvo || !pode.cuidaCadastro(alvo.congregacao_id)) throw naoAchou("Pessoa");
        if (alvo.protegido && !pode.presidente) throw new ErroHttp(403, "A foto de quem dirige só a própria pessoa ou o pastor presidente muda.");
        const nova = await salvarFoto(tx, id, base64);
        await registrar(tx, base64 ? "foto" : "foto_tirada", id);
        return nova;
      });
    },

    /**
     * Um link para quem esqueceu a senha. Com ele se entra na conta, então só gera quem poderia dar todas as funções
     * que a pessoa já tem: assim ninguém ganha, pela conta de outro, um acesso que não tem.
     */
    async linkDeSenha(id: string, donoDoPulpito?: string) {
      if (id === quem.id) throw new ErroHttp(409, "A sua própria senha você troca na tela Conta.");
      return db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        if (!alvo || !pode.cuidaCadastro(alvo.congregacao_id)) throw naoAchou("Pessoa");
        const funcoes = await tx.query<{ funcao: Funcao; congregacao_id: string | null }>("SELECT funcao, congregacao_id FROM funcoes WHERE usuario_id = $1", [id]);
        if (!funcoes.every((f) => pode.nomeia(f.funcao, f.congregacao_id, id))) {
          throw new ErroHttp(403, "Esta pessoa tem uma função na igreja. Peça o link a quem dirige a congregação ou ao pastor presidente.");
        }
        const [u] = await tx.query<{ email: string | null }>("SELECT email FROM usuarios WHERE id = $1", [id]);
        // A coleção particular é de uma pessoa só, e nem a presidência abre a conta dela.
        if (donoDoPulpito && u!.email === donoDoPulpito.trim().toLowerCase()) throw new ErroHttp(403, "A senha desta conta só é trocada no servidor.");
        await registrar(tx, u!.email ? "link_de_senha" : "link_de_conta", id);
        return { codigo: await criarLinkDeSenha(tx, id) };
      });
    },

    /** Para quem perdeu o celular e os códigos de reserva. Só o pastor presidente, e fica no histórico. */
    async desligarDuasEtapas(id: string, donoDoPulpito?: string) {
      exigirPresidente();
      if (id === quem.id) throw new ErroHttp(409, "As suas duas etapas você muda na tela Conta.");
      await db.tx(async (tx) => {
        const alvo = await alvoDe(tx, id, true);
        if (!alvo) throw naoAchou("Pessoa");
        const [u] = await tx.query<{ email: string | null }>("SELECT email FROM usuarios WHERE id = $1", [id]);
        if (donoDoPulpito && u!.email === donoDoPulpito.trim().toLowerCase()) throw new ErroHttp(403, "A segurança desta conta só é mudada no servidor.");
        if (!(await desligarDuasEtapas(tx, id))) throw new ErroHttp(409, "Esta pessoa não usa a entrada em duas etapas.");
        await registrar(tx, "duas_etapas_tiradas", id);
      });
    },

    /** O termo de consentimento da igreja. Trocar o texto pede um novo aceite de todos. */
    async salvarTermo(texto: string) {
      exigirPresidente();
      await db.tx(async (tx) => {
        await tx.query("UPDATE igrejas SET termo = $2, termo_em = now() WHERE id = $1", [igreja.id, texto]);
        await registrar(tx, "termo", null);
      });
    },

    /** Recusa um pedido de entrada. A conta não tem nada dentro, e sai inteira. */
    async recusar(id: string) {
      const alvo = await alvoDe(db, id);
      if (!alvo || !pode.cuidaCadastro(alvo.congregacao_id)) throw naoAchou("Pessoa");
      if (!pode.aprova(alvo.congregacao_id)) throw new ErroHttp(403, "Só quem dirige a congregação recusa pedidos.");
      if (alvo.situacao !== "pendente") throw new ErroHttp(409, "Só um pedido de entrada pode ser recusado. Para tirar o acesso, suspenda.");
      await db.tx(async (tx) => {
        await registrar(tx, "recusa", null, { usuario: id });
        await tx.query("DELETE FROM usuarios WHERE id = $1", [id]);
      });
    },

    /** O histórico de mudanças. Só o pastor presidente vê. */
    async auditoria() {
      exigirPresidente();
      return db.query<{ acao: string; detalhes: object; em: string; autor: string | null; alvo: string | null }>(
        `SELECT a.acao, a.detalhes, a.em, coalesce(nullif(ua.nome, ''), ua.email) AS autor, coalesce(nullif(ub.nome, ''), ub.email) AS alvo
           FROM auditoria a LEFT JOIN usuarios ua ON ua.id = a.autor_id LEFT JOIN usuarios ub ON ub.id = a.alvo_id
          WHERE a.igreja_id = $1 ORDER BY a.em DESC LIMIT 300`,
        [igreja.id],
      );
    },
  };
}

export { CARGOS };
