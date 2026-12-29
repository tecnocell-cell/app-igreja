import { createHash, randomBytes } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";
import { salvarPropria, TERMO_PADRAO, type DadosFicha } from "./fichas.js";
import { codigoLimpo, lerConvite, vincularNovaConta, vinculoDe, type Vinculo } from "./igrejas.js";
import { conferirSenha, gerarHash } from "./senhas.js";

export interface Conta {
  id: string;
  email: string;
  /** Como aparece para a igreja. Vazio em quem entrou antes de existir. */
  nome: string;
  /** A igreja, a congregação e o papel. Só falta em conta apagada no meio do caminho. */
  vinculo: Vinculo | null;
}
export interface Credenciais {
  email: string;
  senha: string;
}
export interface Cadastro extends Credenciais {
  /** Código da congregação, o de administração de uma igreja nova ou, na primeira conta, o de instalação. */
  convite?: string;
  /** Nome da igreja, usado só pela primeira conta do sistema. */
  igreja?: string;
  nome?: string;
  /** Preenchida no próprio cadastro, com o termo aceito. */
  ficha?: DadosFicha;
}

export const DIAS_DE_SESSAO = 90;
/** Para quem esqueceu a senha: o link que a secretaria gera. */
export const HORAS_DO_LINK = 24;
const LINK_VENCIDO = "Este link não vale mais. Peça outro à secretaria.";
const VALIDADE = `interval '${DIAS_DE_SESSAO} days'`;

const resumo = (token: string) => createHash("sha256").update(token).digest();

/** Um link por pessoa: gerar outro desfaz o anterior. Só o resumo do código fica no banco. Quem pode pedir: ver igrejas.ts. */
export async function criarLinkDeSenha(ex: Executor, usuarioId: string) {
  const codigo = randomBytes(32).toString("base64url");
  await ex.query(
    `INSERT INTO links_de_senha (usuario_id, codigo_hash, expira_em) VALUES ($1, $2, now() + interval '${HORAS_DO_LINK} hours')
     ON CONFLICT (usuario_id) DO UPDATE SET codigo_hash = excluded.codigo_hash, expira_em = excluded.expira_em`,
    [usuarioId, resumo(codigo)],
  );
  return codigo;
}

async function abrirSessao(ex: Executor, usuarioId: string) {
  const token = randomBytes(32).toString("base64url");
  await ex.query("DELETE FROM sessoes_login WHERE expira_em < now()");
  await ex.query(`INSERT INTO sessoes_login (token_hash, usuario_id, expira_em) VALUES ($1, $2, now() + ${VALIDADE})`, [
    resumo(token),
    usuarioId,
  ]);
  return token;
}

/** `codigoDeInstalacao`: o que a primeira conta precisa informar. Só quem cuida do servidor o vê. */
export function criarContas(db: Db, codigoDeInstalacao?: string) {
  const haContas = async (ex: Executor) =>
    (await ex.query<{ ha: boolean }>("SELECT EXISTS (SELECT 1 FROM usuarios) AS ha"))[0]!.ha;

  const conferirInstalacao = (codigo: string) => {
    if (codigoDeInstalacao && codigoLimpo(codigo) !== codigoLimpo(codigoDeInstalacao)) {
      throw new ErroHttp(403, "Código de instalação incorreto. Ele aparece no servidor, quando o app é ligado.");
    }
  };

  return {
    /** Confere o código antes do cadastro. Na primeira conta ainda não há igreja, e vale o termo padrão. */
    async convite(codigo: string): Promise<{ igreja: string | null; congregacao: string | null; termo: string }> {
      if (await haContas(db)) return lerConvite(db, codigo);
      conferirInstalacao(codigo);
      return { igreja: null, congregacao: null, termo: TERMO_PADRAO };
    },

    /** A primeira conta cria a igreja; as outras entram com código de convite. */
    async situacao() {
      return { primeira: !(await haContas(db)) };
    },

    async criar({ email, senha, convite, igreja, ficha, nome = ficha?.nome_completo.slice(0, 100) ?? "" }: Cadastro) {
      const hash = await gerarHash(senha);
      return db.tx(async (tx) => {
        // Uma criação por vez: só uma conta pode ser a primeira.
        await tx.exec("LOCK TABLE usuarios IN SHARE ROW EXCLUSIVE MODE");
        const primeira = !(await haContas(tx));
        if (primeira) conferirInstalacao(convite ?? "");
        const [usuario] = await tx.query<Omit<Conta, "vinculo">>(
          "INSERT INTO usuarios (email, senha_hash, nome) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id, email, nome",
          [email, hash, nome],
        );
        if (!usuario) throw new ErroHttp(409, "Já existe uma conta com este e-mail.");
        await vincularNovaConta(tx, usuario.id, { primeira, convite, igreja });
        if (ficha) await salvarPropria(tx, usuario.id, ficha);
        const conta: Conta = { ...usuario, vinculo: await vinculoDe(tx, usuario.id) };
        if (primeira) {
          await tx.query("UPDATE mensagens SET usuario_id = $1 WHERE usuario_id IS NULL", [conta.id]);
          await tx.query("UPDATE marcacoes SET usuario_id = $1 WHERE usuario_id IS NULL", [conta.id]);
        }
        return { conta, token: await abrirSessao(tx, conta.id) };
      });
    },

    async entrar({ email, senha }: Credenciais) {
      const [usuario] = await db.query<{ id: string; email: string; nome: string; senha_hash: string }>(
        "SELECT id, email, nome, senha_hash FROM usuarios WHERE email = $1",
        [email],
      );
      if (!(await conferirSenha(senha, usuario?.senha_hash))) throw new ErroHttp(403, "E-mail ou senha incorretos.");
      const conta: Conta = { id: usuario!.id, email: usuario!.email, nome: usuario!.nome, vinculo: await vinculoDe(db, usuario!.id) };
      return { conta, token: await abrirSessao(db, conta.id) };
    },

    /** Diz de quem é o token. `renovada` avisa que a validade foi estendida (no máximo uma vez por dia). */
    async daSessao(token: string) {
      const [linha] = await db.query<{ id: string; email: string; nome: string; renovar: boolean }>(
        `SELECT u.id, u.email, u.nome, s.expira_em < now() + ${VALIDADE} - interval '1 day' AS renovar
           FROM sessoes_login s JOIN usuarios u ON u.id = s.usuario_id
          WHERE s.token_hash = $1 AND s.expira_em > now()`,
        [resumo(token)],
      );
      if (!linha) return undefined;
      if (linha.renovar) {
        await db.query(`UPDATE sessoes_login SET expira_em = now() + ${VALIDADE} WHERE token_hash = $1`, [resumo(token)]);
      }
      const conta: Conta = { id: linha.id, email: linha.email, nome: linha.nome, vinculo: await vinculoDe(db, linha.id) };
      return { conta, renovada: linha.renovar };
    },

    async mudarNome(usuarioId: string, nome: string) {
      await db.query("UPDATE usuarios SET nome = $2 WHERE id = $1", [usuarioId, nome]);
    },

    async sair(token: string) {
      await db.query("DELETE FROM sessoes_login WHERE token_hash = $1", [resumo(token)]);
    },

    /** Troca a senha e desconecta os outros aparelhos. */
    async trocarSenha(usuarioId: string, atual: string, nova: string, token: string) {
      const [usuario] = await db.query<{ senha_hash: string }>("SELECT senha_hash FROM usuarios WHERE id = $1", [usuarioId]);
      if (!(await conferirSenha(atual, usuario?.senha_hash))) throw new ErroHttp(403, "A senha atual está incorreta.");
      const hash = await gerarHash(nova);
      await db.tx(async (tx) => {
        await tx.query("UPDATE usuarios SET senha_hash = $2 WHERE id = $1", [usuarioId, hash]);
        await tx.query("DELETE FROM links_de_senha WHERE usuario_id = $1", [usuarioId]);
        await tx.query("DELETE FROM sessoes_login WHERE usuario_id = $1 AND token_hash <> $2", [usuarioId, resumo(token)]);
      });
    },

    /**
     * Exclusão pedida pela própria pessoa (LGPD): apaga a conta, a ficha e tudo o que é só dela.
     * Os avisos que publicou ficam, sem autor. O pastor presidente passa a presidência antes.
     */
    async excluir(usuarioId: string, senha: string) {
      const [usuario] = await db.query<{ senha_hash: string }>("SELECT senha_hash FROM usuarios WHERE id = $1", [usuarioId]);
      if (!(await conferirSenha(senha, usuario?.senha_hash))) throw new ErroHttp(403, "Senha incorreta.");
      await db.tx(async (tx) => {
        const [presidente] = await tx.query("SELECT 1 FROM funcoes WHERE usuario_id = $1 AND funcao = 'presidente'", [usuarioId]);
        if (presidente) throw new ErroHttp(409, "Passe a presidência para outra pessoa antes de excluir a sua conta.");
        const [m] = await tx.query<{ igreja_id: string }>("SELECT igreja_id FROM membros WHERE usuario_id = $1", [usuarioId]);
        if (m) await tx.query("INSERT INTO auditoria (igreja_id, autor_id, acao) VALUES ($1, NULL, 'exclusao')", [m.igreja_id]);
        await tx.query("DELETE FROM usuarios WHERE id = $1", [usuarioId]);
      });
    },

    /** De quem é o link, para a pessoa conferir antes de criar a senha. */
    async donoDoLink(codigo: string) {
      const [dono] = await db.query<{ nome: string; email: string }>(
        "SELECT u.nome, u.email FROM links_de_senha l JOIN usuarios u ON u.id = l.usuario_id WHERE l.codigo_hash = $1 AND l.expira_em > now()",
        [resumo(codigo)],
      );
      if (!dono) throw new ErroHttp(404, LINK_VENCIDO);
      return dono;
    },

    /** Cria a senha nova pelo link, que vale uma vez só. Desconecta os outros aparelhos e já entra neste. */
    async senhaPeloLink(codigo: string, nova: string) {
      const hash = await gerarHash(nova);
      return db.tx(async (tx) => {
        const [link] = await tx.query<{ usuario_id: string }>(
          "DELETE FROM links_de_senha WHERE codigo_hash = $1 AND expira_em > now() RETURNING usuario_id",
          [resumo(codigo)],
        );
        if (!link) throw new ErroHttp(404, LINK_VENCIDO);
        const [usuario] = await tx.query<Omit<Conta, "vinculo">>(
          "UPDATE usuarios SET senha_hash = $2 WHERE id = $1 RETURNING id, email, nome",
          [link.usuario_id, hash],
        );
        await tx.query("DELETE FROM sessoes_login WHERE usuario_id = $1", [link.usuario_id]);
        const conta: Conta = { ...usuario!, vinculo: await vinculoDe(tx, link.usuario_id) };
        if (conta.vinculo) {
          await tx.query("INSERT INTO auditoria (igreja_id, autor_id, alvo_id, acao) VALUES ($1, $2, $2, 'senha_pelo_link')", [conta.vinculo.igreja.id, conta.id]);
        }
        return { conta, token: await abrirSessao(tx, conta.id) };
      });
    },

    /** Para quem esqueceu a senha (senha.ts). Desconecta todos os aparelhos. */
    async redefinirSenha(email: string, nova: string) {
      const hash = await gerarHash(nova);
      return db.tx(async (tx) => {
        const [usuario] = await tx.query<{ id: string }>(
          "UPDATE usuarios SET senha_hash = $2 WHERE email = $1 RETURNING id, email",
          [email, hash],
        );
        if (usuario) {
          await tx.query("DELETE FROM sessoes_login WHERE usuario_id = $1", [usuario.id]);
          await tx.query("DELETE FROM links_de_senha WHERE usuario_id = $1", [usuario.id]);
        }
        return usuario !== undefined;
      });
    },
  };
}
