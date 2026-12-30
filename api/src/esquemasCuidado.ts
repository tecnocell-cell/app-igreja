import { z } from "zod";
import { celularOuNada, dia, linha, longo } from "./esquemasConvivencia.js";
import { id } from "./esquemas.js";

/* O que entra nas visitas pastorais, no caminho do novo convertido, nos dias indisponíveis e no orçamento. */

const diaMarcado = z.iso.date("Data inválida").refine((v) => v >= "2000-01-01" && v <= "2100-12-31", "Data fora do intervalo");

export const MOTIVOS_DE_VISITA = ["acompanhamento", "enfermidade", "luto", "familia", "ausente", "novo", "outro"] as const;
const camposDaVisita = {
  usuario_id: id.nullable(), nome: longo(120), celular: celularOuNada, endereco: longo(200),
  motivo: z.enum(MOTIVOS_DE_VISITA), prevista: diaMarcado.nullable(), feita_em: dia.nullable(), visitou: longo(160), anotacao: longo(2_000),
  /** Ao registrar a visita, já deixa a próxima marcada. */
  voltar_em: diaMarcado.nullable().default(null),
};
const conferida = <T extends z.ZodType<{ usuario_id: string | null; nome: string; feita_em: string | null; voltar_em: string | null }>>(s: T) =>
  s.refine((v) => v.usuario_id || v.nome, "Escolha a pessoa ou escreva o nome")
    .refine((v) => !v.voltar_em || (v.feita_em && v.voltar_em > v.feita_em), "A próxima visita precisa ser depois desta");
export const visitaPastoral = conferida(z.strictObject({ congregacao_id: id, ...camposDaVisita }));
export const edicaoDaVisita = conferida(z.strictObject(camposDaVisita));

export const ETAPAS = ["decisao", "discipulado", "batismo", "membro", "encerrado"] as const;
export const novoConvertido = z.strictObject({
  congregacao_id: id, usuario_id: id.nullable().default(null), visitante_id: id.nullable().default(null),
  nome: linha(120).min(2, "Informe o nome"), celular: celularOuNada, decidiu_em: dia, responsavel_id: id.nullable(), observacao: longo(1_000),
});
export const edicaoDoConvertido = z.strictObject({
  nome: linha(120).min(2, "Informe o nome"), celular: celularOuNada.unwrap(), decidiu_em: dia, usuario_id: id.nullable(), responsavel_id: id.nullable(),
  observacao: linha(1_000), etapa: z.enum(ETAPAS), batizado_em: dia.nullable(),
}).partial().refine((v) => Object.keys(v).length > 0, "Nenhum campo para alterar");

export const indisponivel = z.strictObject({ de: diaMarcado, ate: diaMarcado })
  .refine((p) => p.ate >= p.de, "O último dia precisa ser depois do primeiro")
  .refine((p) => Date.parse(p.ate) - Date.parse(p.de) <= 366 * 86_400_000, "Marque até um ano por vez");

export const orcamento = z.strictObject({
  itens: z.array(z.strictObject({ tipo: z.enum(["entrada", "saida"]), categoria: z.string().max(40), valor: z.int().min(0).max(100_000_000_000) })).max(60),
}).refine((o) => new Set(o.itens.map((i) => `${i.tipo} ${i.categoria}`)).size === o.itens.length, "A mesma categoria está duas vezes");
