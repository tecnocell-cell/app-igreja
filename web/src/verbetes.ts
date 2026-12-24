import type { Marca } from "./aprofundar";

/**
 * As fichas de palavras da Bíblia, escritas para este app. A busca carrega este arquivo só quando alguém procura.
 * O que vem de fora da Bíblia leva marca e fonte; o resto traz a referência no próprio texto.
 */
export interface ItemDaFicha {
  texto: string;
  marca?: Marca;
  /** Conta a partir de 1, como aparece na lista de fontes. */
  fontes?: number[];
}
export interface FichaDePalavra {
  nome: string;
  /** Todas as formas que a busca reconhece, sem acento e em minúsculas. */
  formas: string[];
  resumo: string;
  secoes: { titulo: string; itens: ItemDaFicha[] }[];
  fontes: { nome: string; url: string }[];
}

export const fichas: FichaDePalavra[] = [
  {
    nome: "Fariseu",
    formas: ["fariseu", "fariseus", "farisaico", "farisaica", "farisaismo"],
    resumo:
      "Membro de um grupo judeu que estudava a Lei de Moisés e procurava segui-la com rigor no dia a dia. Os fariseus eram respeitados pelo povo. Jesus repreendeu a hipocrisia que viu entre eles, e por isso a palavra ganhou o sentido de “hipócrita”.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do aramaico, por meio do grego “pharisaios”. O sentido mais aceito é “separado”.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Quem eram",
        itens: [
          { texto: "O grupo atuou desde meados do século 2 a.C. até a destruição do Templo, no ano 70 d.C.", marca: "historia", fontes: [1] },
          { texto: "O historiador judeu Flávio Josefo, do século 1, conta que o povo ficava do lado deles, enquanto os saduceus só convenciam os ricos. Ele fala em mais de 6 mil fariseus no tempo de Herodes, o Grande.", marca: "historia", fontes: [2] },
          { texto: "Não eram o mesmo que os sacerdotes. O grupo mais ligado aos sacerdotes do Templo era o dos saduceus.", marca: "historia", fontes: [1, 3] },
          { texto: "Também não eram o mesmo que os escribas. Escriba era uma função, a de estudar e ensinar a Lei; fariseu era quem pertencia ao grupo. Havia escribas fariseus (Atos 23:9)." },
        ],
      },
      {
        titulo: "No que acreditavam",
        itens: [
          { texto: "Na ressurreição, nos anjos e nos espíritos, que os saduceus negavam (Atos 23:8)." },
          { texto: "Além da Lei escrita, guardavam a tradição dos antigos, como lavar as mãos antes de comer (Marcos 7:3-5)." },
          { texto: "Paulo chama o grupo de a divisão mais rigorosa da religião dele (Atos 26:5)." },
        ],
      },
      {
        titulo: "Por que Jesus os repreendeu",
        itens: [
          { texto: "Porque diziam e não praticavam. Mesmo assim, Jesus mandou guardar o que eles ensinavam da cadeira de Moisés (Mateus 23:2-3)." },
          { texto: "Porque davam o dízimo até dos temperos e desprezavam a justiça, a misericórdia e a fidelidade (Mateus 23:23)." },
          { texto: "Porque punham a tradição no lugar do mandamento de Deus (Marcos 7:8-9)." },
          { texto: "Na parábola do fariseu e do publicano, quem confia na própria justiça e despreza os outros não volta justificado (Lucas 18:9-14)." },
        ],
      },
      {
        titulo: "Na prisão e na morte de Jesus",
        itens: [
          { texto: "Fariseus se reuniram com os herodianos para ver como matar Jesus (Marcos 3:6)." },
          { texto: "Eles e os sacerdotes convocaram o conselho (João 11:47-53) e mandaram guardas para prendê-lo (João 18:3)." },
          { texto: "Os chefes dos sacerdotes também estavam à frente do plano, ao lado dos escribas (Marcos 14:1)." },
        ],
      },
      {
        titulo: "Nem todos eram iguais",
        itens: [
          { texto: "Nicodemos procurou Jesus (João 3:1-2), pediu que ele fosse ouvido antes de ser condenado (João 7:50-51) e ajudou no sepultamento (João 19:39-40)." },
          { texto: "Alguns avisaram Jesus de que Herodes queria matá-lo (Lucas 13:31)." },
          { texto: "Gamaliel aconselhou o conselho a deixar os apóstolos em paz (Atos 5:34-39)." },
          { texto: "Alguns creram e entraram na igreja (Atos 15:5)." },
          { texto: "Paulo se apresentava como fariseu, mesmo depois de crer em Jesus (Atos 23:6; Filipenses 3:5)." },
        ],
      },
      {
        titulo: "A palavra hoje",
        itens: [
          { texto: "No dicionário, “fariseu” também é quem mostra virtudes que não tem, o hipócrita. Esse sentido vem das repreensões nos Evangelhos; não era o significado do nome.", marca: "historia", fontes: [1, 4] },
          { texto: "Depois do ano 70, os ensinos dos fariseus viraram a base do judaísmo dos rabinos. Por isso, muitos judeus se ofendem quando a palavra é usada como xingamento.", marca: "historia", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Pharisees", url: "https://en.wikipedia.org/wiki/Pharisees" },
      { nome: "Flávio Josefo, Antiguidades Judaicas, livros 13, 17 e 18, em inglês, Projeto Gutenberg", url: "https://www.gutenberg.org/ebooks/2848" },
      { nome: "Wikipédia em inglês, Sadducees", url: "https://en.wikipedia.org/wiki/Sadducees" },
      { nome: "Wikcionário, fariseu", url: "https://pt.wiktionary.org/wiki/fariseu" },
    ],
  },
  {
    nome: "Saduceu",
    formas: ["saduceu", "saduceus"],
    resumo:
      "Membro do grupo judeu mais ligado aos sacerdotes do Templo e às famílias ricas. Os saduceus não acreditavam na ressurreição e discordavam dos fariseus em vários pontos.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Provavelmente de Zadoque, sacerdote no tempo de Davi e de Salomão. Há outras explicações.", marca: "debate", fontes: [1] },
          { texto: "Zadoque aparece como sacerdote no governo de Davi (2 Samuel 8:17)." },
        ],
      },
      {
        titulo: "Quem eram",
        itens: [
          { texto: "O grupo existiu do século 2 a.C. até a destruição do Templo, no ano 70 d.C.", marca: "historia", fontes: [1] },
          { texto: "Josefo conta que poucos seguiam o ensino deles, mas eram pessoas de grande dignidade. Só convenciam os ricos; o povo ficava com os fariseus.", marca: "historia", fontes: [2] },
          { texto: "No livro de Atos, o sumo sacerdote e os que estavam com ele são desse grupo (Atos 5:17)." },
          { texto: "Nem todo sacerdote era saduceu. Alguns eram fariseus, e muitos não eram de grupo nenhum.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "No que acreditavam",
        itens: [
          { texto: "Diziam que não há ressurreição, nem anjo, nem espírito (Atos 23:8)." },
          { texto: "Só aceitavam como obrigatório o que estava na Lei escrita. Rejeitavam a tradição dos antigos, que os fariseus guardavam.", marca: "historia", fontes: [1, 2] },
          { texto: "Nenhum texto escrito por eles chegou até nós. O que sabemos vem de outros, muitas vezes de adversários.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Fizeram uma pergunta sobre a mulher de sete maridos para pôr em dúvida a ressurreição. Jesus respondeu que eles não conheciam as Escrituras nem o poder de Deus (Mateus 22:23-33)." },
          { texto: "Pediram um sinal do céu, junto com os fariseus (Mateus 16:1)." },
          { texto: "Jesus mandou tomar cuidado com o ensino dos dois grupos (Mateus 16:11-12)." },
        ],
      },
      {
        titulo: "Com os apóstolos",
        itens: [
          { texto: "Prenderam Pedro e João, incomodados com o anúncio da ressurreição (Atos 4:1-3)." },
          { texto: "Prenderam de novo os apóstolos (Atos 5:17-18)." },
          { texto: "Diante do conselho, Paulo falou da ressurreição, e fariseus e saduceus se dividiram (Atos 23:6-9)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Sadducees", url: "https://en.wikipedia.org/wiki/Sadducees" },
      { nome: "Flávio Josefo, Antiguidades Judaicas, livros 13 e 18, em inglês, Projeto Gutenberg", url: "https://www.gutenberg.org/ebooks/2848" },
    ],
  },
  {
    nome: "Escriba",
    formas: ["escriba", "escribas"],
    resumo:
      "Homem que sabia ler e escrever por profissão. Na Bíblia, começa como secretário e copista; mais tarde, é o estudioso que explica a Lei de Moisés.",
    secoes: [
      {
        titulo: "Quem eram",
        itens: [
          { texto: "Em povos antigos, o escriba copiava textos, escrevia o que lhe ditavam e guardava registros de reis, templos e cidades.", marca: "historia", fontes: [1] },
          { texto: "Em Israel, poucos sabiam ler e escrever.", marca: "historia", fontes: [1] },
          { texto: "Era uma função, e não um grupo religioso. Alguns escribas eram fariseus (Atos 23:9)." },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "O rei Davi tinha um escriba entre os seus oficiais (2 Samuel 8:17)." },
          { texto: "Baruque escreveu num rolo o que Jeremias ditou (Jeremias 36:4; Jeremias 36:32)." },
          { texto: "Esdras era sacerdote e escriba. Decidiu buscar a Lei, praticar e ensinar (Esdras 7:6-11)." },
          { texto: "Esdras leu a Lei diante do povo, e os levitas explicavam o sentido (Neemias 8:1-8)." },
          { texto: "Jeremias também fala de escribas que torciam a Lei (Jeremias 8:8)." },
        ],
      },
      {
        titulo: "No tempo de Jesus",
        itens: [
          { texto: "Ensinavam o povo, mas a multidão via em Jesus uma autoridade que eles não tinham (Marcos 1:22)." },
          { texto: "Jesus alertou contra os que buscavam honra e devoravam as casas das viúvas (Marcos 12:38-40)." },
          { texto: "Com os chefes dos sacerdotes, procuravam um modo de matar Jesus (Marcos 11:18) e estavam na reunião que o julgou (Marcos 14:53)." },
        ],
      },
      {
        titulo: "Nem todos eram iguais",
        itens: [
          { texto: "Um escriba concordou com Jesus sobre o maior mandamento e ouviu: “Tu não estás longe do reino de Deus” (Marcos 12:28-34)." },
          { texto: "Outro disse que queria seguir Jesus (Mateus 8:19-20)." },
          { texto: "Jesus falou do escriba que se torna discípulo do Reino (Mateus 13:52)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Scribe", url: "https://en.wikipedia.org/wiki/Scribe" },
    ],
  },
  {
    nome: "Publicano",
    formas: ["publicano", "publicanos"],
    resumo:
      "Cobrador de impostos. No tempo de Jesus, os publicanos eram malvistos pelo povo e aparecem ao lado dos “pecadores”. Jesus comeu com eles e chamou um deles para ser apóstolo.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do latim “publicanus”, quem fazia serviços para o governo romano por contrato. Um desses serviços era cobrar impostos.", marca: "historia", fontes: [1] },
          { texto: "Nas províncias, o povo conhecia principalmente os ajudantes deles, que faziam a cobrança no lugar.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Por que eram malvistos",
        itens: [
          { texto: "No sistema romano, o direito de cobrar ia a leilão. O que fosse arrecadado além do valor combinado ficava como lucro.", marca: "historia", fontes: [1] },
          { texto: "João Batista disse aos publicanos que não cobrassem mais do que o ordenado (Lucas 3:12-13)." },
          { texto: "Zaqueu, chefe dos publicanos, prometeu devolver quatro vezes o que tivesse tomado com desonestidade (Lucas 19:2-8)." },
          { texto: "O povo chamou Zaqueu de pecador (Lucas 19:7)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Mateus estava na coletoria de impostos quando Jesus o chamou (Mateus 9:9). Ele se tornou um dos doze apóstolos (Mateus 10:3)." },
          { texto: "Marcos e Lucas contam o chamado de um publicano de nome Levi (Marcos 2:14; Lucas 5:27-28)." },
          { texto: "Os fariseus reclamaram porque Jesus comia com eles. Jesus respondeu que são os doentes que precisam de médico (Mateus 9:10-13)." },
          { texto: "Jesus foi chamado de “amigo de publicanos e pecadores” (Mateus 11:19)." },
          { texto: "Na parábola, o publicano pede misericórdia e volta justificado (Lucas 18:9-14)." },
          { texto: "Muitos creram na pregação de João Batista (Mateus 21:31-32)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Publican", url: "https://en.wikipedia.org/wiki/Publican" },
    ],
  },
  {
    nome: "Samaritano",
    formas: ["samaritano", "samaritanos", "samaritana", "samaritanas"],
    resumo:
      "Morador de Samaria, a região entre a Judeia e a Galileia, e membro do povo que adorava a Deus no monte Gerizim. Judeus e samaritanos não se davam bem.",
    secoes: [
      {
        titulo: "De onde vieram",
        itens: [
          { texto: "O segundo livro dos Reis conta que o rei da Assíria trouxe outros povos para as cidades de Samaria. Eles temiam o SENHOR e também serviam aos seus deuses (2 Reis 17:24-41)." },
          { texto: "Os samaritanos se consideram descendentes das antigas tribos de Israel. Muitos estudiosos veem na origem deles gente do antigo reino do Norte e também povos trazidos de fora.", marca: "debate", fontes: [1] },
        ],
      },
      {
        titulo: "Por que havia inimizade",
        itens: [
          { texto: "Os que voltaram do cativeiro não aceitaram a ajuda de adversários da região para reconstruir o Templo (Esdras 4:1-5)." },
          { texto: "Josefo, ao contar essa história, diz que eles eram os samaritanos.", marca: "historia", fontes: [3] },
          { texto: "Os samaritanos adoravam no monte Gerizim, e os judeus, em Jerusalém (João 4:20)." },
          { texto: "Por volta de 110 a.C., o governante judeu João Hircano destruiu o templo samaritano do monte Gerizim.", marca: "historia", fontes: [1] },
          { texto: "No tempo de Jesus, os judeus não se associavam com os samaritanos (João 4:9). Chamar alguém de samaritano era insulto (João 8:48)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Jesus conversou com a mulher samaritana junto à fonte de Jacó (João 4:5-26), e muitos daquela cidade creram (João 4:39-42)." },
          { texto: "Na parábola, é o samaritano quem socorre o homem ferido (Lucas 10:30-37)." },
          { texto: "Dos dez leprosos curados, só um voltou para agradecer, e era samaritano (Lucas 17:11-19)." },
          { texto: "Uma aldeia samaritana não quis receber Jesus. Tiago e João queriam pedir fogo do céu, e Jesus os repreendeu (Lucas 9:52-56)." },
          { texto: "Ao enviar os doze, Jesus mandou que não entrassem em cidade de samaritanos (Mateus 10:5). Depois de ressuscitar, incluiu Samaria na missão (Atos 1:8)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "Filipe pregou em Samaria, e houve grande alegria (Atos 8:5-8)." },
          { texto: "Pedro e João anunciaram o Evangelho em muitas aldeias samaritanas (Atos 8:25)." },
        ],
      },
      {
        titulo: "A palavra hoje",
        itens: [
          { texto: "“Bom samaritano” é quem ajuda um desconhecido. A expressão vem da parábola.", marca: "historia", fontes: [2] },
          { texto: "Os samaritanos ainda existem. Eram cerca de 900 pessoas em 2024.", marca: "historia", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Samaritans", url: "https://en.wikipedia.org/wiki/Samaritans" },
      { nome: "Wikipédia em inglês, Parable of the Good Samaritan", url: "https://en.wikipedia.org/wiki/Parable_of_the_Good_Samaritan" },
      { nome: "Flávio Josefo, Antiguidades Judaicas, livro 11, em inglês, Projeto Gutenberg", url: "https://www.gutenberg.org/ebooks/2848" },
    ],
  },
  {
    nome: "Levita",
    formas: ["levita", "levitas"],
    resumo:
      "Homem da tribo de Levi, separada para o serviço do tabernáculo e, depois, do Templo. Os sacerdotes, filhos de Arão, também vinham dessa tribo.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "De Levi, terceiro filho de Jacó e Lia (Gênesis 29:34)." },
          { texto: "Moisés e Arão eram dessa tribo (Êxodo 6:16-20)." },
        ],
      },
      {
        titulo: "Levita e sacerdote",
        itens: [
          { texto: "Todo sacerdote era da tribo de Levi, mas nem todo levita era sacerdote. O sacerdócio era de Arão e seus filhos; os outros levitas os ajudavam (Números 3:5-10)." },
        ],
      },
      {
        titulo: "O que faziam",
        itens: [
          { texto: "Carregavam, montavam e guardavam o tabernáculo (Números 1:50-53)." },
          { texto: "Levavam a arca do pacto (Deuteronômio 10:8)." },
          { texto: "No tempo de Davi, trabalhavam na casa do SENHOR como oficiais, juízes, porteiros e músicos (1 Crônicas 23:3-5)." },
          { texto: "Ensinavam a Lei ao povo (Neemias 8:7-8)." },
        ],
      },
      {
        titulo: "Como viviam",
        itens: [
          { texto: "Não receberam uma região própria como as outras tribos: o SENHOR era a herança deles (Deuteronômio 10:9)." },
          { texto: "Eram sustentados pelos dízimos dos israelitas (Números 18:21-24)." },
          { texto: "Moravam em 48 cidades espalhadas entre as tribos (Josué 21:41)." },
        ],
      },
      {
        titulo: "No Novo Testamento",
        itens: [
          { texto: "Na parábola do bom samaritano, um levita vê o ferido e passa pelo outro lado (Lucas 10:32)." },
          { texto: "Sacerdotes e levitas foram perguntar a João Batista quem ele era (João 1:19)." },
          { texto: "Barnabé era levita. Vendeu um campo e entregou o valor aos apóstolos (Atos 4:36-37)." },
        ],
      },
      {
        titulo: "A palavra hoje",
        itens: [
          { texto: "Em igrejas evangélicas do Brasil, “levita” também é nome de quem canta ou toca no louvor.", marca: "historia", fontes: [2] },
          { texto: "Na Bíblia, a palavra indica a tribo. Havia levitas músicos, mas o serviço ia além da música (1 Crônicas 23:3-5)." },
          { texto: "Entre os judeus, ainda há famílias que se reconhecem como levitas.", marca: "historia", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Levite", url: "https://en.wikipedia.org/wiki/Levite" },
      { nome: "Wikipédia, Louvorzão", url: "https://pt.wikipedia.org/wiki/Louvorz%C3%A3o" },
    ],
  },
  {
    nome: "Centurião",
    formas: ["centuriao", "centurioes"],
    resumo:
      "Oficial do exército romano que comandava uma companhia de soldados, chamada centúria. No Novo Testamento, vários centuriões aparecem de forma positiva.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do latim “centum”, cem. Apesar do nome, a companhia costumava ter cerca de 80 homens.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "O que faziam",
        itens: [
          { texto: "Comandavam os soldados e lutavam junto com eles. Alguns começaram como soldados comuns e foram promovidos.", marca: "historia", fontes: [1] },
          { texto: "O centurião de Cafarnaum explica a função: recebe ordens e dá ordens (Mateus 8:9)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "O centurião de Cafarnaum pediu a cura do seu servo. Jesus se admirou: nem em Israel tinha achado tanta fé (Mateus 8:5-13)." },
          { texto: "Lucas conta que ele amava o povo judeu e tinha construído a sinagoga (Lucas 7:1-10)." },
          { texto: "O centurião que estava diante da cruz disse: “Verdadeiramente este homem era Filho de Deus” (Marcos 15:39)." },
          { texto: "Pilatos perguntou ao centurião se Jesus já tinha morrido, antes de entregar o corpo a José (Marcos 15:44-45)." },
        ],
      },
      {
        titulo: "Em Atos",
        itens: [
          { texto: "Cornélio, centurião em Cesareia, orava e dava esmolas (Atos 10:1-2). O Espírito Santo veio sobre os que ouviam Pedro na casa dele, e eles foram batizados (Atos 10:44-48)." },
          { texto: "Um centurião avisou o comandante de que Paulo era cidadão romano (Atos 22:25-26)." },
          { texto: "Júlio levou Paulo para a Itália e o tratou bem (Atos 27:1-3). No naufrágio, não deixou que os soldados matassem os presos (Atos 27:42-43)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Centurion", url: "https://en.wikipedia.org/wiki/Centurion" },
    ],
  },
];

// "o que é fariseu", "quem eram os fariseus", "significado de fariseu": sobra a palavra.
const PERGUNTA = new Set("o a os as um uma que quem e eh era eram sao foi foram quer dizer significa significado sentido de do da dos das palavra".split(" "));

/** A ficha da palavra procurada. Entre aspas a pessoa quer só os versículos. */
export function fichaDe(busca: string): FichaDePalavra | undefined {
  if (/^["“]/.test(busca.trim())) return undefined;
  const palavras = busca.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/\p{L}+/gu) ?? [];
  const resto = palavras.filter((p) => !PERGUNTA.has(p));
  return resto.length === 1 ? fichas.find((f) => f.formas.includes(resto[0]!)) : undefined;
}
