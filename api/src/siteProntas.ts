import { readFile } from "node:fs/promises";
import path from "node:path";
import { conteudo, type Conteudo } from "./esquemasSite.js";

/*
 * O site que toda igreja recebe pronto. Os textos servem para ir ao ar como estão: não afirmam nada
 * que só a igreja sabe (história, nomes, endereço). O que depende disso nasce como rascunho.
 */

/** Imagens que vêm com o app (web/public), para o site não nascer sem foto. */
const FOTOS = {
  alvorada: "O sol nascendo atrás das montanhas",
  trigo: "Um campo de trigo maduro",
  vinho: "Três cruzes no alto de um monte ao entardecer",
  mata: "Raios de luz sobre uma floresta",
  mar: "Luz sobre o mar ao amanhecer",
  noite: "Céu estrelado sobre as montanhas",
  pedra: "Luz entre as nuvens sobre as montanhas",
  biblia: "Uma Bíblia aberta sobre a mesa",
} as const;
export type FotoPronta = keyof typeof FOTOS;
export const FOTOS_PRONTAS = Object.keys(FOTOS) as FotoPronta[];
export const arquivoDaFoto = (nome: FotoPronta) => (nome === "biblia" ? "gravuras/capa.webp" : `fundos/${nome}.webp`);
export const lerFoto = (pastaWeb: string | undefined, nome: FotoPronta) =>
  pastaWeb ? readFile(path.join(pastaWeb, arquivoDaFoto(nome))).catch(() => undefined) : Promise.resolve(undefined);

/** Para quem é cada departamento. Os que a igreja criou com outro nome ficam só com o nome. */
const DEPARTAMENTOS: Record<string, { texto: string; foto: FotoPronta }> = {
  "Infantil": { texto: "Para as crianças conhecerem a Bíblia desde cedo.", foto: "trigo" },
  "Jovens": { texto: "Comunhão, estudo e serviço para a juventude.", foto: "noite" },
  "Escola Bíblica Dominical": { texto: "Estudo da Bíblia em classes, para todas as idades.", foto: "biblia" },
  "Círculo de Oração": { texto: "Oração pela igreja, pelas famílias e por quem pede.", foto: "alvorada" },
  "Adolescentes": { texto: "Amizade, conversa e ensino bíblico para quem está crescendo.", foto: "mar" },
  "Missões": { texto: "Oração e apoio para levar o Evangelho a outros lugares.", foto: "vinho" },
};

export interface PaginaPronta { tipo: "inicio" | "pagina" | "noticia"; slug: string; no_menu: boolean; no_ar: boolean; conteudo: Conteudo }

export function paginasProntas(fotos: Partial<Record<FotoPronta, string>>, departamentos: string[]): PaginaPronta[] {
  const foto = (nome: FotoPronta) => (fotos[nome] ? { id: fotos[nome], descricao: FOTOS[nome] } : null);
  const visita = { texto: "Sua primeira visita", link: "/site/sua-primeira-visita" };
  const convite = {
    id: "convite", tipo: "chamada", fundo: "cor", titulo: "Será uma alegria receber você",
    texto: "Venha a um dos cultos. Se tiver alguma dúvida, fale com a gente antes.",
    botoes: [visita, { texto: "Chamar no WhatsApp", link: "whatsapp" }],
  };
  const cartao = (titulo: string, texto: string) => ({ titulo, texto });
  const departamento = (nome: string, link = "") => ({ titulo: nome.slice(0, 120), texto: DEPARTAMENTOS[nome]?.texto ?? "", imagem: foto(DEPARTAMENTOS[nome]?.foto ?? "mata"), link });
  // Na página inicial, só três, e só os que têm descrição.
  const principais = Object.keys(DEPARTAMENTOS).filter((d) => departamentos.includes(d)).slice(0, 3);
  const pronta = (tipo: PaginaPronta["tipo"], slug: string, dados: object, { no_ar = true, no_menu = tipo === "pagina" } = {}): PaginaPronta =>
    ({ tipo, slug, no_menu, no_ar, conteudo: conteudo.parse(dados) });

  return [
    pronta("inicio", "", {
      titulo: "Início",
      blocos: [
        // Texto vazio: aparece a apresentação da igreja.
        { id: "capa", tipo: "capa", rotulo: "Seja bem-vindo", titulo: "Uma casa para a sua família", imagem: foto("alvorada"), botoes: [visita, { texto: "Como chegar", link: "mapa" }] },
        { id: "cultos", tipo: "horarios", titulo: "Horários dos cultos", fundo: "alternado" },
        {
          id: "convite", tipo: "imagem_texto", titulo: "Há um lugar para você", imagem: foto("biblia"), lado: "esquerda",
          texto: "Você não precisa ser membro nem conhecer alguém para participar de um culto. Venha com a família, sente-se onde quiser e fique à vontade para perguntar.",
          botoes: [{ texto: "Conheça a igreja", link: "/site/quem-somos" }],
        },
        { id: "agenda", tipo: "eventos", titulo: "Próximos eventos", fundo: "alternado", quantidade: 6 },
        ...(principais.length === 3 ? [{ id: "ministerios", tipo: "cartoes", titulo: "Para cada fase da vida", itens: principais.map((d) => departamento(d, "/site/ministerios")) }] : []),
        { id: "versiculo", tipo: "versiculo", fundo: "cor", texto: "Pois onde dois ou três estiverem reunidos em meu nome, ali eu estou no meio deles.", referencia: "Mateus 18:20, Bíblia Livre" },
        { id: "noticias", tipo: "noticias", titulo: "Notícias" },
        { id: "contato", tipo: "contato", titulo: "Fale com a gente", fundo: "alternado" },
      ],
    }),
    pronta("pagina", "quem-somos", {
      titulo: "Quem somos", resumo: "Uma igreja cristã que se reúne para adorar a Deus, ouvir a Palavra e cuidar uns dos outros.", capa: foto("mata"),
      blocos: [
        {
          id: "vida", tipo: "texto", titulo: "Como vivemos",
          texto: "O livro de Atos conta como era a primeira igreja. Os irmãos continuavam firmes no ensino dos apóstolos, na comunhão, no partir do pão e nas orações (Atos 2:42).\n\nQueremos seguir esse exemplo. Por isso nos reunimos para orar, cantar, estudar a Bíblia e servir.",
        },
        {
          id: "fe", tipo: "texto", titulo: "No que cremos", fundo: "alternado",
          texto: [
            "- **A Bíblia** é a Palavra de Deus e orienta a nossa fé e a nossa vida (2 Timóteo 3:16-17).",
            "- **Há um só Deus**, que é Pai, Filho e Espírito Santo (Mateus 28:19).",
            "- **Jesus Cristo** morreu pelos nossos pecados e ressuscitou ao terceiro dia (1 Coríntios 15:3-4).",
            "- **A salvação** é pela graça, por meio da fé, e não por obras (Efésios 2:8-9).",
            "- **O arrependimento e o batismo** fazem parte da vida de quem crê (Atos 2:38).",
            "- **O Espírito Santo** dá poder à igreja para testemunhar de Jesus (Atos 1:8).",
            "- **Jesus vai voltar** (1 Tessalonicenses 4:16-17).",
          ].join("\n"),
        },
        convite,
      ],
    }),
    pronta("pagina", "ministerios", {
      titulo: "Ministérios", resumo: "Os departamentos da igreja, cada um com o seu serviço.", capa: foto("pedra"),
      blocos: [
        { id: "lista", tipo: "cartoes", itens: departamentos.slice(0, 24).map((d) => departamento(d)) },
        { ...convite, titulo: "Quer participar?", texto: "Conte para a gente em que você gostaria de servir ou aprender.", botoes: [{ texto: "Chamar no WhatsApp", link: "whatsapp" }] },
      ],
    }, { no_ar: departamentos.length > 0 }),
    pronta("pagina", "sua-primeira-visita", {
      titulo: "Sua primeira visita", resumo: "O que você precisa saber antes de vir.", capa: foto("mar"),
      blocos: [
        {
          id: "duvidas", tipo: "texto", titulo: "Perguntas comuns",
          texto: [
            "## Preciso ser membro da igreja?\nNão. Os cultos são abertos a todos.",
            "## Preciso avisar antes?\nNão precisa. Se preferir, fale com a gente e alguém recebe você na entrada.",
            "## Posso levar crianças?\nPode. A família toda é bem-vinda.",
            "## Vou ter que dar oferta?\nNão. A oferta é voluntária, como ensina a Bíblia (2 Coríntios 9:7).",
            "## Posso pedir uma oração?\nPode. Procure qualquer irmão da igreja depois do culto.",
          ].join("\n\n"),
        },
        { id: "cultos", tipo: "horarios", titulo: "Horários dos cultos", fundo: "alternado" },
        { id: "contato", tipo: "contato", titulo: "Como chegar", mapa: true },
      ],
    }),
    pronta("pagina", "lideranca", {
      titulo: "Liderança", resumo: "Quem cuida da igreja e serve com ela.", capa: foto("alvorada"),
      blocos: [
        // Sem nomes: quem escreve o nome das pessoas é a igreja.
        { id: "lista", tipo: "cartoes", itens: [
          cartao("Pastor presidente", "Ensina a Palavra e dirige a igreja."),
          cartao("Líderes de departamento", "Cuidam de cada ministério e de quem serve nele."),
          cartao("Secretaria", "Atende os membros e organiza os cadastros e documentos."),
        ] },
        { ...convite, titulo: "Quer falar com a liderança?", texto: "Procure um dos líderes depois do culto. Teremos alegria em ouvir você." },
      ],
    }),
    pronta("pagina", "contribua", {
      titulo: "Contribua", resumo: "Dízimos e ofertas.", capa: foto("trigo"),
      blocos: [
        { id: "pix", tipo: "contribuicao", titulo: "Dízimos e ofertas por PIX", texto: "A oferta é voluntária, como ensina a Bíblia. Se usar o PIX, confira no seu banco se o nome que aparece é o da igreja." },
        { id: "versiculo", tipo: "versiculo", fundo: "alternado", texto: "Deus ama ao que dá com alegria.", referencia: "2 Coríntios 9:7, Bíblia Livre" },
      ],
    }),
    pronta("pagina", "fotos", { titulo: "Fotos", blocos: [{ id: "fotos", tipo: "galeria" }] }, { no_ar: false }),
    pronta("noticia", "nosso-site-esta-no-ar", {
      titulo: "Nosso site está no ar", resumo: "Horários dos cultos, agenda e novidades da igreja em um só lugar.", capa: foto("vinho"),
      blocos: [{
        id: "texto", tipo: "texto",
        texto: "A igreja agora tem um site. Aqui você encontra os horários dos cultos, a agenda e o endereço.\n\nAs próximas novidades também vão aparecer nesta página. Guarde o endereço e envie para quem você quer convidar.",
      }],
    }),
  ];
}
