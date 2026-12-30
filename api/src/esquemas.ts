import { z } from "zod";
import { CARGOS, FUNCOES } from "./acessos.js";
import { FORMAS } from "./financas.js";

// Mensagens de validação em português.
z.config(z.locales.pt());

const texto = (max: number) => z.string().max(max);

// Títulos e referências são de uma linha e perdem espaços nas pontas; os textos longos
// ficam como foram digitados, porque o salvamento automático pode pegar uma frase no meio.
const camposMensagem = {
  titulo: texto(200).trim().min(1, "Informe o título da mensagem"),
  texto_base: texto(200).trim(),
  duracao_minutos: z.number().int().min(1).max(300),
  serie: texto(100).trim(),
};

const camposTopico = {
  titulo: texto(200).trim(),
  versiculo_base: texto(200).trim(),
  observacao: texto(20_000),
  aplicacao: texto(20_000),
  ilustracao: texto(20_000),
  frase_chave: texto(500),
  notas: texto(20_000),
};

const naoVazio = (dados: object) => Object.keys(dados).length > 0;
const semCampos = { message: "Nenhum campo para alterar" };

export const novaMensagem = z.strictObject(camposMensagem).partial({ texto_base: true, duracao_minutos: true, serie: true });
export const edicaoMensagem = z.strictObject(camposMensagem).partial().refine(naoVazio, semCampos);
export const novoTopico = z.strictObject(camposTopico).partial();
export const edicaoTopico = z.strictObject(camposTopico).partial().refine(naoVazio, semCampos);
export const ordemTopicos = z.strictObject({ ids: z.array(z.uuid()).max(500) });
export const id = z.uuid("Identificador inválido");
export const busca = z.string().trim().max(200).default("");

const livro = z.string().regex(/^[1-3A-Z][A-Z]{2}$/, "Livro inválido");
const numero = (max: number) => z.coerce.number().int().min(1).max(max);
export const capituloBiblia = z.object({ livro, capitulo: numero(150) });
export const versiculoBiblia = capituloBiblia.extend({ versiculo: numero(176) });
export const corMarcacao = z.strictObject({ cor: z.enum(["amarelo", "verde", "rosa"]) });

export const email = z.string().trim().toLowerCase().max(254).pipe(z.email("E-mail inválido"));
const senhaNova = z.string().min(8, "A senha precisa ter pelo menos 8 caracteres").max(200);
const senhaAtual = z.string().min(1, "Informe a senha").max(200);
export function fusoValido(fuso: string) {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso });
    return true;
  } catch {
    return false;
  }
}
export const nomePessoa = z.strictObject({ nome: texto(100).trim().min(1, "Informe o seu nome") });

const UFS = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN",
  "RO", "RR", "RS", "SC", "SE", "SP", "TO"] as const;
export const ESTADOS_CIVIS = ["solteiro", "casado", "uniao_estavel", "divorciado", "viuvo"] as const;
export const FORMAS_DE_RECEPCAO = ["batismo", "carta", "aclamacao", "outro"] as const;
export const MOTIVOS_DE_SAIDA = ["transferido", "desligado", "falecido", "a_pedido", "outro"] as const;
const so = (v: string) => v.replace(/\D/g, "");
/** DDD e número, com ou sem o 55 do Brasil; guardado só com os dígitos. */
export const celular = z
  .string()
  .max(30)
  .transform((v) => so(v).replace(/^55(?=\d{10,11}$)/, ""))
  .refine((v) => /^[1-9][1-9]\d{8,9}$/.test(v) && (v.length === 10 || v[2] === "9"), "Celular inválido. Use o DDD e o número, como (11) 98765-4321");
const cep = z.string().max(12).transform(so).refine((v) => v.length === 8, "CEP inválido. São 8 números");
const obrigatorio = (max: number, falta: string) => texto(max).trim().min(1, falta);
/** Data do calendário, sem hora; não pode estar no futuro. */
const diaPassado = z.iso
  .date("Data inválida")
  .refine((v) => v >= "1900-01-01" && v <= new Date().toISOString().slice(0, 10), "Data fora do intervalo")
  .nullable()
  .default(null);
const camposFicha = {
  nome_completo: obrigatorio(150, "Informe o nome completo").refine((v) => /\S+\s+\S+/.test(v), "Informe o nome e o sobrenome"),
  celular,
  cep,
  logradouro: obrigatorio(150, "Informe a rua"),
  numero: obrigatorio(20, "Informe o número (ou s/n)"),
  complemento: texto(80).trim().default(""),
  bairro: obrigatorio(80, "Informe o bairro"),
  cidade: obrigatorio(80, "Informe a cidade"),
  uf: z.string().trim().toUpperCase().pipe(z.enum(UFS, "Estado inválido")),
  nascimento: diaPassado,
  estado_civil: z.enum(ESTADOS_CIVIS).nullable().default(null),
  batismo: diaPassado,
  membresia: diaPassado,
  forma_recepcao: z.enum(FORMAS_DE_RECEPCAO).nullable().default(null),
  conversao: diaPassado,
  igreja_batismo: texto(150).trim().default(""),
};
/** A própria pessoa preenche e aceita o termo. */
export const fichaPropria = z.strictObject({ ...camposFicha, termo: z.literal(true, "É preciso aceitar o termo para continuar") });
export const novaConta = z.strictObject({
  email,
  senha: senhaNova,
  convite: z.string().max(40).optional(),
  igreja: texto(120).trim().optional(),
  nome: texto(100).trim().optional(),
  // O termo aceito é conferido e não é guardado: o que fica é a data do aceite.
  ficha: fichaPropria.transform(({ termo: _, ...dados }) => dados).optional(),
});
export const convite = z.strictObject({ codigo: z.string().trim().min(1, "Informe o código").max(40) });
/** A secretaria corrige a ficha de alguém; o termo continua sendo da pessoa. */
export const fichaDeOutro = z.strictObject(camposFicha);
/** De quem não usa o app, a secretaria anota o que souber: só o nome é obrigatório. */
const ouVazio = <T extends z.ZodType>(regra: T) => z.union([z.literal(""), regra]).default("" as never);
export const fichaSemConta = z.strictObject({
  ...camposFicha,
  celular: ouVazio(celular), cep: ouVazio(cep), logradouro: texto(150).trim().default(""), numero: texto(20).trim().default(""),
  bairro: texto(80).trim().default(""), cidade: texto(80).trim().default(""), uf: ouVazio(camposFicha.uf),
});
const autorizado = z.literal(true, "Confirme que a pessoa, ou o responsável, autorizou o cadastro");
export const novoCadastro = z.strictObject({ congregacao_id: id, cargo: z.enum(CARGOS).exclude(["Pastor presidente"]).default("Membro"), ficha: fichaSemConta, autorizado, repetido: z.boolean().default(false) });
export const importacaoDePessoas = z.strictObject({
  congregacao_id: id, autorizado,
  pessoas: z.array(z.strictObject({ cargo: z.enum(CARGOS).exclude(["Pastor presidente"]).default("Membro"), ficha: fichaSemConta })).min(1, "A lista está vazia").max(500, "Envie até 500 pessoas por vez"),
});
export const termo = z.strictObject({ texto: texto(10_000).trim().min(50, "O termo está curto demais") });
export const exclusao = z.strictObject({ senha: senhaAtual });
/** Como o evento recebe inscrições. */
export const inscricaoDoEvento = z.strictObject({
  vagas: z.int().min(1, "Use pelo menos 1 vaga").max(100_000).nullable().default(null),
  ate: z.iso.datetime({ offset: true, error: "Confira a data final das inscrições" }).nullable().default(null),
  valor: z.int().min(1, "Valor inválido").max(100_000_00).nullable().default(null),
  no_site: z.boolean().default(false),
  encerrada: z.boolean().default(false),
});
export const novaPublicacao = z
  .strictObject({
    tipo: z.enum(["aviso", "evento"]),
    titulo: texto(150).trim().min(1, "Informe o título"),
    texto: texto(5_000).default(""),
    inicio: z.iso.datetime({ offset: true }).nullable().default(null),
    local: texto(150).trim().default(""),
    fixado: z.boolean().default(false),
    publica: z.boolean().default(false),
    fuso: z.string().max(60).refine(fusoValido, "Fuso horário inválido").default("America/Sao_Paulo"),
    congregacao_id: id.nullable(),
    departamento_id: id.nullable(),
    inscricao: inscricaoDoEvento.nullable().default(null),
    lembrar: z.boolean().default(false),
    repetir: z.array(z.iso.datetime({ offset: true })).max(60, "Use até 60 datas").default([]),
  })
  .refine((p) => !p.repetir.length || (p.tipo === "evento" && !p.inscricao), { message: "Só eventos sem inscrição se repetem", path: ["repetir"] })
  .refine((p) => p.repetir.every((d, i) => Date.parse(d) > Date.parse(p.repetir[i - 1] ?? p.inicio ?? "")), { message: "As datas precisam vir uma depois da outra", path: ["repetir"] })
  .refine((p) => p.tipo === "evento" || !p.inscricao, { message: "Só eventos recebem inscrições", path: ["inscricao"] })
  .refine((p) => !p.inscricao?.ate || !p.inicio || new Date(p.inscricao.ate) <= new Date(p.inicio), { message: "As inscrições precisam acabar antes de o evento começar", path: ["inscricao"] })
  .refine((p) => p.tipo === "aviso" || p.inicio, { message: "Informe a data do evento", path: ["inicio"] })
  .refine((p) => p.tipo === "evento" || !p.publica, { message: "Só eventos aparecem no site", path: ["publica"] });

/** Um link de rede social: só https. "@igreja" vira o endereço do Instagram. */
const link = (perfil?: string) =>
  texto(300)
    .trim()
    .transform((v) => (perfil && /^@?[\w.]+$/.test(v) ? `${perfil}${v.replace(/^@/, "")}` : v))
    .refine((v) => v === "" || /^https:\/\/[^\s"'<>]+$/i.test(v), "Use o link completo, começando com https://");
export const site = z.strictObject({
  apresentacao: texto(2_000).trim().default(""),
  horarios: z
    .array(
      z.strictObject({
        dia: texto(40).trim().min(1, "Informe o dia"),
        hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida"),
        nome: texto(80).trim().default(""),
      }),
    )
    .max(20)
    .default([]),
  endereco: texto(300).trim().default(""),
  whatsapp: z.string().trim().max(25).regex(/^\+?[\d\s().-]*$/, "Use só os números do WhatsApp").default(""),
  instagram: link("https://www.instagram.com/").default(""),
  youtube: link().default(""),
  facebook: link().default(""),
  email: z.union([z.literal(""), z.email("E-mail inválido")]).default(""),
});
// Já reduzido no aparelho; 250 kB de texto base64 cabem no limite das chamadas.
export const logo = z.strictObject({ dados: z.string().max(250_000).regex(/^[A-Za-z0-9+/=]+$/).nullable() });
export const nome = z.strictObject({ nome: texto(120).trim().min(1, "Informe o nome") });
export const edicaoPessoa = z
  .strictObject({
    cargo: z.enum(CARGOS),
    situacao: z.enum(["ativo", "bloqueado", "desativado"]),
    motivo_saida: z.enum(MOTIVOS_DE_SAIDA),
    congregacao_id: id,
    departamentos: z.array(id).max(100),
  })
  .partial()
  .refine(naoVazio, semCampos);
export const novaFuncao = z.strictObject({
  funcao: z.enum(FUNCOES).exclude(["presidente"]),
  congregacao_id: id.nullable().default(null),
  departamento_id: id.nullable().default(null),
});
export const presidencia = z.strictObject({ usuario_id: id });
const codigoDaEtapa = z.string().trim().min(6, "Informe o código").max(20, "Código incorreto");
/** `codigo`: a segunda etapa, para quem a ligou. */
export const entrada = z.strictObject({ email, senha: senhaAtual, codigo: codigoDaEtapa.optional() });
export const soSenha = z.strictObject({ senha: senhaAtual });
export const soCodigo = z.strictObject({ codigo: codigoDaEtapa });
/** O código do link de senha nova (ver contas.ts). */
export const linkDeSenha = z.strictObject({ codigo: z.string().regex(/^[\w-]{43}$/, "Este link não vale mais. Peça outro à secretaria.") });
export const senhaPeloLink = z.strictObject({ ...linkDeSenha.shape, senha: senhaNova, email: email.optional() });
export const trocaSenha = z.strictObject({ atual: senhaAtual, nova: senhaNova });

/** Sem mensagem, o telão serve aos hinos. */
export const inicioProjecao = z.strictObject({ mensagem_id: id.nullable() });
export const estadoProjecao = z.strictObject({
  apagado: z.boolean(),
  conteudo: z.discriminatedUnion("tipo", [
    z.strictObject({ tipo: z.literal("capa") }),
    z.strictObject({ tipo: z.literal("topico"), topico_id: id }),
    z.strictObject({ tipo: z.literal("slide"), slide_id: id }),
    z.strictObject({
      tipo: z.literal("versiculo"),
      referencia: texto(100).trim().min(1),
      versos: z.array(z.strictObject({ numero: z.number().int().min(1).max(176), texto: texto(1000) })).min(1).max(20),
    }),
    z.strictObject({ tipo: z.literal("hino"), titulo: texto(250).trim().min(1), coro: z.boolean(), texto: texto(3000).trim().min(1) }),
    // Só o nome de um arquivo do panorama: o telão monta o endereço, e nada de fora entra.
    z.strictObject({ tipo: z.literal("imagem"), imagem: z.string().regex(/^[\w-]{1,40}$/), legenda: texto(200).trim() }),
  ]),
});
export const codigoProjecao = z.strictObject({ codigo: z.string().regex(/^\d{6}$/, "O código tem 6 números") });
export const aparelho = z.string().regex(/^[\w-]{8,64}$/, "Aparelho inválido");

/** Os desenhos estão em web/src/estilo.css (.fundo-*). */
export const FUNDOS = ["mata", "noite", "alvorada", "trigo", "mar", "vinho", "pedra", "papel"] as const;
export type Fundo = (typeof FUNDOS)[number];
const camposSlide = {
  topico_id: id.nullable(),
  titulo: texto(200),
  subtitulo: texto(200),
  texto: texto(600),
  fundo: z.enum(FUNDOS),
  imagem: id.nullable(),
  /** Atrás do texto, ao lado dele, ou só a imagem na tela. */
  imagem_modo: z.enum(["fundo", "lado", "inteira"]),
};
/** Já reduzida no aparelho. */
export const imagemDoSlide = z.strictObject({ dados: z.string().max(900_000, "A imagem ficou grande demais").regex(/^[A-Za-z0-9+/=]+$/) });
/** O número de um esboço da coleção particular. */
export const numeroDoEsboco = z.string().regex(/^\d{4}$/);
export const chaveDeAnotacao = z.string().regex(/^(s\d{4}-\d{2}-\d{2}|m\d{4}-\d{2}|e\d{4})$/);
const dataDeAnotacao = z.iso.date("Informe uma data válida").nullable();
/** Só o que mudou; nulo apaga o campo. */
export const anotacaoDoPulpito = z.strictObject({
  culto: numeroDoEsboco.nullable(),
  celula: numeroDoEsboco.nullable(),
  ebd: numeroDoEsboco.nullable(),
  culto_em: dataDeAnotacao,
  celula_em: dataDeAnotacao,
  ebd_em: dataDeAnotacao,
  obs: texto(4000).nullable(),
}).partial();
export const novoSlide = z.strictObject(camposSlide).partial();
export const edicaoSlide = z.strictObject(camposSlide).partial().refine(naoVazio, semCampos);
export const pedidoImportacao = z.strictObject({
  // Uma pregação de uma hora falada tem perto de 50 mil letras.
  texto: texto(80_000).refine((t) => /\p{L}/u.test(t), "Cole o texto da pregação"),
  com_ia: z.boolean(),
});
export const pedidoCriacao = z
  .strictObject({
    tema: texto(300).trim(),
    texto: texto(200).trim(),
    publico: texto(200).trim(),
    objetivo: texto(500).trim(),
    minutos: z.number().int().min(5).max(90),
  })
  .refine((p) => /\p{L}/u.test(p.tema + p.texto), "Informe o tema ou o texto bíblico");
const dia = z.iso.date("Informe uma data válida");
const camposLicao = {
  titulo: texto(200).trim().min(1, "Informe o título da lição"),
  data: dia.nullable(),
  texto_aureo: texto(1000).trim(),
  leitura: texto(200).trim(),
  texto: texto(100_000),
  notas: texto(50_000),
  dada: z.boolean(),
};
const novaLicao = z.strictObject(camposLicao).partial().required({ titulo: true, texto: true });
const camposRevista = { titulo: texto(200).trim().min(1, "Informe o nome da revista"), turma: texto(100).trim() };
const detalhesRevista = { tema: texto(200).trim().optional(), trimestre: texto(40).trim().optional(), comentarista: texto(100).trim().optional() };
export const novasLicoes = z.strictObject({ licoes: z.array(novaLicao).min(1, "Escolha ao menos uma lição").max(100) });
export const novaRevista = novasLicoes.extend({ ...camposRevista, ...detalhesRevista });
export const edicaoRevista = z.strictObject({ ...camposRevista, ...detalhesRevista, compartilhada: z.boolean() }).partial().refine(naoVazio, semCampos);
export const edicaoLicao = z.strictObject(camposLicao).partial().refine(naoVazio, semCampos);

/** As etapas são as de web/public/biblia/panorama.json. */
const etapa = z.string().regex(/^\w{2,20}$/, "Etapa inválida");
export const planoEstudo = z.strictObject({
  ordem: z.enum(["biblia", "fatos"]),
  /** Dias da semana em que a pessoa estuda; 0 é domingo. */
  dias: z.array(z.number().int().min(0).max(6)).max(7),
  datas: z.record(etapa, dia).refine((d) => Object.keys(d).length <= 200, "Etapas demais"),
  feitas: z.array(etapa).max(200),
});

const nomeHinario = texto(80).trim().min(1, "Informe o nome do hinário");
export const hinario = z.strictObject({ nome: nomeHinario });
const camposHino = {
  numero: z.number().int().min(1, "O número começa em 1").max(9999).nullable(),
  titulo: texto(200).trim().min(1, "Informe o título do hino"),
  letra: texto(20_000).trim(),
};
export const novoHino = z.strictObject(camposHino);
/** O hinário colado inteiro vai em partes; cada uma cabe no limite comum de um pedido. */
export const loteDeHinos = z.strictObject({
  hinos: z.array(z.strictObject({ ...camposHino, numero: camposHino.numero.unwrap() })).min(1).max(200),
  substituir: z.boolean(),
});
export const edicaoHino = z.strictObject(camposHino).partial().refine(naoVazio, semCampos);

export const pedidoRascunho = z.strictObject({ com_ia: z.boolean() });

const fuso = z.string().max(64).refine((valor) => {
  try {
    return Boolean(new Intl.DateTimeFormat("pt-BR", { timeZone: valor }));
  } catch {
    return false;
  }
}, "Fuso horário inválido");
export const compromisso = z.strictObject({
  titulo: texto(200).trim().min(1, "Informe o título do compromisso"),
  local: texto(200).trim(),
  mensagem_id: id.nullable(),
  inicio: z.iso.datetime({ offset: true, error: "Informe a data e a hora" }),
  fuso,
  lembrete_minutos: z.number().int().min(0).max(20_160).nullable(),
});

// O servidor envia dados para este endereço. Aceitar qualquer um deixaria alguém usá-lo para alcançar a rede interna.
const servicosDePush = /^(fcm\.googleapis\.com|.+\.push\.services\.mozilla\.com|.+\.push\.apple\.com|.+\.notify\.windows\.com)$/;
export const enderecoPush = z.url({ protocol: /^https$/ }).max(1000).refine((endereco) => {
  const { hostname, port } = new URL(endereco);
  return !port && servicosDePush.test(hostname);
}, "Serviço de notificação desconhecido");
export const inscricaoPush = z.strictObject({
  endpoint: enderecoPush,
  p256dh: z.string().regex(/^[\w-]{80,100}=*$/),
  auth: z.string().regex(/^[\w-]{16,40}=*$/),
});
export const saidaPush = z.strictObject({ endpoint: enderecoPush });

// Finanças. Os valores chegam em centavos, inteiros.
const centavos = z.number().int("Valor inválido").positive("O valor precisa ser maior que zero").max(1_000_000_000, "Valor alto demais");
const dataLancamento = z.iso.date("Data inválida").refine((v) => v >= "2000-01-01", "Data inválida");
const descricao = texto(200).trim().min(3, "Descreva o lançamento");
export const ano = z.string().regex(/^20\d{2}$/, "Ano inválido");
export const mes = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido");
const umDia = 86_400_000;
export const relatorio = z
  .object({
    de: dataLancamento,
    ate: dataLancamento,
    onde: z.union([z.literal("igreja"), id]).optional(),
    lugar: z.enum(["dinheiro", "banco"]).optional(),
    lista: z.literal("1").optional(),
  })
  .refine((p) => p.de <= p.ate, { message: "A data final vem antes da inicial", path: ["ate"] })
  .refine((p) => Date.parse(p.ate) - Date.parse(p.de) < 366 * umDia, { message: "Escolha um período de até um ano", path: ["ate"] });
export const lancamento = z.strictObject({
  tipo: z.enum(["entrada", "saida"]),
  data: dataLancamento,
  valor: centavos,
  categoria: texto(40),
  forma: z.enum(FORMAS),
  descricao,
  conta_fixa_id: id.nullable().default(null),
  contribuinte: id.nullable().default(null),
  // Até 650 KB do arquivo, que em base64 ficam perto de 870 mil letras.
  comprovante: z.string().max(870_000, "O comprovante passou de 650 KB.").regex(/^[A-Za-z0-9+/=]+$/).nullable().default(null),
});
export const repasse = z.strictObject({ destino: id, data: dataLancamento, valor: centavos, forma: z.enum(FORMAS), descricao });
export const estorno = z.strictObject({ motivo: texto(200).trim().min(5, "Explique o motivo do estorno") });
export const reabertura = z.strictObject({ justificativa: texto(300).trim().min(10, "Explique por que o mês precisa ser reaberto") });
export const deposito = z.strictObject({ sentido: z.enum(["deposito", "saque"]), data: dataLancamento, valor: centavos });
export const contaAPagar = z.strictObject({
  descricao: texto(120).trim().min(3, "Descreva a conta"),
  favorecido: texto(70).trim().default(""),
  valor: centavos,
  vencimento: dataLancamento.refine((v) => v <= "2100-12-31", "Data inválida"),
  categoria: texto(40),
  repete: z.boolean().default(false),
});
export const decisaoDaConta = z
  .strictObject({ aprovada: z.boolean(), motivo: texto(300).trim().default("") })
  .refine((d) => d.aprovada || d.motivo.length >= 5, { message: "Explique por que a conta foi recusada", path: ["motivo"] });
export const pagamento = z.strictObject({ data: dataLancamento, forma: z.enum(FORMAS), comprovante: lancamento.shape.comprovante });
export const contaFixa = z.strictObject({
  descricao: texto(120).trim().min(3, "Descreva a conta"),
  valor: centavos,
  dia: z.number().int().min(1, "Dia inválido").max(31, "Dia inválido"),
  categoria: texto(40),
});
