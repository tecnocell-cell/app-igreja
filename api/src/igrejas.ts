import { randomInt } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";

/** Em ordem: cada papel pode tudo o que os anteriores podem. */
export const PAPEIS = ["membro", "pregador", "pastor", "admin"] as const;
export type Papel = (typeof PAPEIS)[number];
export const SITUACOES = ["pendente", "ativo", "bloqueado"] as const;
export type Situacao = (typeof SITUACOES)[number];
export const nivel = (papel: Papel) => PAPEIS.indexOf(papel);

/** Cada igreja muda a lista depois. A migração 010 usa a mesma. */
export const DEPARTAMENTOS_INICIAIS = [
  "Infantil", "Adolescentes", "Jovens", "Círculo de Oração", "Escola Bíblica Dominical", "Missões",
];

export interface Vinculo {
  igreja: { id: string; nome: string };
  congregacao: { id: string; nome: string };
  papel: Papel;
  situacao: Situacao;
  departamentos: { id: string; nome: string; lider: boolean }[];
}

/** Sem letras e números que se confundem ao ditar ou copiar à mão. */
export function novoCodigo() {
  const alfabeto = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => alfabeto[randomInt(alfabeto.length)]).join("");
}
export const codigoLimpo = (codigo: string) => codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function vinculoDe(ex: Executor, usuarioId: string): Promise<Vinculo | null> {
  const [m] = await ex.query<{ papel: Papel; situacao: Situacao; ig: string; ign: string; co: string; con: string }>(
    `SELECT m.papel, m.situacao, i.id AS ig, i.nome AS ign, c.id AS co, c.nome AS con
       FROM membros m JOIN igrejas i ON i.id = m.igreja_id JOIN congregacoes c ON c.id = m.congregacao_id
      WHERE m.usuario_id = $1`,
    [usuarioId],
  );
  if (!m) return null;
  const departamentos = await ex.query<Vinculo["departamentos"][number]>(
    `SELECT d.id, d.nome, md.lider FROM membros_departamentos md JOIN departamentos d ON d.id = md.departamento_id
      WHERE md.usuario_id = $1 ORDER BY d.nome`,
    [usuarioId],
  );
  return { igreja: { id: m.ig, nome: m.ign }, congregacao: { id: m.co, nome: m.con }, papel: m.papel, situacao: m.situacao, departamentos };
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

/**
 * Liga a conta recém-criada a uma igreja, dentro da mesma transação. A primeira conta do sistema
 * cria a igreja; as outras precisam de um código.
 */
export async function vincularNovaConta(
  tx: Executor,
  usuarioId: string,
  { primeira, convite, igreja }: { primeira: boolean; convite?: string; igreja?: string },
) {
  const entrar = (igrejaId: string, congregacaoId: string, papel: Papel, situacao: Situacao) =>
    tx.query("INSERT INTO membros (usuario_id, igreja_id, congregacao_id, papel, situacao) VALUES ($1, $2, $3, $4, $5)", [
      usuarioId, igrejaId, congregacaoId, papel, situacao,
    ]);
  if (primeira) {
    const nova = await criarIgreja(tx, igreja || "Minha igreja");
    return entrar(nova.igreja, nova.sede, "admin", "ativo");
  }
  const codigo = codigoLimpo(convite ?? "");
  if (!codigo) throw new ErroHttp(403, "Para criar a conta, peça o código de convite à sua congregação.");
  const [admin] = await tx.query<{ igreja: string; sede: string }>(
    `UPDATE igrejas i SET convite_admin = NULL FROM congregacoes c
      WHERE i.convite_admin = $1 AND c.igreja_id = i.id AND c.sede RETURNING i.id AS igreja, c.id AS sede`,
    [codigo],
  );
  if (admin) return entrar(admin.igreja, admin.sede, "admin", "ativo");
  const [congregacao] = await tx.query<{ id: string; igreja_id: string }>("SELECT id, igreja_id FROM congregacoes WHERE convite = $1", [codigo]);
  if (!congregacao) throw new ErroHttp(404, "Código de convite não encontrado. Confira com o pastor da sua congregação.");
  return entrar(congregacao.igreja_id, congregacao.id, "membro", "pendente");
}

export interface Pessoa {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
  situacao: Situacao;
  congregacao_id: string;
  entrou_em: string;
  departamentos: { id: string; lider: boolean }[];
}
export interface EdicaoPessoa {
  papel?: Papel;
  situacao?: "ativo" | "bloqueado";
  congregacao_id?: string;
  departamentos?: { id: string; lider: boolean }[];
}

/** O que a pessoa conectada pode ver e mudar na igreja dela. Só para quem está ativo. */
export function criarAdministracao(db: Db, quem: { id: string; vinculo: Vinculo }) {
  const { igreja, congregacao, papel } = quem.vinculo;
  const admin = papel === "admin";
  const cuida = (congregacaoId: string) => admin || (papel === "pastor" && congregacaoId === congregacao.id);
  const exigirAdmin = () => {
    if (!admin) throw new ErroHttp(403, "Só a administração da igreja pode fazer isto.");
  };
  const naoAchou = (o: string) => new ErroHttp(404, `${o} não encontrado.`);
  const nomeRepetido = (erro: unknown, oque: string): never => {
    if ((erro as { code?: string }).code === "23505") throw new ErroHttp(409, `Já existe ${oque} com este nome.`);
    throw erro;
  };

  return {
    async ver() {
      const congregacoes = await db.query<{ id: string; nome: string; sede: boolean; convite?: string; pessoas: number }>(
        `SELECT c.id, c.nome, c.sede, c.convite, (SELECT count(*)::int FROM membros m WHERE m.congregacao_id = c.id AND m.situacao = 'ativo') AS pessoas
           FROM congregacoes c WHERE c.igreja_id = $1 ORDER BY c.sede DESC, c.nome`,
        [igreja.id],
      );
      // O código só aparece para quem pode aprovar a entrada.
      for (const c of congregacoes) if (!cuida(c.id)) delete c.convite;
      const departamentos = await db.query<{ id: string; nome: string; pessoas: number }>(
        `SELECT d.id, d.nome, (SELECT count(*)::int FROM membros_departamentos md WHERE md.departamento_id = d.id) AS pessoas
           FROM departamentos d WHERE d.igreja_id = $1 ORDER BY d.nome`,
        [igreja.id],
      );
      const [{ nome }] = (await db.query<{ nome: string }>("SELECT nome FROM igrejas WHERE id = $1", [igreja.id])) as [{ nome: string }];
      return { igreja: { id: igreja.id, nome }, congregacoes, departamentos };
    },

    async renomear(nome: string) {
      exigirAdmin();
      await db.query("UPDATE igrejas SET nome = $2 WHERE id = $1", [igreja.id, nome]);
    },

    async novaCongregacao(nome: string) {
      exigirAdmin();
      const [c] = await db.query<{ id: string }>("INSERT INTO congregacoes (igreja_id, nome, convite) VALUES ($1, $2, $3) RETURNING id", [
        igreja.id, nome, novoCodigo(),
      ]);
      return c!;
    },
    async renomearCongregacao(id: string, nome: string) {
      exigirAdmin();
      const [c] = await db.query("UPDATE congregacoes SET nome = $3 WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja.id, nome]);
      if (!c) throw naoAchou("Congregação");
    },
    async novoConvite(id: string) {
      if (!cuida(id)) throw new ErroHttp(403, "Só o pastor desta congregação ou a administração podem trocar o código.");
      const [c] = await db.query<{ convite: string }>(
        "UPDATE congregacoes SET convite = $3 WHERE id = $1 AND igreja_id = $2 RETURNING convite",
        [id, igreja.id, novoCodigo()],
      );
      if (!c) throw naoAchou("Congregação");
      return c;
    },
    async excluirCongregacao(id: string) {
      exigirAdmin();
      const [c] = await db.query<{ sede: boolean; pessoas: number }>(
        "SELECT sede, (SELECT count(*)::int FROM membros WHERE congregacao_id = $1) AS pessoas FROM congregacoes WHERE id = $1 AND igreja_id = $2",
        [id, igreja.id],
      );
      if (!c) throw naoAchou("Congregação");
      if (c.sede) throw new ErroHttp(409, "A sede não pode ser excluída.");
      if (c.pessoas) throw new ErroHttp(409, "Passe as pessoas desta congregação para outra antes de excluir.");
      await db.query("DELETE FROM congregacoes WHERE id = $1", [id]);
    },

    async novoDepartamento(nome: string) {
      exigirAdmin();
      try {
        const [d] = await db.query<{ id: string }>("INSERT INTO departamentos (igreja_id, nome) VALUES ($1, $2) RETURNING id", [igreja.id, nome]);
        return d!;
      } catch (e) {
        return nomeRepetido(e, "um departamento");
      }
    },
    async renomearDepartamento(id: string, nome: string) {
      exigirAdmin();
      try {
        const [d] = await db.query("UPDATE departamentos SET nome = $3 WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja.id, nome]);
        if (!d) throw naoAchou("Departamento");
      } catch (e) {
        nomeRepetido(e, "um departamento");
      }
    },
    async excluirDepartamento(id: string) {
      exigirAdmin();
      const [d] = await db.query("DELETE FROM departamentos WHERE id = $1 AND igreja_id = $2 RETURNING id", [id, igreja.id]);
      if (!d) throw naoAchou("Departamento");
    },

    /** A administração vê a igreja toda; o pastor, a congregação dele. */
    async pessoas(): Promise<Pessoa[]> {
      if (!admin && papel !== "pastor") throw new ErroHttp(403, "Só o pastor e a administração veem a lista de pessoas.");
      const filtro = admin ? "m.igreja_id = $1" : "m.congregacao_id = $1";
      const pessoas = await db.query<Omit<Pessoa, "departamentos">>(
        `SELECT u.id, u.email, u.nome, m.papel, m.situacao, m.congregacao_id, m.entrou_em
           FROM membros m JOIN usuarios u ON u.id = m.usuario_id WHERE ${filtro}
          ORDER BY m.situacao = 'pendente' DESC, coalesce(nullif(u.nome, ''), u.email)`,
        [admin ? igreja.id : congregacao.id],
      );
      const ligacoes = await db.query<{ usuario_id: string; id: string; lider: boolean }>(
        `SELECT md.usuario_id, md.departamento_id AS id, md.lider FROM membros_departamentos md
           JOIN membros m ON m.usuario_id = md.usuario_id WHERE ${filtro}`,
        [admin ? igreja.id : congregacao.id],
      );
      return pessoas.map((p) => ({
        ...p,
        departamentos: ligacoes.filter((l) => l.usuario_id === p.id).map(({ id, lider }) => ({ id, lider })),
      }));
    },

    async editarPessoa(id: string, mudanca: EdicaoPessoa) {
      const so = Object.keys(mudanca);
      if (id === quem.id && so.some((c) => c !== "departamentos")) {
        throw new ErroHttp(403, "Peça a outra pessoa da liderança para mudar o seu próprio acesso.");
      }
      await db.tx(async (tx) => {
        const [alvo] = await tx.query<{ papel: Papel; congregacao_id: string }>(
          "SELECT papel, congregacao_id FROM membros WHERE usuario_id = $1 AND igreja_id = $2 FOR UPDATE",
          [id, igreja.id],
        );
        if (!alvo || !cuida(alvo.congregacao_id)) throw naoAchou("Pessoa");
        if (!admin) {
          const acima = (p?: Papel) => p !== undefined && nivel(p) > nivel("pregador");
          if (acima(alvo.papel) && id !== quem.id) throw new ErroHttp(403, "Só a administração muda o acesso de pastores.");
          if (acima(mudanca.papel)) throw new ErroHttp(403, "Só a administração nomeia pastores e administradores.");
          if (mudanca.congregacao_id) throw new ErroHttp(403, "Só a administração muda alguém de congregação.");
        }
        if (mudanca.congregacao_id) {
          const [c] = await tx.query("SELECT 1 FROM congregacoes WHERE id = $1 AND igreja_id = $2", [mudanca.congregacao_id, igreja.id]);
          if (!c) throw naoAchou("Congregação");
        }
        await tx.query(
          `UPDATE membros SET papel = coalesce($2, papel), situacao = coalesce($3, situacao), congregacao_id = coalesce($4, congregacao_id)
            WHERE usuario_id = $1`,
          [id, mudanca.papel ?? null, mudanca.situacao ?? null, mudanca.congregacao_id ?? null],
        );
        if (mudanca.departamentos) {
          const ids = mudanca.departamentos.map((d) => d.id);
          const validos = await tx.query<{ id: string }>("SELECT id FROM departamentos WHERE igreja_id = $1 AND id = ANY($2::uuid[])", [igreja.id, ids]);
          if (validos.length !== new Set(ids).size) throw naoAchou("Departamento");
          await tx.query("DELETE FROM membros_departamentos WHERE usuario_id = $1", [id]);
          for (const d of mudanca.departamentos) {
            await tx.query(
              "INSERT INTO membros_departamentos (usuario_id, departamento_id, lider) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
              [id, d.id, d.lider],
            );
          }
        }
      });
    },

    /** Recusa um pedido de entrada. A conta não tem nada dentro, e sai inteira. */
    async recusar(id: string) {
      const [alvo] = await db.query<{ congregacao_id: string; situacao: Situacao }>(
        "SELECT congregacao_id, situacao FROM membros WHERE usuario_id = $1 AND igreja_id = $2",
        [id, igreja.id],
      );
      if (!alvo || !cuida(alvo.congregacao_id)) throw naoAchou("Pessoa");
      if (alvo.situacao !== "pendente") throw new ErroHttp(409, "Só um pedido de entrada pode ser recusado. Para tirar o acesso, suspenda.");
      await db.query("DELETE FROM usuarios WHERE id = $1", [id]);
    },
  };
}
