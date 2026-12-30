import type { ItemDoDocumento, TipoDeDocumento } from "./api";

/* Os textos que já vêm escritos em cada documento. Quem emite confere e muda antes de imprimir. */

/** Só versículos inteiros, iguais aos da Bíblia Livre do app: um teste compara. `onde` é o arquivo, o capítulo e o versículo. */
export const VERSICULOS = {
  acolher: { texto: "Portanto, recebei uns aos outros, assim como também Cristo nos recebeu para a glória de Deus.", referencia: "Romanos 15:7", onde: ["ROM", 15, 7] },
  batismo: { texto: "Por isso, estamos sepultados com ele pelo batismo na morte; para que, assim como Cristo ressuscitou dos mortos para a glória do Pai, assim também nós andemos em novidade de vida.", referencia: "Romanos 6:4", onde: ["ROM", 6, 4] },
  filhos: { texto: "Eis que os filhos são um presente da parte do SENHOR; o fruto do ventre é uma recompensa.", referencia: "Salmos 127:3", onde: ["PSA", 127, 3] },
} as const;

const extenso = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
/** "2026-01-01" → "1º de janeiro de 2026". */
export const porExtenso = (dia: string) => extenso.format(new Date(`${dia}T12:00`)).replace(/^1 de/, "1º de");
/** "2026-12-30" → "30/12/2026". */
export const emNumeros = (dia: string) => dia.split("-").reverse().join("/");

export interface DadosDoModelo {
  nome: string;
  cargo: string;
  igreja: string;
  congregacao: string;
  /** Datas como "2026-12-30", ou vazias quando não se sabe. */
  desde: string;
  nascimento: string;
  batismo: string;
  /** Dia em que a criança foi apresentada. */
  apresentacao: string;
  pais: string;
  /** Para onde a carta vai. */
  destino: string;
}

const TITULOS: Record<TipoDeDocumento, string> = {
  carteirinha: "Carteira de membro", membro: "Declaração de membro", recomendacao: "Carta de recomendação", mudanca: "Carta de mudança",
  batismo: "Certificado de batismo", apresentacao: "Certificado de apresentação",
};
export const ehCertificado = (tipo: TipoDeDocumento) => tipo === "batismo" || tipo === "apresentacao";

/** O que não se sabe fica de fora da frase: nada é inventado. */
export function modelo(tipo: TipoDeDocumento, d: DadosDoModelo): Omit<ItemDoDocumento, "usuario_id" | "nome"> {
  const desde = d.desde && ` desde ${porExtenso(d.desde)}`;
  const onde = `${d.igreja}, na congregação ${d.congregacao}`;
  // "Membro" e "Congregado" não são cargos: a frase já diz que a pessoa é membro.
  const servindo = d.cargo && !["Membro", "Congregado"].includes(d.cargo) ? `, onde serve como ${d.cargo.toLowerCase()}` : "";
  const base = { titulo: TITULOS[tipo], versiculo: null, campos: [] };
  const versiculo = ({ texto, referencia }: (typeof VERSICULOS)[keyof typeof VERSICULOS]) => ({ texto, referencia });
  switch (tipo) {
    case "carteirinha":
      return { ...base, texto: "", campos: [
        { rotulo: "Cargo", valor: d.cargo },
        { rotulo: "Congregação", valor: d.congregacao },
        { rotulo: "Nascimento", valor: d.nascimento && emNumeros(d.nascimento) },
        { rotulo: "Batismo", valor: d.batismo && emNumeros(d.batismo) },
        { rotulo: "Membro desde", valor: d.desde && emNumeros(d.desde) },
      ].filter((c) => c.valor) };
    case "membro":
      return { ...base, texto: `Declaramos, para os devidos fins, que ${d.nome} é membro da igreja ${onde}${desde}${servindo}.\n\nPor ser verdade, assinamos esta declaração.` };
    case "recomendacao":
      return { ...base, versiculo: versiculo(VERSICULOS.acolher), texto: `${d.destino ? `À igreja ${d.destino}` : "Às igrejas irmãs em Cristo"},\n\nA paz do Senhor!\n\nApresentamos ${d.nome}, membro da igreja ${onde}${desde}${servindo}, em comunhão conosco.\n\nPedimos aos irmãos uma boa acolhida no Senhor.` };
    case "mudanca":
      return { ...base, versiculo: versiculo(VERSICULOS.acolher), texto: `${d.destino ? `À igreja ${d.destino}` : "À igreja que receber esta carta"},\n\nA paz do Senhor!\n\n${d.nome} foi membro da igreja ${onde}${desde}${servindo}, e sai em comunhão conosco, a seu pedido.\n\nCom esta carta, confiamos aos irmãos o seu cuidado e pedimos uma boa acolhida no Senhor.` };
    case "batismo":
      return { ...base, versiculo: versiculo(VERSICULOS.batismo), texto: `recebeu o batismo nas águas, em nome do Pai, do Filho e do Espírito Santo,${d.batismo ? ` em ${porExtenso(d.batismo)},` : ""} na igreja ${onde}.` };
    case "apresentacao":
      return { ...base, versiculo: versiculo(VERSICULOS.filhos), texto: `${d.nascimento ? `criança nascida em ${porExtenso(d.nascimento)}, ` : ""}${d.pais ? `da família de ${d.pais}, ` : ""}foi apresentada ao Senhor${d.apresentacao ? ` em ${porExtenso(d.apresentacao)},` : ""} na igreja ${onde}.` };
  }
}

/** Divide em grupos: as carteirinhas saem cinco por folha. */
export const emGrupos = <T,>(lista: T[], n: number) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, i * n + n));
