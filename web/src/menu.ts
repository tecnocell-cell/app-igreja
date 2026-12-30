import type { acessoDe } from "./acessos";
import type { Icone } from "./componentes";

/**
 * O mapa do app: o que existe no menu, em que grupo, e para quem. O menu, a barra do celular e o bloqueio das páginas
 * saem todos daqui. Quem garante os dados continua sendo o servidor.
 */
export type Acesso = ReturnType<typeof acessoDe>;
export interface ItemDoMenu {
  para: string;
  nome: string;
  icone: Parameters<typeof Icone>[0]["nome"];
  pode?: (a: Acesso) => boolean;
  /** Qual número de pendências aparece ao lado. */
  conta?: "pedidos" | "financas" | "visitantes" | "oracoes" | "escalas" | "visitas" | "convertidos" | "problemas";
}
export interface GrupoDoMenu { id: string; titulo: string; icone: ItemDoMenu["icone"]; itens: ItemDoMenu[] }

const prepara = (a: Acesso) => a.prepara;
const cadastro = (a: Acesso) => a.cuidaDePessoas;
const presidente = (a: Acesso) => a.presidente;
const site = (a: Acesso) => a.cuidaDoSite;

const GRUPOS: GrupoDoMenu[] = [
  { id: "inicio", titulo: "", icone: "inicio", itens: [{ para: "/", nome: "Início", icone: "inicio" }, { para: "/ajuda", nome: "Primeiros passos", icone: "ajuda" }] },
  {
    id: "estudo", titulo: "Estudo", icone: "biblia", itens: [
      { para: "/biblia", nome: "Bíblia", icone: "biblia" },
      { para: "/hinos", nome: "Hinos", icone: "hinos" },
      { para: "/panorama", nome: "Panorama bíblico", icone: "panorama" },
      { para: "/licao-da-semana", nome: "Lição da semana", icone: "escola" },
      { para: "/geografia", nome: "Geografia Bíblica 3D", icone: "local", pode: (a) => a.geografia },
    ],
  },
  {
    id: "ensino", titulo: "Pregação e ensino", icone: "escola", itens: [
      { para: "/mensagens", nome: "Mensagens", icone: "lista", pode: prepara },
      { para: "/pulpito", nome: "Púlpito Pronto", icone: "pulpito", pode: (a) => a.pulpito },
      { para: "/escola", nome: "Revistas e lições", icone: "escola", pode: prepara },
      { para: "/ebd", nome: "Turmas e chamada", icone: "presenca", pode: (a) => a.temTurmas },
      { para: "/agenda", nome: "Minhas pregações", icone: "relogio", pode: prepara },
      // O endereço abre para qualquer pessoa que entrou: quem cuida do projetor pode não pregar.
      { para: "/telao", nome: "Telão", icone: "telao", pode: (a) => a.projeta },
    ],
  },
  {
    id: "igreja", titulo: "Minha igreja", icone: "igreja", itens: [
      { para: "/calendario", nome: "Agenda", icone: "agenda" },
      { para: "/mural", nome: "Avisos", icone: "conversa" },
      { para: "/eventos", nome: "Eventos e inscrições", icone: "evento" },
      { para: "/oracao", nome: "Pedidos de oração", icone: "oracao", conta: "oracoes" },
      { para: "/escalas", nome: "Escalas", icone: "escala", conta: "escalas" },
      { para: "/departamentos", nome: "Departamentos", icone: "pessoas" },
      { para: "/contribuicoes", nome: "Minhas contribuições", icone: "recibo" },
      // Quem só participa de um departamento vê o resumo dos meses aprovados, sem o grupo Finanças.
      { para: "/financas", nome: "Caixa do departamento", icone: "caixa", pode: (a) => a.participa && !a.veCaixas },
    ],
  },
  {
    id: "cuidado", titulo: "Cuidado pastoral", icone: "broto", itens: [
      { para: "/convertidos", nome: "Novos convertidos", icone: "broto", pode: (a) => a.acompanha, conta: "convertidos" },
      { para: "/visitas-pastorais", nome: "Visitas pastorais", icone: "pastoral", pode: (a) => a.dirigeAlguma, conta: "visitas" },
    ],
  },
  {
    id: "secretaria", titulo: "Secretaria", icone: "pessoas", itens: [
      { para: "/pessoas", nome: "Pessoas", icone: "pessoas", pode: cadastro },
      { para: "/pessoas/pedidos", nome: "Pedidos e convites", icone: "email", pode: cadastro, conta: "pedidos" },
      { para: "/familias", nome: "Famílias", icone: "familia", pode: cadastro },
      { para: "/visitantes", nome: "Visitantes", icone: "visitante", pode: (a) => a.recebe, conta: "visitantes" },
      { para: "/presenca", nome: "Presença", icone: "presenca", pode: (a) => a.marcaPresenca },
      { para: "/documentos", nome: "Documentos", icone: "documento", pode: cadastro },
      { para: "/atas", nome: "Atas", icone: "criar", pode: cadastro },
      { para: "/patrimonio", nome: "Patrimônio", icone: "patrimonio", pode: (a) => a.cuidaDoPatrimonio },
      { para: "/pessoas/relatorios", nome: "Listas e aniversários", icone: "lista", pode: cadastro },
    ],
  },
  {
    id: "financas", titulo: "Finanças", icone: "caixa", itens: [
      { para: "/financas", nome: "Caixas", icone: "caixa", pode: (a) => a.veCaixas, conta: "financas" },
      { para: "/financas/consolidado", nome: "Consolidado", icone: "grafico", pode: (a) => a.veConsolidado },
      { para: "/financas/orcamento", nome: "Orçamento do ano", icone: "meta", pode: (a) => a.veCaixas },
      { para: "/financas/contribuicoes", nome: "Contribuições", icone: "recibo", pode: (a) => a.veNomes },
      { para: "/financas/relatorios", nome: "Relatórios", icone: "exportar", pode: (a) => a.veCaixas },
    ],
  },
  {
    id: "site", titulo: "Site da igreja", icone: "computador", itens: [
      { para: "/administracao/site", nome: "Páginas", icone: "lista", pode: site },
      { para: "/administracao/site/cabecalho", nome: "Cabeçalho e menu", icone: "menu", pode: site },
      { para: "/administracao/site/rodape", nome: "Rodapé", icone: "ajustes", pode: site },
      { para: "/administracao/site/noticias", nome: "Notícias", icone: "noticia", pode: site },
      { para: "/administracao/site/pregacoes", nome: "Pregações", icone: "video", pode: site },
      { para: "/administracao/site/imagens", nome: "Imagens", icone: "imagem", pode: site },
      { para: "/administracao/site/aparencia", nome: "Tema e cores", icone: "pincel", pode: site },
      { para: "/administracao/site/dados", nome: "Horários e contatos", icone: "relogio", pode: site },
    ],
  },
  {
    id: "administracao", titulo: "Administração", icone: "ajustes", itens: [
      { para: "/administracao/congregacoes", nome: "Congregações", icone: "local", pode: presidente },
      { para: "/administracao/termo", nome: "Termo de consentimento", icone: "feito", pode: presidente },
      { para: "/administracao/historico", nome: "Histórico de mudanças", icone: "relogio", pode: presidente },
      { para: "/administracao/igreja", nome: "Dados da igreja", icone: "ajustes", pode: presidente },
      { para: "/problemas", nome: "Problemas contados", icone: "ajuda", pode: (a) => a.problemas, conta: "problemas" },
    ],
  },
];

/** Páginas que não estão no menu e também são só de alguns. */
const FORA_DO_MENU: Pick<ItemDoMenu, "para" | "pode">[] = [
  { para: "/criar", pode: prepara },
  { para: "/importar", pode: prepara },
  { para: "/administracao", pode: presidente },
  // O aviso de que a pessoa vai acompanhar alguém chega antes de o menu dela mudar. A lista de quem não acompanha é vazia.
  { para: "/convertidos" },
];

/** O menu desta pessoa: some o que ela não pode abrir, e o grupo que ficou vazio. */
export const menuDe = (a: Acesso): GrupoDoMenu[] =>
  GRUPOS.map((g) => ({ ...g, itens: g.itens.filter((i) => i.pode?.(a) ?? true) })).filter((g) => g.itens.length);

const dentro = (caminho: string, para: string) => caminho === para || (para !== "/" && caminho.startsWith(`${para}/`));
/** O item mais específico que cobre este endereço: "/pessoas/pedidos" ganha de "/pessoas". */
function regrasDe<T extends { para: string }>(itens: T[], caminho: string) {
  const cobrem = itens.filter((i) => dentro(caminho, i.para));
  const maior = Math.max(...cobrem.map((i) => i.para.length));
  return cobrem.filter((i) => i.para.length === maior);
}

/** Vale também para quem digita o endereço. O que não está no mapa é de todos. */
export function podeAbrir(a: Acesso, endereco: string) {
  const regras = regrasDe<Pick<ItemDoMenu, "para" | "pode">>([...GRUPOS.flatMap((g) => g.itens), ...FORA_DO_MENU], endereco.replace(/(.)\/+$/, "$1"));
  return !regras.length || regras.some((i) => i.pode?.(a) ?? true);
}

/** Onde a pessoa está: o grupo e o item a marcar. */
export function ondeEsta(menu: GrupoDoMenu[], caminho: string) {
  const [item] = regrasDe(menu.flatMap((g) => g.itens), caminho);
  return { item, grupo: menu.find((g) => item && g.itens.includes(item)) };
}

/** No celular cabem quatro, mais o botão do menu. */
export function barraDoCelular(a: Acesso): (ItemDoMenu & { curto: string })[] {
  const itens = menuDe(a).flatMap((g) => g.itens);
  const ordem: [string, string][] = [
    ["/", "Início"], ["/biblia", "Bíblia"], ["/mensagens", "Mensagens"], ["/financas", "Finanças"], ["/pessoas", "Pessoas"], ["/mural", "Avisos"], ["/calendario", "Agenda"], ["/panorama", "Panorama"],
  ];
  return ordem.flatMap(([para, curto]) => {
    const item = itens.find((i) => i.para === para && !(para === "/financas" && !a.veCaixas));
    return item ? [{ ...item, curto }] : [];
  }).slice(0, 4);
}
