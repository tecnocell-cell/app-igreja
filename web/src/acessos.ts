import { FUNCOES_GERAIS, NOMES_DAS_FUNCOES, type Conta, type Funcao, type FuncaoAtiva } from "./api";

/**
 * O mesmo que api/src/acessos.ts, para decidir o que mostrar. Quem garante é o servidor:
 * esconder um botão aqui não abre nem fecha nada.
 */
export function acessoDe(conta: Conta) {
  const v = conta.vinculo;
  const funcoes = v?.funcoes ?? [];
  const tem = (f: Funcao, congregacao?: string) => funcoes.some((x) => x.funcao === f && (congregacao === undefined || x.congregacao?.id === congregacao));
  const presidente = tem("presidente");
  const cadastroGeral = presidente || tem("secretaria_geral");
  const dirige = (c: string) => presidente || tem("dirigente", c);
  return {
    presidente,
    /** A coleção particular de esboços: vem da conta, e não da função. */
    pulpito: Boolean(conta.pulpito),
    /** A biblioteca particular de geografia bíblica: também vem da conta. */
    geografia: Boolean(conta.geografia),
    /** Os problemas contados: também vem da conta. */
    problemas: Boolean(conta.problemas),
    cadastroGeral,
    dirige,
    cuidaCadastro: (c: string) => cadastroGeral || dirige(c) || tem("secretario", c),
    /** Vê a lista de pessoas de alguma congregação. */
    cuidaDePessoas: cadastroGeral || tem("dirigente") || tem("secretario"),
    aprova: (c: string) => cadastroGeral || dirige(c),
    transfere: cadastroGeral,
    prepara: presidente || tem("dirigente") || tem("pregador"),
    /** Ligar o telão para hinos, a Bíblia e os estudos. */
    projeta: presidente || tem("dirigente") || tem("pregador") || tem("midia"),
    /** Cadastrar e corrigir os hinos da igreja. */
    cuidaDosHinos: presidente || tem("dirigente") || tem("midia"),
    /** Cadastra e acompanha os visitantes. */
    recebe: cadastroGeral || tem("dirigente") || tem("secretario") || tem("recepcao"),
    /** Marca a presença em algum lugar. */
    marcaPresenca: cadastroGeral || ["dirigente", "secretario", "recepcao", "lider"].some((f) => tem(f as Funcao)),
    /** Só o site da igreja: páginas, notícias, pregações e aparência. */
    cuidaDoSite: presidente || tem("editor_site"),
    /** Dirige alguma congregação: cuida das visitas pastorais. */
    dirigeAlguma: presidente || tem("dirigente"),
    /** Vê os novos convertidos: a secretaria, todos; quem acompanha, os seus. */
    acompanha: cadastroGeral || tem("dirigente") || tem("secretario") || Boolean(v?.acompanha),
    /** Monta as turmas da Escola Bíblica ou dá aula em alguma. */
    temTurmas: cadastroGeral || ["dirigente", "secretario", "escola"].some((f) => tem(f as Funcao)) || Boolean(v?.ensina),
    /** Os bens da igreja. */
    cuidaDoPatrimonio: cadastroGeral || ["dirigente", "secretario", "tesouraria_geral", "tesoureiro_congregacao"].some((f) => tem(f as Funcao)),
    /** Participa de algum departamento: vê o resumo aprovado do caixa dele. */
    participa: (v?.departamentos.length ?? 0) > 0,
    /** Acompanha os lançamentos de algum caixa. */
    veCaixas: presidente || ["tesouraria_geral", "dirigente", "lider", "tesoureiro", "tesoureiro_congregacao"].some((f) => tem(f as Funcao)),
    /** Sabe quem contribuiu, em algum caixa. */
    veNomes: presidente || ["tesouraria_geral", "tesoureiro", "tesoureiro_congregacao"].some((f) => tem(f as Funcao)),
    /** A soma dos caixas da congregação ou da igreja toda. */
    veConsolidado: presidente || tem("tesouraria_geral") || tem("dirigente"),
    /** Quem pode dar ou tirar esta função neste lugar. */
    nomeia: (f: Funcao, c: string | null, alvo: string) => {
      if (alvo === conta.id || f === "presidente") return false;
      if (presidente) return true;
      if (FUNCOES_GERAIS.includes(f) || f === "dirigente") return false;
      return !!c && tem("dirigente", c);
    },
  };
}

/** "Dirigente · Vila", "Líder de Jovens · Vila", "Secretaria geral". */
export function descreverFuncao(f: Pick<FuncaoAtiva, "funcao" | "congregacao" | "departamento">, comCongregacao = true) {
  const nome = NOMES_DAS_FUNCOES[f.funcao];
  const onde = f.departamento ? `${nome} de ${f.departamento.nome}` : nome;
  return comCongregacao && f.congregacao ? `${onde} · ${f.congregacao.nome}` : onde;
}
