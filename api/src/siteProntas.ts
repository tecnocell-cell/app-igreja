import { readFile } from "node:fs/promises";
import path from "node:path";
import { conteudo, type Conteudo } from "./esquemasSite.js";

/*
 * O site que toda igreja recebe pronto. Os textos servem para ir ao ar como estão: não afirmam nada
 * que só a igreja sabe (história, nomes, endereço). O que depende disso nasce como rascunho.
 */

/** Imagens que vêm com o app (web/public/fundos), para o site não nascer sem foto. */
const FOTOS = {
  alvorada: "O sol nascendo atrás das montanhas",
  trigo: "Um campo de trigo maduro",
  vinho: "Três cruzes no alto de um monte ao entardecer",
  mata: "Raios de luz sobre uma floresta",
  mar: "Luz sobre o mar ao amanhecer",
} as const;
export type FotoPronta = keyof typeof FOTOS;
export const FOTOS_PRONTAS = Object.keys(FOTOS) as FotoPronta[];
export const lerFoto = (pastaWeb: string | undefined, nome: FotoPronta) =>
  pastaWeb ? readFile(path.join(pastaWeb, "fundos", `${nome}.webp`)).catch(() => undefined) : Promise.resolve(undefined);

/** Para quem é cada departamento. Os que a igreja criou com outro nome ficam só com o nome. */
const DEPARTAMENTOS: Record<string, string> = {
  "Infantil": "Para as crianças conhecerem a Bíblia desde cedo.",
  "Adolescentes": "Amizade, conversa e ensino bíblico para quem está crescendo.",
  "Jovens": "Comunhão, estudo e serviço para a juventude.",
  "Círculo de Oração": "Oração pela igreja, pelas famílias e por quem pede.",
  "Escola Bíblica Dominical": "Estudo da Bíblia em classes, para todas as idades.",
  "Missões": "Oração e apoio para levar o Evangelho a outros lugares.",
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
  const pronta = (tipo: PaginaPronta["tipo"], slug: string, dados: object, { no_ar = true, no_menu = tipo === "pagina" } = {}): PaginaPronta =>
    ({ tipo, slug, no_menu, no_ar, conteudo: conteudo.parse(dados) });

  return [
    pronta("inicio", "", {
      titulo: "Início",
      blocos: [
        // Título e texto vazios: aparecem o nome e a apresentação da igreja.
        { id: "capa", tipo: "capa", rotulo: "Seja bem-vindo", imagem: foto("alvorada"), botoes: [visita, { texto: "Como chegar", link: "mapa" }] },
        { id: "cultos", tipo: "horarios", titulo: "Horários dos cultos", fundo: "alternado" },
        {
          id: "convite", tipo: "imagem_texto", titulo: "Há um lugar para você", imagem: foto("trigo"), lado: "esquerda",
          texto: "Você não precisa ser membro nem conhecer alguém para participar de um culto. Venha com a família, sente-se onde quiser e fique à vontade para perguntar.",
          botoes: [{ texto: "Conheça a igreja", link: "/site/quem-somos" }],
        },
        { id: "agenda", tipo: "eventos", titulo: "Próximos eventos", fundo: "alternado", quantidade: 6 },
        { id: "noticias", tipo: "noticias", titulo: "Notícias" },
        { id: "versiculo", tipo: "versiculo", fundo: "cor", texto: "Pois onde dois ou três estiverem reunidos em meu nome, ali eu estou no meio deles.", referencia: "Mateus 18:20, Bíblia Livre" },
        { id: "contato", tipo: "contato", titulo: "Fale com a gente" },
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
      titulo: "Ministérios", resumo: "Os departamentos da igreja, cada um com o seu serviço.",
      blocos: [
        { id: "lista", tipo: "cartoes", itens: departamentos.slice(0, 24).map((d) => cartao(d.slice(0, 120), DEPARTAMENTOS[d] ?? "")) },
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
      titulo: "Liderança", blocos: [{ id: "lista", tipo: "cartoes", itens: [cartao("Nome do pastor", "Pastor presidente"), cartao("Nome", "Função"), cartao("Nome", "Função")] }],
    }, { no_ar: false }),
    pronta("pagina", "contribua", {
      titulo: "Contribua", resumo: "Dízimos e ofertas.", capa: foto("trigo"),
      blocos: [
        { id: "pix", tipo: "contribuicao", titulo: "Dízimos e ofertas por PIX", texto: "Antes de confirmar, confira no seu banco se o nome que aparece é o da igreja." },
        { id: "versiculo", tipo: "versiculo", fundo: "alternado", texto: "Deus ama ao que dá com alegria.", referencia: "2 Coríntios 9:7, Bíblia Livre" },
      ],
    }, { no_ar: false }),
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
