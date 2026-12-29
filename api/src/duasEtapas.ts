import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import type { Db, Executor } from "./db.js";
import { ErroHttp } from "./erros.js";

/* A entrada em duas etapas: o número de seis dígitos dos aplicativos autenticadores (TOTP, RFC 6238). */

const SEGUNDOS = 30;
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const CODIGOS_DE_RESERVA = 8;
/** Sem letras e números que se confundem ao copiar à mão. */
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** 20 bytes, o tamanho que a norma recomenda, viram 32 letras. */
function novoSegredo() {
  const bits = [...randomBytes(20)].map((b) => b.toString(2).padStart(8, "0")).join("");
  return bits.match(/.{5}/g)!.map((b) => BASE32[parseInt(b, 2)]).join("");
}
function bytesDe(segredo: string) {
  const bits = [...segredo].map((l) => BASE32.indexOf(l).toString(2).padStart(5, "0")).join("");
  return Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
}

export const passoDe = (ms: number) => Math.floor(ms / 1000 / SEGUNDOS);
export function numeroDe(segredo: string, passo: number) {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(passo));
  const h = createHmac("sha1", bytesDe(segredo)).update(contador).digest();
  const corte = h.at(-1)! & 15;
  return String((h.readUInt32BE(corte) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const limpo = (codigo: string) => codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");
const resumo = (codigo: string) => createHash("sha256").update(codigo).digest();

/** Aceita o número de agora e os vizinhos, porque o relógio do celular pode estar um pouco fora. Cada um vale uma vez. */
async function conferirNumero(ex: Executor, usuarioId: string, segredo: string, codigo: string) {
  const agora = passoDe(Date.now());
  const passo = [agora, agora - 1, agora + 1].find((p) => numeroDe(segredo, p) === codigo);
  if (passo === undefined) return false;
  // Numa instrução só: dois pedidos juntos não usam o mesmo número.
  const usado = await ex.query("UPDATE duas_etapas SET ultimo_passo = $2 WHERE usuario_id = $1 AND ultimo_passo < $2 RETURNING usuario_id", [usuarioId, passo]);
  return usado.length > 0;
}

export async function temDuasEtapas(ex: Executor, usuarioId: string) {
  return (await ex.query("SELECT 1 FROM duas_etapas WHERE usuario_id = $1 AND ativa_em IS NOT NULL", [usuarioId])).length > 0;
}

/** O número do celular ou um código de reserva, que se gasta. */
export async function conferirSegundaEtapa(ex: Executor, usuarioId: string, informado: string) {
  const [d] = await ex.query<{ segredo: string }>("SELECT segredo FROM duas_etapas WHERE usuario_id = $1 AND ativa_em IS NOT NULL", [usuarioId]);
  if (!d) return true;
  const codigo = limpo(informado);
  if (/^\d{6}$/.test(codigo)) return conferirNumero(ex, usuarioId, d.segredo, codigo);
  return (await ex.query("DELETE FROM codigos_reserva WHERE usuario_id = $1 AND codigo_hash = $2 RETURNING usuario_id", [usuarioId, resumo(codigo)])).length > 0;
}

export const CODIGO_ERRADO = "Código incorreto ou já usado. Espere o próximo número e tente de novo.";

/** Começa a ligar: nada muda na entrada até a pessoa confirmar o primeiro número. */
export async function prepararDuasEtapas(db: Db, usuarioId: string) {
  const segredo = novoSegredo();
  const [linha] = await db.query(
    `INSERT INTO duas_etapas (usuario_id, segredo) VALUES ($1, $2)
     ON CONFLICT (usuario_id) DO UPDATE SET segredo = excluded.segredo, ultimo_passo = 0 WHERE duas_etapas.ativa_em IS NULL RETURNING usuario_id`,
    [usuarioId, segredo],
  );
  if (!linha) throw new ErroHttp(409, "As duas etapas já estão ligadas.");
  return segredo;
}

/** Liga de vez e devolve os códigos de reserva, que só aparecem agora. */
export const ligarDuasEtapas = (db: Db, usuarioId: string, informado: string) =>
  db.tx(async (tx) => {
    const [d] = await tx.query<{ segredo: string }>("SELECT segredo FROM duas_etapas WHERE usuario_id = $1 AND ativa_em IS NULL FOR UPDATE", [usuarioId]);
    if (!d) throw new ErroHttp(409, "Comece de novo para ligar as duas etapas.");
    if (!(await conferirNumero(tx, usuarioId, d.segredo, limpo(informado)))) throw new ErroHttp(400, CODIGO_ERRADO);
    await tx.query("UPDATE duas_etapas SET ativa_em = now() WHERE usuario_id = $1", [usuarioId]);
    const reservas = Array.from({ length: CODIGOS_DE_RESERVA }, () => Array.from({ length: 10 }, () => ALFABETO[randomInt(ALFABETO.length)]).join(""));
    for (const r of reservas) await tx.query("INSERT INTO codigos_reserva (usuario_id, codigo_hash) VALUES ($1, $2)", [usuarioId, resumo(r)]);
    return reservas.map((r) => `${r.slice(0, 5)}-${r.slice(5)}`);
  });

/** Diz se havia o que desligar. */
export const desligarDuasEtapas = async (ex: Executor, usuarioId: string) =>
  (await ex.query("DELETE FROM duas_etapas WHERE usuario_id = $1 RETURNING ativa_em IS NOT NULL AS ligada", [usuarioId])).some((d) => (d as { ligada: boolean }).ligada);

export async function situacaoDasDuasEtapas(db: Db, usuarioId: string) {
  const [d] = await db.query<{ reservas: number }>(
    `SELECT (SELECT count(*)::int FROM codigos_reserva c WHERE c.usuario_id = d.usuario_id) AS reservas
       FROM duas_etapas d WHERE d.usuario_id = $1 AND d.ativa_em IS NOT NULL`,
    [usuarioId],
  );
  return { ligada: !!d, reservas: d?.reservas ?? 0 };
}
