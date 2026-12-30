import type { Aparencia, BotaoDoSite, ColunaDoRodape, ItemDoMenuDoSite, Site } from "./api";

/* O que aparece em volta das páginas do site: o menu e o rodapé. Eles se montam sozinhos ou como o administrador escolheu. */

export const NOMES_DAS_SECOES = { cultos: "Cultos", agenda: "Agenda", contribua: "Contribua", contato: "Contato" } as const;

const PADRAO: Pick<Aparencia, "cabecalho" | "menu" | "rodape" | "frase" | "colunas" | "redes_no_rodape" | "direitos"> = {
  cabecalho: { faixa: true, aviso: "", aviso_link: "", botao: { texto: "Entrar", link: "/entrar" } },
  menu: null,
  rodape: "",
  frase: { texto: "Alegrei-me quando me disseram: Vamos à casa do SENHOR.", referencia: "Salmos 122:1" },
  colunas: null,
  redes_no_rodape: true,
  direitos: "",
};
/** Uma cópia guardada no aparelho pode ser de antes destes campos. */
export const completar = (a: Partial<Aparencia> & Pick<Aparencia, "tema" | "cor" | "destaque" | "secoes_no_menu">): Aparencia => ({ ...PADRAO, ...a });

const linkMapa = (endereco: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
function linkWhatsapp(numero: string) {
  const digitos = numero.replace(/\D/g, "");
  return `https://wa.me/${digitos.length <= 11 ? `55${digitos}` : digitos}`;
}
export { linkMapa, linkWhatsapp };

/** Para onde o link leva; undefined quando falta o dado (sem endereço, "Como chegar" some) ou a página não está no ar. */
export function destino(link: string, site: Pick<Site, "endereco" | "whatsapp" | "noticias" | "pregacoes" | "no_ar">) {
  if (link === "mapa") return site.endereco ? linkMapa(site.endereco) : undefined;
  if (link === "whatsapp") return site.whatsapp ? linkWhatsapp(site.whatsapp) : undefined;
  if (link === "/site/noticias" && !site.noticias.length) return undefined;
  if (link === "/site/pregacoes") return site.pregacoes.length ? link : undefined;
  const pagina = /^\/site\/([a-z0-9-]+)$/.exec(link)?.[1];
  if (pagina && pagina !== "noticias" && !site.no_ar.includes(pagina)) return undefined;
  return link || undefined;
}

/** O menu que se monta sozinho, na ordem em que o visitante procura. */
export function menuAutomatico(site: Site, secoesNoMenu: boolean): ItemDoMenuDoSite[] {
  const secoes = secoesNoMenu ? site.secoes.map((s) => ({ link: `/site#${s}`, texto: NOMES_DAS_SECOES[s] as string, itens: [] })) : [];
  return [
    ...site.menu.map((p) => ({ link: `/site/${p.slug}`, texto: p.titulo.slice(0, 40), itens: [] })),
    ...(site.noticias.length ? [{ link: "/site/noticias", texto: "Notícias", itens: [] }] : []),
    ...(site.pregacoes.length ? [{ link: "/site/pregacoes", texto: "Pregações", itens: [] }] : []),
    ...secoes.filter((s) => s.link === "/site#contato"),
    ...secoes.filter((s) => s.link !== "/site#contato"),
  ];
}

const comDestino = (itens: BotaoDoSite[], site: Site) =>
  itens.flatMap((i) => {
    const para = destino(i.link, site);
    return i.texto && para ? [{ para, nome: i.texto }] : [];
  });

export interface ItemDoMenu { para?: string; nome: string; itens?: { para: string; nome: string }[] }
/** Só o que abre: página em rascunho e item sem nome ficam de fora. */
export const menuDoSite = (site: Site, a: Aparencia): ItemDoMenu[] =>
  (a.menu ?? menuAutomatico(site, a.secoes_no_menu)).flatMap((i) => {
    const itens = comDestino(i.itens, site);
    const para = destino(i.link, site);
    return i.texto && (para || itens.length) ? [{ nome: i.texto, ...(para && { para }), ...(itens.length && { itens }) }] : [];
  });

/** Para que o visitante vem: o que ele faz na igreja fica separado do que ele lê sobre ela. */
const PARTICIPE = /^\/site(?:\/(?:noticias|contribua|fotos)|#(?:agenda|contribua))$/;
const VISITE = /^\/site(?:\/sua-primeira-visita|#(?:cultos|contato))$/;

/** As colunas que se montam sozinhas, com os links do menu por assunto. */
export function colunasAutomaticas(site: Site, a: Aparencia): ColunaDoRodape[] {
  const menu = a.menu ?? menuAutomatico(site, a.secoes_no_menu);
  const links = [{ texto: "Início", link: "/site" }, ...menu.flatMap(({ itens, texto, link }) => [{ texto, link }, ...itens])]
    .filter((l, i, todos) => l.link && todos.findIndex((x) => x.link === l.link) === i);
  const coluna = (titulo: string, itens: BotaoDoSite[]): ColunaDoRodape[] => (itens.length ? [{ tipo: "links", titulo, itens: itens.slice(0, 14) }] : []);
  return [
    ...coluna("A igreja", links.filter((l) => !PARTICIPE.test(l.link) && !VISITE.test(l.link))),
    ...coluna("Participe", links.filter((l) => PARTICIPE.test(l.link))),
    ...coluna("Visite-nos", links.filter((l) => VISITE.test(l.link))),
    { tipo: "horarios", titulo: "Horários" },
    { tipo: "contato", titulo: "Contato" },
  ];
}
export const linksDaColuna = (itens: BotaoDoSite[], site: Site) => comDestino(itens, site);
