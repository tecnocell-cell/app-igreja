import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import { SO_A_PROXIMA } from "./mural.js";
import { acessoDe } from "./acessos.js";
import { lerPregacoes, type PregacaoPublica } from "./pregacoesDoSite.js";
import { lerAparencia, lerMenu, lerNoAr, lerNoticias, lerPagina } from "./cms.js";
import type { Aparencia } from "./esquemasSite.js";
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
  /** Só vem quando dá para se inscrever pelo site. */
  inscricao: string | null;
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
  aparencia: Aparencia;
  /** As páginas publicadas que aparecem no menu. */
  menu: { slug: string; titulo: string }[];
  /** Os endereços de todas as páginas publicadas. */
  no_ar: string[];
  /** Os trechos da página inicial, para o menu. */
  secoes: Secao[];
  /** As mais recentes. */
  pregacoes: PregacaoPublica[];
  noticias: { slug: string; titulo: string; resumo: string; capa: { id: string; descricao: string } | null; publicado_em: string }[];
}
export type Secao = "cultos" | "agenda" | "contato" | "contribua";

const VAZIO: DadosSite = { apresentacao: "", horarios: [], endereco: "", whatsapp: "", instagram: "", youtube: "", facebook: "", email: "" };

/**
 * O site mostra a igreja de quem entrou; para visitantes, a primeira igreja deste servidor.
 * Undefined só quando ainda não há igreja nenhuma.
 */
export async function lerSite(db: Db, igrejaId?: string): Promise<(Site & { id: string }) | undefined> {
  const [ig] = await db.query<{ id: string; nome: string; site: Partial<DadosSite>; aparencia: unknown; logo_em: Date | null }>(
    `SELECT id, nome, site, aparencia, logo_em FROM igrejas WHERE ($1::uuid IS NULL OR id = $1) ORDER BY criado_em, id LIMIT 1`,
    [igrejaId ?? null],
  );
  if (!ig) return undefined;
  const eventos = await db.query<EventoPublico>(
    `SELECT p.titulo, p.texto, p.inicio, p.local, coalesce(c.nome, '') AS onde,
            CASE WHEN e.no_site AND NOT e.encerrada AND p.inicio > now() AND (e.ate IS NULL OR e.ate > now()) THEN p.id END AS inscricao
       FROM publicacoes p LEFT JOIN congregacoes c ON c.id = p.congregacao_id LEFT JOIN eventos_inscricao e ON e.publicacao_id = p.id
      WHERE p.igreja_id = $1 AND p.publica AND p.tipo = 'evento' AND p.inicio > now() - interval '6 hours' AND ${SO_A_PROXIMA}
      ORDER BY p.inicio LIMIT 12`,
    [ig.id],
  );
  const [menu, no_ar, noticias, inicio, pregacoes] = await Promise.all([lerMenu(db, ig.id), lerNoAr(db, ig.id), lerNoticias(db, ig.id, 12), lerPagina(db, ig.id, "inicio", ""), lerPregacoes(db, ig.id, 12)]);
  const dados = { ...VAZIO, ...ig.site };
  const tem = {
    cultos: ["horarios", true],
    agenda: ["eventos", true],
    contribua: ["contribuicao", inicio!.blocos.some((b) => b.tipo === "contribuicao" && (b.chave || b.texto))],
    contato: ["contato", true],
  } as const;
  const secoes = (Object.keys(tem) as Secao[]).filter((s) => tem[s][1] && inicio!.blocos.some((b) => b.tipo === tem[s][0]));
  return {
    ...dados, id: ig.id, nome: ig.nome, logo: ig.logo_em ? String(ig.logo_em.getTime()) : null, eventos,
    aparencia: lerAparencia(ig.aparencia), menu, no_ar, secoes, noticias, pregacoes,
  };
}

/** A igreja que um visitante vê: a de quem entrou ou a primeira do servidor. */
export async function igrejaDoSite(db: Db, igrejaId?: string) {
  if (igrejaId) return igrejaId;
  const [ig] = await db.query<{ id: string }>("SELECT id FROM igrejas ORDER BY criado_em, id LIMIT 1");
  if (!ig) throw new ErroHttp(404, "Este servidor ainda não tem igreja.");
  return ig.id;
}

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Título, resumo e imagem no HTML: é o que o WhatsApp e os buscadores leem, sem rodar o app. */
export function comCabecalho(html: string, c: { titulo: string; resumo: string; imagem?: string }) {
  const resumo = escapar(c.resumo.replace(/\s+/g, " ").trim().slice(0, 200));
  const marcas = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapar(c.titulo)}" />`,
    resumo && `<meta property="og:description" content="${resumo}" />`,
    c.imagem && `<meta property="og:image" content="${escapar(c.imagem)}" />`,
  ].filter(Boolean).join("\n    ");
  // Funções no lugar de textos: "$&" num título não pode virar comando de substituição.
  return html
    .replace(/<meta name="description"[^>]*>/, () => (resumo ? `<meta name="description" content="${resumo}" />` : ""))
    .replace(/<title>[^<]*<\/title>/, () => `${marcas}\n    <title>${escapar(c.titulo)}</title>`);
}

/** O nome que aparece na aba, nos avisos do aparelho e embaixo do ícone. Vazio enquanto não há igreja. */
export async function nomeDaIgreja(db: Db, igrejaId?: string) {
  const [ig] = await db.query<{ nome: string }>("SELECT nome FROM igrejas WHERE ($1::uuid IS NULL OR id = $1) ORDER BY criado_em, id LIMIT 1", [igrejaId ?? null]);
  return ig?.nome ?? "";
}
/** Embaixo do ícone cabem poucas letras: corta no fim de uma palavra. */
export function nomeCurto(nome: string) {
  if (nome.length <= 14) return nome;
  const inteiras = nome.slice(0, 15).replace(/\s+\S*$/, "").trim();
  return inteiras.length <= 14 ? inteiras : nome.slice(0, 14).trim();
}
export function manifestoCom(texto: string, nome: string) {
  return nome ? JSON.stringify({ ...JSON.parse(texto), name: nome, short_name: nomeCurto(nome) }) : texto;
}
export const comNomeDoApp = (html: string, nome: string) => (nome
  ? html.replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*/, (_, antes: string) => antes + escapar(nomeCurto(nome))).replace(/<title>[^<]*<\/title>/, () => `<title>${escapar(nome)}</title>`)
  : html);

// O id não importa aqui: a regra só olha as funções.
export const cuidaDoSite = (vinculo: Vinculo | null | undefined) => !!vinculo && acessoDe("", vinculo).cuidaDoSite;
export function soAdmin(vinculo: Vinculo | null | undefined) {
  if (!vinculo || !cuidaDoSite(vinculo)) throw new ErroHttp(403, "Só o pastor presidente e o editor do site podem mudar o site.");
  return vinculo.igreja.id;
}

export async function salvarSite(db: Db, vinculo: Vinculo | null | undefined, dados: DadosSite) {
  await db.query("UPDATE igrejas SET site = $2::jsonb WHERE id = $1", [soAdmin(vinculo), JSON.stringify(dados)]);
}

/** Confere pelo conteúdo, não pelo que o navegador disse: só PNG, JPEG e WebP. */
export function tipoDaImagem(b: Buffer) {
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
