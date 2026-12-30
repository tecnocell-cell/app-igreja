import type { BlocoDo, BlocoDoSite, ConteudoDoSite, TipoDeBloco } from "./api";
import type { Icone } from "./componentes";

/* Os blocos que o editor oferece e os modelos de página. Os textos dos modelos dizem o que escrever: nada é inventado sobre a igreja. */

type NomeDeIcone = Parameters<typeof Icone>[0]["nome"];
export const TIPOS_DE_BLOCO: Record<TipoDeBloco, { nome: string; sobre: string; icone: NomeDeIcone }> = {
  capa: { nome: "Capa", sobre: "Abertura grande, com foto e botões", icone: "telao" },
  texto: { nome: "Texto", sobre: "Parágrafos, subtítulos e listas", icone: "lista" },
  imagem_texto: { nome: "Imagem e texto", sobre: "Lado a lado", icone: "imagem" },
  cartoes: { nome: "Cartões", sobre: "Ministérios, liderança, projetos", icone: "pessoas" },
  galeria: { nome: "Galeria", sobre: "Várias fotos, que ampliam", icone: "camera" },
  video: { nome: "Vídeo", sobre: "Do YouTube", icone: "video" },
  versiculo: { nome: "Versículo", sobre: "Um texto bíblico em destaque", icone: "biblia" },
  horarios: { nome: "Horários dos cultos", sobre: "Vêm de Horários e contatos", icone: "relogio" },
  eventos: { nome: "Próximos eventos", sobre: "Vêm da agenda da igreja", icone: "agenda" },
  noticias: { nome: "Últimas notícias", sobre: "As mais recentes do site", icone: "noticia" },
  pregacoes: { nome: "Últimas pregações", sobre: "Vêm de Pregações: vídeo ou áudio", icone: "video" },
  chamada: { nome: "Chamada", sobre: "Uma frase e um botão", icone: "conversa" },
  formulario: { nome: "Formulário", sobre: "Visitante ou pedido de oração", icone: "criar" },
  contribuicao: { nome: "Contribuição", sobre: "Chave PIX para copiar", icone: "recibo" },
  contato: { nome: "Contato", sobre: "Endereço, redes e mapa", icone: "local" },
};

/** Não usa crypto.randomUUID: ele só existe com HTTPS, e o app também roda na rede da igreja. */
const novoId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

const PARTIDA: { [T in TipoDeBloco]: Omit<BlocoDo<T>, "id" | "rotulo" | "titulo" | "fundo" | "tipo"> & Partial<Pick<BlocoDoSite, "titulo" | "rotulo" | "fundo">> } = {
  capa: { texto: "", imagem: null, alinhamento: "esquerda", botoes: [] },
  texto: { texto: "" },
  imagem_texto: { texto: "", imagem: null, lado: "direita", botoes: [] },
  cartoes: { texto: "", itens: [{ titulo: "", texto: "", imagem: null, link: "" }] },
  galeria: { imagens: [] },
  video: { texto: "", url: "" },
  versiculo: { texto: "", referencia: "" },
  horarios: { titulo: "Horários dos cultos" },
  eventos: { titulo: "Próximos eventos", quantidade: 6 },
  noticias: { titulo: "Notícias", quantidade: 3 },
  pregacoes: { titulo: "Pregações", quantidade: 3 },
  chamada: { texto: "", botoes: [{ texto: "", link: "" }], fundo: "cor" },
  contato: { titulo: "Contato", mapa: false },
  formulario: { titulo: "Deixe o seu nome", qual: "visitante", texto: "" },
  contribuicao: { titulo: "Contribua", texto: "", chave: "", favorecido: "" },
};
export const novoBloco = <T extends TipoDeBloco>(tipo: T, campos: Partial<BlocoDo<T>> = {}): BlocoDoSite =>
  ({ rotulo: "", titulo: "", fundo: "claro", ...structuredClone(PARTIDA[tipo]), ...campos, tipo, id: novoId() }) as unknown as BlocoDoSite;

const pagina = (titulo: string, resumo: string, blocos: BlocoDoSite[]): ConteudoDoSite => ({ titulo, resumo, capa: null, blocos });
const cartao = (titulo: string, texto: string) => ({ titulo, texto, imagem: null, link: "" });

export const MODELOS: { nome: string; sobre: string; criar: (titulo: string) => ConteudoDoSite }[] = [
  { nome: "Em branco", sobre: "Você escolhe os blocos", criar: (t) => pagina(t, "", [novoBloco("texto")]) },
  {
    nome: "Quem somos", sobre: "História, no que cremos e visita",
    criar: (t) => pagina(t || "Quem somos", "", [
      novoBloco("imagem_texto", { titulo: "Nossa história", texto: "Conte aqui quando e como a igreja começou, e quem fez parte desse começo." }),
      novoBloco("texto", { titulo: "No que cremos", fundo: "alternado", texto: "Escreva aqui a declaração de fé da igreja.\n\n- Um ponto por linha, começando com hífen" }),
      novoBloco("versiculo"),
      novoBloco("horarios", { titulo: "Venha nos visitar" }),
    ]),
  },
  {
    nome: "Ministérios", sobre: "Um cartão para cada departamento",
    criar: (t) => pagina(t || "Ministérios", "", [
      novoBloco("cartoes", { itens: ["Infantil", "Adolescentes", "Jovens", "Círculo de Oração", "Escola Bíblica", "Missões"].map((n) => cartao(n, "Diga para quem é e quando se reúne.")) }),
      novoBloco("chamada", { titulo: "Quer participar?", texto: "Fale com a gente.", botoes: [{ texto: "Chamar no WhatsApp", link: "whatsapp" }] }),
    ]),
  },
  {
    nome: "Liderança", sobre: "Foto, nome e função",
    criar: (t) => pagina(t || "Liderança", "", [novoBloco("cartoes", { itens: [cartao("Nome", "Função"), cartao("Nome", "Função"), cartao("Nome", "Função")] })]),
  },
  {
    nome: "Sua primeira visita", sobre: "O que esperar, horários e endereço",
    criar: (t) => pagina(t || "Sua primeira visita", "", [
      novoBloco("texto", { titulo: "O que esperar", texto: "Explique como é o culto, quanto tempo dura, se há sala para crianças e onde estacionar." }),
      novoBloco("horarios", { fundo: "alternado" }),
      novoBloco("contato", { titulo: "Como chegar", mapa: true }),
    ]),
  },
  {
    nome: "Contribua", sobre: "Dízimos e ofertas por PIX",
    criar: (t) => pagina(t || "Contribua", "", [
      novoBloco("contribuicao", { titulo: "Dízimos e ofertas", texto: "Explique em poucas linhas como a igreja usa as contribuições." }),
      novoBloco("versiculo", { fundo: "alternado" }),
    ]),
  },
  { nome: "Fotos", sobre: "Uma galeria", criar: (t) => pagina(t || "Fotos", "", [novoBloco("galeria")]) },
];
export const noticiaVazia = (titulo: string) => pagina(titulo, "", [novoBloco("texto")]);

/** "www.igreja.com" ganha o https; um e-mail vira mailto. */
export function arrumarLink(digitado: string) {
  const v = digitado.trim();
  if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(v)) return `mailto:${v}`;
  if (/^http:\/\//i.test(v)) return v.replace(/^http:/i, "https:");
  if (/^(?:[\w-]+\.)+[a-z]{2,}(?:[/?#]\S*)?$/i.test(v)) return `https://${v}`;
  return v;
}
export const linkValido = (v: string) =>
  v === "" || /^(?:https:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:\+?[\d-]+|\/site(?:\/[a-z0-9-]+){0,2}(?:#[a-z]+)?|\/entrar|mapa|whatsapp)$/i.test(v);

export type LugarDaImagem = "imagem_texto" | "galeria" | "capa";
export interface ImagemParaPor { id: string; lugar: LugarDaImagem }
/** Põe na página a foto escolhida na tela de imagens. Devolve também o bloco que mudou, para o editor abrir nele. */
export function porImagem(c: ConteudoDoSite, inicio: boolean, { id, lugar }: ImagemParaPor): { conteudo: ConteudoDoSite; bloco?: string } {
  const foto = { id, descricao: "" };
  const trocar = (b: BlocoDoSite) => ({ conteudo: { ...c, blocos: c.blocos.map((x) => (x.id === b.id ? b : x)) }, bloco: b.id });
  if (lugar === "capa") {
    const capa = c.blocos.find((b) => b.tipo === "capa");
    if (capa) return trocar({ ...capa, imagem: foto });
    if (!inicio) return { conteudo: { ...c, capa: foto } };
    const nova = { ...novoBloco("capa"), imagem: foto } as BlocoDoSite;
    return { conteudo: { ...c, blocos: [nova, ...c.blocos] }, bloco: nova.id };
  }
  if (lugar === "galeria") {
    const galeria = c.blocos.find((b) => b.tipo === "galeria" && b.imagens.length < 40);
    if (galeria?.tipo === "galeria") return trocar({ ...galeria, imagens: [...galeria.imagens, foto] });
  }
  const novo = { ...novoBloco(lugar), ...(lugar === "galeria" ? { imagens: [foto] } : { imagem: foto }) } as BlocoDoSite;
  return { conteudo: { ...c, blocos: [...c.blocos, novo] }, bloco: novo.id };
}
