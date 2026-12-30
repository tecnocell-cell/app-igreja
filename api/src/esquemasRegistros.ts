import { z } from "zod";

/* O que chega da Escola Bíblica, das atas, do patrimônio e das pregações do site. */

const id = z.uuid("Código inválido");
const linha = (max: number) => z.string().trim().max(max, `Use até ${max} letras`).default("");
const nome = (max: number, falta: string) => z.string().trim().min(1, falta).max(max, `Use até ${max} letras`);
const amanha = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const dia = z.iso.date("Data inválida").refine((v) => v >= "1900-01-01" && v <= "2100-12-31", "Data fora do intervalo");
/** Até hoje, com a folga do fuso. */
const diaPassado = dia.refine((v) => v <= amanha(), "A data não pode ser no futuro");
const quantos = z.int().min(0).max(100_000);

export const turma = z.strictObject({ congregacao_id: id, nome: nome(80, "Dê um nome à turma"), publico: linha(80), ativa: z.boolean().default(true), professores: z.array(id).max(20) });
export const novosAlunos = z.strictObject({ alunos: z.array(z.strictObject({ usuario_id: id.nullable(), nome: linha(120) }).refine((a) => a.usuario_id || a.nome, "Escreva o nome do aluno")).min(1).max(200) });
export const novaAula = z.strictObject({ id: id.optional(), data: diaPassado, licao: linha(160) });
export const edicaoAula = z.strictObject({ data: diaPassado, licao: linha(160).unwrap(), visitantes: quantos, biblias: quantos, revistas: quantos, oferta: z.int().min(0).max(100_000_000) }).partial();
export const periodo = z.object({ congregacao: id, de: dia, ate: dia });
export const congregacao = z.object({ congregacao: id });

export const ata = z.strictObject({
  congregacao_id: id, titulo: nome(160, "Dê um título à ata"), data: diaPassado, hora: linha(20), local: linha(160), presidiu: linha(160), secretariou: linha(160),
  presentes: linha(6_000), texto: z.string().max(60_000, "O texto passou do limite").default(""),
});
export const fechamentoDaAta = z.strictObject({ numero: z.int().min(1, "O número começa em 1").max(1_000_000) });

export const CATEGORIAS_DE_BENS = ["Som e imagem", "Instrumentos", "Móveis", "Eletrodomésticos", "Informática", "Veículos", "Imóveis", "Livros e material", "Outros"] as const;
export const bem = z.strictObject({
  congregacao_id: id, nome: nome(160, "Escreva o que é o bem"), categoria: z.enum(CATEGORIAS_DE_BENS), quantidade: z.int().min(1).max(100_000).default(1),
  estado: z.enum(["novo", "bom", "regular", "ruim"]), local: linha(160), responsavel: linha(160), origem: z.enum(["compra", "doacao", "outro"]),
  adquirido_em: diaPassado.nullable().default(null), valor: z.int().min(0).max(100_000_000_000).nullable().default(null), observacao: linha(1_000),
});
export const baixaDoBem = z.strictObject({ motivo: nome(300, "Diga o motivo da baixa"), data: diaPassado });

export const pregacaoDoSite = z.strictObject({
  titulo: nome(160, "Dê um título à pregação"), pregador: linha(120), data: diaPassado, referencia: linha(80), resumo: linha(600),
  url: z.string().trim().max(400).regex(/^https:\/\/[^\s"'<>]+$/i, "Use o endereço completo do vídeo ou do áudio, começando com https://"), no_ar: z.boolean().default(true),
});

/** A agenda única pede um mês por vez, com as pontas da semana. */
export const intervalo = z.object({ de: z.iso.datetime({ offset: true }), ate: z.iso.datetime({ offset: true }) })
  .refine((p) => Date.parse(p.ate) > Date.parse(p.de) && Date.parse(p.ate) - Date.parse(p.de) <= 100 * 86_400_000, "Peça até três meses por vez");
export const busca = z.object({ q: z.string().trim().min(2, "Escreva pelo menos 2 letras").max(80) });
