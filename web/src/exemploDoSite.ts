import { completar } from "./molduraDoSite";
import type { BlocoDo, BotaoDoSite, CartaoDoSite, ImagemUsada, PaginaPublica, Site, TipoDeBloco, TipoDePagina } from "./api";

/*
 * O site de exemplo (/exemplo): uma igreja inventada, com tudo preenchido, para a igreja ver como o site fica pronto.
 * Nada aqui vem do banco nem vai para ele. Telefone, chave PIX e e-mail são propositalmente impossíveis.
 */

const foto = (nome: string, descricao: string): ImagemUsada => ({ id: `/${nome}.webp`, descricao });
const F = {
  alvorada: foto("fundos/alvorada", "O sol nascendo atrás das montanhas"),
  mar: foto("fundos/mar", "Luz sobre o mar ao amanhecer"),
  mata: foto("fundos/mata", "Raios de luz sobre uma floresta"),
  noite: foto("fundos/noite", "Céu estrelado sobre as montanhas"),
  pedra: foto("fundos/pedra", "Luz entre as nuvens sobre as montanhas"),
  trigo: foto("fundos/trigo", "Um campo de trigo maduro"),
  acolhida: foto("fundos/acolhida", "Famílias chegando a um templo de portas abertas"),
  biblia: foto("gravuras/capa", "Uma Bíblia aberta sobre a mesa"),
};

let n = 0;
type Dados<T extends TipoDeBloco> = Omit<BlocoDo<T>, "id" | "tipo" | "rotulo" | "titulo" | "fundo"> & Partial<Pick<BlocoDo<T>, "rotulo" | "titulo" | "fundo">>;
const bloco = <T extends TipoDeBloco>(tipo: T, dados: Dados<T>) => ({ id: `b${++n}`, tipo, rotulo: "", titulo: "", fundo: "claro", ...dados }) as unknown as BlocoDo<T>;
const cartao = (titulo: string, texto: string, imagem: ImagemUsada | null = null, link = ""): CartaoDoSite => ({ titulo, texto, imagem, link });

/** Datas sempre perto de hoje: o exemplo não envelhece. `dia` é o dia da semana (0 = domingo). */
function proximo(dia: number, semanas: number, hora: number, minuto = 0) {
  const d = new Date();
  d.setDate(d.getDate() + ((dia - d.getDay() + 7) % 7 || 7) + semanas * 7);
  d.setHours(hora, minuto, 0, 0);
  return d.toISOString();
}
const haDias = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();

const VISITA: BotaoDoSite = { texto: "Sua primeira visita", link: "/site/sua-primeira-visita" };
const WHATSAPP: BotaoDoSite = { texto: "Chamar no WhatsApp", link: "whatsapp" };

const pagina = (tipo: TipoDePagina, slug: string, titulo: string, resumo: string, capa: ImagemUsada | null, blocos: PaginaPublica["blocos"], publicado_em: string | null = null): PaginaPublica =>
  ({ tipo, slug, titulo, resumo, capa, blocos, publicado_em });

const noticia = (dias: number, slug: string, titulo: string, resumo: string, capa: ImagemUsada, texto: string) =>
  pagina("noticia", slug, titulo, resumo, capa, [bloco("texto", { texto })], haDias(dias));

export const NOTICIAS_DO_EXEMPLO = [
  noticia(3, "batismo-no-domingo", "Doze pessoas foram batizadas no domingo", "Famílias inteiras vieram acompanhar o culto de batismo.", F.mar,
    "O culto de domingo foi de alegria. Doze pessoas desceram às águas e contaram, antes do batismo, como conheceram a Jesus.\n\n## Como foi a preparação\nTodos passaram por quatro encontros de estudo com os professores da Escola Bíblica. A próxima turma começa no mês que vem.\n\n## Quer ser batizado?\nFale com o pastor depois do culto ou chame a secretaria no WhatsApp."),
  noticia(10, "nova-turma-de-estudo", "Nova turma de estudo bíblico às quintas", "Dez encontros sobre o Evangelho de João, abertos a todos.", F.biblia,
    "Na próxima quinta começa uma turma nova de estudo bíblico. Serão dez encontros sobre o Evangelho de João.\n\n- **Quando:** quintas-feiras, às 20h\n- **Onde:** sala 2, ao lado do templo\n- **Quem pode vir:** qualquer pessoa, mesmo sem experiência com a Bíblia\n\nTraga a sua Bíblia. Quem não tiver recebe uma na entrada."),
  noticia(18, "campanha-de-alimentos", "Campanha entregou 80 cestas de alimentos", "Obrigado a todos que doaram e ajudaram na entrega.", F.trigo,
    "Em três semanas, a igreja juntou alimentos para 80 famílias do bairro. Os jovens montaram as cestas, e as entregas foram feitas no sábado.\n\n## A campanha continua\nVocê pode deixar alimentos na entrada do templo em qualquer dia de culto. O que mais falta agora é leite, óleo e feijão."),
  noticia(27, "congresso-de-jovens", "Inscrições abertas para o encontro de jovens", "Três noites de louvor, estudo e comunhão.", F.noite,
    "O encontro de jovens deste ano terá três noites de culto e uma tarde de oficinas.\n\nA inscrição é gratuita. Fale com os líderes de jovens depois do culto de sábado."),
];

export const PAGINAS_DO_EXEMPLO = [
  pagina("inicio", "", "Início", "", null, [
    bloco("capa", { rotulo: "A paz do Senhor", titulo: "Uma *casa de oração* para a sua família", texto: "", imagem: F.biblia, alinhamento: "esquerda", botoes: [VISITA, { texto: "Como chegar", link: "mapa" }] }),
    bloco("horarios", { rotulo: "Venha adorar a Deus", titulo: "Horários dos cultos", fundo: "alternado" }),
    bloco("imagem_texto", {
      rotulo: "Quem somos", titulo: "Há um lugar para você", imagem: F.acolhida, lado: "esquerda",
      texto: "Oramos, louvamos com a Harpa Cristã, estudamos a Bíblia e anunciamos o Evangelho.\n\nVocê não precisa ser membro nem conhecer alguém para participar. Venha com a família, sente-se onde quiser e fique à vontade para perguntar.",
      botoes: [{ texto: "Conheça a igreja", link: "/site/quem-somos" }],
    }),
    bloco("cartoes", {
      rotulo: "O que pregamos", titulo: "Jesus salva, cura, batiza e voltará", fundo: "cor", texto: "",
      itens: [
        cartao("Jesus salva", "Em nenhum outro há salvação (Atos 4:12)."),
        cartao("Jesus cura", "A igreja ora pelos doentes, em nome do Senhor (Tiago 5:14-15)."),
        cartao("Jesus batiza", "Ele batiza com o Espírito Santo, como prometeu (Atos 1:5)."),
        cartao("Jesus voltará", "Ele virá assim como subiu ao céu (Atos 1:11)."),
      ],
    }),
    bloco("eventos", { rotulo: "Agenda", titulo: "Próximos eventos", fundo: "alternado", quantidade: 4 }),
    bloco("cartoes", {
      rotulo: "Departamentos", titulo: "Um lugar para cada idade", texto: "",
      itens: [
        cartao("Crianças", "Histórias da Bíblia, música e cuidado durante o culto.", F.trigo, "/site/ministerios"),
        cartao("Jovens", "Encontros aos sábados, com estudo e amizade.", F.noite, "/site/ministerios"),
        cartao("Famílias", "Apoio para casais, pais e filhos.", F.mata, "/site/ministerios"),
      ],
    }),
    bloco("versiculo", { fundo: "cor", texto: "Mas vós recebereis poder do Espírito Santo, que virá sobre vós; e sereis minhas testemunhas, tanto em Jerusalém como em toda a Judeia, e Samaria, e até os confins da terra.", referencia: "Atos 1:8, Bíblia Livre" }),
    bloco("noticias", { rotulo: "O que acontece na igreja", titulo: "Notícias", quantidade: 3 }),
    bloco("contato", { rotulo: "Contato", titulo: "Fale com a gente", fundo: "alternado", mapa: false }),
  ]),
  pagina("pagina", "quem-somos", "Quem somos", "Uma igreja de bairro que ora, estuda a Bíblia e cuida das pessoas.", F.mata, [
    bloco("texto", {
      titulo: "Nossa história",
      texto: "A igreja começou com cinco famílias, que se reuniam na sala de uma casa às quartas-feiras para orar.\n\nO grupo cresceu e alugou um salão. Dez anos depois, os irmãos construíram o templo com as próprias mãos, aos sábados. Hoje somos cerca de 200 pessoas e temos duas congregações.",
    }),
    bloco("texto", {
      titulo: "No que cremos", fundo: "alternado",
      texto: "- **A Bíblia** é a Palavra de Deus e orienta a nossa fé e a nossa vida (2 Timóteo 3:16-17).\n- **Há um só Deus**, que é Pai, Filho e Espírito Santo (Mateus 28:19).\n- **Jesus Cristo** morreu pelos nossos pecados e ressuscitou ao terceiro dia (1 Coríntios 15:3-4).\n- **A salvação** é pela graça, por meio da fé, e não por obras (Efésios 2:8-9).\n- **O batismo nas águas** é para quem se arrepende e crê (Mateus 28:19; Atos 2:38).\n- **O batismo no Espírito Santo** é promessa para a igreja, com o falar em outras línguas (Atos 2:4; Atos 10:44-46).\n- **Os dons do Espírito** continuam servindo à igreja (1 Coríntios 12:7-11).\n- **Deus cura**, e a igreja ora pelos doentes (Tiago 5:14-15).\n- **Devemos viver em santidade** (Hebreus 12:14).\n- **Jesus vai voltar** para buscar a sua igreja (1 Tessalonicenses 4:16-17).",
    }),
    bloco("chamada", { titulo: "Será uma alegria receber você", fundo: "cor", texto: "Venha a um dos cultos. Se tiver alguma dúvida, fale com a gente antes.", botoes: [VISITA, WHATSAPP] }),
  ]),
  pagina("pagina", "ministerios", "Ministérios", "Há um lugar para servir e para aprender em cada idade.", F.pedra, [
    bloco("cartoes", {
      texto: "",
      itens: [
        cartao("Infantil", "Domingos, durante o culto. Para crianças de 3 a 10 anos.", F.trigo),
        cartao("Adolescentes", "Sextas, às 19h30. Conversa, jogos e estudo.", F.mar),
        cartao("Jovens", "Sábados, às 19h. Louvor, estudo e comunhão.", F.noite),
        cartao("Círculo de Oração", "Terças, às 15h. Oração pelas famílias e por quem pede.", F.alvorada),
        cartao("Escola Bíblica", "Domingos, às 9h. Classes para todas as idades.", F.biblia),
        cartao("Missões", "Apoio a missionários e visitas todo mês.", F.mata),
      ],
    }),
    bloco("chamada", { titulo: "Quer participar?", fundo: "cor", texto: "Conte para a gente em que você gostaria de servir ou aprender.", botoes: [WHATSAPP] }),
  ]),
  pagina("pagina", "sua-primeira-visita", "Sua primeira visita", "O que você precisa saber antes de vir.", F.mar, [
    bloco("texto", {
      titulo: "Perguntas comuns",
      texto: "## Preciso ser membro da igreja?\nNão. Os cultos são abertos a todos.\n\n## Quanto tempo dura o culto?\nCerca de uma hora e meia.\n\n## Tem lugar para as crianças?\nTem. Aos domingos há uma sala com professores para crianças de 3 a 10 anos.\n\n## Tem estacionamento?\nTem, ao lado do templo, sem custo.\n\n## Vou ter que dar oferta?\nNão. A oferta é voluntária (2 Coríntios 9:7).",
    }),
    bloco("horarios", { titulo: "Horários dos cultos", fundo: "alternado" }),
    bloco("contato", { titulo: "Como chegar", mapa: false }),
  ]),
  pagina("pagina", "lideranca", "Liderança", "Quem cuida da igreja no dia a dia.", null, [
    bloco("cartoes", {
      texto: "",
      itens: [
        cartao("Marcos Exemplo", "Pastor presidente"),
        cartao("Ana Exemplo", "Escola Bíblica"),
        cartao("Paulo Exemplo", "Dirigente da congregação do Jardim"),
        cartao("Lúcia Exemplo", "Círculo de Oração"),
        cartao("Tiago Exemplo", "Jovens"),
        cartao("Débora Exemplo", "Ministério infantil"),
      ],
    }),
    bloco("chamada", { titulo: "Precisa conversar?", fundo: "alternado", texto: "O pastor atende às quartas, das 14h às 18h. Marque pelo WhatsApp.", botoes: [WHATSAPP] }),
  ]),
  pagina("pagina", "contribua", "Contribua", "Dízimos e ofertas.", F.trigo, [
    bloco("contribuicao", { titulo: "Dízimos e ofertas por PIX", texto: "Esta chave é de mentira, só para mostrar o lugar dela. Não envie dinheiro.", chave: "ofertas@igreja.exemplo", favorecido: "Igreja Exemplo" }),
    bloco("versiculo", { fundo: "alternado", texto: "Deus ama ao que dá com alegria.", referencia: "2 Coríntios 9:7, Bíblia Livre" }),
    bloco("texto", { titulo: "Para onde vai a oferta", texto: "- Manutenção do templo\n- Cestas de alimentos para as famílias do bairro\n- Apoio a missionários" }),
  ]),
  pagina("pagina", "fotos", "Fotos", "Aqui entram as fotos dos cultos, dos batismos e dos encontros.", null, [
    bloco("galeria", { imagens: [F.alvorada, F.biblia, F.acolhida, F.mar, F.mata] }),
  ]),
];

const paginas = PAGINAS_DO_EXEMPLO.filter((p) => p.tipo === "pagina");

export const SITE_DE_EXEMPLO: Site = {
  nome: "Assembleia de Deus Exemplo",
  logo: null,
  apresentacao: "Uma igreja que ora, estuda a Bíblia e cuida das pessoas.",
  horarios: [
    { dia: "Domingo", hora: "09:00", nome: "Escola Bíblica Dominical" },
    { dia: "Domingo", hora: "18:30", nome: "Culto da família" },
    { dia: "Quarta-feira", hora: "19:30", nome: "Culto de doutrina" },
    { dia: "Sábado", hora: "19:00", nome: "Culto de jovens" },
  ],
  endereco: "Rua do Exemplo, 100, Centro",
  whatsapp: "(00) 00000-0000",
  instagram: "https://www.instagram.com/igrejaexemplo",
  youtube: "https://www.youtube.com/@igrejaexemplo",
  facebook: "",
  email: "contato@igreja.exemplo",
  eventos: [
    { titulo: "Santa Ceia", texto: "Culto com toda a igreja reunida.", inicio: proximo(0, 0, 18, 30), local: "Templo sede", onde: "", inscricao: null },
    { titulo: "Café da manhã das famílias", texto: "Cada família traz um prato para dividir.", inicio: proximo(6, 1, 8, 30), local: "Salão da igreja", onde: "", inscricao: null },
    { titulo: "Vigília de oração", texto: "Uma noite para orar pela cidade.", inicio: proximo(5, 2, 22), local: "Templo sede", onde: "", inscricao: null },
    { titulo: "Encontro de jovens", texto: "A primeira das três noites. Entrada gratuita.", inicio: proximo(5, 4, 19, 30), local: "Templo sede", onde: "", inscricao: null },
  ],
  aparencia: completar({ tema: "assembleia", cor: "", destaque: "", secoes_no_menu: true }),
  menu: paginas.map(({ slug, titulo }) => ({ slug, titulo })),
  no_ar: paginas.map((p) => p.slug),
  secoes: ["cultos", "agenda", "contato"],
  pregacoes: [],
  noticias: NOTICIAS_DO_EXEMPLO.map(({ slug, titulo, resumo, capa, publicado_em }) => ({ slug, titulo, resumo, capa, publicado_em: publicado_em! })),
};
