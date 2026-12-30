import { z } from "zod";
import { celularOuNada, dia, linha, longo } from "./esquemasConvivencia.js";
import { id } from "./esquemas.js";

/* O que entra em famílias, documentos e inscrição em eventos. */

const nascimento = z.iso.date("Data inválida").refine((v) => v >= "1900-01-01" && v <= new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), "Confira a data de nascimento");

export const PARENTESCOS = ["responsavel", "conjuge", "filho", "pai", "irmao", "neto", "avo", "outro"] as const;
export const familia = z.strictObject({
  congregacao_id: id,
  nome: linha(120).min(1, "Informe o nome da família"),
  observacao: longo(1_000),
  pessoas: z
    .array(
      z
        .strictObject({ usuario_id: id.nullable(), nome: longo(120), nascimento: nascimento.nullable().default(null), parentesco: z.enum(PARENTESCOS) })
        .refine((p) => p.usuario_id || p.nome, "Escolha a pessoa ou escreva o nome")
        // De quem tem cadastro, vale o que está na ficha.
        .transform((p) => (p.usuario_id ? { ...p, nome: "", nascimento: null } : p)),
    )
    .min(1, "Coloque pelo menos uma pessoa")
    .max(30, "Use até 30 pessoas")
    .refine((l) => { const ids = l.flatMap((p) => p.usuario_id ?? []); return new Set(ids).size === ids.length; }, "A mesma pessoa está duas vezes na família"),
});

export const TIPOS_DE_DOCUMENTO = ["carteirinha", "membro", "recomendacao", "mudanca", "batismo", "apresentacao"] as const;
export const novosDocumentos = z.strictObject({
  congregacao_id: id,
  tipo: z.enum(TIPOS_DE_DOCUMENTO),
  data: dia,
  validade: z.iso.date("Data inválida").nullable().default(null),
  cidade: linha(120).min(1, "Informe a cidade"),
  assinaturas: z.array(z.strictObject({ nome: linha(120).min(1, "Informe quem assina"), cargo: longo(80) })).min(1, "Informe quem assina").max(3),
  itens: z
    .array(z.strictObject({
      usuario_id: id.nullable(),
      nome: linha(160).min(2, "Informe o nome"),
      titulo: linha(120).min(1, "Informe o título"),
      texto: z.string().trim().max(2_500, "Use até 2500 caracteres").default(""),
      versiculo: z.strictObject({ texto: linha(400), referencia: linha(60) }).nullable().default(null),
      campos: z.array(z.strictObject({ rotulo: linha(40).min(1), valor: linha(120) })).max(10).default([]),
    }))
    .min(1, "Escolha pelo menos uma pessoa")
    .max(80, "Faça até 80 de uma vez"),
}).refine((d) => !d.validade || d.validade > d.data, "A validade precisa ser depois da data do documento")
  .refine((d) => d.tipo === "carteirinha" || d.itens.every((i) => i.texto), "Escreva o texto do documento");
export const cancelamento = z.strictObject({ motivo: linha(300).min(1, "Diga o motivo") });
export const idsDeDocumentos = z.string().transform((v) => v.split(",")).pipe(z.array(id).min(1).max(80));

const quantasPessoas = z.int().min(1, "Conte pelo menos você").max(10, "Use até 10 pessoas em cada inscrição").default(1);
export const minhaInscricao = z.strictObject({ pessoas: quantasPessoas, observacao: longo(300) });
export const inscricaoDeOutro = z.strictObject({ nome: linha(120).min(2, "Informe o nome"), celular: celularOuNada, pessoas: quantasPessoas, observacao: longo(300) });
export const inscricaoDoSite = z.strictObject({
  nome: linha(120).min(2, "Informe o nome"),
  celular: celularOuNada.refine((v) => v, "Informe o celular com DDD, para a igreja falar com você"),
  pessoas: quantasPessoas,
  observacao: longo(300),
  aceite: z.literal(true, "Marque que você autoriza a igreja a guardar estes dados"),
  empresa: z.string().max(200).default(""),
});
export const edicaoInscricao = z
  .strictObject({ pago: z.boolean().optional(), presente: z.boolean().optional(), situacao: z.literal("confirmada").optional() })
  .refine((v) => Object.keys(v).length > 0, "Nenhum campo para alterar");
