import { createHash, randomBytes } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { CODIGO_ERRADO, conferirSegundaEtapa, desligarDuasEtapas, ligarDuasEtapas, prepararDuasEtapas, situacaoDasDuasEtapas, temDuasEtapas } from "./duasEtapas.js";
import { ErroHttp } from "./erros.js";
import { tirarDosProximosEventos } from "./eventos.js";
import { apagarFamiliaDe } from "./familias.js";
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
export interface Aparelho {
  id: string;
  /** "Chrome no Windows". Vazio em quem entrou antes de o app guardar. */
  aparelho: string;
  criado_em: string;
  usado_em: string;
  /** É o aparelho que fez a pergunta. */
  atual: boolean;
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
/** Para quem está no cadastro e ainda não tem conta: o convite espera mais. */
export const DIAS_DO_CONVITE = 7;
const LINK_VENCIDO = "Este link não vale mais. Peça outro à secretaria.";
const VALIDADE = `interval '${DIAS_DE_SESSAO} days'`;

const resumo = (token: string) => createHash("sha256").update(token).digest();

/** Um link por pessoa: gerar outro desfaz o anterior. Só o resumo do código fica no banco. Quem pode pedir: ver igrejas.ts. */
export async function criarLinkDeSenha(ex: Executor, usuarioId: string) {
  const codigo = randomBytes(32).toString("base64url");
  await ex.query(
    `INSERT INTO links_de_senha (usuario_id, codigo_hash, expira_em) VALUES ($1, $2, now() + CASE WHEN (SELECT email FROM usuarios WHERE id = $1) IS NULL THEN interval '${DIAS_DO_CONVITE} days' ELSE interval '${HORAS_DO_LINK} hours' END)
     ON CONFLICT (usuario_id) DO UPDATE SET codigo_hash = excluded.codigo_hash, expira_em = excluded.expira_em`,
    [usuarioId, resumo(codigo)],
  );
  return codigo;
}

async function abrirSessao(ex: Executor, usuarioId: string, aparelho: string) {
  const token = randomBytes(32).toString("base64url");
  await ex.query("DELETE FROM sessoes_login WHERE expira_em < now()");
  await ex.query(`INSERT INTO sessoes_login (token_hash, usuario_id, expira_em, aparelho) VALUES ($1, $2, now() + ${VALIDADE}, $3)`, [
    resumo(token),
    usuarioId,
    aparelho,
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

  const conferirSenhaDe = async (usuarioId: string, senha: string, recado = "Senha incorreta.") => {
    const [usuario] = await db.query<{ senha_hash: string | null }>("SELECT senha_hash FROM usuarios WHERE id = $1", [usuarioId]);
    if (!(await conferirSenha(senha, usuario?.senha_hash))) throw new ErroHttp(403, recado);
  };
  const registrar = (ex: Executor, usuarioId: string, acao: string) =>
    ex.query("INSERT INTO auditoria (igreja_id, autor_id, alvo_id, acao) SELECT igreja_id, usuario_id, usuario_id, $2 FROM membros WHERE usuario_id = $1", [usuarioId, acao]);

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

    async criar({ email, senha, convite, igreja, ficha, nome = ficha?.nome_completo.slice(0, 100) ?? "" }: Cadastro, aparelho = "") {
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
        return { conta, token: await abrirSessao(tx, conta.id, aparelho) };
      });
    },

    /** `antesDoCodigo` conta as tentativas de adivinhar o número de uma conta, venham de onde vierem. */
    async entrar({ email, senha, codigo }: Credenciais & { codigo?: string }, aparelho = "", antesDoCodigo = (_usuarioId: string) => {}) {
      const [usuario] = await db.query<{ id: string; email: string; nome: string; senha_hash: string }>(
        "SELECT id, email, nome, senha_hash FROM usuarios WHERE email = $1",
        [email],
      );
      if (!(await conferirSenha(senha, usuario?.senha_hash))) throw new ErroHttp(403, "E-mail ou senha incorretos.");
      if (await temDuasEtapas(db, usuario!.id)) {
        // 428: a senha está certa e falta o código. É o sinal para a tela pedir a segunda etapa.
        if (!codigo) throw new ErroHttp(428, "Digite o código do aplicativo autenticador.");
        antesDoCodigo(usuario!.id);
        if (!(await conferirSegundaEtapa(db, usuario!.id, codigo))) throw new ErroHttp(403, CODIGO_ERRADO);
      }
      const conta: Conta = { id: usuario!.id, email: usuario!.email, nome: usuario!.nome, vinculo: await vinculoDe(db, usuario!.id) };
      return { conta, token: await abrirSessao(db, conta.id, aparelho) };
    },

    /** Diz de quem é o token. `renovada` avisa que a validade foi estendida (no máximo uma vez por dia). */
    async daSessao(token: string) {
      const [linha] = await db.query<{ id: string; email: string; nome: string; renovar: boolean; anotar: boolean }>(
        `SELECT u.id, u.email, u.nome, s.usado_em < now() - interval '15 minutes' AS anotar, s.expira_em < now() + ${VALIDADE} - interval '1 day' AS renovar
           FROM sessoes_login s JOIN usuarios u ON u.id = s.usuario_id
          WHERE s.token_hash = $1 AND s.expira_em > now()`,
        [resumo(token)],
      );
      if (!linha) return undefined;
      if (linha.renovar) {
        await db.query(`UPDATE sessoes_login SET expira_em = now() + ${VALIDADE} WHERE token_hash = $1`, [resumo(token)]);
      }
      // De tempos em tempos basta: é para a lista de aparelhos, e não vale uma gravação por clique.
      if (linha.anotar) await db.query("UPDATE sessoes_login SET usado_em = now() WHERE token_hash = $1", [resumo(token)]);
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
      await conferirSenhaDe(usuarioId, atual, "A senha atual está incorreta.");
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
      await conferirSenhaDe(usuarioId, senha);
      await db.tx(async (tx) => {
        const [presidente] = await tx.query("SELECT 1 FROM funcoes WHERE usuario_id = $1 AND funcao = 'presidente'", [usuarioId]);
        if (presidente) throw new ErroHttp(409, "Passe a presidência para outra pessoa antes de excluir a sua conta.");
        const [m] = await tx.query<{ igreja_id: string }>("SELECT igreja_id FROM membros WHERE usuario_id = $1", [usuarioId]);
        if (m) await tx.query("INSERT INTO auditoria (igreja_id, autor_id, acao) VALUES ($1, NULL, 'exclusao')", [m.igreja_id]);
        await tirarDosProximosEventos(tx, usuarioId);
        await apagarFamiliaDe(tx, usuarioId);
        await tx.query("DELETE FROM usuarios WHERE id = $1", [usuarioId]);
      });
    },

    aparelhos: (usuarioId: string, token: string) =>
      db.query<Aparelho>(
        `SELECT id, aparelho, criado_em, usado_em, token_hash = $2 AS atual FROM sessoes_login
          WHERE usuario_id = $1 AND expira_em > now() ORDER BY token_hash = $2 DESC, usado_em DESC`,
        [usuarioId, resumo(token)],
      ),
    /** Desconecta um aparelho ou, sem dizer qual, todos os outros. */
    async desconectar(usuarioId: string, token: string, id: string | null) {
      await db.query("DELETE FROM sessoes_login WHERE usuario_id = $1 AND token_hash <> $2 AND ($3::uuid IS NULL OR id = $3)", [usuarioId, resumo(token), id]);
    },

    duasEtapas: (usuarioId: string) => situacaoDasDuasEtapas(db, usuarioId),
    /** A senha outra vez: um aparelho esquecido aberto não basta para mexer na segurança da conta. */
    async prepararDuasEtapas(usuarioId: string, senha: string) {
      await conferirSenhaDe(usuarioId, senha);
      return prepararDuasEtapas(db, usuarioId);
    },
    async ligarDuasEtapas(usuarioId: string, codigo: string) {
      const reservas = await ligarDuasEtapas(db, usuarioId, codigo);
      await registrar(db, usuarioId, "duas_etapas_ligadas");
      return reservas;
    },
    async desligarDuasEtapas(usuarioId: string, senha: string) {
      await conferirSenhaDe(usuarioId, senha);
      if (await desligarDuasEtapas(db, usuarioId)) await registrar(db, usuarioId, "duas_etapas_desligadas");
    },

    /** De quem é o link, para a pessoa conferir antes de criar a senha. Sem e-mail, ela ainda não tem conta e vai criar. */
    async donoDoLink(codigo: string) {
      const [dono] = await db.query<{ nome: string; email: string | null }>(
        "SELECT u.nome, u.email FROM links_de_senha l JOIN usuarios u ON u.id = l.usuario_id WHERE l.codigo_hash = $1 AND l.expira_em > now()",
        [resumo(codigo)],
      );
      if (!dono) throw new ErroHttp(404, LINK_VENCIDO);
      return dono;
    },

    /**
     * Cria a senha nova pelo link, que vale uma vez só. Desconecta os outros aparelhos e já entra neste. Com duas
     * etapas não entra (`token` vazio): quem gerou o link não pode, com ele, passar por cima do celular da pessoa.
     */
    async senhaPeloLink(codigo: string, nova: string, aparelho = "", email?: string) {
      const hash = await gerarHash(nova);
      return db.tx(async (tx) => {
        const [link] = await tx.query<{ usuario_id: string }>(
          "DELETE FROM links_de_senha WHERE codigo_hash = $1 AND expira_em > now() RETURNING usuario_id",
          [resumo(codigo)],
        );
        if (!link) throw new ErroHttp(404, LINK_VENCIDO);
        const [{ sem_conta }] = (await tx.query<{ sem_conta: boolean }>("SELECT email IS NULL AS sem_conta FROM usuarios WHERE id = $1", [link.usuario_id])) as [{ sem_conta: boolean }];
        if (sem_conta) {
          if (!email) throw new ErroHttp(400, "Informe o seu e-mail.");
          const [outro] = await tx.query("SELECT 1 FROM usuarios WHERE email = $1", [email]);
          if (outro) throw new ErroHttp(409, "Já existe uma conta com este e-mail.");
        }
        const [usuario] = await tx.query<Omit<Conta, "vinculo">>(
          "UPDATE usuarios SET senha_hash = $2, email = coalesce(email, $3) WHERE id = $1 RETURNING id, email, nome",
          [link.usuario_id, hash, email ?? null],
        );
        await tx.query("DELETE FROM sessoes_login WHERE usuario_id = $1", [link.usuario_id]);
        const conta: Conta = { ...usuario!, vinculo: await vinculoDe(tx, link.usuario_id) };
        if (conta.vinculo) {
          await tx.query("INSERT INTO auditoria (igreja_id, autor_id, alvo_id, acao) VALUES ($1, $2, $2, $3)", [conta.vinculo.igreja.id, conta.id, sem_conta ? "conta_criada" : "senha_pelo_link"]);
        }
        return { conta, token: (await temDuasEtapas(tx, conta.id)) ? undefined : await abrirSessao(tx, conta.id, aparelho) };
      });
    },

    /** Para quem esqueceu a senha ou perdeu o celular (senha.ts). Desliga as duas etapas e desconecta todos os aparelhos. */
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
          await desligarDuasEtapas(tx, usuario.id);
        }
        return usuario !== undefined;
      });
    },
  };
}
