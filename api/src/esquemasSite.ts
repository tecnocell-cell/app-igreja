import { z } from "zod";

/* O que entra no CMS do site. Nada aqui aceita HTML: os textos são simples, e quem desenha é o tema. */

const texto = (maximo: number) => z.string().max(maximo, `Use até ${maximo} caracteres`).default("");
const linha = (maximo: number) => z.string().trim().max(maximo, `Use até ${maximo} caracteres`).default("");

/** Endereço da web, e-mail, telefone, uma página do próprio site ou um dado da igreja ("mapa", "whatsapp"). */
export const LINK = /^(?:https:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:\+?[\d-]+|\/site(?:\/[a-z0-9-]+){0,2}(?:#[a-z]+)?|\/entrar|mapa|whatsapp)$/i;
const link = z.string().trim().max(500).refine((v) => v === "" || LINK.test(v), "Link inválido: use o endereço completo, começando com https://").default("");
const imagem = z.strictObject({ id: z.uuid(), descricao: linha(200) }).nullable().default(null);
const botoes = z.array(z.strictObject({ texto: linha(40), link })).max(3).default([]);

const base = {
  id: z.string().min(1).max(40),
  rotulo: linha(60),
  titulo: linha(160),
  fundo: z.enum(["claro", "alternado", "cor"]).default("claro"),
};

/** Só vídeos do YouTube: são mostrados dentro da página, e outro endereço poderia mostrar qualquer coisa ali. */
export const YOUTUBE = /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|live\/|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/;

const bloco = z.discriminatedUnion("tipo", [
  z.strictObject({ ...base, tipo: z.literal("capa"), texto: texto(600), imagem, alinhamento: z.enum(["esquerda", "centro"]).default("esquerda"), botoes }),
  z.strictObject({ ...base, tipo: z.literal("texto"), texto: texto(20_000) }),
  z.strictObject({ ...base, tipo: z.literal("imagem_texto"), texto: texto(5_000), imagem, lado: z.enum(["esquerda", "direita"]).default("direita"), botoes }),
  z.strictObject({
    ...base,
    tipo: z.literal("cartoes"),
    texto: texto(600),
    itens: z.array(z.strictObject({ titulo: linha(120), texto: texto(800), imagem, link })).max(24).default([]),
  }),
  z.strictObject({ ...base, tipo: z.literal("galeria"), imagens: z.array(z.strictObject({ id: z.uuid(), descricao: linha(200) })).max(40).default([]) }),
  z.strictObject({
    ...base,
    tipo: z.literal("video"),
    texto: texto(600),
    url: z.string().trim().max(300).refine((v) => v === "" || YOUTUBE.test(v), "Use o link de um vídeo do YouTube").default(""),
  }),
  z.strictObject({ ...base, tipo: z.literal("versiculo"), texto: texto(800), referencia: linha(80) }),
  z.strictObject({ ...base, tipo: z.literal("horarios") }),
  z.strictObject({ ...base, tipo: z.literal("eventos"), quantidade: z.int().min(1).max(12).default(6) }),
  z.strictObject({ ...base, tipo: z.literal("noticias"), quantidade: z.int().min(1).max(12).default(3) }),
  z.strictObject({ ...base, tipo: z.literal("pregacoes"), quantidade: z.int().min(1).max(12).default(3) }),
  z.strictObject({ ...base, tipo: z.literal("chamada"), texto: texto(600), botoes }),
  z.strictObject({ ...base, tipo: z.literal("contato"), mapa: z.boolean().default(false) }),
  z.strictObject({ ...base, tipo: z.literal("formulario"), qual: z.enum(["visitante", "oracao"]).default("visitante"), texto: texto(600) }),
  z.strictObject({ ...base, tipo: z.literal("contribuicao"), texto: texto(1_000), chave: linha(140), favorecido: linha(120) }),
]);
export type Bloco = z.infer<typeof bloco>;

export const conteudo = z.strictObject({
  titulo: z.string().trim().min(1, "Informe o título").max(160),
  resumo: linha(300),
  capa: imagem,
  blocos: z.array(bloco).max(40, "Use até 40 blocos por página").default([]),
});
export type Conteudo = z.infer<typeof conteudo>;

export const RESERVADOS = ["noticias", "inicio", "pregacoes", "eventos"];
const slug = z.string().trim().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "No endereço, use só letras minúsculas, números e hífens")
  .refine((v) => !RESERVADOS.includes(v), "Este endereço já é usado pelo site");

export const novaPagina = z.strictObject({ tipo: z.enum(["pagina", "noticia"]), conteudo, no_menu: z.boolean().default(false) });
export const edicaoPagina = z.strictObject({ conteudo, slug: slug.optional(), no_menu: z.boolean().optional(), publicar: z.boolean().default(false) });
export const ordemPaginas = z.strictObject({ ids: z.array(z.uuid()).max(200) });

export const TEMAS = ["assembleia", "noite", "sol", "oliveira", "classico", "tradicao", "leve", "juventude"] as const;
const cor = z.union([z.literal(""), z.string().regex(/^#[0-9a-f]{6}$/i, "Cor inválida")]).default("");
const itemDeMenu = z.strictObject({ texto: linha(40), link });
/** Os blocos do rodapé. */
const coluna = z.discriminatedUnion("tipo", [
  z.strictObject({ tipo: z.literal("links"), titulo: linha(40), itens: z.array(itemDeMenu).max(14).default([]) }),
  z.strictObject({ tipo: z.literal("texto"), titulo: linha(40), texto: texto(600) }),
  z.strictObject({ tipo: z.literal("horarios"), titulo: linha(40) }),
  z.strictObject({ tipo: z.literal("contato"), titulo: linha(40) }),
  z.strictObject({ tipo: z.literal("noticias"), titulo: linha(40) }),
  z.strictObject({ tipo: z.literal("eventos"), titulo: linha(40) }),
]);
export const aparencia = z.strictObject({
  tema: z.enum(TEMAS).default("assembleia"),
  /** Vazias, valem as cores do tema. */
  cor,
  destaque: cor,
  /** Só vale no menu automático. */
  secoes_no_menu: z.boolean().default(true),
  cabecalho: z.strictObject({
    faixa: z.boolean().default(true),
    /** Vazio, a faixa mostra o próximo culto. */
    aviso: linha(120),
    aviso_link: link,
    botao: z.strictObject({ texto: linha(24), link }).default({ texto: "Entrar", link: "/entrar" }),
  }).prefault({}),
  /** null: o menu se monta sozinho, com as páginas marcadas "Mostrar no menu". */
  menu: z.array(z.strictObject({ texto: linha(40), link, itens: z.array(itemDeMenu).max(12, "Use até 12 itens em cada submenu").default([]) })).max(14, "Use até 14 itens no menu").nullable().default(null),
  /** O texto embaixo do nome da igreja. */
  rodape: texto(300),
  frase: z.strictObject({ texto: linha(300), referencia: linha(80) }).default({ texto: "Alegrei-me quando me disseram: Vamos à casa do SENHOR.", referencia: "Salmos 122:1" }),
  /** null: as colunas se montam sozinhas, com as páginas do menu, os horários e os contatos. */
  colunas: z.array(coluna).max(6, "Use até 6 blocos no rodapé").nullable().default(null),
  redes_no_rodape: z.boolean().default(true),
  direitos: linha(160),
});
export type Aparencia = z.infer<typeof aparencia>;
/** Um pedaço da aparência; o que chega é conferido junto com o que já estava guardado. */
export const mudancaDeAparencia = z.record(z.string(), z.unknown());

/** Já reduzida no aparelho. */
export const nomeDaImagem = z.strictObject({ nome: z.string().trim().min(1, "Escreva um nome").max(120) });
export const novaImagem = z.strictObject({ nome: linha(120), dados: z.string().max(900_000, "A imagem ficou grande demais").regex(/^[A-Za-z0-9+/=]+$/) });
