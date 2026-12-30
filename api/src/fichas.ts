import type { z } from "zod";
import type { Executor } from "./db.js";
import type { fichaDeOutro } from "./esquemas.js";

/** O que a pessoa preenche. Celular e CEP só com os números. */
export type DadosFicha = Omit<z.output<typeof fichaDeOutro>, "uf"> & { /** Vazio só em quem a secretaria cadastrou sem o endereço. */ uf: string };
export interface Ficha extends DadosFicha {
  /** null enquanto a própria pessoa não aceitou. */
  termo_aceito_em: string | null;
  atualizado_em: string;
}

/**
 * Texto padrão do termo de consentimento. A igreja pode trocar (Administração → Termo, pastor presidente).
 * Escrito para a LGPD: diz o que é guardado, para quê, quem vê e como pedir a exclusão.
 */
export const TERMO_PADRAO = `Ao preencher esta ficha, você autoriza a igreja a guardar os seus dados de cadastro: nome completo, celular, e-mail, endereço e, se você informar, data de nascimento, estado civil, data de batismo e data de membresia. A igreja também pode guardar os dízimos e as ofertas que você entregar identificados.

Para que servem: manter o rol de membros, avisar sobre cultos, eventos e atividades dos departamentos, e cuidar da vida da igreja.

Quem vê: só a liderança que precisa. A secretaria e o dirigente da sua congregação veem os seus contatos e o endereço; o líder do departamento de que você participa vê o seu nome e o celular. O nome de quem contribui só é visto pelo tesoureiro daquele caixa, pela tesouraria geral e pelo pastor presidente. Os outros membros não veem os seus dados. A participação numa igreja revela a sua fé, que a lei trata como dado sensível; por isso o acesso é restrito.

Os seus dados não são vendidos nem passados a terceiros.

Você pode, a qualquer momento: corrigir os seus contatos, baixar uma cópia dos seus dados e pedir a exclusão da sua conta, na tela Conta. Ao excluir a conta, as suas contribuições ficam no caixa sem o seu nome. Se a sua membresia for encerrada, a ficha deixa de ser usada e só é apagada se você pedir.`;

export const CAMPOS_FICHA = [
  "nome_completo", "celular", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "uf",
  "nascimento", "estado_civil", "batismo", "membresia", "forma_recepcao", "conversao", "igreja_batismo",
] as const satisfies readonly (keyof DadosFicha)[];

const COLUNAS = `nome_completo, celular, cep, logradouro, numero, complemento, bairro, cidade, uf,
  to_char(nascimento, 'YYYY-MM-DD') AS nascimento, estado_civil, to_char(batismo, 'YYYY-MM-DD') AS batismo,
  to_char(membresia, 'YYYY-MM-DD') AS membresia, forma_recepcao, to_char(conversao, 'YYYY-MM-DD') AS conversao,
  igreja_batismo, termo_aceito_em, atualizado_em`;

export async function lerFicha(ex: Executor, usuarioId: string): Promise<Ficha | null> {
  const [f] = await ex.query<Ficha>(`SELECT ${COLUNAS} FROM fichas WHERE usuario_id = $1`, [usuarioId]);
  return f ?? null;
}

/** Cadastro feito pela secretaria, de quem não usa o app. O termo fica para a própria pessoa aceitar. */
export async function anotar(ex: Executor, usuarioId: string, dados: DadosFicha) {
  await ex.query(`INSERT INTO fichas (usuario_id, ${CAMPOS_FICHA.join(", ")}) VALUES ($1, ${CAMPOS_FICHA.map((_, i) => `$${i + 2}`).join(", ")})`, [usuarioId, ...valores(dados)]);
}

/** O termo em vigor na igreja: o texto e desde quando vale. */
export async function termoDe(ex: Executor, igrejaId: string) {
  const [t] = await ex.query<{ texto: string | null; em: string }>("SELECT termo AS texto, termo_em AS em FROM igrejas WHERE id = $1", [igrejaId]);
  return { texto: t?.texto ?? TERMO_PADRAO, em: t?.em ?? null };
}

const valores = (d: DadosFicha) => CAMPOS_FICHA.map((c) => d[c] ?? null);

/** A pessoa preenche ou corrige a própria ficha, aceitando o termo em vigor. */
export async function salvarPropria(ex: Executor, usuarioId: string, dados: DadosFicha) {
  await ex.query(
    `INSERT INTO fichas (usuario_id, ${CAMPOS_FICHA.join(", ")}, termo_aceito_em)
     VALUES ($1, ${CAMPOS_FICHA.map((_, i) => `$${i + 2}`).join(", ")}, now())
     ON CONFLICT (usuario_id) DO UPDATE SET ${CAMPOS_FICHA.map((c) => `${c} = excluded.${c}`).join(", ")},
       termo_aceito_em = now(), atualizado_em = now()`,
    [usuarioId, ...valores(dados)],
  );
}

/**
 * A secretaria corrige a ficha de alguém. Devolve os campos que mudaram, para o histórico (sem os valores:
 * o histórico não guarda cópia dos dados pessoais). `undefined` quando a pessoa ainda não preencheu.
 */
export async function corrigir(ex: Executor, usuarioId: string, dados: DadosFicha) {
  const antes = await lerFicha(ex, usuarioId);
  if (!antes) return undefined;
  const mudou = CAMPOS_FICHA.filter((c) => (antes[c] ?? null) !== (dados[c] ?? null));
  if (!mudou.length) return mudou;
  await ex.query(
    `UPDATE fichas SET ${CAMPOS_FICHA.map((c, i) => `${c} = $${i + 2}`).join(", ")}, atualizado_em = now() WHERE usuario_id = $1`,
    [usuarioId, ...valores(dados)],
  );
  return mudou;
}
