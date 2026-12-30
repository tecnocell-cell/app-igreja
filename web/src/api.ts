import type { Anotacao, Anotacoes, ColecaoDeEsbocos, EsbocoUsado, MudancaDeAnotacao } from "./pulpito";
export interface Topico {
  id: string;
  mensagem_id: string;
  ordem: number;
  titulo: string;
  versiculo_base: string;
  observacao: string;
  aplicacao: string;
  ilustracao: string;
  frase_chave: string;
  notas: string;
}

/** Os fundos estão desenhados em estilo.css (.fundo-*). */
export const FUNDOS = {
  mata: "Mata",
  noite: "Noite",
  alvorada: "Alvorada",
  trigo: "Trigo",
  mar: "Mar",
  vinho: "Vinho",
  pedra: "Pedra",
  papel: "Papel",
} as const;
export type Fundo = keyof typeof FUNDOS;

/** Slide preparado para uma mensagem. `Slide`, abaixo, é o que o telão está mostrando. */
export interface SlideMensagem {
  id: string;
  mensagem_id: string;
  topico_id: string | null;
  ordem: number;
  titulo: string;
  subtitulo: string;
  texto: string;
  fundo: Fundo;
  /** Ausentes nas cópias guardadas no aparelho antes de existirem fotos nos slides. */
  imagem?: string | null;
  imagem_modo?: ModoDaImagem;
}
/** "inteira" mostra só a imagem, sem o texto. */
export type ModoDaImagem = "fundo" | "lado" | "inteira";
export type CamposSlide = Omit<SlideMensagem, "id" | "mensagem_id" | "ordem">;

export interface Compromisso {
  id: string;
  titulo: string;
  local: string;
  mensagem_id: string | null;
  mensagem_titulo: string | null;
  inicio: string;
  fuso: string;
  lembrete_minutos: number | null;
}
export type CamposCompromisso = Omit<Compromisso, "id" | "mensagem_titulo">;

/** Cronograma do panorama. `datas` tem só o que falta estudar; sem cronograma, fica vazio. */
export interface Plano {
  ordem: "biblia" | "fatos";
  dias: number[];
  datas: Record<string, string>;
  feitas: string[];
}

export interface CamposLicao {
  titulo: string;
  /** Dia da aula, "2026-01-04". */
  data: string | null;
  texto_aureo: string;
  leitura: string;
  texto: string;
  notas: string;
  dada: boolean;
}
/** O que a IA escreveu para o professor. */
export interface Apoio {
  resumo: string;
  contexto: string;
  perguntas: { pergunta: string; resposta: string }[];
  aplicacoes: string[];
}
export type Licao = CamposLicao & { id: string; revista_id: string; ordem: number; atualizado_em: string; apoio?: Apoio | null };
export type LicaoResumo = Omit<Licao, "texto" | "notas" | "apoio">;
export type NovaLicao = Pick<CamposLicao, "titulo" | "texto"> & Partial<CamposLicao>;
export interface CamposRevista {
  titulo: string;
  /** A classe: "Adultos", "Jovens". */
  turma: string;
  tema: string;
  /** "1º trimestre de 2026". */
  trimestre: string;
  comentarista: string;
}
/** O que os alunos veem de uma revista que o professor escolheu mostrar. */
export interface LicaoDaClasse { id: string; titulo: string; data: string; texto_aureo: string; leitura: string }
export interface RevistaDaClasse { id: string; titulo: string; turma: string; professor: string; licoes: LicaoDaClasse[] }
export interface Revista extends CamposRevista {
  id: string;
  /** A congregação vê título, data, leitura e texto áureo das lições. */
  compartilhada?: boolean;
  licoes: LicaoResumo[];
}

export interface Hinario { id: string; nome: string; total: number }
export interface CamposHino {
  numero: number | null;
  titulo: string;
  letra: string;
}
export type Hino = CamposHino & { id: string };
export interface HinarioCompleto { id: string; nome: string; hinos: Hino[] }

export interface Recursos {
  ia: boolean;
  chave_push: string | null;
}

export interface Mensagem {
  id: string;
  titulo: string;
  texto_base: string;
  duracao_minutos: number;
  /** Cópias antigas no aparelho não têm a série. */
  serie?: string;
  criado_em?: string;
  atualizado_em: string;
}

/** `capa` é o fundo do primeiro slide. */
export type MensagemResumo = Mensagem & { total_topicos: number; capa: Fundo | null };
/** `texto_original` só existe nas importadas; cópias antigas no aparelho não têm o campo. */
export type MensagemCompleta = Mensagem & { texto_original?: string; topicos: Topico[]; slides: SlideMensagem[] };
export type CamposMensagem = Pick<Mensagem, "titulo" | "texto_base" | "duracao_minutos"> & { serie: string };
export type CamposTopico = Omit<Topico, "id" | "mensagem_id" | "ordem">;

export type Cor = "amarelo" | "verde" | "rosa";
export interface Marcacao {
  versiculo: number;
  cor: Cor;
}

export interface Explicacao {
  simples: string;
  detalhes: string;
  contexto: string;
}

/** As mesmas de api/src/acessos.ts. O servidor decide; aqui só se escolhe o que mostrar. */
export const FUNCOES = ["presidente", "secretaria_geral", "tesouraria_geral", "editor_site", "dirigente", "secretario", "pregador", "tesoureiro_congregacao", "midia", "recepcao", "intercessao", "escola", "lider", "tesoureiro"] as const;
export type Funcao = (typeof FUNCOES)[number];
export const NOMES_DAS_FUNCOES: Record<Funcao, string> = {
  presidente: "Pastor presidente",
  secretaria_geral: "Secretaria geral",
  tesouraria_geral: "Tesouraria geral",
  dirigente: "Dirigente",
  secretario: "Secretário(a)",
  pregador: "Pregador / professor",
  tesoureiro_congregacao: "Tesoureiro(a) da congregação",
  midia: "Operador(a) de mídia",
  recepcao: "Recepção",
  intercessao: "Equipe de oração",
  editor_site: "Editor do site",
  escola: "Superintendente da Escola Bíblica",
  lider: "Líder",
  tesoureiro: "Tesoureiro(a)",
};
/** O que cada função permite, para explicar na hora de nomear. */
export const SOBRE_AS_FUNCOES: Record<Funcao, string> = {
  presidente: "Cuida da igreja toda: congregações, departamentos, site e nomeações.",
  secretaria_geral: "Vê e cuida do cadastro de todas as congregações; aprova entradas e transfere pessoas.",
  tesouraria_geral: "Cuida da tesouraria da sede e acompanha as finanças de todas as congregações.",
  dirigente: "Responsável pela congregação: aprova entradas, nomeia a liderança dela e publica no mural. Também cuida de famílias, documentos, visitantes, oração, escalas e presença.",
  secretario: "Cuida do cadastro, dos convites, dos visitantes, das famílias, dos documentos, das escalas e da presença da congregação, sem aprovar entradas.",
  pregador: "Usa as ferramentas de preparo: mensagens, Escola Bíblica e telão.",
  midia: "Cadastra os hinos e louvores e cuida do telão: hinos, leitura da Bíblia e estudos. Não vê pregações, cadastro nem finanças.",
  recepcao: "Cadastra e acompanha os visitantes e marca a presença nos cultos. Não vê a ficha dos membros nem as finanças.",
  intercessao: "Lê os pedidos de oração reservados e os que chegam pelo site. Não vê o nome de quem pediu para não aparecer.",
  editor_site: "Cuida só do site da igreja: páginas, notícias, pregações, imagens e aparência. Não vê cadastro nem finanças.",
  escola: "Monta as turmas da Escola Bíblica, escolhe os professores, faz a chamada e vê os relatórios. Não vê a ficha dos membros.",
  tesoureiro_congregacao: "Cuida da tesouraria da congregação: dízimos, ofertas, despesas e contas a pagar.",
  lider: "Publica no mural do departamento, vê quem participa dele, monta a escala e marca a presença, na própria congregação.",
  tesoureiro: "Cuida do caixa do departamento, na própria congregação.",
};
export const FUNCOES_GERAIS: readonly Funcao[] = ["presidente", "secretaria_geral", "tesouraria_geral", "editor_site"];
export const FUNCOES_DE_DEPARTAMENTO: readonly Funcao[] = ["lider", "tesoureiro"];
export const CARGOS = [
  "Pastor presidente", "Pastor", "Evangelista", "Missionário(a)", "Presbítero", "Diácono", "Diaconisa", "Cooperador(a)", "Membro", "Congregado",
] as const;
export type Cargo = (typeof CARGOS)[number];
export type Situacao = "pendente" | "ativo" | "bloqueado" | "desativado";
export const ESTADOS_CIVIS = { solteiro: "Solteiro(a)", casado: "Casado(a)", uniao_estavel: "União estável", divorciado: "Divorciado(a)", viuvo: "Viúvo(a)" } as const;
export const FORMAS_DE_RECEPCAO = { batismo: "Batismo", carta: "Carta de transferência", aclamacao: "Aclamação", outro: "Outra" } as const;
export const MOTIVOS_DE_SAIDA = { transferido: "Transferido para outra igreja", desligado: "Desligado", falecido: "Falecido", a_pedido: "A pedido", outro: "Outro" } as const;
export type MotivoSaida = keyof typeof MOTIVOS_DE_SAIDA;

// Finanças. Os nomes repetem os do servidor (api/src/financas.ts).
export const CATEGORIAS = {
  entrada: {
    dizimos: "Dízimos", ofertas: "Ofertas", campanhas: "Campanhas e construção", contribuicoes: "Contribuições do departamento", vendas: "Vendas e cantina", eventos: "Eventos",
    doacoes: "Doações", saldo_inicial: "Saldo inicial", outras: "Outras entradas", repasse: "Repasse entre caixas",
    deposito: "Depósito ou saque",
  },
  saida: {
    sustento_pastoral: "Sustento pastoral", pessoal: "Funcionários e encargos", aluguel: "Aluguel", energia: "Energia elétrica",
    agua: "Água", internet: "Internet e telefone", limpeza: "Limpeza", obras: "Construção e reforma", culto: "Culto e Santa Ceia",
    ensino: "Ensino bíblico", administracao: "Escritório e contabilidade", tarifas: "Tarifas do banco", impostos: "Impostos e taxas",
    materiais: "Materiais", lanches: "Lanches e alimentação", transporte: "Transporte", eventos: "Eventos",
    missoes: "Missões e ação social", manutencao: "Manutenção e equipamentos", repasse_tesouraria: "Repasse à tesouraria da igreja",
    outras: "Outras saídas", repasse: "Repasse entre caixas", deposito: "Depósito ou saque",
  },
} as const;
export type TipoLancamento = keyof typeof CATEGORIAS;
export const nomeDaCategoria = (tipo: TipoLancamento, c: string) => (CATEGORIAS[tipo] as Record<string, string>)[c] ?? c;
/** As categorias que se escolhem em cada tipo de caixa, na ordem da lista. */
const DO_DEPARTAMENTO: Record<TipoLancamento, readonly string[]> = {
  entrada: ["ofertas", "contribuicoes", "vendas", "eventos", "doacoes", "saldo_inicial", "outras"],
  saida: ["materiais", "lanches", "transporte", "eventos", "missoes", "manutencao", "outras"],
};
const DA_TESOURARIA: Record<TipoLancamento, readonly string[]> = {
  entrada: ["dizimos", "ofertas", "campanhas", "doacoes", "eventos", "saldo_inicial", "outras"],
  saida: [
    "sustento_pastoral", "pessoal", "aluguel", "energia", "agua", "internet", "limpeza", "manutencao", "obras", "culto", "ensino",
    "missoes", "eventos", "transporte", "materiais", "administracao", "tarifas", "impostos", "outras",
  ],
};
/** As entradas que podem levar o nome de quem contribuiu. */
export const IDENTIFICAVEIS: readonly string[] = ["dizimos", "ofertas", "campanhas", "doacoes", "contribuicoes"];
export const categoriasPara = (tipo: TipoLancamento, tesouraria: boolean) =>
  (tesouraria ? DA_TESOURARIA : DO_DEPARTAMENTO)[tipo].map((c) => [c, nomeDaCategoria(tipo, c)] as const);
export const FORMAS = { dinheiro: "Dinheiro", pix: "Pix", cartao: "Cartão", transferencia: "Transferência" } as const;
export type Forma = keyof typeof FORMAS;
export type PapelNoCaixa = "tesoureiro" | "lideranca" | "membro";
export interface CaixaNaLista {
  id: string;
  congregacao_id: string;
  /** null na tesouraria da congregação. */
  departamento_id: string | null;
  congregacao: string;
  departamento: string;
  papel: PapelNoCaixa;
  /** null para o membro: ele só vê o que foi aprovado. */
  saldo: number | null;
  lancamentos: number | null;
  ultimo_fechado: string | null;
  aguardando: string | null;
  ultimo_aprovado: string | null;
  saldo_aprovado: number | null;
  tesoureiro: string | null;
  pode_aprovar: boolean;
  contas_aguardando: number;
  /** As que esperam a decisão de quem está vendo. */
  contas_a_decidir: number;
  contas_vencidas: number;
}
export interface DadosConta {
  descricao: string;
  favorecido: string;
  valor: number;
  vencimento: string;
  categoria: string;
  repete: boolean;
}
export interface ContaAPagar extends DadosConta {
  id: string;
  vencida: boolean;
  situacao: "aguardando" | "aprovada" | "recusada";
  motivo: string | null;
  criada_por_nome: string;
  decidida_por_nome: string | null;
  pode_decidir: boolean;
}
export interface Lancamento {
  id: string;
  tipo: TipoLancamento;
  data: string;
  valor: number;
  categoria: string;
  forma: Forma;
  descricao: string;
  estorno_de: string | null;
  conta_fixa_id: string | null;
  comprovante_tipo: string | null;
  lancado_por_nome: string;
  lancado_em: string;
  estornado: boolean;
  repasse_com: string | null;
  /** Foi lançada no nome de alguém. */
  identificado: boolean;
  /** O nome, para quem pode saber. */
  contribuinte: string | null;
}
export interface MinhasContribuicoes {
  ano: string;
  anos: string[];
  total: number;
  contribuicoes: { id: string; data: string; valor: number; categoria: string; forma: Forma; caixa: string; estorno: boolean }[];
}
export interface ExtratoDoMes {
  caixa: { id: string; congregacao: string; departamento: string; congregacao_id: string; departamento_id: string | null };
  papel: PapelNoCaixa;
  mes: string;
  saldo_anterior: number;
  entradas: number;
  saidas: number;
  saldo_final: number;
  saldo_atual: number;
  fechamento: { fechado_por: string; fechado_em: string; aprovado_por: string | null; aprovado_em: string | null } | null;
  fechado_ate: string | null;
  lancamentos: Lancamento[];
  categorias: { tipo: TipoLancamento; categoria: string; total: number }[];
  contas_fixas: { id: string; descricao: string; valor: number; dia: number; categoria: string; paga: boolean }[];
  /** Só na tesouraria: em mãos e no banco, no fim do mês. */
  saldos: { dinheiro: number; banco: number } | null;
  /** Todas as que estão em aberto, de qualquer mês. Vazia nos departamentos. */
  contas_a_pagar: ContaAPagar[];
  meses: { mes: string; fechado: boolean; aprovado: boolean }[];
  historico: { acao: string; detalhes: Record<string, unknown>; em: string; autor: string | null }[];
  /** Os outros caixas, para o repasse. Só para o tesoureiro. */
  destinos: { id: string; nome: string }[];
  pode: { lancar: boolean; fechar: boolean; aprovar: boolean; reabrir: boolean };
}
export interface ResumoDoCaixa {
  caixa: { id: string; congregacao: string; departamento: string };
  papel: PapelNoCaixa;
  meses: { mes: string; entradas: number; saidas: number; saldo_final: number }[];
}
export interface TotaisDoMes {
  /** O que só passou de um caixa a outro dentro desta soma: já descontado das entradas e das saídas. */
  repasses: number;
  saldo_anterior: number;
  entradas: number;
  saidas: number;
  saldo_final: number;
}
export interface Consolidado {
  igreja: string;
  mes: string;
  /** null quando é a igreja toda. */
  congregacao: { id: string; nome: string } | null;
  opcoes: { id: string; nome: string }[];
  ve_igreja_toda: boolean;
  congregacoes: (TotaisDoMes & {
    id: string;
    nome: string;
    caixas: (Omit<TotaisDoMes, "repasses"> & { id: string; departamento: string; situacao: "aprovado" | "fechado" | "aberto" | "sem_movimento" })[];
  })[];
  categorias: ExtratoDoMes["categorias"];
  total: TotaisDoMes;
}
export interface Relatorio {
  igreja: string;
  onde: { id: string; tipo: "igreja" | "congregacao" | "caixa"; nome: string; tesouraria: boolean; ve_nomes: boolean };
  opcoes: Relatorio["onde"][];
  de: string;
  ate: string;
  lugar: "dinheiro" | "banco" | null;
  saldo_anterior: number;
  entradas: number;
  saidas: number;
  saldo_final: number;
  /** Caixas e meses do período ainda sem aprovação. */
  sem_aprovacao: number;
  /** Só os que tiveram movimento. */
  meses: { mes: string; entradas: number; saidas: number }[];
  categorias: ExtratoDoMes["categorias"];
  /** O estorno de uma entrada vem como entrada negativa. Vazia quando não foi pedida. */
  lancamentos: {
    id: string; data: string; natureza: TipoLancamento; valor: number; categoria: string; forma: Forma; descricao: string;
    estorno: boolean; estornado: boolean; caixa: string;
    /** Dízimo, oferta e parecidas: as que podem ter nome. */
    contribuicao: boolean;
    identificado: boolean;
    contribuinte: { id: string; nome: string } | null;
  }[];
}
export interface NovoLancamento {
  tipo: TipoLancamento;
  data: string;
  valor: number;
  categoria: string;
  forma: Forma;
  descricao: string;
  conta_fixa_id: string | null;
  contribuinte: string | null;
  comprovante: string | null;
}
/** O que a pessoa preenche. Celular e CEP só com os números. */
export interface DadosFicha {
  nome_completo: string;
  celular: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  nascimento: string | null;
  estado_civil: keyof typeof ESTADOS_CIVIS | null;
  batismo: string | null;
  membresia: string | null;
  forma_recepcao: keyof typeof FORMAS_DE_RECEPCAO | null;
  conversao: string | null;
  igreja_batismo: string;
}
export interface MinhaFicha {
  ficha: (DadosFicha & { termo_aceito_em: string | null; atualizado_em: string }) | null;
  termo: string;
  email: string;
  /** Versão da foto; null quando não há. */
  foto: string | null;
}
export interface FuncaoAtiva {
  id: string;
  funcao: Funcao;
  congregacao: { id: string; nome: string } | null;
  departamento: { id: string; nome: string } | null;
}
export interface Vinculo {
  igreja: { id: string; nome: string };
  congregacao: { id: string; nome: string };
  cargo: Cargo;
  situacao: Situacao;
  /** Ficha preenchida e termo em vigor aceito. */
  ficha_completa: boolean;
  /** Dá aula em alguma turma da Escola Bíblica. */
  ensina?: boolean;
  /** Acompanha algum novo convertido. */
  acompanha?: boolean;
  funcoes: FuncaoAtiva[];
  departamentos: { id: string; nome: string; lider: boolean }[];
}
export interface Conta {
  id: string;
  email: string;
  /** Como aparece para a igreja. Vazio em quem entrou antes de existir. */
  nome: string;
  vinculo: Vinculo | null;
  /** Só vem para a conta que tem a coleção particular de esboços; é a versão dela. */
  pulpito?: string;
  /** Só vem para a conta que tem a biblioteca particular de geografia bíblica. */
  geografia?: boolean;
  /** Só vem para quem cuida do sistema: vê os problemas contados. */
  problemas?: boolean;
}
export interface SituacaoConta {
  conta: Conta | null;
  primeira: boolean;
}
export interface Igreja {
  igreja: { id: string; nome: string; presidente: string | null };
  congregacoes: { id: string; nome: string; sede: boolean; convite?: string; pessoas: number; dirigente: string | null }[];
  departamentos: { id: string; nome: string; pessoas: number }[];
}
export interface Pessoa {
  id: string;
  /** null em quem está no cadastro e não usa o app. */
  email: string | null;
  nome: string;
  cargo: Cargo;
  situacao: Situacao;
  congregacao_id: string;
  entrou_em: string;
  departamentos: string[];
  funcoes: { id: string; funcao: Funcao; congregacao_id: string | null; departamento_id: string | null }[];
  /** null enquanto a pessoa não preencheu. */
  ficha: (DadosFicha & { atualizado_em: string }) | null;
  /** Versão da foto; null quando não há. */
  foto: string | null;
  saida_motivo: MotivoSaida | null;
  saida_em: string | null;
  /** Só vem para o pastor presidente. */
  duas_etapas?: boolean;
}
/** O que a pessoa viveu na igreja: só para quem cuida do cadastro. */
export interface HistoriaDaPessoa {
  familia: { id: string; nome: string; usuario_id: string | null; parentesco: Parentesco; pessoa: string }[];
  presenca: { reunioes: number; veio: number };
  ultimas: { id: string; titulo: string; data: string; departamento: string }[];
  turmas: { id: string; nome: string; atual: boolean; aulas: number; presencas: number }[];
  escalas: { id: string; titulo: string; inicio: string; tarefa: string; resposta: "pendente" | "aceita" | "recusada"; departamento: string }[];
  documentos: { id: string; tipo: TipoDeDocumento; numero: number; ano: number; data: string; cancelado: boolean }[];
}
export interface ItemDaAgendaGeral {
  tipo: "evento" | "escala" | "pregacao"; id: string; titulo: string; inicio: string; local: string; onde: string;
  /** Na escala, a tarefa de quem está olhando; na pregação, a mensagem. */
  detalhe: string;
  inscricao: boolean;
}
export interface Achado {
  tipo: "pessoa" | "visitante" | "familia" | "documento" | "ata" | "bem" | "turma" | "evento" | "mensagem" | "hino";
  id: string; titulo: string; detalhe: string;
  /** O que falta para montar o endereço: o hinário do hino, o dia do evento, o tipo do documento. */
  extra: string;
}
export interface ResumoDaIgreja {
  lugar: string; membros: number; novos: number; visitantes: number; sem_contato: number;
  reunioes: number; media: number | null; media_antes: number | null;
  aniversarios: { id: string; nome: string; data: string }[];
  caixa: { mes: string; entradas: number; saidas: number; saldo: number };
}
export interface SegurancaDaConta {
  aparelhos: { id: string; aparelho: string; criado_em: string; usado_em: string; atual: boolean }[];
  duas_etapas: { ligada: boolean; reservas: number };
}
// ── Visitantes, oração, escalas e presença. Os nomes repetem os do servidor. ──
export const COMO_CONHECEU = { convite: "Alguém convidou", perto: "Mora ou passou perto", redes: "Redes sociais", site: "Site da igreja", evento: "Um evento", outro: "Outro" } as const;
export const SITUACOES_DO_VISITANTE = { novo: "Novo", em_contato: "Em contato", frequentando: "Frequentando", membro: "Virou membro", encerrado: "Encerrado" } as const;
export type SituacaoDoVisitante = keyof typeof SITUACOES_DO_VISITANTE;
interface CamposDoVisitante { nome: string; celular: string; bairro: string; como_conheceu: "" | keyof typeof COMO_CONHECEU }
export interface Visitante extends CamposDoVisitante {
  id: string;
  congregacao_id: string;
  convidado_por: string;
  observacao: string;
  situacao: SituacaoDoVisitante;
  responsavel_id: string | null;
  responsavel: string | null;
  primeira_visita: string;
  ultima_visita: string;
  visitas: number;
  do_site: boolean;
  ultimo_contato: string | null;
}
export type NovoVisitante = CamposDoVisitante & Pick<Visitante, "congregacao_id" | "convidado_por" | "observacao"> & { visita: string };
export type EdicaoVisitante = Partial<Omit<NovoVisitante, "congregacao_id" | "visita">> & { situacao?: SituacaoDoVisitante; cuido?: boolean };
export interface ContatoComVisitante { id: string; texto: string; em: string; autor: string | null }
interface DoFormulario { congregacao_id: string | null; aceite: boolean; empresa: string }
export type VisitanteDoSite = CamposDoVisitante & DoFormulario & { recado: string; visita: string };
export type PedidoDoSite = DoFormulario & { nome: string; celular: string; texto: string };
export interface PedidoDeOracao {
  id: string;
  texto: string;
  /** Vazio quando a pessoa pediu para não aparecer. */
  nome: string;
  anonimo: boolean;
  celular: string;
  meu: boolean;
  do_site: boolean;
  quem_ve: "congregacao" | "equipe";
  situacao: "aberto" | "respondido" | "encerrado";
  testemunho: string;
  congregacao: string;
  criado_em: string;
  orando: number;
  eu_oro: boolean;
  cuido: boolean;
}
/** Uma congregação em que a pessoa cuida do assunto; `geral`, sem escolher departamento. */
export interface Lugar { id: string; nome: string; geral: boolean; departamentos: { id: string; nome: string }[] }
export interface PessoaEscalada { usuario_id: string | null; nome: string; tarefa: string; resposta: "pendente" | "aceita" | "recusada"; motivo: string }
export interface Escala {
  id: string;
  titulo: string;
  inicio: string;
  observacao: string;
  congregacao_id: string;
  departamento_id: string | null;
  onde: string;
  pode_editar: boolean;
  pessoas: PessoaEscalada[];
}
export type DadosEscala = Pick<Escala, "titulo" | "inicio" | "observacao" | "congregacao_id" | "departamento_id"> & { fuso: string; pessoas: Pick<PessoaEscalada, "usuario_id" | "nome" | "tarefa">[] };
/** O que alguém contou ("pessoa") ou o que o app percebeu sozinho. */
export interface Problema {
  id: string; origem: "pessoa" | "tela" | "servidor"; texto: string; tela: string; aparelho: string; detalhe: string;
  vezes: number; primeira_em: string; ultima_em: string; resolvido_em: string | null; nome: string | null;
}

export interface Reuniao {
  id: string;
  titulo: string;
  data: string;
  congregacao_id: string;
  departamento_id: string | null;
  onde: string;
  presentes: number;
  visitantes: number;
  outros: number;
}
export interface ReuniaoAberta { reuniao: Reuniao; pessoas: { id: string; nome: string; presente: boolean }[]; visitantes_cadastrados: number }
export interface Ausentes { reunioes: number; precisa: number; pessoas: { id: string; nome: string; celular: string | null; ultima: string | null }[] }
export interface NumerosDaConvivencia { visitantes: number; oracoes: number; escalas: number; visitas: number; convertidos: number; problemas: number }
export interface DiasFora { de: string; ate: string }

// ── O cuidado com as pessoas. Os nomes repetem os do servidor. ──
export const MOTIVOS_DE_VISITA = { acompanhamento: "Acompanhamento", enfermidade: "Enfermidade", luto: "Luto", familia: "Família", ausente: "Está ausente", novo: "Novo na igreja", outro: "Outro" } as const;
export interface DadosDaVisita {
  usuario_id: string | null; nome: string; celular: string; endereco: string; motivo: keyof typeof MOTIVOS_DE_VISITA;
  prevista: string | null; feita_em: string | null; visitou: string; anotacao: string; voltar_em: string | null;
}
export interface VisitaPastoral extends Omit<DadosDaVisita, "voltar_em"> { id: string; congregacao_id: string }
export const ETAPAS = { decisao: "Decisão", discipulado: "Em discipulado", batismo: "Preparando o batismo", membro: "Recebido como membro", encerrado: "Acompanhamento encerrado" } as const;
export type Etapa = keyof typeof ETAPAS;
export interface Convertido {
  id: string; congregacao_id: string; usuario_id: string | null; nome: string; celular: string; decidiu_em: string; etapa: Etapa;
  batizado_em: string | null; responsavel_id: string | null; responsavel: string | null; observacao: string;
  /** Dias desde a última anotação ou, sem nenhuma, desde o cadastro. */
  parado_ha: number;
}
export type NovoConvertido = Pick<Convertido, "congregacao_id" | "usuario_id" | "nome" | "celular" | "decidiu_em" | "responsavel_id" | "observacao"> & { visitante_id: string | null };
type PessoaDoLugar = { id: string; nome: string };

// ── Orçamento e recibo ──
export interface ItemDoOrcamento { tipo: TipoLancamento; categoria: string; valor: number }
export interface Orcamento {
  caixa: { id: string; congregacao: string; departamento: string; tesouraria: boolean };
  ano: number;
  pode_editar: boolean;
  planejado: ItemDoOrcamento[];
  realizado: RealizadoNoMes[];
  ano_anterior: RealizadoNoMes[];
}
export interface RealizadoNoMes { mes: string; tipo: TipoLancamento; categoria: string; total: number }
export interface Recibo { igreja: string; congregacao: string; caixa: string; nome: string; data: string; valor: number; categoria: string; forma: Forma; tesoureiro: string }

// ── Famílias, documentos e inscrição em eventos ──
export const PARENTESCOS = { responsavel: "Responsável", conjuge: "Marido ou esposa", filho: "Filho(a)", pai: "Pai ou mãe", irmao: "Irmão ou irmã", neto: "Neto(a)", avo: "Avô ou avó", outro: "Outro parente" } as const;
export type Parentesco = keyof typeof PARENTESCOS;
/** `usuario_id` null: criança ou quem não tem cadastro no app. */
export interface PessoaDaFamilia { usuario_id: string | null; nome: string; nascimento: string | null; parentesco: Parentesco; celular: string; situacao: Situacao | null; falecido: boolean }
export interface Familia { id: string; congregacao_id: string; nome: string; observacao: string; pessoas: PessoaDaFamilia[] }
export interface Familias { congregacoes: { id: string; nome: string }[]; membros: { id: string; nome: string; congregacao_id: string; familia_id: string | null }[]; familias: Familia[] }
export type DadosFamilia = Omit<Familia, "id" | "pessoas"> & { pessoas: Pick<PessoaDaFamilia, "usuario_id" | "nome" | "nascimento" | "parentesco">[] };

export const TIPOS_DE_DOCUMENTO = {
  carteirinha: "Carteira de membro", membro: "Declaração de membro", recomendacao: "Carta de recomendação", mudanca: "Carta de mudança",
  batismo: "Certificado de batismo", apresentacao: "Certificado de apresentação de criança",
} as const;
export type TipoDeDocumento = keyof typeof TIPOS_DE_DOCUMENTO;
export interface Assinatura { nome: string; cargo: string }
export interface ItemDoDocumento {
  usuario_id: string | null;
  nome: string;
  titulo: string;
  texto: string;
  versiculo: { texto: string; referencia: string } | null;
  campos: { rotulo: string; valor: string }[];
}
export interface DocumentoNaLista { id: string; tipo: TipoDeDocumento; ano: number; numero: number; nome: string; congregacao_id: string; data: string; validade: string | null; cancelado_em: string | null; motivo: string; autor: string | null }
export interface Folha extends DocumentoNaLista { usuario_id: string | null; /** Versão da foto do cadastro. */ foto: string | null; congregacao: string; conteudo: Omit<ItemDoDocumento, "usuario_id" | "nome"> & { cidade: string; assinaturas: Assinatura[] } }
export interface NovosDocumentos { congregacao_id: string; tipo: TipoDeDocumento; data: string; validade: string | null; cidade: string; assinaturas: Assinatura[]; itens: ItemDoDocumento[] }

// ── Escola Bíblica, atas e patrimônio ───────────────────────────────────────
interface Nomeado { id: string; nome: string }
export interface TurmaNaLista { id: string; nome: string; publico: string; ativa: boolean; congregacao_id: string; onde: string; alunos: number; ultima: string | null; professores: Nomeado[] }
export interface DadosDaTurma { congregacao_id: string; nome: string; publico: string; ativa: boolean; professores: string[] }
export interface AlunoDaTurma { id: string; usuario_id: string | null; nome: string; entrou_em: string; aulas: number; presencas: number }
export interface TurmaAberta {
  turma: { id: string; nome: string; publico: string; ativa: boolean; congregacao_id: string; onde: string; monta: boolean; professores: Nomeado[] };
  alunos: AlunoDaTurma[];
  aulas: { id: string; data: string; licao: string; visitantes: number; presentes: number }[];
}
/** `oferta` em centavos: só para o relatório, não entra em nenhum caixa. */
export interface Aula { id: string; turma_id: string; data: string; licao: string; visitantes: number; biblias: number; revistas: number; oferta: number }
export interface AulaAberta { aula: Aula; turma: { id: string; nome: string; onde: string }; alunos: { id: string; nome: string; presente: boolean }[] }
export interface TurmaNoRelatorio { id: string; nome: string; aulas: number; visitantes: number; biblias: number; revistas: number; oferta: number; presencas: number; esperados: number; matriculados: number; alunos: { nome: string; aulas: number; presencas: number }[] }

export interface DadosDaAta { congregacao_id: string; titulo: string; data: string; hora: string; local: string; presidiu: string; secretariou: string; presentes: string; texto: string }
export interface AtaNaLista { id: string; congregacao_id: string; numero: number | null; titulo: string; data: string; fechada_em: string | null }
export interface AtaAberta extends DadosDaAta { id: string; congregacao: string; numero: number | null; fechada_em: string | null; proximo: number; pode_reabrir: boolean }

export const CATEGORIAS_DE_BENS = ["Som e imagem", "Instrumentos", "Móveis", "Eletrodomésticos", "Informática", "Veículos", "Imóveis", "Livros e material", "Outros"] as const;
export const ESTADOS_DO_BEM = { novo: "Novo", bom: "Bom", regular: "Regular", ruim: "Ruim" } as const;
export const ORIGENS_DO_BEM = { compra: "Compra", doacao: "Doação", outro: "Outra" } as const;
export interface DadosDoBem {
  congregacao_id: string; nome: string; categoria: (typeof CATEGORIAS_DE_BENS)[number]; quantidade: number; estado: keyof typeof ESTADOS_DO_BEM;
  local: string; responsavel: string; origem: keyof typeof ORIGENS_DO_BEM; adquirido_em: string | null; /** Em centavos, do conjunto todo. */ valor: number | null; observacao: string;
}
export interface Bem extends DadosDoBem { id: string; numero: number; baixa_em: string | null; baixa_motivo: string }
/** Cadastro de quem não usa o app: só o nome é obrigatório. */
export interface PessoaParaCadastrar { cargo: Cargo; ficha: DadosFicha }

export interface RegrasDeInscricao { vagas: number | null; ate: string | null; /** Em centavos. */ valor: number | null; no_site: boolean; encerrada: boolean }
export interface Evento extends RegrasDeInscricao {
  id: string;
  titulo: string;
  texto: string;
  inicio: string;
  local: string;
  onde: string;
  publica: boolean;
  confirmados: number;
  espera: number;
  minha: { id: string; pessoas: number; observacao: string; situacao: "confirmada" | "espera"; pago: boolean } | null;
  /** Vê os inscritos e muda as regras. */
  cuido: boolean;
  passou: boolean;
}
export interface Inscrito { id: string; usuario_id: string | null; nome: string; celular: string; pessoas: number; observacao: string; situacao: "confirmada" | "espera"; pago: boolean; presente: boolean; do_site: boolean; criado_em: string }
export interface EventoSemInscricao { id: string; titulo: string; inicio: string; onde: string; publica: boolean }
export interface EventoDoSite { id: string; titulo: string; texto: string; inicio: string; local: string; onde: string; valor: number | null; ate: string | null; /** Por que não dá mais; vazio quando dá. */ fechada: string; lotado: boolean }
export type InscricaoDoSite = { nome: string; celular: string; pessoas: number; observacao: string; aceite: boolean; empresa: string };

export interface VersaoDaPagina { id: string; em: string; autor: string | null; blocos: number; no_ar: boolean }
export interface NovaFuncao {
  funcao: Exclude<Funcao, "presidente">;
  congregacao_id: string | null;
  departamento_id: string | null;
}
export interface Registro {
  acao: string;
  detalhes: Record<string, unknown>;
  em: string;
  autor: string | null;
  alvo: string | null;
}
export interface Publicacao {
  id: string;
  tipo: "aviso" | "evento";
  titulo: string;
  texto: string;
  inicio: string | null;
  local: string;
  fixado: boolean;
  /** Evento que aparece também no site, para visitantes. */
  publica: boolean;
  criado_em: string;
  congregacao_id: string | null;
  departamento_id: string | null;
  onde: string;
  autor: string;
  pode_apagar: boolean;
  /** O evento recebe inscrições. */
  inscricao: boolean;
  /** Do evento que se repete, as datas que vêm depois desta. */
  outras_datas: { id: string; inicio: string }[];
}
export interface Escopo {
  congregacao_id: string | null;
  departamento_id: string | null;
  nome: string;
}
export type NovaPublicacao = Pick<Publicacao, "tipo" | "titulo" | "texto" | "inicio" | "local" | "fixado" | "publica" | "congregacao_id" | "departamento_id"> & {
  inscricao: RegrasDeInscricao | null;
  /** Para a notificação dizer a hora do evento no fuso de quem publicou. */
  fuso?: string;
  /** Avisar na véspera quem vê o evento. */
  lembrar?: boolean;
  /** As outras datas do evento que se repete. */
  repetir?: string[];
};
export interface Horario {
  dia: string;
  hora: string;
  nome: string;
}
/** O que a administração escreve para o site. */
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
export interface Site extends DadosSite {
  nome: string;
  /** Versão do logotipo; null quando não há. */
  logo: string | null;
  eventos: { titulo: string; texto: string; inicio: string; local: string; onde: string; /** O id, quando dá para se inscrever pelo site. */ inscricao: string | null }[];
  aparencia: Aparencia;
  menu: { slug: string; titulo: string }[];
  /** Os endereços de todas as páginas publicadas. */
  no_ar: string[];
  secoes: ("cultos" | "agenda" | "contato" | "contribua")[];
  noticias: NoticiaResumo[];
  /** As mais recentes. */
  pregacoes: PregacaoDoSite[];
  /** Quem abriu pode editar o site. */
  edita?: boolean;
  /** O nome de quem está com a conta aberta neste aparelho; null para visitantes. */
  conta?: string | null;
}

// ── CMS do site ─────────────────────────────────────────────────────────────
export type Tema = "assembleia" | "noite" | "sol" | "oliveira" | "classico" | "tradicao" | "leve" | "juventude";
export interface Aparencia {
  tema: Tema;
  /** "#1f3a5f"; vazias, valem as cores do tema. */
  cor: string;
  destaque: string;
  secoes_no_menu: boolean;
  cabecalho: { faixa: boolean; aviso: string; aviso_link: string; botao: BotaoDoSite };
  /** null: o menu se monta sozinho. */
  menu: ItemDoMenuDoSite[] | null;
  rodape: string;
  frase: { texto: string; referencia: string };
  /** null: o rodapé se monta sozinho. */
  colunas: ColunaDoRodape[] | null;
  redes_no_rodape: boolean;
  direitos: string;
}
export interface ItemDoMenuDoSite extends BotaoDoSite { itens: BotaoDoSite[] }
export type ColunaDoRodape = { titulo: string } & (
  | { tipo: "links"; itens: BotaoDoSite[] }
  | { tipo: "texto"; texto: string }
  | { tipo: "horarios" | "contato" | "noticias" | "eventos" }
);
export interface ImagemUsada { id: string; descricao: string }
export interface BotaoDoSite { texto: string; link: string }
export interface CartaoDoSite { titulo: string; texto: string; imagem: ImagemUsada | null; link: string }
interface BaseDoBloco { id: string; rotulo: string; titulo: string; fundo: "claro" | "alternado" | "cor" }
export type BlocoDoSite = BaseDoBloco & (
  | { tipo: "capa"; texto: string; imagem: ImagemUsada | null; alinhamento: "esquerda" | "centro"; botoes: BotaoDoSite[] }
  | { tipo: "texto"; texto: string }
  | { tipo: "imagem_texto"; texto: string; imagem: ImagemUsada | null; lado: "esquerda" | "direita"; botoes: BotaoDoSite[] }
  | { tipo: "cartoes"; texto: string; itens: CartaoDoSite[] }
  | { tipo: "galeria"; imagens: ImagemUsada[] }
  | { tipo: "video"; texto: string; url: string }
  | { tipo: "versiculo"; texto: string; referencia: string }
  | { tipo: "horarios" }
  | { tipo: "eventos"; quantidade: number }
  | { tipo: "noticias"; quantidade: number }
  | { tipo: "pregacoes"; quantidade: number }
  | { tipo: "chamada"; texto: string; botoes: BotaoDoSite[] }
  | { tipo: "contato"; mapa: boolean }
  | { tipo: "formulario"; qual: "visitante" | "oracao"; texto: string }
  | { tipo: "contribuicao"; texto: string; chave: string; favorecido: string }
);
export type TipoDeBloco = BlocoDoSite["tipo"];
export type BlocoDo<T extends TipoDeBloco> = Extract<BlocoDoSite, { tipo: T }>;
export interface ConteudoDoSite { titulo: string; resumo: string; capa: ImagemUsada | null; blocos: BlocoDoSite[] }
export type TipoDePagina = "inicio" | "pagina" | "noticia";
export interface PaginaPublica extends ConteudoDoSite { tipo: TipoDePagina; slug: string; publicado_em: string | null }
/** O vídeo ou o áudio fica onde a igreja publicou; aqui fica o endereço. */
export interface PregacaoDoSite { id: string; titulo: string; pregador: string; /** "2026-12-27". */ data: string; referencia: string; resumo: string; url: string }
export type DadosDaPregacao = Omit<PregacaoDoSite, "id"> & { no_ar: boolean };
export interface NoticiaResumo { slug: string; titulo: string; resumo: string; capa: ImagemUsada | null; publicado_em: string }
export interface PaginaNaLista {
  id: string;
  tipo: TipoDePagina;
  slug: string;
  titulo: string;
  no_menu: boolean;
  no_ar: boolean;
  /** Há mudanças salvas que os visitantes ainda não veem. */
  alterada: boolean;
  publicado_em: string | null;
  atualizado_em: string;
}
export type PaginaAberta = PaginaNaLista & { rascunho: ConteudoDoSite; publicado: ConteudoDoSite | null };
export interface ImagemDoSite { id: string; nome: string; tamanho: number; criado_em: string; paginas: { id: string; titulo: string }[] }
export interface Departamento {
  id: string;
  nome: string;
  lider: boolean;
  /** Só para a liderança. */
  pessoas: { nome: string; celular: string | null; lider: boolean; congregacao: string }[] | null;
}
export type EdicaoPessoa = Partial<Pick<Pessoa, "cargo" | "congregacao_id" | "departamentos">> & {
  situacao?: "ativo" | "bloqueado" | "desativado";
  motivo_saida?: MotivoSaida;
};

export interface Verso {
  numero: number;
  texto: string;
}
type SlideVersiculo = { tipo: "versiculo"; referencia: string; versos: Verso[] };
/** Uma estrofe ou o coro. O título já vem com o hinário e o número. */
export type SlideHino = { tipo: "hino"; titulo: string; coro: boolean; texto: string };
/** Uma página do panorama da igreja, pelo nome do arquivo em /api/panorama-pdf. */
export type SlideImagem = { tipo: "imagem"; imagem: string; legenda: string };
export type Conteudo =
  | { tipo: "capa" }
  | { tipo: "topico"; topico_id: string }
  | { tipo: "slide"; slide_id: string }
  | SlideVersiculo
  | SlideHino
  | SlideImagem;
export interface EstadoTelao {
  apagado: boolean;
  conteudo: Conteudo;
}
export interface Controle extends EstadoTelao {
  codigo: string;
  /** Sem mensagem quando a projeção começou pelos hinos. */
  mensagem_id: string | null;
  versao: number;
  telas: number;
}
export type Slide =
  | { tipo: "apagado" }
  | { tipo: "capa"; titulo: string; texto_base: string }
  | { tipo: "topico"; titulo: string; versiculo_base: string; frase_chave: string }
  | { tipo: "slide"; titulo: string; subtitulo: string; texto: string; fundo: Fundo; imagem?: string | null; imagem_modo?: ModoDaImagem }
  | SlideVersiculo
  | SlideHino
  | SlideImagem;
export interface SlideComVersao {
  versao: number;
  slide: Slide;
}

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

/** Não houve resposta do servidor: sem rede, servidor desligado ou algo no caminho respondeu por ele. */
export const semServidor = (erro: unknown) => erro instanceof ErroApi && erro.status === 0;

let conta: Conta | undefined;
/** Quem está usando o app, para as edições guardadas no aparelho saberem de quem são. */
export const contaAtual = () => conta;
export const definirConta = (nova: Conta | undefined) => void (conta = nova);

const ouvintesSessao = new Set<() => void>();
/** Avisa quando o servidor deixa de reconhecer o login. Devolve a função que para de ouvir. */
export function aoPerderSessao(avisar: () => void) {
  ouvintesSessao.add(avisar);
  return () => void ouvintesSessao.delete(avisar);
}

// Um pedido pendurado numa rede ruim não pode segurar a fila de salvamento.
const PRAZO_PADRAO = 20_000;
export interface Opcoes {
  signal?: AbortSignal;
  keepalive?: boolean;
  prazo?: number;
}

/** A senha está certa e falta o número do celular (ver contas.ts, na API). */
export const FALTA_CODIGO = 428;

async function chamar<T>(metodo: string, rota: string, corpo?: unknown, opcoes: Opcoes = {}): Promise<T> {
  const { signal, keepalive, prazo = PRAZO_PADRAO } = opcoes;
  const controle = new AbortController();
  const abortar = () => controle.abort();
  const relogio = setTimeout(abortar, prazo);
  if (signal?.aborted) abortar();
  signal?.addEventListener("abort", abortar);

  let resposta: Response;
  let texto: string;
  try {
    resposta = await fetch(`/api${rota}`, {
      method: metodo,
      signal: controle.signal,
      keepalive,
      headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    texto = await resposta.text();
  } catch {
    throw new ErroApi(0, "Sem conexão com o servidor.");
  } finally {
    clearTimeout(relogio);
    signal?.removeEventListener("abort", abortar);
  }
  if (resposta.status === 204) return undefined as T;
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    // O servidor só fala JSON: isto veio de um intermediário, como a página de login de um Wi-Fi público.
    throw new ErroApi(0, "Sem conexão com o servidor.");
  }
  if (resposta.status === 401) ouvintesSessao.forEach((avisar) => avisar());
  if (!resposta.ok) throw new ErroApi(resposta.status, dados?.erro ?? "O servidor não respondeu como esperado.");
  return dados as T;
}

export interface PedidoDeCriacao {
  tema: string;
  texto: string;
  publico: string;
  objetivo: string;
  minutos: number;
}

export interface CopiaDeSeguranca {
  /** Falso com o banco embutido, onde não há cópia automática. */
  automatica: boolean;
  ultima: { em: string; tamanho: number } | null;
}
/** Há mais de dois dias sem cópia, ou nenhuma ainda. */
export const copiaAtrasada = (c: CopiaDeSeguranca, agora = Date.now()) =>
  c.automatica && (!c.ultima || agora - Date.parse(c.ultima.em) > 2 * 86_400_000);

export const api = {
  situacaoConta: () => chamar<SituacaoConta>("GET", "/conta", undefined, { prazo: 4000 }),
  /** `convite` é o código da congregação (na primeira conta, o de instalação); `igreja`, o nome, só para a primeira conta do sistema. */
  criarConta: (email: string, senha: string, extras: { convite: string; igreja?: string; ficha: DadosFicha }) =>
    chamar<Conta>("POST", "/conta", { email, senha, ...extras, ficha: { ...extras.ficha, termo: true } }),
  /** Para onde o código leva (nada, na primeira conta) e o termo a aceitar. */
  donoDoLink: (codigo: string) => chamar<{ nome: string; email: string | null }>("POST", "/conta/link-de-senha", { codigo }),
  senhaPeloLink: (codigo: string, senha: string, email?: string) => chamar<Conta>("POST", "/conta/senha-pelo-link", { codigo, senha, ...(email && { email }) }),
  linkDeSenha: (id: string) => chamar<{ codigo: string }>("POST", `/pessoas/${id}/link-de-senha`),
  copiaDeSeguranca: (signal?: AbortSignal) => chamar<CopiaDeSeguranca>("GET", "/igreja/copia", undefined, { signal }),
  lerConvite: (codigo: string) => chamar<{ igreja: string | null; congregacao: string | null; termo: string }>("POST", "/conta/convite", { codigo }),
  mudarNome: (nome: string) => chamar<void>("PUT", "/conta/nome", { nome }),
  mural: (departamento?: string, signal?: AbortSignal) =>
    chamar<{ publicacoes: Publicacao[]; escopos: Escopo[] }>("GET", `/mural${departamento ? `?departamento=${departamento}` : ""}`, undefined, { signal }),
  publicar: (nova: NovaPublicacao) => chamar<{ id: string }>("POST", "/mural", nova),
  /** `asOutras`: também as datas seguintes do evento que se repete. */
  apagarPublicacao: (id: string, asOutras = false) => chamar<void>("DELETE", `/mural/${id}${asOutras ? "?serie=1" : ""}`),
  departamento: (id: string, signal?: AbortSignal) => chamar<Departamento>("GET", `/departamentos/${id}`, undefined, { signal }),
  igreja: (signal?: AbortSignal) => chamar<Igreja>("GET", "/igreja", undefined, { signal }),
  renomearIgreja: (nome: string) => chamar<void>("PATCH", "/igreja", { nome }),
  site: (signal?: AbortSignal) => chamar<Site>("GET", "/site", undefined, { signal }),
  salvarSite: (dados: DadosSite) => chamar<void>("PUT", "/igreja/site", dados),
  /** O que o visitante vê: a página inicial, uma página ou uma notícia. */
  paginaDoSite: (tipo: TipoDePagina, slug: string, signal?: AbortSignal) =>
    chamar<PaginaPublica>("GET", tipo === "inicio" ? "/site/inicio" : `/site/${tipo === "noticia" ? "noticias" : "paginas"}/${encodeURIComponent(slug)}`, undefined, { signal }),
  noticiasDoSite: (signal?: AbortSignal) => chamar<NoticiaResumo[]>("GET", "/site/noticias", undefined, { signal }),
  paginas: (signal?: AbortSignal) => chamar<PaginaNaLista[]>("GET", "/igreja/paginas", undefined, { signal }),
  abrirPagina: (id: string, signal?: AbortSignal) => chamar<PaginaAberta>("GET", `/igreja/paginas/${id}`, undefined, { signal }),
  novaPagina: (nova: { tipo: "pagina" | "noticia"; conteudo: ConteudoDoSite; no_menu: boolean }) => chamar<{ id: string }>("POST", "/igreja/paginas", nova),
  salvarPagina: (id: string, dados: { conteudo: ConteudoDoSite; slug?: string; no_menu?: boolean; publicar: boolean }) =>
    chamar<PaginaAberta>("PUT", `/igreja/paginas/${id}`, dados),
  versoesDaPagina: (id: string, signal?: AbortSignal) => chamar<VersaoDaPagina[]>("GET", `/igreja/paginas/${id}/versoes`, undefined, { signal }),
  versaoDaPagina: (id: string, versao: string) => chamar<ConteudoDoSite>("GET", `/igreja/paginas/${id}/versoes/${versao}`),
  /** Cria as páginas padrão que ainda não existem. */
  criarPaginasProntas: () => chamar<void>("POST", "/igreja/paginas/prontas"),
  tirarPaginaDoAr: (id: string) => chamar<void>("POST", `/igreja/paginas/${id}/tirar-do-ar`),
  excluirPagina: (id: string) => chamar<void>("DELETE", `/igreja/paginas/${id}`),
  ordenarPaginas: (ids: string[]) => chamar<void>("PUT", "/igreja/paginas/ordem", { ids }),
  salvarAparencia: (dados: Partial<Aparencia>) => chamar<void>("PUT", "/igreja/aparencia", dados),
  renomearImagem: (id: string, nome: string) => chamar<void>("PUT", `/igreja/imagens/${id}`, { nome }),
  imagensDoSite: (signal?: AbortSignal) => chamar<ImagemDoSite[]>("GET", "/igreja/imagens", undefined, { signal }),
  enviarImagem: (nome: string, dados: string) => chamar<{ id: string }>("POST", "/igreja/imagens", { nome, dados }, { prazo: 60_000 }),
  excluirImagem: (id: string) => chamar<void>("DELETE", `/igreja/imagens/${id}`),
  /** Imagem em base64, sem o "data:" do começo; null tira o logotipo. */
  salvarLogo: (dados: string | null) => chamar<void>("PUT", "/igreja/logo", { dados }),
  novaCongregacao: (nome: string) => chamar<{ id: string }>("POST", "/igreja/congregacoes", { nome }),
  renomearCongregacao: (id: string, nome: string) => chamar<void>("PATCH", `/congregacoes/${id}`, { nome }),
  novoConvite: (id: string) => chamar<{ convite: string }>("POST", `/congregacoes/${id}/convite`),
  excluirCongregacao: (id: string) => chamar<void>("DELETE", `/congregacoes/${id}`),
  novoDepartamento: (nome: string) => chamar<{ id: string }>("POST", "/igreja/departamentos", { nome }),
  renomearDepartamento: (id: string, nome: string) => chamar<void>("PATCH", `/departamentos/${id}`, { nome }),
  excluirDepartamento: (id: string) => chamar<void>("DELETE", `/departamentos/${id}`),
  agendaGeral: (de: string, ate: string, signal?: AbortSignal) => chamar<{ itens: ItemDaAgendaGeral[]; cultos: Horario[]; publica: boolean }>("GET", `/agenda-geral?de=${de}&ate=${ate}`, undefined, { signal }),
  buscar: (q: string, signal?: AbortSignal) => chamar<Achado[]>("GET", `/busca?q=${encodeURIComponent(q)}`, undefined, { signal }),
  resumo: (signal?: AbortSignal) => chamar<ResumoDaIgreja>("GET", "/resumo", undefined, { signal }),
  historiaDaPessoa: (id: string, signal?: AbortSignal) => chamar<HistoriaDaPessoa>("GET", `/pessoas/${id}/historia`, undefined, { signal }),
  pessoas: (signal?: AbortSignal) => chamar<Pessoa[]>("GET", "/pessoas", undefined, { signal }),
  editarPessoa: (id: string, mudanca: EdicaoPessoa) => chamar<void>("PATCH", `/pessoas/${id}`, mudanca),
  recusarPessoa: (id: string) => chamar<void>("DELETE", `/pessoas/${id}`),
  pendencias: (signal?: AbortSignal) => chamar<NumerosDaConvivencia>("GET", "/pendencias", undefined, { signal }),
  congregacoesDoSite: (signal?: AbortSignal) => chamar<{ id: string; nome: string }[]>("GET", "/site/congregacoes", undefined, { signal }),
  avisarVisita: (v: VisitanteDoSite) => chamar<void>("POST", "/site/visitantes", v),
  pedirOracaoPeloSite: (p: PedidoDoSite) => chamar<void>("POST", "/site/oracoes", p),
  visitantes: (signal?: AbortSignal) => chamar<{ visitantes: Visitante[]; congregacoes: { id: string; nome: string }[] }>("GET", "/visitantes", undefined, { signal }),
  novoVisitante: (v: NovoVisitante) => chamar<{ id: string }>("POST", "/visitantes", v),
  editarVisitante: (id: string, v: EdicaoVisitante) => chamar<void>("PATCH", `/visitantes/${id}`, v),
  visitanteVoltou: (id: string, data: string) => chamar<void>("POST", `/visitantes/${id}/visitas`, { data }),
  excluirVisitante: (id: string) => chamar<void>("DELETE", `/visitantes/${id}`),
  contatosDoVisitante: (id: string, signal?: AbortSignal) => chamar<ContatoComVisitante[]>("GET", `/visitantes/${id}/contatos`, undefined, { signal }),
  anotarContato: (id: string, texto: string) => chamar<void>("POST", `/visitantes/${id}/contatos`, { texto }),
  oracoes: (signal?: AbortSignal) => chamar<PedidoDeOracao[]>("GET", "/oracoes", undefined, { signal }),
  pedirOracao: (p: Pick<PedidoDeOracao, "texto" | "quem_ve" | "anonimo">) => chamar<{ id: string }>("POST", "/oracoes", p),
  orar: (id: string, sim: boolean) => chamar<void>(sim ? "PUT" : "DELETE", `/oracoes/${id}/orando`),
  mudarPedido: (id: string, situacao: PedidoDeOracao["situacao"], testemunho = "") => chamar<void>("PATCH", `/oracoes/${id}`, { situacao, testemunho }),
  excluirPedido: (id: string) => chamar<void>("DELETE", `/oracoes/${id}`),
  escalas: (passadas: boolean, signal?: AbortSignal) => chamar<{ escalas: Escala[]; lugares: Lugar[] }>("GET", `/escalas${passadas ? "?passadas=1" : ""}`, undefined, { signal }),
  pessoasParaEscala: (congregacao: string, departamento: string | null, signal?: AbortSignal) =>
    chamar<(PessoaDoLugar & { fora: DiasFora[] })[]>("GET", `/escalas/pessoas?congregacao=${congregacao}${departamento ? `&departamento=${departamento}` : ""}`, undefined, { signal }),
  salvarEscala: (id: string | undefined, e: DadosEscala) => chamar<{ id: string; repetidos: string[] }>(id ? "PUT" : "POST", id ? `/escalas/${id}` : "/escalas", e),
  meusDiasFora: (signal?: AbortSignal) => chamar<(DiasFora & { id: string })[]>("GET", "/escalas/meus-dias", undefined, { signal }),
  marcarDiasFora: (p: DiasFora) => chamar<void>("POST", "/escalas/meus-dias", p),
  desmarcarDiasFora: (id: string) => chamar<void>("DELETE", `/escalas/meus-dias/${id}`),
  visitasPastorais: (signal?: AbortSignal) => chamar<{ visitas: VisitaPastoral[]; congregacoes: PessoaDoLugar[] }>("GET", "/visitas-pastorais", undefined, { signal }),
  pessoasParaVisita: (congregacao: string, signal?: AbortSignal) => chamar<PessoaDoLugar[]>("GET", `/visitas-pastorais/pessoas?congregacao=${congregacao}`, undefined, { signal }),
  novaVisitaPastoral: (congregacao_id: string, v: DadosDaVisita) => chamar<{ id: string }>("POST", "/visitas-pastorais", { congregacao_id, ...v }),
  editarVisitaPastoral: (id: string, v: DadosDaVisita) => chamar<void>("PUT", `/visitas-pastorais/${id}`, v),
  excluirVisitaPastoral: (id: string) => chamar<void>("DELETE", `/visitas-pastorais/${id}`),
  convertidos: (signal?: AbortSignal) => chamar<{ convertidos: Convertido[]; congregacoes: PessoaDoLugar[] }>("GET", "/convertidos", undefined, { signal }),
  pessoasParaAcompanhar: (congregacao: string, signal?: AbortSignal) => chamar<PessoaDoLugar[]>("GET", `/convertidos/pessoas?congregacao=${congregacao}`, undefined, { signal }),
  novoConvertido: (c: NovoConvertido) => chamar<{ id: string }>("POST", "/convertidos", c),
  editarConvertido: (id: string, c: Partial<Omit<NovoConvertido, "congregacao_id" | "visitante_id"> & Pick<Convertido, "etapa" | "batizado_em">>) => chamar<void>("PATCH", `/convertidos/${id}`, c),
  excluirConvertido: (id: string) => chamar<void>("DELETE", `/convertidos/${id}`),
  passosDoConvertido: (id: string, signal?: AbortSignal) => chamar<ContatoComVisitante[]>("GET", `/convertidos/${id}/passos`, undefined, { signal }),
  anotarPasso: (id: string, texto: string) => chamar<void>("POST", `/convertidos/${id}/passos`, { texto }),
  orcamento: (caixa: string, ano: string, signal?: AbortSignal) => chamar<Orcamento>("GET", `/caixas/${caixa}/orcamento?ano=${ano}`, undefined, { signal }),
  salvarOrcamento: (caixa: string, ano: string, itens: ItemDoOrcamento[]) => chamar<void>("PUT", `/caixas/${caixa}/orcamento?ano=${ano}`, { itens }),
  recibo: (id: string, signal?: AbortSignal) => chamar<Recibo>("GET", `/lancamentos/${id}/recibo`, undefined, { signal }),
  excluirEscala: (id: string) => chamar<void>("DELETE", `/escalas/${id}`),
  responderEscala: (id: string, aceita: boolean, motivo = "") => chamar<void>("PUT", `/escalas/${id}/resposta`, { aceita, motivo }),
  reunioes: (signal?: AbortSignal) => chamar<{ lugares: Lugar[]; reunioes: Reuniao[] }>("GET", "/reunioes", undefined, { signal }),
  /** Todas as de um lugar. A lista comum traz só as últimas. */
  todasAsReunioes: (congregacao: string, departamento: string | null) =>
    chamar<Reuniao[]>("GET", `/reunioes/todas?congregacao=${congregacao}${departamento ? `&departamento=${departamento}` : ""}`),
  /** Os nomes de um lugar, para marcar a presença sem internet. */
  pessoasDaReuniao: (congregacao: string, departamento: string | null) =>
    chamar<{ id: string; nome: string }[]>("GET", `/reunioes/pessoas?congregacao=${congregacao}${departamento ? `&departamento=${departamento}` : ""}`),
  novaReuniao: (r: Pick<Reuniao, "id" | "congregacao_id" | "departamento_id" | "titulo" | "data">, opcoes?: Opcoes) => chamar<{ id: string }>("POST", "/reunioes", r, opcoes),
  abrirReuniao: (id: string, signal?: AbortSignal) => chamar<ReuniaoAberta>("GET", `/reunioes/${id}`, undefined, { signal }),
  editarReuniao: (id: string, r: Partial<Pick<Reuniao, "titulo" | "data" | "visitantes" | "outros">>, opcoes?: Opcoes) => chamar<void>("PATCH", `/reunioes/${id}`, r, opcoes),
  excluirReuniao: (id: string) => chamar<void>("DELETE", `/reunioes/${id}`),
  marcarPresenca: (reuniao: string, pessoa: string, veio: boolean, opcoes?: Opcoes) => chamar<void>(veio ? "PUT" : "DELETE", `/reunioes/${reuniao}/presentes/${pessoa}`, undefined, opcoes),
  ausentes: (congregacao: string, departamento: string | null, signal?: AbortSignal) =>
    chamar<Ausentes>("GET", `/reunioes/ausentes?congregacao=${congregacao}${departamento ? `&departamento=${departamento}` : ""}`, undefined, { signal }),
  familias: (signal?: AbortSignal) => chamar<Familias>("GET", "/familias", undefined, { signal }),
  salvarFamilia: (id: string | undefined, f: DadosFamilia) => chamar<{ id: string }>(id ? "PUT" : "POST", id ? `/familias/${id}` : "/familias", f),
  excluirFamilia: (id: string) => chamar<void>("DELETE", `/familias/${id}`),
  documentos: (signal?: AbortSignal) => chamar<{ documentos: DocumentoNaLista[]; congregacoes: { id: string; nome: string }[]; ultimo: { cidade: string; assinaturas: Assinatura[] } | null }>("GET", "/documentos", undefined, { signal }),
  folhas: (ids: string, signal?: AbortSignal) => chamar<Folha[]>("GET", `/documentos/folhas?ids=${encodeURIComponent(ids)}`, undefined, { signal }),
  emitirDocumentos: (d: NovosDocumentos) => chamar<{ ids: string[] }>("POST", "/documentos", d),
  cancelarDocumento: (id: string, motivo: string) => chamar<void>("POST", `/documentos/${id}/cancelamento`, { motivo }),
  cadastrarPessoa: (p: PessoaParaCadastrar & { congregacao_id: string; repetido?: boolean }) => chamar<{ id: string }>("POST", "/pessoas", { ...p, autorizado: true }),
  importarPessoas: (congregacao_id: string, pessoas: PessoaParaCadastrar[]) => chamar<{ novos: number; pulados: string[] }>("POST", "/pessoas/importar", { congregacao_id, pessoas, autorizado: true }, { prazo: 60_000 }),
  excluirCadastro: (id: string) => chamar<void>("DELETE", `/pessoas/${id}/cadastro`),
  turmas: (signal?: AbortSignal) => chamar<{ lugares: { id: string; nome: string }[]; turmas: TurmaNaLista[] }>("GET", "/ebd", undefined, { signal }),
  pessoasDaEscola: (congregacao: string, signal?: AbortSignal) => chamar<{ membros: { id: string; nome: string }[]; criancas: string[] }>("GET", `/ebd/pessoas?congregacao=${congregacao}`, undefined, { signal }),
  relatorioDaEscola: (congregacao: string, de: string, ate: string, signal?: AbortSignal) => chamar<TurmaNoRelatorio[]>("GET", `/ebd/relatorio?congregacao=${congregacao}&de=${de}&ate=${ate}`, undefined, { signal }),
  salvarTurma: (id: string | undefined, t: DadosDaTurma) => chamar<{ id: string } | undefined>(id ? "PUT" : "POST", id ? `/ebd/turmas/${id}` : "/ebd/turmas", t),
  abrirTurma: (id: string, signal?: AbortSignal) => chamar<TurmaAberta>("GET", `/ebd/turmas/${id}`, undefined, { signal }),
  excluirTurma: (id: string) => chamar<void>("DELETE", `/ebd/turmas/${id}`),
  matricular: (turma: string, alunos: { usuario_id: string | null; nome: string }[]) => chamar<void>("POST", `/ebd/turmas/${turma}/alunos`, { alunos }),
  tirarAluno: (id: string) => chamar<void>("DELETE", `/ebd/alunos/${id}`),
  novaAula: (turma: string, data: string, licao: string, id: string, opcoes?: Opcoes) => chamar<{ id: string }>("POST", `/ebd/turmas/${turma}/aulas`, { id, data, licao }, opcoes),
  abrirAula: (id: string, signal?: AbortSignal) => chamar<AulaAberta>("GET", `/ebd/aulas/${id}`, undefined, { signal }),
  editarAula: (id: string, a: Partial<Omit<Aula, "id" | "turma_id">>, opcoes?: Opcoes) => chamar<void>("PATCH", `/ebd/aulas/${id}`, a, opcoes),
  excluirAula: (id: string) => chamar<void>("DELETE", `/ebd/aulas/${id}`),
  marcarAluno: (aula: string, aluno: string, veio: boolean, opcoes?: Opcoes) => chamar<void>(veio ? "PUT" : "DELETE", `/ebd/aulas/${aula}/presentes/${aluno}`, undefined, opcoes),

  contarProblema: (texto: string, tela: string) => chamar<void>("POST", "/problemas", { texto, tela }),
  anotarFalha: (f: { texto: string; tela: string; detalhe: string }) => chamar<void>("POST", "/problemas/falhas", f, { keepalive: true }),
  problemas: (signal?: AbortSignal) => chamar<Problema[]>("GET", "/problemas", undefined, { signal }),
  resolverProblema: (id: string, resolvido: boolean) => chamar<void>("PATCH", `/problemas/${id}`, { resolvido }),
  atas: (signal?: AbortSignal) => chamar<{ congregacoes: { id: string; nome: string }[]; atas: AtaNaLista[] }>("GET", "/atas", undefined, { signal }),
  abrirAta: (id: string, signal?: AbortSignal) => chamar<AtaAberta>("GET", `/atas/${id}`, undefined, { signal }),
  novaAta: (a: DadosDaAta) => chamar<{ id: string }>("POST", "/atas", a),
  salvarAta: (id: string, a: DadosDaAta, keepalive = false) => chamar<void>("PUT", `/atas/${id}`, a, { keepalive }),
  fecharAta: (id: string, numero: number) => chamar<void>("POST", `/atas/${id}/fechar`, { numero }),
  reabrirAta: (id: string) => chamar<void>("POST", `/atas/${id}/reabrir`),
  excluirAta: (id: string) => chamar<void>("DELETE", `/atas/${id}`),
  patrimonio: (signal?: AbortSignal) => chamar<{ congregacoes: { id: string; nome: string }[]; bens: Bem[] }>("GET", "/patrimonio", undefined, { signal }),
  salvarBem: (id: string | undefined, b: DadosDoBem) => chamar<unknown>(id ? "PUT" : "POST", id ? `/patrimonio/${id}` : "/patrimonio", b),
  baixaDoBem: (id: string, motivo: string, data: string) => chamar<void>("POST", `/patrimonio/${id}/baixa`, { motivo, data }),
  desfazerBaixa: (id: string) => chamar<void>("DELETE", `/patrimonio/${id}/baixa`),
  pregacoesDoSite: (signal?: AbortSignal) => chamar<PregacaoDoSite[]>("GET", "/site/pregacoes", undefined, { signal }),
  pregacoesParaEditar: (signal?: AbortSignal) => chamar<(PregacaoDoSite & { no_ar: boolean })[]>("GET", "/igreja/pregacoes", undefined, { signal }),
  salvarPregacao: (id: string | undefined, p: DadosDaPregacao) => chamar<unknown>(id ? "PUT" : "POST", id ? `/igreja/pregacoes/${id}` : "/igreja/pregacoes", p),
  excluirPregacao: (id: string) => chamar<void>("DELETE", `/igreja/pregacoes/${id}`),
  eventos: (signal?: AbortSignal) => chamar<{ eventos: Evento[]; sem_inscricao: EventoSemInscricao[] }>("GET", "/eventos", undefined, { signal }),
  evento: (id: string, signal?: AbortSignal) => chamar<{ evento: Evento; inscritos: Inscrito[] | null }>("GET", `/eventos/${id}`, undefined, { signal }),
  regrasDoEvento: (id: string, r: RegrasDeInscricao) => chamar<void>("PUT", `/eventos/${id}`, r),
  inscreverSe: (id: string, i: { pessoas: number; observacao: string }) => chamar<{ situacao: Inscrito["situacao"] }>("POST", `/eventos/${id}/inscricoes`, i),
  inscreverOutro: (id: string, i: Pick<Inscrito, "nome" | "celular" | "pessoas" | "observacao">) => chamar<{ situacao: Inscrito["situacao"] }>("POST", `/eventos/${id}/inscritos`, i),
  mudarInscricao: (id: string, m: Partial<Pick<Inscrito, "pago" | "presente">> & { situacao?: "confirmada" }) => chamar<void>("PATCH", `/inscricoes/${id}`, m),
  cancelarInscricao: (id: string) => chamar<void>("DELETE", `/inscricoes/${id}`),
  eventoDoSite: (id: string, signal?: AbortSignal) => chamar<EventoDoSite>("GET", `/site/eventos/${encodeURIComponent(id)}`, undefined, { signal }),
  inscreverPeloSite: (id: string, i: InscricaoDoSite) => chamar<{ situacao: Inscrito["situacao"] }>("POST", `/site/eventos/${id}/inscricoes`, i),
  financas: (signal?: AbortSignal) => chamar<CaixaNaLista[]>("GET", "/financas", undefined, { signal }),
  consolidado: (mes: string, congregacao: string, signal?: AbortSignal) =>
    chamar<Consolidado>("GET", `/financas/consolidado?mes=${mes}${congregacao && `&congregacao=${congregacao}`}`, undefined, { signal }),
  relatorio: ({ de, ate, onde, lugar, lista }: { de: string; ate: string; onde: string; lugar: string; lista: boolean }, signal?: AbortSignal) =>
    chamar<Relatorio>(
      "GET", `/financas/relatorio?${new URLSearchParams({ de, ate, ...(onde && { onde }), ...(lugar && { lugar }), ...(lista && { lista: "1" }) })}`, undefined, { signal },
    ),
  extrato: (id: string, mes: string, signal?: AbortSignal) => chamar<ExtratoDoMes>("GET", `/caixas/${id}?mes=${mes}`, undefined, { signal }),
  resumoDoCaixa: (id: string, signal?: AbortSignal) => chamar<ResumoDoCaixa>("GET", `/caixas/${id}/resumo`, undefined, { signal }),
  contribuintes: (caixa: string, signal?: AbortSignal) => chamar<{ id: string; nome: string }[]>("GET", `/caixas/${caixa}/contribuintes`, undefined, { signal }),
  minhasContribuicoes: (ano: string, signal?: AbortSignal) => chamar<MinhasContribuicoes>("GET", `/financas/minhas-contribuicoes?ano=${ano}`, undefined, { signal }),
  // A foto do recibo vai junto: em conexão fraca, leva mais que o prazo de sempre.
  lancar: (id: string, l: NovoLancamento) => chamar<{ id: string }>("POST", `/caixas/${id}/lancamentos`, l, { prazo: 60_000 }),
  repassar: (id: string, r: { destino: string; data: string; valor: number; forma: Forma; descricao: string }) =>
    chamar<void>("POST", `/caixas/${id}/repasses`, r),
  estornar: (lancamento: string, motivo: string) => chamar<void>("POST", `/lancamentos/${lancamento}/estorno`, { motivo }),
  fecharMes: (id: string, mes: string) => chamar<void>("POST", `/caixas/${id}/fechamentos/${mes}`),
  aprovarMes: (id: string, mes: string) => chamar<void>("POST", `/caixas/${id}/fechamentos/${mes}/aprovacao`),
  reabrirMes: (id: string, mes: string, justificativa: string) => chamar<void>("POST", `/caixas/${id}/fechamentos/${mes}/reabertura`, { justificativa }),
  novaContaFixa: (id: string, c: { descricao: string; valor: number; dia: number; categoria: string }) =>
    chamar<{ id: string }>("POST", `/caixas/${id}/contas-fixas`, c),
  depositar: (id: string, d: { sentido: "deposito" | "saque"; data: string; valor: number }) => chamar<void>("POST", `/caixas/${id}/depositos`, d),
  novaConta: (caixa: string, c: DadosConta) => chamar<{ id: string }>("POST", `/caixas/${caixa}/contas-a-pagar`, c),
  editarConta: (id: string, c: DadosConta) => chamar<void>("PUT", `/contas-a-pagar/${id}`, c),
  cancelarConta: (id: string) => chamar<void>("DELETE", `/contas-a-pagar/${id}`),
  decidirConta: (id: string, aprovada: boolean, motivo = "") => chamar<void>("POST", `/contas-a-pagar/${id}/decisao`, { aprovada, motivo }),
  pagarConta: (id: string, p: { data: string; forma: Forma; comprovante: string }) =>
    chamar<{ id: string }>("POST", `/contas-a-pagar/${id}/pagamento`, p, { prazo: 60_000 }),
  encerrarContaFixa: (id: string) => chamar<void>("DELETE", `/contas-fixas/${id}`),
  minhaFicha: () => chamar<MinhaFicha>("GET", "/conta/ficha"),
  salvarMinhaFicha: (ficha: DadosFicha) => chamar<void>("PUT", "/conta/ficha", { ...ficha, termo: true }),
  excluirConta: (senha: string) => chamar<void>("DELETE", "/conta", { senha }),
  /** Em base64, sem o "data:" do começo; null tira a foto. */
  mudarMinhaFoto: (dados: string | null) => chamar<{ foto: string | null }>("PUT", "/conta/foto", { dados }),
  mudarFoto: (id: string, dados: string | null) => chamar<{ foto: string | null }>("PUT", `/pessoas/${id}/foto`, { dados }),
  corrigirFicha: (id: string, ficha: DadosFicha) => chamar<void>("PUT", `/pessoas/${id}/ficha`, ficha),
  salvarTermo: (texto: string) => chamar<void>("PUT", "/igreja/termo", { texto }),
  nomear: (id: string, funcao: NovaFuncao) => chamar<void>("POST", `/pessoas/${id}/funcoes`, funcao),
  retirarFuncao: (id: string) => chamar<void>("DELETE", `/funcoes/${id}`),
  passarPresidencia: (usuario_id: string) => chamar<void>("POST", "/igreja/presidencia", { usuario_id }),
  auditoria: (signal?: AbortSignal) => chamar<Registro[]>("GET", "/igreja/auditoria", undefined, { signal }),
  /** Sem o código, uma conta com duas etapas responde FALTA_CODIGO. */
  entrar: (email: string, senha: string, codigo?: string) => chamar<Conta>("POST", "/conta/entrar", { email, senha, codigo }),
  seguranca: () => chamar<SegurancaDaConta>("GET", "/conta/seguranca"),
  desconectar: (id: string) => chamar<void>("DELETE", `/conta/aparelhos/${id}`),
  desconectarOutros: () => chamar<void>("DELETE", "/conta/aparelhos"),
  prepararDuasEtapas: (senha: string) => chamar<{ segredo: string; endereco: string }>("POST", "/conta/duas-etapas", { senha }),
  ligarDuasEtapas: (codigo: string) => chamar<{ reservas: string[] }>("POST", "/conta/duas-etapas/ligar", { codigo }),
  desligarDuasEtapas: (senha: string) => chamar<void>("POST", "/conta/duas-etapas/desligar", { senha }),
  tirarDuasEtapasDe: (id: string) => chamar<void>("DELETE", `/pessoas/${id}/duas-etapas`),
  sair: () => chamar<void>("POST", "/conta/sair"),
  trocarSenha: (atual: string, nova: string) => chamar<void>("PUT", "/conta/senha", { atual, nova }),
  listar: (busca: string, signal?: AbortSignal, prazo?: number) =>
    chamar<MensagemResumo[]>("GET", `/mensagens?busca=${encodeURIComponent(busca)}`, undefined, { signal, prazo }),
  obter: (id: string, signal?: AbortSignal, prazo?: number) =>
    chamar<MensagemCompleta>("GET", `/mensagens/${id}`, undefined, { signal, prazo }),
  criar: (titulo: string, texto_base = "", serie = "") =>
    chamar<MensagemCompleta>("POST", "/mensagens", { titulo, texto_base, serie }),
  /** Cria uma mensagem com tópicos e slides a partir do texto. A IA pode levar alguns minutos. */
  importar: (texto: string, com_ia: boolean) =>
    chamar<MensagemCompleta>("POST", "/mensagens/importar", { texto, com_ia }, { prazo: 260_000 }),
  /** Pede à IA um rascunho com tópicos e slides. Também pode levar alguns minutos. */
  criarPeloTema: (pedido: PedidoDeCriacao) =>
    chamar<MensagemCompleta>("POST", "/mensagens/criar-pelo-tema", pedido, { prazo: 260_000 }),
  editar: (id: string, campos: Partial<CamposMensagem>, opcoes?: Opcoes) =>
    chamar<Mensagem>("PATCH", `/mensagens/${id}`, campos, opcoes),
  excluir: (id: string) => chamar<void>("DELETE", `/mensagens/${id}`),
  criarTopico: (mensagemId: string) => chamar<Topico>("POST", `/mensagens/${mensagemId}/topicos`, {}),
  editarTopico: (id: string, campos: Partial<CamposTopico>, opcoes?: Opcoes) =>
    chamar<Topico>("PATCH", `/topicos/${id}`, campos, opcoes),
  excluirTopico: (id: string) => chamar<void>("DELETE", `/topicos/${id}`),
  reordenar: (mensagemId: string, ids: string[]) =>
    chamar<Topico[]>("PUT", `/mensagens/${mensagemId}/topicos/ordem`, { ids }),
  enviarImagemDoSlide: (mensagemId: string, dados: string) =>
    chamar<{ id: string }>("POST", `/mensagens/${mensagemId}/imagens`, { dados }, { prazo: 60_000 }),
  criarSlide: (mensagemId: string, campos: Partial<CamposSlide>) =>
    chamar<SlideMensagem>("POST", `/mensagens/${mensagemId}/slides`, campos),
  editarSlide: (id: string, campos: Partial<CamposSlide>, opcoes?: Opcoes) =>
    chamar<SlideMensagem>("PATCH", `/slides/${id}`, campos, opcoes),
  excluirSlide: (id: string) => chamar<void>("DELETE", `/slides/${id}`),
  reordenarSlides: (mensagemId: string, ids: string[]) =>
    chamar<SlideMensagem[]>("PUT", `/mensagens/${mensagemId}/slides/ordem`, { ids }),
  /** Troca todos os slides da mensagem. A IA pode levar mais de um minuto. */
  rascunharSlides: (mensagemId: string, com_ia: boolean) =>
    chamar<SlideMensagem[]>("POST", `/mensagens/${mensagemId}/slides/rascunho`, { com_ia }, { prazo: 260_000 }),
  plano: (signal?: AbortSignal, prazo?: number) => chamar<Plano | null>("GET", "/plano-estudo", undefined, { signal, prazo }),
  guardarPlano: (plano: Plano) => chamar<void>("PUT", "/plano-estudo", plano),
  revistas: (signal?: AbortSignal, prazo?: number) => chamar<Revista[]>("GET", "/revistas", undefined, { signal, prazo }),
  criarRevista: (campos: CamposRevista & { licoes: NovaLicao[] }) =>
    chamar<Revista>("POST", "/revistas", campos, { prazo: 60_000 }),
  juntarLicoes: (revistaId: string, licoes: NovaLicao[]) =>
    chamar<Revista>("POST", `/revistas/${revistaId}/licoes`, { licoes }, { prazo: 60_000 }),
  editarRevista: (id: string, campos: Partial<CamposRevista> & { compartilhada?: boolean }) => chamar<Revista>("PATCH", `/revistas/${id}`, campos),
  excluirRevista: (id: string) => chamar<void>("DELETE", `/revistas/${id}`),
  licao: (id: string, signal?: AbortSignal, prazo?: number) => chamar<Licao>("GET", `/licoes/${id}`, undefined, { signal, prazo }),
  editarLicao: (id: string, campos: Partial<CamposLicao>) => chamar<Licao>("PATCH", `/licoes/${id}`, campos),
  /** A IA pode levar mais de um minuto. */
  escreverApoio: (id: string) => chamar<Licao>("POST", `/licoes/${id}/apoio`, undefined, { prazo: 260_000 }),
  licoesDaSemana: (signal?: AbortSignal) => chamar<RevistaDaClasse[]>("GET", "/licoes-da-semana", undefined, { signal }),
  excluirLicao: (id: string) => chamar<void>("DELETE", `/licoes/${id}`),
  pulpito: () => chamar<ColecaoDeEsbocos>("GET", "/pulpito", undefined, { prazo: 60_000 }),
  esbocosUsados: (signal?: AbortSignal) => chamar<EsbocoUsado[]>("GET", "/pulpito/usados", undefined, { signal }),
  anotacoesDoPulpito: (signal?: AbortSignal) => chamar<Anotacoes>("GET", "/pulpito/anotacoes", undefined, { signal }),
  anotarNoPulpito: (chave: string, campos: MudancaDeAnotacao) => chamar<Anotacao>("PATCH", `/pulpito/anotacoes/${chave}`, campos),
  usarEsboco: (n: string) => chamar<MensagemCompleta>("POST", `/pulpito/${n}/usar`),
  recursos: () => chamar<Recursos>("GET", "/recursos"),
  hinarios: (signal?: AbortSignal) => chamar<{ hinarios: Hinario[]; pode_editar: boolean }>("GET", "/hinarios", undefined, { signal }),
  hinario: (id: string, signal?: AbortSignal) => chamar<HinarioCompleto>("GET", `/hinarios/${id}`, undefined, { signal }),
  criarHinario: (nome: string) => chamar<Hinario>("POST", "/hinarios", { nome }),
  renomearHinario: (id: string, nome: string) => chamar<void>("PATCH", `/hinarios/${id}`, { nome }),
  excluirHinario: (id: string) => chamar<void>("DELETE", `/hinarios/${id}`),
  criarHino: (hinarioId: string, campos: CamposHino) => chamar<Hino>("POST", `/hinarios/${hinarioId}/hinos`, campos),
  editarHino: (id: string, campos: Partial<CamposHino>) => chamar<Hino>("PATCH", `/hinos/${id}`, campos),
  juntarHinos: (hinarioId: string, hinos: (CamposHino & { numero: number })[], substituir: boolean) =>
    chamar<{ novos: number; substituidos: number; mantidos: number }>("POST", `/hinarios/${hinarioId}/lote`, { hinos, substituir }, { prazo: 60_000 }),
  excluirHino: (id: string) => chamar<void>("DELETE", `/hinos/${id}`),
  agenda: (signal?: AbortSignal, prazo?: number) =>
    chamar<Compromisso[]>("GET", "/agenda", undefined, { signal, prazo }),
  marcarCompromisso: (campos: CamposCompromisso) => chamar<Compromisso>("POST", "/agenda", campos),
  editarCompromisso: (id: string, campos: CamposCompromisso) => chamar<Compromisso>("PUT", `/agenda/${id}`, campos),
  excluirCompromisso: (id: string) => chamar<void>("DELETE", `/agenda/${id}`),
  ligarLembretes: (inscricao: { endpoint: string; p256dh: string; auth: string }) =>
    chamar<void>("PUT", "/lembretes/aparelho", inscricao),
  desligarLembretes: (endpoint: string) => chamar<void>("DELETE", "/lembretes/aparelho", { endpoint }),
  testarLembrete: () => chamar<void>("POST", "/lembretes/teste"),
  todasAsMarcacoes: () => chamar<(Marcacao & { livro: string; capitulo: number })[]>("GET", "/marcacoes"),
  marcacoes: (livro: string, capitulo: number, signal?: AbortSignal, prazo?: number) =>
    chamar<Marcacao[]>("GET", `/marcacoes/${livro}/${capitulo}`, undefined, { signal, prazo }),
  marcar: (livro: string, capitulo: number, versiculo: number, cor: Cor | undefined) =>
    cor
      ? chamar<void>("PUT", `/marcacoes/${livro}/${capitulo}/${versiculo}`, { cor })
      : chamar<void>("DELETE", `/marcacoes/${livro}/${capitulo}/${versiculo}`),
  explicacao: (livro: string, capitulo: number, versiculo: number, signal?: AbortSignal) =>
    chamar<{ explicacao: Explicacao | null; pode_gerar: boolean }>(
      "GET", `/explicacoes/${livro}/${capitulo}/${versiculo}`, undefined, { signal },
    ),
  /** A IA pode levar mais de um minuto; a explicação pronta volta na hora. */
  explicar: (livro: string, capitulo: number, versiculo: number) =>
    chamar<Explicacao>("POST", `/explicacoes/${livro}/${capitulo}/${versiculo}`, undefined, { prazo: 260_000 }),
  projecao: () => chamar<Controle | null>("GET", "/projecao"),
  iniciarProjecao: (mensagem_id: string | null) => chamar<Controle>("POST", "/projecao", { mensagem_id }),
  mostrarNoTelao: (estado: EstadoTelao) => chamar<Controle>("PUT", "/projecao", estado),
  encerrarProjecao: () => chamar<void>("DELETE", "/projecao"),
  parearTelao: (codigo: string) => chamar<{ id: string }>("POST", "/telao/parear", { codigo }),
  telao: (id: string) => chamar<SlideComVersao>("GET", `/telao/${id}`),
  pulsoTelao: (id: string, nome: string) => chamar<void>("POST", `/telao/${id}/pulso?aparelho=${nome}`),
};

/** Um nome por aba aberta, para o servidor trocar a conexão antiga pela nova quando ela se reconecta. */
export const aparelho = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

export const textoDoErro = (erro: unknown) => (erro instanceof Error ? erro.message : "Algo deu errado.");
