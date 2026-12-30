import { z } from "zod";
import { celular, fusoValido, id } from "./esquemas.js";

/* O que entra em visitantes, pedidos de oração, escalas e presença. */

export const linha = (max: number) => z.string().trim().max(max, `Use até ${max} caracteres`);
export const longo = (max: number) => z.string().trim().max(max, `Use até ${max} caracteres`).default("");
export const celularOuNada = z.union([z.literal(""), celular], "Celular inválido. Use o DDD e o número, como (11) 98765-4321").default("");
/** Um dia de folga: o servidor pode já ter virado a data, ou ainda não. */
const amanha = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
export const dia = z.iso.date("Data inválida").refine((v) => v >= "2000-01-01" && v <= amanha(), "A data não pode estar no futuro");
const COMO_CONHECEU = ["", "convite", "perto", "redes", "site", "evento", "outro"] as const;

const dadosDoVisitante = {
  nome: linha(120).min(2, "Informe o nome"),
  celular: celularOuNada,
  bairro: longo(80),
  como_conheceu: z.enum(COMO_CONHECEU).default(""),
};
export const novoVisitante = z.strictObject({ ...dadosDoVisitante, congregacao_id: id, convidado_por: longo(120), observacao: longo(1_000), visita: dia });
export const edicaoVisitante = z
  .strictObject({
    nome: linha(120).min(2, "Informe o nome").optional(),
    celular: z.union([z.literal(""), celular], "Celular inválido. Use o DDD e o número, como (11) 98765-4321").optional(),
    bairro: linha(80).optional(),
    como_conheceu: z.enum(COMO_CONHECEU).optional(),
    convidado_por: linha(120).optional(),
    observacao: linha(1_000).optional(),
    situacao: z.enum(["novo", "em_contato", "frequentando", "membro", "encerrado"]).optional(),
    /** "Eu cuido" e "Deixar de cuidar": só de si mesmo. */
    cuido: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nenhum campo para alterar");
export const novaVisita = z.strictObject({ data: dia });
export const novoContato = z.strictObject({ texto: linha(1_000).min(1, "Escreva o que aconteceu") });

/** Os formulários do site. `empresa` fica escondido: só um robô preenche. */
const doSite = {
  congregacao_id: id.nullable().default(null),
  aceite: z.literal(true, "Marque que você autoriza a igreja a guardar estes dados"),
  empresa: z.string().max(200).default(""),
};
export const visitanteDoSite = z.strictObject({ ...dadosDoVisitante, ...doSite, recado: longo(600), visita: dia });
export const pedidoDoSite = z.strictObject({ ...doSite, nome: longo(120), celular: celularOuNada, texto: linha(1_500).min(3, "Escreva o seu pedido") });

export const novoPedido = z.strictObject({
  texto: linha(1_500).min(3, "Escreva o seu pedido"),
  quem_ve: z.enum(["congregacao", "equipe"]),
  anonimo: z.boolean().default(false),
});
export const mudancaDoPedido = z.strictObject({ situacao: z.enum(["aberto", "respondido", "encerrado"]), testemunho: longo(1_500) });

export const escala = z.strictObject({
  congregacao_id: id,
  departamento_id: id.nullable(),
  titulo: linha(120).min(1, "Informe o nome do culto ou da reunião"),
  inicio: z.iso.datetime({ offset: true, error: "Informe a data e a hora" }),
  fuso: z.string().max(60).refine(fusoValido, "Fuso horário inválido"),
  observacao: longo(1_000),
  pessoas: z
    .array(
      z
        .strictObject({ usuario_id: id.nullable(), nome: longo(120), tarefa: linha(60).min(1, "Diga o que cada pessoa vai fazer") })
        .refine((p) => p.usuario_id || p.nome, "Escolha a pessoa ou escreva o nome"),
    )
    .min(1, "Coloque pelo menos uma pessoa")
    .max(80, "Use até 80 pessoas"),
}).refine((e) => new Set(e.pessoas.map((p) => `${p.usuario_id ?? p.nome.toLowerCase()} ${p.tarefa.toLowerCase()}`)).size === e.pessoas.length, "A mesma pessoa está duas vezes na mesma tarefa");
export const respostaDaEscala = z.strictObject({ aceita: z.boolean(), motivo: longo(300) });
export const lugar = z.object({ congregacao: id, departamento: id.optional() });

// Sem internet, a reunião nasce no aparelho, que já escolhe o código dela.
export const novaReuniao = z.strictObject({ id: id.optional(), congregacao_id: id, departamento_id: id.nullable(), titulo: linha(120).min(1, "Informe o nome da reunião"), data: dia });
const quantos = z.int().min(0).max(100_000);
export const edicaoReuniao = z
  .strictObject({ titulo: linha(120).min(1, "Informe o nome da reunião").optional(), data: dia.optional(), visitantes: quantos.optional(), outros: quantos.optional() })
  .refine((v) => Object.keys(v).length > 0, "Nenhum campo para alterar");
