import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import { acessoDe } from "./acessos.js";
import type { Vinculo } from "./igrejas.js";

export interface Horario {
  dia: string;
  hora: string;
  nome: string;
}
/** O que a administração escreve para o site. Os links já chegam validados (só https). */
export interface DadosSite {
  apresentacao: string;
  horarios: Horario[];
  endereco: string;
  whatsapp: string;
  instagram: string;
  youtube: string;
  facebook: string;
  email: string;
}
export interface EventoPublico {
  titulo: string;
  texto: string;
  inicio: string;
  local: string;
  onde: string;
}
export interface Site extends DadosSite {
  nome: string;
  /** Muda quando o logotipo muda; null quando não há. */
  logo: string | null;
  eventos: EventoPublico[];
}

const VAZIO: DadosSite = { apresentacao: "", horarios: [], endereco: "", whatsapp: "", instagram: "", youtube: "", facebook: "", email: "" };

/**
 * O site mostra a igreja de quem entrou; para visitantes, a primeira igreja deste servidor.
 * Undefined só quando ainda não há igreja nenhuma.
 */
export async function lerSite(db: Db, igrejaId?: string): Promise<Site | undefined> {
  const [ig] = await db.query<{ id: string; nome: string; site: Partial<DadosSite>; logo_em: Date | null }>(
    `SELECT id, nome, site, logo_em FROM igrejas WHERE ($1::uuid IS NULL OR id = $1) ORDER BY criado_em, id LIMIT 1`,
    [igrejaId ?? null],
  );
  if (!ig) return undefined;
  const eventos = await db.query<EventoPublico>(
    `SELECT p.titulo, p.texto, p.inicio, p.local, coalesce(c.nome, '') AS onde
       FROM publicacoes p LEFT JOIN congregacoes c ON c.id = p.congregacao_id
      WHERE p.igreja_id = $1 AND p.publica AND p.tipo = 'evento' AND p.inicio > now() - interval '6 hours'
      ORDER BY p.inicio LIMIT 12`,
    [ig.id],
  );
  return { ...VAZIO, ...ig.site, nome: ig.nome, logo: ig.logo_em ? String(ig.logo_em.getTime()) : null, eventos };
}

function soAdmin(vinculo: Vinculo | null | undefined) {
  // O id não importa aqui: a regra só olha as funções.
  if (!vinculo || !acessoDe("", vinculo).administra) throw new ErroHttp(403, "Só o pastor presidente muda o site.");
  return vinculo.igreja.id;
}

export async function salvarSite(db: Db, vinculo: Vinculo | null | undefined, dados: DadosSite) {
  await db.query("UPDATE igrejas SET site = $2::jsonb WHERE id = $1", [soAdmin(vinculo), JSON.stringify(dados)]);
}

/** Confere pelo conteúdo, não pelo que o navegador disse: só PNG, JPEG e WebP. */
function tipoDaImagem(b: Buffer) {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return undefined;
}

export async function salvarLogo(db: Db, vinculo: Vinculo | null | undefined, base64: string | null) {
  const igreja = soAdmin(vinculo);
  if (base64 === null) {
    await db.query("UPDATE igrejas SET logo = NULL, logo_tipo = NULL, logo_em = NULL WHERE id = $1", [igreja]);
    return;
  }
  const dados = Buffer.from(base64, "base64");
  const tipo = tipoDaImagem(dados);
  if (!tipo) throw new ErroHttp(400, "Use uma imagem PNG, JPG ou WebP.");
  await db.query("UPDATE igrejas SET logo = $2, logo_tipo = $3, logo_em = clock_timestamp() WHERE id = $1", [igreja, dados, tipo]);
}

export async function lerLogo(db: Db, igrejaId?: string) {
  const [l] = await db.query<{ logo: Uint8Array | null; logo_tipo: string | null }>(
    "SELECT logo, logo_tipo FROM igrejas WHERE ($1::uuid IS NULL OR id = $1) ORDER BY criado_em, id LIMIT 1",
    [igrejaId ?? null],
  );
  return l?.logo && l.logo_tipo ? { dados: Buffer.from(l.logo), tipo: l.logo_tipo } : undefined;
}
