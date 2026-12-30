/**
 * Quem pode o quê, e onde. É a única fonte das regras de acesso: as rotas e as consultas perguntam aqui.
 *
 * Cargo (Pastor, Presbítero, Diácono...) é só informação na ficha. O que abre as telas são as funções,
 * cada uma com o seu alcance:
 * - igreja toda: pastor presidente, secretaria geral, tesouraria geral, editor do site;
 * - uma congregação: dirigente (o pastor congregacional, ou o responsável pelo templo sede), secretário, pregador,
 *   tesoureiro da congregação (dízimos, ofertas e despesas), operador de mídia (hinos e telão),
 *   recepção (visitantes e presença), equipe de oração (pedidos reservados), superintendente da Escola Bíblica;
 * - um departamento numa congregação: líder, tesoureiro.
 */

export const FUNCOES = ["presidente", "secretaria_geral", "tesouraria_geral", "editor_site", "dirigente", "secretario", "pregador", "tesoureiro_congregacao", "midia", "recepcao", "intercessao", "escola", "lider", "tesoureiro"] as const;
export type Funcao = (typeof FUNCOES)[number];
export const GERAIS: readonly Funcao[] = ["presidente", "secretaria_geral", "tesouraria_geral", "editor_site"];
export const DE_CONGREGACAO: readonly Funcao[] = ["dirigente", "secretario", "pregador", "tesoureiro_congregacao", "midia", "recepcao", "intercessao", "escola"];
export const DE_DEPARTAMENTO: readonly Funcao[] = ["lider", "tesoureiro"];

/** A igreja pode ter outros; esta é a lista de partida. */
export const CARGOS = [
  "Pastor presidente", "Pastor", "Evangelista", "Missionário(a)", "Presbítero", "Diácono", "Diaconisa", "Cooperador(a)", "Membro", "Congregado",
] as const;
export type Cargo = (typeof CARGOS)[number];

export interface FuncaoAtiva {
  id: string;
  funcao: Funcao;
  congregacao: { id: string; nome: string } | null;
  departamento: { id: string; nome: string } | null;
}

/** O mínimo que as regras precisam saber de quem está pedindo. */
export interface QuemPede {
  id: string;
  congregacao: { id: string };
  funcoes: Pick<FuncaoAtiva, "funcao" | "congregacao" | "departamento">[];
}

export function acesso(quem: QuemPede) {
  const tem = (f: Funcao, congregacao?: string | null, departamento?: string | null) =>
    quem.funcoes.some(
      (x) =>
        x.funcao === f &&
        (congregacao === undefined || (x.congregacao?.id ?? null) === congregacao) &&
        (departamento === undefined || (x.departamento?.id ?? null) === departamento),
    );
  const presidente = tem("presidente");
  const secretariaGeral = tem("secretaria_geral");
  const dirige = (c: string | null | undefined) => presidente || (!!c && tem("dirigente", c));
  /** Congregações em que a pessoa vê tudo: a que ela dirige. O presidente vê todas (tratado à parte). */
  const dirigidas = quem.funcoes.filter((f) => f.funcao === "dirigente").map((f) => f.congregacao!.id);
  const cuidaCadastro = (c: string) => presidente || secretariaGeral || dirige(c) || tem("secretario", c);
  const lidera = (c: string, d: string) => dirige(c) || tem("lider", c, d);
  const recebe = (c: string) => cuidaCadastro(c) || tem("recepcao", c);
  const lanca = (c: string, d: string | null, sede: boolean) =>
    d ? tem("tesoureiro", c, d) : tem("tesoureiro_congregacao", c) || (sede && tem("tesouraria_geral"));

  return {
    tem,
    presidente,
    /** Vê o cadastro de todas as congregações. */
    cadastroGeral: presidente || secretariaGeral,
    dirige,
    dirigidas,
    /** Ficha das pessoas desta congregação: ver, convidar, mudar cargo e departamentos. */
    cuidaCadastro,
    /** Congregações cujo cadastro a pessoa cuida, além das gerais. */
    congregacoesDoCadastro: [...new Set(quem.funcoes.filter((f) => f.funcao === "dirigente" || f.funcao === "secretario").map((f) => f.congregacao!.id))],
    /** Aprovar a entrada, suspender e devolver o acesso. */
    aprova: (c: string) => presidente || secretariaGeral || dirige(c),
    /** Trocar alguém de congregação. */
    transfere: presidente || secretariaGeral,
    lidera,
    /** Cadastrar e acompanhar os visitantes. */
    recebe,
    /** Ler os pedidos de oração reservados e os que chegam pelo site. */
    cuidaDaOracao: (c: string) => dirige(c) || tem("intercessao", c),
    congregacoesDaOracao: [...new Set(quem.funcoes.filter((f) => f.funcao === "dirigente" || f.funcao === "intercessao").map((f) => f.congregacao!.id))],
    /** Montar a escala: a da congregação é da secretaria e de quem dirige; a do departamento, de quem lidera. */
    escala: (c: string, d: string | null) => (d ? lidera(c, d) : cuidaCadastro(c)),
    /** Marcar quem veio. */
    marcaPresenca: (c: string, d: string | null) => (d ? lidera(c, d) || cuidaCadastro(c) : recebe(c)),
    /** As ferramentas de preparo: mensagens, Escola, telão. */
    prepara: presidente || quem.funcoes.some((f) => f.funcao === "dirigente" || f.funcao === "pregador"),
    /** Ligar o telão e mostrar nele hinos, a Bíblia e os estudos. As mensagens continuam de quem prepara. */
    projeta: presidente || quem.funcoes.some((f) => ["dirigente", "pregador", "midia"].includes(f.funcao)),
    /** Cadastrar e corrigir os hinos da igreja. */
    cuidaDosHinos: presidente || quem.funcoes.some((f) => f.funcao === "dirigente" || f.funcao === "midia"),
    /** Congregações, departamentos e nome da igreja. */
    administra: presidente,
    /** Páginas, notícias, pregações, imagens e aparência do site. */
    cuidaDoSite: presidente || tem("editor_site"),
    /** Montar as turmas da Escola Bíblica. O professor faz a chamada da própria turma (ebd.ts). */
    cuidaDaEscola: (c: string) => cuidaCadastro(c) || tem("escola", c),
    /** Os bens da igreja: a secretaria, a tesouraria e quem dirige. */
    cuidaDoPatrimonio: (c: string) => cuidaCadastro(c) || tem("tesouraria_geral") || tem("tesoureiro_congregacao", c),
    /** Vê todos os caixas da igreja. */
    financasGerais: presidente || tem("tesouraria_geral"),
    /** A soma dos caixas de uma congregação. A da igreja toda é só de quem tem as finanças gerais. */
    veConsolidado: (c: string) => presidente || tem("tesouraria_geral") || dirige(c),
    /** Os lançamentos de um caixa, com os comprovantes. O membro do departamento vê só o resumo dos meses aprovados; a tesouraria, não. */
    veCaixa: (c: string, d: string | null) =>
      presidente || tem("tesouraria_geral") || dirige(c) || (d ? tem("lider", c, d) || tem("tesoureiro", c, d) : tem("tesoureiro_congregacao", c)),
    /**
     * Lançar, estornar, repassar e fechar o mês: só o tesoureiro daquele caixa.
     * Sem departamento, é a tesouraria da congregação; a da sede é também da tesouraria geral.
     */
    lanca,
    /** Saber quem contribuiu. O dirigente e o líder conferem os valores, sem o nome. */
    veNomes: (c: string, d: string | null, sede: boolean) => presidente || tem("tesouraria_geral") || lanca(c, d, sede),
    /** Aprovar o fechamento e reabrir um mês aprovado. */
    aprovaCaixa: (c: string) => dirige(c),
    /** Quem pode dar ou tirar esta função, neste lugar. Ninguém mexe nas próprias. */
    nomeia(f: Funcao, c: string | null, alvo: string) {
      if (alvo === quem.id || f === "presidente") return false;
      if (presidente) return true;
      if (GERAIS.includes(f) || f === "dirigente") return false;
      return !!c && tem("dirigente", c);
    },
  };
}
export type Acesso = ReturnType<typeof acesso>;
export const acessoDe = (id: string, vinculo: { congregacao: { id: string }; funcoes: QuemPede["funcoes"] }) =>
  acesso({ id, congregacao: vinculo.congregacao, funcoes: vinculo.funcoes });

export const NOMES_DAS_FUNCOES: Record<Funcao, string> = {
  presidente: "Pastor presidente",
  secretaria_geral: "Secretaria geral",
  tesouraria_geral: "Tesouraria geral",
  dirigente: "Dirigente",
  secretario: "Secretário",
  pregador: "Pregador / professor",
  lider: "Líder",
  tesoureiro_congregacao: "Tesoureiro da congregação",
  midia: "Operador de mídia",
  recepcao: "Recepção",
  intercessao: "Equipe de oração",
  editor_site: "Editor do site",
  escola: "Superintendente da Escola Bíblica",
  tesoureiro: "Tesoureiro",
};
