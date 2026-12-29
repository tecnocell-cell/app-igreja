import { readFile } from "node:fs/promises";
import path from "node:path";
import { conteudo, type Conteudo } from "./esquemasSite.js";

/*
 * O site que toda igreja recebe pronto. Os textos servem para ir ao ar como estão: não afirmam nada
 * que só a igreja sabe (história, nomes, endereço). A fé é a das Assembleias de Deus, sempre com o texto bíblico. O que depende disso nasce como rascunho.
 */

/** Imagens que vêm com o app (web/public), para o site não nascer sem foto. */
const FOTOS = {
  alvorada: "O sol nascendo atrás das montanhas",
  trigo: "Um campo de trigo maduro",
  acolhida: "Famílias chegando a um templo de portas abertas",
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
  "Missões": { texto: "Oração e apoio para levar o Evangelho a outros lugares.", foto: "mata" },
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
        { id: "capa", tipo: "capa", rotulo: "A paz do Senhor", titulo: "Uma *casa de oração* para a sua família", imagem: foto("biblia"), botoes: [visita, { texto: "Como chegar", link: "mapa" }] },
        { id: "cultos", tipo: "horarios", rotulo: "Venha adorar a Deus", titulo: "Horários dos cultos", fundo: "alternado" },
        {
          id: "convite", tipo: "imagem_texto", rotulo: "Quem somos", titulo: "Há um lugar para você", imagem: foto("acolhida"), lado: "esquerda",
          texto: "Somos uma igreja Assembleia de Deus, ligada à CIADSETA. Oramos, louvamos com a Harpa Cristã, estudamos a Bíblia e anunciamos o Evangelho.\n\nVocê não precisa ser membro nem conhecer alguém para participar de um culto. Venha com a família, sente-se onde quiser e fique à vontade para perguntar.",
          botoes: [{ texto: "Conheça a igreja", link: "/site/quem-somos" }],
        },
        { id: "pregamos", tipo: "cartoes", rotulo: "O que pregamos", titulo: "Jesus salva, cura, batiza e voltará", fundo: "cor", itens: [
          cartao("Jesus salva", "Em nenhum outro há salvação (Atos 4:12)."),
          cartao("Jesus cura", "A igreja ora pelos doentes, em nome do Senhor (Tiago 5:14-15)."),
          cartao("Jesus batiza", "Ele batiza com o Espírito Santo, como prometeu (Atos 1:5)."),
          cartao("Jesus voltará", "Ele virá assim como subiu ao céu (Atos 1:11)."),
        ] },
        { id: "agenda", tipo: "eventos", rotulo: "Agenda", titulo: "Próximos eventos", fundo: "alternado", quantidade: 6 },
        ...(principais.length === 3 ? [{ id: "ministerios", tipo: "cartoes", rotulo: "Departamentos", titulo: "Um lugar para cada idade", itens: principais.map((d) => departamento(d, "/site/ministerios")) }] : []),
        { id: "versiculo", tipo: "versiculo", fundo: "cor", texto: "Mas vós recebereis poder do Espírito Santo, que virá sobre vós; e sereis minhas testemunhas, tanto em Jerusalém como em toda a Judeia, e Samaria, e até os confins da terra.", referencia: "Atos 1:8, Bíblia Livre" },
        { id: "noticias", tipo: "noticias", rotulo: "O que acontece na igreja", titulo: "Notícias" },
        {
          id: "oracao", tipo: "chamada", rotulo: "Estamos aqui", titulo: "Precisa de oração?", texto: "Conte o seu pedido. Só o pastor e a equipe de oração vão ler.",
          botoes: [{ texto: "Pedir oração", link: "/site/oracao" }, { texto: "Vou visitar a igreja", link: "/site/visitante" }],
        },
        { id: "contato", tipo: "contato", rotulo: "Contato", titulo: "Fale com a gente", fundo: "alternado" },
      ],
    }),
    pronta("pagina", "quem-somos", {
      titulo: "Quem somos", resumo: "Uma igreja Assembleia de Deus, ligada à CIADSETA.", capa: foto("mata"),
      blocos: [
        {
          id: "vida", tipo: "texto", titulo: "Como vivemos",
          texto: "O livro de Atos conta como era a primeira igreja. Os irmãos continuavam firmes no ensino dos apóstolos, na comunhão, no partir do pão e nas orações (Atos 2:42).\n\nQueremos seguir esse exemplo. Por isso nos reunimos para orar, cantar os hinos da Harpa Cristã, estudar na Escola Bíblica Dominical, celebrar a Santa Ceia e servir.",
        },
        {
          id: "fe", tipo: "texto", titulo: "No que cremos", fundo: "alternado",
          texto: [
            "- **A Bíblia** é a Palavra de Deus e orienta a nossa fé e a nossa vida (2 Timóteo 3:16-17).",
            "- **Há um só Deus**, que é Pai, Filho e Espírito Santo (Mateus 28:19).",
            "- **Jesus Cristo** morreu pelos nossos pecados e ressuscitou ao terceiro dia (1 Coríntios 15:3-4).",
            "- **A salvação** é pela graça, por meio da fé, e não por obras (Efésios 2:8-9).",
            "- **O batismo nas águas** é para quem se arrepende e crê (Mateus 28:19; Atos 2:38).",
            "- **O batismo no Espírito Santo** é promessa para a igreja, com o falar em outras línguas (Atos 2:4; Atos 10:44-46).",
            "- **Os dons do Espírito** continuam servindo à igreja (1 Coríntios 12:7-11).",
            "- **Deus cura**, e a igreja ora pelos doentes (Tiago 5:14-15).",
            "- **Devemos viver em santidade** (Hebreus 12:14).",
            "- **Jesus vai voltar** para buscar a sua igreja (1 Tessalonicenses 4:16-17).",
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
            "## Posso pedir uma oração?\nPode. Escreva na página [Pedir oração](/site/oracao) ou procure qualquer irmão da igreja depois do culto.",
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
    pronta("pagina", "visitante", {
      titulo: "Seja bem-vindo", resumo: "Que alegria ter você com a gente. Deixe o seu nome para a igreja conhecer você.", capa: foto("acolhida"),
      blocos: [
        { id: "formulario", tipo: "formulario", qual: "visitante", titulo: "Conte quem você é", texto: "Leva menos de um minuto. Só o nome é obrigatório." },
        { id: "cultos", tipo: "horarios", titulo: "Horários dos cultos", fundo: "alternado" },
      ],
    }, { no_menu: false }),
    pronta("pagina", "oracao", {
      titulo: "Pedir oração", resumo: "A igreja quer orar por você e pela sua família.", capa: foto("alvorada"),
      blocos: [
        { id: "formulario", tipo: "formulario", qual: "oracao", titulo: "Escreva o seu pedido", texto: "Só o pastor e a equipe de oração vão ler. Se preferir, não diga o seu nome." },
        { id: "versiculo", tipo: "versiculo", fundo: "alternado", texto: "Lançando sobre ele toda a vossa ansiedade; porque ele tem cuidado de vós.", referencia: "1 Pedro 5:7, Bíblia Livre" },
      ],
    }, { no_menu: false }),
    pronta("pagina", "fotos", { titulo: "Fotos", blocos: [{ id: "fotos", tipo: "galeria" }] }, { no_ar: false }),
    pronta("noticia", "nosso-site-esta-no-ar", {
      titulo: "Nosso site está no ar", resumo: "Horários dos cultos, agenda e novidades da igreja em um só lugar.", capa: foto("acolhida"),
      blocos: [{
        id: "texto", tipo: "texto",
        texto: "A igreja agora tem um site. Aqui você encontra os horários dos cultos, a agenda e o endereço.\n\nAs próximas novidades também vão aparecer nesta página. Guarde o endereço e envie para quem você quer convidar.",
      }],
    }),
  ];
}
