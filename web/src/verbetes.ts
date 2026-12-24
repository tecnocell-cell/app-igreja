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
  /** Todas as formas que a busca junta nos versículos, sem acento e em minúsculas. Pode ser uma expressão. */
  formas: string[];
  /** Outras palavras que abrem a ficha; os versículos continuam sendo os da palavra digitada. */
  tambem?: string[];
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
  {
    nome: "Sinagoga",
    formas: ["sinagoga", "sinagogas"],
    resumo:
      "Lugar de reunião dos judeus para ouvir as Escrituras, aprender e orar. Havia um só Templo, em Jerusalém, mas havia sinagogas em muitas cidades. Jesus e Paulo ensinaram nelas.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “synagoge”, que quer dizer reunião. O nome servia para o grupo e também para o prédio.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Como começou",
        itens: [
          { texto: "Muitos ligam o começo das sinagogas ao cativeiro na Babilônia, quando o Templo estava destruído. Outros estudiosos dão outras datas.", marca: "debate", fontes: [1] },
          { texto: "Os registros mais antigos e seguros são do Egito, do século 3 a.C. Falam de “casas de oração”.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "O que acontecia lá",
        itens: [
          { texto: "Liam a Lei e os Profetas, e alguém falava ao povo (Atos 13:14-15)." },
          { texto: "A Lei era lida todo sábado (Atos 15:21)." },
          { texto: "Cada sinagoga tinha chefes. Jairo era um deles (Marcos 5:22)." },
          { texto: "Os sacrifícios eram feitos no Templo, e não na sinagoga (Deuteronômio 12:13-14)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Era costume dele ir à sinagoga no sábado. Em Nazaré, leu o livro de Isaías e disse que a Escritura se cumpria ali (Lucas 4:16-21)." },
          { texto: "Pregou nas sinagogas de toda a Galileia (Marcos 1:39)." },
          { texto: "Curou uma mulher encurvada, e o chefe da sinagoga se indignou porque era sábado (Lucas 13:10-16)." },
          { texto: "Quem confessasse que Jesus era o Cristo seria expulso da sinagoga (João 9:22)." },
        ],
      },
      {
        titulo: "Com Paulo",
        itens: [
          { texto: "Ao chegar a uma cidade, costumava começar pela sinagoga, como em Tessalônica (Atos 17:1-2) e em Corinto (Atos 18:4)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Synagogue", url: "https://en.wikipedia.org/wiki/Synagogue" },
    ],
  },
  {
    nome: "Templo",
    formas: ["templo", "templos"],
    resumo:
      "A casa de Deus em Jerusalém, onde os sacerdotes ofereciam os sacrifícios. No Novo Testamento, a palavra também fala do corpo de Jesus e da igreja.",
    secoes: [
      {
        titulo: "Os templos de Jerusalém",
        itens: [
          { texto: "O primeiro foi construído por Salomão (1 Reis 6:1). Davi quis construir, mas Deus deixou a obra para o filho dele (2 Samuel 7:12-13)." },
          { texto: "Os babilônios queimaram esse templo (2 Reis 25:8-9), por volta de 587 a.C. A data vem dos historiadores.", marca: "historia", fontes: [1] },
          { texto: "O segundo foi levantado pelos que voltaram do cativeiro e ficou pronto no tempo do rei Dario (Esdras 6:14-15)." },
          { texto: "Herodes, o Grande, começou uma grande reforma do segundo templo por volta de 20 a.C. Era esse o Templo do tempo de Jesus.", marca: "historia", fontes: [1, 2] },
          { texto: "Os romanos destruíram o Templo no ano 70 d.C.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Como era por dentro",
        itens: [
          { texto: "Na parte mais interna ficava a arca do pacto (1 Reis 6:19-20)." },
          { texto: "Nesse lugar só o sumo sacerdote entrava, uma vez por ano (Hebreus 9:7)." },
          { texto: "O segundo templo já não tinha a arca.", marca: "historia", fontes: [2] },
        ],
      },
      {
        titulo: "O que o Templo não era",
        itens: [
          { texto: "Salomão reconheceu que nem os céus podem conter Deus, quanto menos aquela casa (1 Reis 8:27)." },
          { texto: "Estêvão lembrou que o Altíssimo não mora em templos feitos por mãos humanas (Atos 7:48)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Foi apresentado no Templo ainda bebê (Lucas 2:22-24) e, aos doze anos, conversou ali com os mestres (Lucas 2:42-46)." },
          { texto: "Expulsou os que faziam comércio no Templo (Marcos 11:15-17)." },
          { texto: "Avisou que não ficaria pedra sobre pedra (Marcos 13:1-2)." },
          { texto: "Chamou o próprio corpo de templo (João 2:19-21)." },
          { texto: "Quando ele morreu, o véu do Templo se rasgou de cima a baixo (Mateus 27:50-51)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "Os primeiros cristãos continuaram a ir ao Templo (Atos 2:46; Atos 3:1)." },
          { texto: "Paulo chama a igreja de templo de Deus (1 Coríntios 3:16-17) e diz o mesmo do corpo de cada cristão (1 Coríntios 6:19)." },
          { texto: "Na nova Jerusalém não há templo: o próprio Deus e o Cordeiro são o templo (Apocalipse 21:22)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Temple in Jerusalem", url: "https://en.wikipedia.org/wiki/Temple_in_Jerusalem" },
      { nome: "Wikipédia em inglês, Second Temple", url: "https://en.wikipedia.org/wiki/Second_Temple" },
    ],
  },
  {
    nome: "Sábado",
    formas: ["sabado", "sabados"],
    resumo:
      "O sétimo dia da semana, separado para o descanso e para Deus. Guardar o sábado é um dos dez mandamentos e era um sinal entre Deus e Israel.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do hebraico “shabbat”, que quer dizer parar ou descansar.", marca: "historia", fontes: [1] },
          { texto: "No calendário judeu, o dia começa ao anoitecer. Por isso, o sábado vai do fim da tarde de sexta até a noite de sábado.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Deus descansou no sétimo dia e o abençoou (Gênesis 2:2-3)." },
          { texto: "No deserto, o maná não caía no sábado; o povo recolhia em dobro na véspera (Êxodo 16:22-30)." },
          { texto: "O mandamento dá dois motivos: a criação (Êxodo 20:8-11) e a saída da escravidão no Egito (Deuteronômio 5:14-15). O descanso valia também para servos, estrangeiros e animais." },
          { texto: "Era sinal do pacto entre Deus e os filhos de Israel (Êxodo 31:16-17)." },
          { texto: "A terra também tinha o seu descanso, um ano a cada sete (Levítico 25:2-4)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Quando criticaram os discípulos por colherem espigas, Jesus disse que o sábado foi feito para o ser humano, e não o contrário (Marcos 2:23-28)." },
          { texto: "Curou no sábado e perguntou se era lícito fazer o bem nesse dia (Marcos 3:1-5; Mateus 12:10-13)." },
          { texto: "Depois do sepultamento, as mulheres descansaram no sábado, conforme o mandamento (Lucas 23:56)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "Jesus ressuscitou no primeiro dia da semana, o domingo (Marcos 16:1-6). Os discípulos se reuniram nesse dia para partir o pão (Atos 20:7)." },
          { texto: "Paulo escreveu que ninguém fosse julgado por causa dos sábados (Colossenses 2:16-17) e que cada um tivesse certeza em sua própria mente (Romanos 14:5-6)." },
          { texto: "Hebreus fala de um repouso que ainda resta para o povo de Deus (Hebreus 4:9-10)." },
          { texto: "A maioria das igrejas se reúne no domingo. Outras, como a Adventista do Sétimo Dia, guardam o sábado. Os cristãos explicam esse ponto de formas diferentes.", marca: "debate", fontes: [2] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Shabbat", url: "https://en.wikipedia.org/wiki/Shabbat" },
      { nome: "Wikipédia em inglês, Sabbath in Christianity", url: "https://en.wikipedia.org/wiki/Sabbath_in_Christianity" },
    ],
  },
  {
    nome: "Páscoa",
    formas: ["pascoa", "pascoas", "pascal"],
    resumo:
      "Festa em que Israel lembra a saída do Egito. O nome também era dado ao cordeiro sacrificado. Jesus morreu nos dias dessa festa, e Paulo o chama de nossa Páscoa.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do hebraico “pesach”.", marca: "historia", fontes: [1] },
          { texto: "A Bíblia liga o nome à noite em que o SENHOR passou pelas casas marcadas com sangue e não feriu quem estava nelas (Êxodo 12:13; Êxodo 12:27)." },
        ],
      },
      {
        titulo: "A primeira Páscoa",
        itens: [
          { texto: "Cada família separou um cordeiro sem defeito e passou o sangue na entrada da casa (Êxodo 12:3-7)." },
          { texto: "Comeram a carne assada, com pães sem fermento e ervas amargas, prontos para viajar (Êxodo 12:8-11)." },
          { texto: "Deus mandou repetir a festa em todas as gerações (Êxodo 12:14)." },
        ],
      },
      {
        titulo: "A festa em Israel",
        itens: [
          { texto: "Durante sete dias se comia pão sem fermento, para lembrar a saída apressada (Deuteronômio 16:3)." },
          { texto: "O sacrifício devia ser feito no lugar que Deus escolhesse (Deuteronômio 16:5-6)." },
          { texto: "O rei Josias fez uma Páscoa como não se via desde os juízes (2 Reis 23:21-23)." },
          { texto: "Os pais de Jesus iam a Jerusalém todos os anos para a festa (Lucas 2:41)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Ele comeu a Páscoa com os apóstolos e, nessa ceia, deu o pão e o cálice em memória dele (Lucas 22:14-20)." },
          { texto: "João Batista o chamou de Cordeiro de Deus (João 1:29)." },
          { texto: "Nenhum osso dele foi quebrado (João 19:36), como na regra do cordeiro (Êxodo 12:46)." },
          { texto: "Paulo ensina que Cristo, nosso cordeiro da Páscoa, foi sacrificado por nós (1 Coríntios 5:7)." },
        ],
      },
      {
        titulo: "A Páscoa hoje",
        itens: [
          { texto: "Os cristãos celebram nela a ressurreição de Jesus. Ovos e outros costumes vieram depois e não estão na Bíblia.", marca: "historia", fontes: [2] },
          { texto: "Os judeus continuam a lembrar a saída do Egito, com uma refeição especial. O sacrifício do cordeiro parou com a destruição do Templo.", marca: "historia", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Passover", url: "https://en.wikipedia.org/wiki/Passover" },
      { nome: "Wikipédia em inglês, Easter", url: "https://en.wikipedia.org/wiki/Easter" },
    ],
  },
  {
    nome: "Circuncisão",
    formas: ["circuncisao", "circunciso", "circuncisos", "circuncidado", "circuncidados", "circuncidada", "circuncidar", "circuncidou", "circuncida", "circuncidai", "circuncidam", "circuncidara", "circuncidarao", "circuncidaram", "circuncidarem", "circuncidardes", "circuncidareis", "circuncidais", "circuncide", "circuncideis", "circuncidasse", "circuncidando"],
    resumo:
      "Corte da pele que cobre a ponta do órgão masculino. Era o sinal do pacto de Deus com Abraão e seus descendentes, feito nos meninos aos oito dias de vida.",
    secoes: [
      {
        titulo: "Como começou",
        itens: [
          { texto: "Deus deu esse sinal a Abraão (Gênesis 17:9-14). Ele foi circuncidado aos 99 anos (Gênesis 17:24), e Isaque, aos oito dias (Gênesis 21:4)." },
          { texto: "Outros povos também faziam. Há desenhos disso em túmulos do Egito, de mais de 4 mil anos atrás.", marca: "historia", fontes: [1] },
          { texto: "Em Israel, ficou marcada para o oitavo dia do menino (Levítico 12:3)." },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "O estrangeiro que quisesse celebrar a Páscoa precisava ser circuncidado com os homens da sua casa (Êxodo 12:48)." },
          { texto: "Josué circuncidou os que nasceram no deserto, antes das batalhas em Canaã (Josué 5:2-9)." },
          { texto: "“Incircunciso” era o nome dado a quem não era do pacto. Davi falou assim de Golias (1 Samuel 17:26)." },
          { texto: "Moisés e Jeremias já pediam a circuncisão do coração, que é mudar por dentro (Deuteronômio 10:16; Jeremias 4:4)." },
        ],
      },
      {
        titulo: "No Novo Testamento",
        itens: [
          { texto: "João Batista (Lucas 1:59) e Jesus (Lucas 2:21) foram circuncidados ao oitavo dia." },
          { texto: "Alguns ensinavam que, sem ela, os gentios não podiam ser salvos (Atos 15:1). Os apóstolos e anciãos se reuniram, e Pedro disse que a salvação é pela graça do Senhor Jesus (Atos 15:6-11)." },
          { texto: "A igreja não pôs essa exigência sobre os gentios (Atos 15:28-29)." },
          { texto: "Paulo circuncidou Timóteo por causa dos judeus daquela região (Atos 16:3), mas Tito não foi obrigado (Gálatas 2:3)." },
        ],
      },
      {
        titulo: "O que Paulo ensina",
        itens: [
          { texto: "Abraão foi aceito pela fé antes de ser circuncidado (Romanos 4:9-12)." },
          { texto: "Em Cristo, o que tem valor é a fé que age pelo amor (Gálatas 5:6) e a nova criatura (Gálatas 6:15)." },
          { texto: "A verdadeira circuncisão é a do coração, no espírito (Romanos 2:28-29)." },
          { texto: "Às vezes, “a circuncisão” é um jeito de dizer “os judeus” (Gálatas 2:7-9)." },
        ],
      },
      {
        titulo: "Hoje",
        itens: [
          { texto: "Os judeus continuam a circuncidar os meninos no oitavo dia.", marca: "historia", fontes: [2] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Religious circumcision", url: "https://en.wikipedia.org/wiki/Religious_circumcision" },
      { nome: "Wikipédia em inglês, Brit milah", url: "https://en.wikipedia.org/wiki/Brit_milah" },
    ],
  },
  {
    nome: "Gentio",
    formas: ["gentio", "gentios", "gentia", "gentias"],
    resumo:
      "Quem não é judeu. Na Bíblia, “os gentios” são os outros povos, as nações fora de Israel. O Evangelho foi levado também a eles, e judeus e gentios formam uma só igreja.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do latim “gentilis”, ligado a “gens”, que quer dizer família, povo ou nação.", marca: "historia", fontes: [1] },
          { texto: "Traduz palavras que querem dizer “nação” ou “povo”: “goy”, em hebraico, e “éthnos”, em grego. Por isso, muitas Bíblias dizem “nações” onde outras dizem “gentios”.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Deus prometeu a Abraão que nele todas as famílias da terra seriam abençoadas (Gênesis 12:3)." },
          { texto: "Israel não devia fazer aliança nem casamento com os povos de Canaã, para não seguir os deuses deles (Deuteronômio 7:1-4)." },
          { texto: "Pessoas de outros povos foram recebidas entre o povo de Deus. Rute, a moabita, disse: “Teu povo será meu povo” (Rute 1:16)." },
          { texto: "Isaías anunciou que o servo do SENHOR seria luz das nações (Isaías 49:6)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Simeão, com o menino Jesus nos braços, falou em luz para iluminar os gentios (Lucas 2:32)." },
          { texto: "Primeiro, Jesus mandou os doze só às ovelhas perdidas de Israel (Mateus 10:5-6)." },
          { texto: "Mesmo assim, atendeu o centurião romano (Mateus 8:5-13) e a mulher sirofenícia (Marcos 7:26-30)." },
          { texto: "Depois de ressuscitar, mandou fazer discípulos de todas as nações (Mateus 28:19)." },
        ],
      },
      {
        titulo: "Como entraram na igreja",
        itens: [
          { texto: "Judeus não costumavam se associar com estrangeiros nem visitá-los. Deus mostrou a Pedro que não chamasse ninguém de impuro (Atos 10:28)." },
          { texto: "O Espírito Santo veio sobre os gentios na casa de Cornélio (Atos 10:44-45)." },
          { texto: "Paulo foi escolhido para levar o nome de Jesus aos gentios (Atos 9:15) e se chamava apóstolo deles (Romanos 11:13)." },
          { texto: "A reunião em Jerusalém decidiu não exigir deles a circuncisão (Atos 15:19-20; Atos 15:28-29)." },
        ],
      },
      {
        titulo: "O que o Novo Testamento ensina",
        itens: [
          { texto: "Deus é também Deus dos gentios (Romanos 3:29)." },
          { texto: "Cristo derrubou o muro que separava os dois povos (Efésios 2:14)." },
          { texto: "Os gentios são herdeiros junto com os judeus e membros do mesmo corpo (Efésios 3:6)." },
          { texto: "Paulo compara os gentios a ramos enxertados na oliveira e avisa que não se orgulhem disso (Romanos 11:17-18)." },
        ],
      },
      {
        titulo: "Outro uso da palavra",
        itens: [
          { texto: "Às vezes, “gentios” indica quem não conhece a Deus, como quando Jesus fala das repetições inúteis na oração (Mateus 6:7)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Gentile", url: "https://en.wikipedia.org/wiki/Gentile" },
    ],
  },
  {
    nome: "Apóstolo",
    formas: ["apostolo", "apostolos"],
    tambem: ["apostolado"],
    resumo:
      "Enviado. No Novo Testamento, é principalmente cada um dos doze que Jesus escolheu para estar com ele e pregar. Paulo e alguns outros também recebem esse nome.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “apóstolos”, que quer dizer mensageiro ou enviado. É mais do que levar recado: o enviado fala em nome de quem o mandou.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Os doze",
        itens: [
          { texto: "Jesus passou a noite em oração, chamou os discípulos e escolheu doze, a quem deu o nome de apóstolos (Lucas 6:12-13)." },
          { texto: "Foram escolhidos para estar com ele, pregar, curar e expulsar demônios (Marcos 3:14-15)." },
          { texto: "Eram Pedro, André, Tiago, João, Filipe, Bartolomeu, Tomé, Mateus, Tiago filho de Alfeu, Lebeu, também chamado Tadeu, Simão o zelote e Judas Iscariotes (Mateus 10:2-4)." },
          { texto: "Matias ocupou o lugar de Judas. Precisava ser alguém que tivesse andado com Jesus e fosse testemunha da ressurreição (Atos 1:21-26)." },
        ],
      },
      {
        titulo: "Discípulo e apóstolo",
        itens: [
          { texto: "Todo apóstolo era discípulo, mas nem todo discípulo era apóstolo. Os doze foram tirados do grupo maior de discípulos (Lucas 6:13)." },
        ],
      },
      {
        titulo: "Paulo e outros",
        itens: [
          { texto: "Paulo dizia que o seu chamado veio de Jesus Cristo, e não de homens (Gálatas 1:1). Ele viu o Senhor ressuscitado (1 Coríntios 9:1; 1 Coríntios 15:8-9)." },
          { texto: "Barnabé também é chamado de apóstolo (Atos 14:14)." },
          { texto: "Andrônico e Júnia são “notáveis entre os apóstolos” (Romanos 16:7)." },
          { texto: "O próprio Jesus é chamado de Apóstolo, o enviado de Deus (Hebreus 3:1)." },
        ],
      },
      {
        titulo: "O que faziam",
        itens: [
          { texto: "A igreja perseverava no ensino deles (Atos 2:42)." },
          { texto: "São chamados de fundamento da igreja, com Cristo como a pedra principal (Efésios 2:20)." },
          { texto: "Paulo alertou contra falsos apóstolos (2 Coríntios 11:13)." },
          { texto: "Tiago, irmão de João, foi morto à espada por ordem de Herodes (Atos 12:1-2)." },
        ],
      },
      {
        titulo: "Há apóstolos hoje?",
        itens: [
          { texto: "Algumas igrejas atuais chamam os seus líderes de apóstolos, porque entendem que a função foi restaurada. A maior parte da tradição protestante não organiza a igreja assim.", marca: "debate", fontes: [2] },
          { texto: "Paulo lista os apóstolos entre os que Cristo deu para preparar os santos (Efésios 4:11-12)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Apostles in the New Testament", url: "https://en.wikipedia.org/wiki/Apostles_in_the_New_Testament" },
      { nome: "Wikipédia em inglês, New Apostolic Reformation", url: "https://en.wikipedia.org/wiki/New_Apostolic_Reformation" },
    ],
  },
  {
    nome: "Profeta",
    formas: ["profeta", "profetas", "profetisa", "profetisas"],
    tambem: ["profecia", "profecias", "profetizar"],
    resumo:
      "Quem fala em nome de Deus. O profeta levava ao povo e aos reis a mensagem que recebia. Às vezes anunciava o futuro, mas também corrigia, ensinava e consolava.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “prophétes”, quem transmite uma mensagem de Deus. Em hebraico é “navi”, que tem o sentido de porta-voz.", marca: "historia", fontes: [1] },
          { texto: "Antes, em Israel, o profeta era chamado de vidente (1 Samuel 9:9)." },
        ],
      },
      {
        titulo: "O que fazia",
        itens: [
          { texto: "Deus punha as suas palavras na boca do profeta (Deuteronômio 18:18; Jeremias 1:9)." },
          { texto: "Arão foi chamado de profeta de Moisés, porque falava por ele (Êxodo 7:1-2)." },
          { texto: "Corrigia até os reis. Natã disse a Davi: “Tu és aquele homem” (2 Samuel 12:7)." },
          { texto: "Chamava o povo de volta para Deus, como Elias diante dos adoradores de Baal (1 Reis 18:21)." },
        ],
      },
      {
        titulo: "Quem eram",
        itens: [
          { texto: "Vinham de vários lugares da vida. Amós criava gado e colhia frutos quando Deus o chamou (Amós 7:14-15)." },
          { texto: "Jeremias se achava novo demais (Jeremias 1:5-7)." },
          { texto: "Havia profetisas, como Miriã (Êxodo 15:20), Débora (Juízes 4:4), Hulda (2 Reis 22:14) e Ana (Lucas 2:36)." },
        ],
      },
      {
        titulo: "Verdadeiros e falsos",
        itens: [
          { texto: "Se o que o profeta anunciou não acontecia, a palavra não vinha do SENHOR (Deuteronômio 18:21-22)." },
          { texto: "Também não se devia ouvir quem chamasse para outros deuses, mesmo que o sinal acontecesse (Deuteronômio 13:1-3)." },
          { texto: "Hananias prometeu o que Deus não tinha dito, e Jeremias o desmentiu (Jeremias 28:15-17)." },
          { texto: "Jesus alertou contra falsos profetas, que parecem ovelhas e são lobos (Mateus 7:15)." },
        ],
      },
      {
        titulo: "No Novo Testamento",
        itens: [
          { texto: "João Batista é chamado de profeta, e mais que profeta (Mateus 11:9)." },
          { texto: "O povo via Jesus como profeta (Lucas 24:19). Hebreus diz que Deus, que falou pelos profetas, agora falou pelo Filho (Hebreus 1:1-2)." },
          { texto: "Na igreja havia profetas, como Ágabo (Atos 11:27-28), e quatro filhas de Filipe profetizavam (Atos 21:8-9)." },
          { texto: "Quem profetiza fala para edificar, animar e consolar (1 Coríntios 14:3), e os outros devem julgar o que foi dito (1 Coríntios 14:29)." },
          { texto: "Paulo pede que não se desprezem as profecias e que se examine tudo (1 Tessalonicenses 5:20-21)." },
        ],
      },
      {
        titulo: "Há profecia hoje?",
        itens: [
          { texto: "As igrejas pensam diferente. Umas creem que esse dom continua; outras, que terminou com o tempo dos apóstolos.", marca: "debate", fontes: [2] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Prophet", url: "https://en.wikipedia.org/wiki/Prophet" },
      { nome: "Wikipédia em inglês, Cessationism versus continuationism", url: "https://en.wikipedia.org/wiki/Cessationism_versus_continuationism" },
    ],
  },
  {
    nome: "Sacerdote",
    formas: ["sacerdote", "sacerdotes"],
    tambem: ["sumo sacerdote", "sacerdocio"],
    resumo:
      "Quem se apresentava a Deus em favor do povo e oferecia os sacrifícios. Em Israel, os sacerdotes eram Arão e seus descendentes. Hebreus chama Jesus de nosso grande Sumo Sacerdote.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Em hebraico é “kohen”. O sobrenome judeu Cohen vem daí.", marca: "historia", fontes: [1, 2] },
        ],
      },
      {
        titulo: "Quem podia ser",
        itens: [
          { texto: "Deus separou Arão e os filhos dele para esse serviço (Êxodo 28:1)." },
          { texto: "Os outros levitas ajudavam, mas não eram sacerdotes (Números 3:5-10)." },
          { texto: "Antes disso, a Bíblia já fala de Melquisedeque, rei de Salém e sacerdote do Deus altíssimo (Gênesis 14:18)." },
        ],
      },
      {
        titulo: "O que faziam",
        itens: [
          { texto: "Ofereciam os sacrifícios no altar (Levítico 1:7-9)." },
          { texto: "Ensinavam a Lei e a diferença entre o santo e o comum (Levítico 10:10-11)." },
          { texto: "Abençoavam o povo: “O SENHOR te abençoe, e te guarde” (Números 6:23-26)." },
          { texto: "Examinavam quem tinha sido curado de lepra (Levítico 14:2-3). Por isso Jesus mandou um curado se mostrar ao sacerdote (Mateus 8:4)." },
          { texto: "Serviam por turnos. Zacarias, pai de João Batista, estava no seu turno quando viu o anjo (Lucas 1:8-11)." },
        ],
      },
      {
        titulo: "O sumo sacerdote",
        itens: [
          { texto: "Era o principal entre os sacerdotes e usava roupas próprias (Levítico 21:10)." },
          { texto: "Uma vez por ano, fazia a expiação pelos pecados de todo o povo (Levítico 16:32-34)." },
          { texto: "Caifás era o sumo sacerdote quando Jesus foi preso (Mateus 26:57)." },
        ],
      },
      {
        titulo: "Nem todos foram fiéis",
        itens: [
          { texto: "Os filhos do sacerdote Eli não conheciam o SENHOR e desprezavam as ofertas (1 Samuel 2:12-17)." },
          { texto: "Malaquias repreendeu sacerdotes que se desviaram (Malaquias 2:7-8)." },
          { texto: "Em Jerusalém, muitos sacerdotes creram em Jesus (Atos 6:7)." },
        ],
      },
      {
        titulo: "Jesus e a igreja",
        itens: [
          { texto: "Jesus é o Sumo Sacerdote que entende as nossas fraquezas (Hebreus 4:14-15). Não era da tribo de Levi; o sacerdócio dele é como o de Melquisedeque (Hebreus 7:14-17)." },
          { texto: "Os outros repetiam os sacrifícios; ele se ofereceu uma vez só (Hebreus 7:27; Hebreus 10:11-12)." },
          { texto: "Pedro chama todos os que creem de sacerdócio real (1 Pedro 2:9)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Kohen", url: "https://en.wikipedia.org/wiki/Kohen" },
      { nome: "Wikipédia em inglês, Cohen (surname)", url: "https://en.wikipedia.org/wiki/Cohen_(surname)" },
    ],
  },
  {
    nome: "Discípulo",
    formas: ["discipulo", "discipulos", "discipula", "discipulas"],
    resumo:
      "Quem aprende com um mestre e vive como ele. Nos Evangelhos, é quem segue Jesus. Em Atos, é um dos nomes dados a todos os que creem.",
    secoes: [
      {
        titulo: "De onde vem a ideia",
        itens: [
          { texto: "No mundo antigo, o discípulo não era só um aluno. Ele imitava o modo de viver do mestre, além de aprender o ensino.", marca: "historia", fontes: [1] },
          { texto: "Jesus disse que basta ao discípulo ser como o seu mestre (Mateus 10:24-25)." },
        ],
      },
      {
        titulo: "Outros mestres também tinham",
        itens: [
          { texto: "João Batista e os fariseus tinham discípulos (Marcos 2:18)." },
          { texto: "Os que discutiram com o cego curado se diziam discípulos de Moisés (João 9:28)." },
        ],
      },
      {
        titulo: "Os discípulos de Jesus",
        itens: [
          { texto: "Ele chamou pescadores no trabalho, e eles deixaram as redes (Marcos 1:16-20)." },
          { texto: "Eram muitos. Do grupo, escolheu doze como apóstolos (Lucas 6:13) e enviou outros setenta de dois em dois (Lucas 10:1)." },
          { texto: "Mulheres também andavam com ele e ajudavam com os seus bens (Lucas 8:1-3)." },
          { texto: "José de Arimateia era discípulo em segredo, por medo (João 19:38)." },
          { texto: "Muitos desistiram de segui-lo. Pedro respondeu: “Senhor, a quem iremos?” (João 6:66-68)." },
        ],
      },
      {
        titulo: "O que Jesus pede",
        itens: [
          { texto: "Permanecer na palavra dele (João 8:31)." },
          { texto: "Levar a sua cruz (Lucas 14:27) e pôr Jesus acima da família e dos bens (Lucas 14:26; Lucas 14:33)." },
          { texto: "Amar uns aos outros: é assim que todos reconhecem um discípulo (João 13:35)." },
          { texto: "Dar fruto (João 15:8)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "Jesus mandou fazer discípulos de todas as nações, batizando e ensinando (Mateus 28:19-20)." },
          { texto: "Tabita, de Jope, é chamada de discípula (Atos 9:36)." },
          { texto: "Foi em Antioquia que os discípulos receberam pela primeira vez o nome de cristãos (Atos 11:26)." },
          { texto: "Fora dos Evangelhos e de Atos, o Novo Testamento não usa essa palavra.", marca: "historia", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Disciple (Christianity)", url: "https://en.wikipedia.org/wiki/Disciple_(Christianity)" },
    ],
  },
  {
    nome: "Presbítero",
    formas: ["presbitero", "presbiteros"],
    tambem: ["anciao", "anciaos"],
    resumo:
      "Ancião: homem que ajudava a dirigir a igreja, cuidando do ensino e das pessoas. A palavra vem de “mais velho”, e o costume vem dos anciãos de Israel.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “presbýteros”, que quer dizer mais velho.", marca: "historia", fontes: [1] },
          { texto: "A Bíblia Livre usa “presbítero” em algumas passagens e “ancião” em outras. Em 1 Timóteo, ela mostra as duas (1 Timóteo 5:17)." },
        ],
      },
      {
        titulo: "Em Israel",
        itens: [
          { texto: "Os anciãos representavam o povo. Moisés reuniu os anciãos de Israel para contar que Deus os visitara (Êxodo 3:16)." },
          { texto: "Setenta anciãos receberam do Espírito para dividir com Moisés o peso do povo (Números 11:16-17)." },
          { texto: "No tempo de Jesus, os anciãos aparecem ao lado dos chefes dos sacerdotes e dos escribas (Mateus 26:3)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "Na viagem de Paulo e Barnabé, foram escolhidos anciãos para cada igreja (Atos 14:23)." },
          { texto: "Tito devia constituir presbíteros de cidade em cidade (Tito 1:5)." },
          { texto: "Junto com os apóstolos, os anciãos decidiram a questão dos gentios (Atos 15:6)." },
        ],
      },
      {
        titulo: "O que faziam",
        itens: [
          { texto: "Cuidavam do rebanho de Deus, sem dominar e dando exemplo (1 Pedro 5:1-3)." },
          { texto: "Alguns trabalhavam na palavra e no ensino (1 Timóteo 5:17)." },
          { texto: "Oravam pelos doentes e os ungiam com azeite (Tiago 5:14)." },
          { texto: "Impuseram as mãos sobre Timóteo (1 Timóteo 4:14)." },
        ],
      },
      {
        titulo: "Como deviam ser",
        itens: [
          { texto: "Irrepreensíveis, fiéis à família e firmes no ensino (Tito 1:6-9)." },
          { texto: "Uma acusação contra um deles só valia com duas ou três testemunhas (1 Timóteo 5:19)." },
        ],
      },
      {
        titulo: "Presbítero, bispo e pastor",
        itens: [
          { texto: "No Novo Testamento, presbítero e bispo parecem ser a mesma função. Paulo chama os anciãos de Éfeso (Atos 20:17) e diz a eles que o Espírito os pôs como supervisores para apascentar a igreja (Atos 20:28)." },
          { texto: "Mais tarde, muitas igrejas separaram os cargos. Hoje, umas são dirigidas por presbíteros, outras por bispos, outras pela própria congregação.", marca: "debate", fontes: [1, 2] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Presbyter", url: "https://en.wikipedia.org/wiki/Presbyter" },
      { nome: "Wikipédia em inglês, Elder (Christianity)", url: "https://en.wikipedia.org/wiki/Elder_(Christianity)" },
    ],
  },
  {
    nome: "Bispo",
    formas: ["bispo", "bispos"],
    tambem: ["supervisor", "supervisores", "episcopado"],
    resumo:
      "Supervisor: quem cuidava da igreja e respondia por ela. No Novo Testamento, é praticamente o mesmo que presbítero. O bispo que dirige várias igrejas é uma organização posterior.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “epískopos”, que quer dizer supervisor, aquele que olha por alguém.", marca: "historia", fontes: [1] },
          { texto: "Por isso, a Bíblia Livre às vezes traduz por “supervisor” (Filipenses 1:1; Tito 1:7)." },
        ],
      },
      {
        titulo: "Como devia ser",
        itens: [
          { texto: "Paulo diz que é uma obra excelente e lista o que se espera: irrepreensível, marido de uma mulher, sóbrio, hospitaleiro e capaz de ensinar (1 Timóteo 3:1-2)." },
          { texto: "Não violento, nem briguento, nem ganancioso (1 Timóteo 3:3)." },
          { texto: "Que governe bem a própria casa (1 Timóteo 3:4-5), não seja novo na fé (1 Timóteo 3:6) e tenha bom nome entre os de fora (1 Timóteo 3:7)." },
          { texto: "Firme na palavra fiel, para animar e corrigir (Tito 1:9)." },
        ],
      },
      {
        titulo: "O que fazia",
        itens: [
          { texto: "Cuidava do rebanho e o apascentava (Atos 20:28)." },
          { texto: "Servia de boa vontade, e não por ganância (1 Pedro 5:2)." },
          { texto: "Em Filipos havia mais de um, ao lado dos que serviam (Filipenses 1:1)." },
        ],
      },
      {
        titulo: "Bispo e presbítero",
        itens: [
          { texto: "Paulo fala de presbíteros e, logo em seguida, chama a mesma função de supervisor (Tito 1:5-7)." },
          { texto: "No século 2, Inácio de Antioquia já fala do bispo como um cargo separado do presbítero. Com o tempo, cada cidade passou a ter um bispo principal.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Jesus, o Supervisor",
        itens: [
          { texto: "Pedro chama Jesus de Pastor e Supervisor das nossas almas (1 Pedro 2:25)." },
        ],
      },
      {
        titulo: "Hoje",
        itens: [
          { texto: "As igrejas católica, ortodoxa e anglicana, e parte das luteranas, são dirigidas por bispos. Outras são dirigidas por presbíteros ou pela própria congregação.", marca: "debate", fontes: [1, 2] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Bishop", url: "https://en.wikipedia.org/wiki/Bishop" },
      { nome: "Wikipédia em inglês, Elder (Christianity)", url: "https://en.wikipedia.org/wiki/Elder_(Christianity)" },
    ],
  },
  {
    nome: "Diácono",
    formas: ["diacono", "diaconos"],
    tambem: ["diaconisa", "diaconato", "servidor", "servidores"],
    resumo:
      "Servidor: quem cuida das necessidades práticas da igreja. A palavra quer dizer “quem serve”, e o próprio Jesus deu o exemplo.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “diákonos”: servo, ajudante, quem serve à mesa ou leva um recado.", marca: "historia", fontes: [1] },
          { texto: "Jesus usou essa ideia: quem quiser ser grande seja servidor dos outros, como ele, que veio para servir (Marcos 10:43-45)." },
        ],
      },
      {
        titulo: "Os sete de Atos",
        itens: [
          { texto: "As viúvas de fala grega estavam ficando sem a ajuda diária. Os apóstolos pediram que se escolhessem sete homens para cuidar disso (Atos 6:1-3)." },
          { texto: "Foram Estêvão, Filipe, Prócoro, Nicanor, Timom, Pármenas e Nicolau (Atos 6:5). Os apóstolos oraram e impuseram as mãos sobre eles (Atos 6:6)." },
          { texto: "O texto não os chama de “diáconos”, mas é costume ver neles o começo dessa função.", marca: "tradicao", fontes: [1] },
          { texto: "Eles não cuidavam só de mesas. Estêvão fazia sinais entre o povo (Atos 6:8), e Filipe pregou em Samaria (Atos 8:5)." },
        ],
      },
      {
        titulo: "Como deviam ser",
        itens: [
          { texto: "De boa conduta, de uma palavra só, sem exagero no vinho e sem ganância (1 Timóteo 3:8)." },
          { texto: "Com a consciência limpa na fé (1 Timóteo 3:9) e provados antes de servir (1 Timóteo 3:10)." },
          { texto: "Bons maridos e pais (1 Timóteo 3:12)." },
          { texto: "Quem serve bem alcança respeito e confiança na fé (1 Timóteo 3:13)." },
        ],
      },
      {
        titulo: "Mulheres que serviam",
        itens: [
          { texto: "Febe servia à igreja de Cencreia e ajudou muita gente, até o próprio Paulo (Romanos 16:1-2). O texto grego usa para ela a palavra “diákonos”." },
          { texto: "As “mulheres” de 1 Timóteo 3:11 podem ser diaconisas ou esposas de diáconos. A segunda explicação é a mais comum, mas o assunto é discutido.", marca: "debate", fontes: [2] },
        ],
      },
      {
        titulo: "Hoje",
        itens: [
          { texto: "É um serviço, mas muda de igreja para igreja. Na católica e na anglicana, por exemplo, a pessoa é ordenada diácono antes de ser ordenada padre.", marca: "historia", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Deacon", url: "https://en.wikipedia.org/wiki/Deacon" },
      { nome: "Wikipédia em inglês, Phoebe (biblical figure)", url: "https://en.wikipedia.org/wiki/Phoebe_(biblical_figure)" },
    ],
  },
  {
    nome: "Graça",
    formas: ["graca", "gracas"],
    resumo:
      "Favor de Deus que ninguém merece nem consegue pagar. É pela graça que Deus salva, perdoa e fortalece quem crê em Jesus.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "No grego do Novo Testamento é “cháris”: favor, bondade, aquilo que dá alegria. No Antigo Testamento, a palavra hebraica “hen” tem o sentido de favor.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Noé achou graça aos olhos do SENHOR (Gênesis 6:8)." },
          { texto: "Deus se apresentou a Moisés como misericordioso e piedoso, tardio para a ira (Êxodo 34:6)." },
          { texto: "Israel não foi escolhido por ser grande, mas porque o SENHOR o amou (Deuteronômio 7:7-8)." },
        ],
      },
      {
        titulo: "Em Jesus",
        itens: [
          { texto: "Ele veio cheio de graça e de verdade (João 1:14), e dele recebemos graça sobre graça (João 1:16-17)." },
          { texto: "Mostrou isso ao comer com pecadores (Lucas 15:1-2) e na história do pai que corre para receber o filho perdido (Lucas 15:20-24)." },
          { texto: "Sendo rico, se fez pobre por nós (2 Coríntios 8:9)." },
        ],
      },
      {
        titulo: "O que o Novo Testamento ensina",
        itens: [
          { texto: "A salvação é pela graça, por meio da fé. É presente de Deus, e não resultado de obras, para que ninguém se orgulhe (Efésios 2:8-9)." },
          { texto: "Todos pecaram e são justificados gratuitamente pela graça (Romanos 3:23-24)." },
          { texto: "Onde o pecado aumentou, a graça foi maior (Romanos 5:20)." },
          { texto: "Isso não é licença para pecar (Romanos 6:1-2). A graça ensina a viver com sobriedade e justiça (Tito 2:11-12)." },
        ],
      },
      {
        titulo: "No dia a dia",
        itens: [
          { texto: "Quando Paulo pediu alívio, ouviu: “Minha graça te basta” (2 Coríntios 12:9)." },
          { texto: "Podemos chegar com confiança ao trono da graça para receber ajuda (Hebreus 4:16)." },
          { texto: "Paulo trabalhou muito, mas dizia que era a graça de Deus com ele (1 Coríntios 15:10)." },
          { texto: "Várias cartas começam e terminam desejando graça aos leitores (1 Coríntios 1:3; Apocalipse 22:21)." },
        ],
      },
      {
        titulo: "Em que as igrejas pensam diferente",
        itens: [
          { texto: "Calvinistas ensinam que a graça de Deus vence a resistência da pessoa. Arminianos ensinam que ela age junto com a vontade de cada um. Católicos dão lugar especial aos sacramentos como meios de graça.", marca: "debate", fontes: [1] },
        ],
      },
      {
        titulo: "Outro uso da palavra",
        itens: [
          { texto: "“Dar graças” é agradecer, como Jesus fez antes de repartir o pão (Lucas 22:19)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Grace in Christianity", url: "https://en.wikipedia.org/wiki/Grace_in_Christianity" },
    ],
  },
  {
    nome: "Fé",
    formas: ["fe"],
    tambem: ["crer", "crente", "crentes"],
    resumo:
      "Confiança em Deus e no que ele prometeu. Na Bíblia, ter fé não é só concordar com uma ideia: é confiar em alguém e viver de acordo com isso.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "No grego é “pístis”. A palavra junta confiança, crença, lealdade e fidelidade.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "O que a Bíblia diz que é",
        itens: [
          { texto: "Hebreus chama a fé de certeza do que se espera e prova do que não se vê (Hebreus 11:1)." },
          { texto: "Sem fé é impossível agradar a Deus (Hebreus 11:6)." },
          { texto: "A fé vem pelo ouvir, e o ouvir, pela palavra de Deus (Romanos 10:17)." },
        ],
      },
      {
        titulo: "Exemplos no Antigo Testamento",
        itens: [
          { texto: "Abraão creu no SENHOR, e isso lhe foi contado como justiça (Gênesis 15:6)." },
          { texto: "Habacuque escreveu que o justo viverá pela sua fé (Habacuque 2:4)." },
          { texto: "Hebreus lembra Noé, Abraão, Sara, Moisés, Raabe e muitos outros (Hebreus 11:7-31)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Ele se admirou da fé de um centurião romano (Mateus 8:10)." },
          { texto: "Disse a uma mulher curada: “Tua fé te salvou” (Marcos 5:34)." },
          { texto: "Falou da fé pequena como um grão de mostarda (Mateus 17:20)." },
          { texto: "Um pai pediu: “Creio, Senhor! Ajuda minha incredulidade” (Marcos 9:24)." },
          { texto: "Tomé só creu depois de ver. Jesus chamou de felizes os que creem sem ter visto (João 20:27-29)." },
        ],
      },
      {
        titulo: "Fé e obras",
        itens: [
          { texto: "Paulo ensina que somos justificados pela fé, sem as obras da Lei (Romanos 3:28)." },
          { texto: "Tiago ensina que a fé sem obras é morta (Tiago 2:17; Tiago 2:26)." },
          { texto: "O próprio Paulo diz que a fé age por meio do amor (Gálatas 5:6) e que fomos criados para boas obras (Efésios 2:10)." },
        ],
      },
      {
        titulo: "Outros usos da palavra",
        itens: [
          { texto: "“A fé” também pode ser o conjunto do que os cristãos creem, como em “batalhar pela fé” (Judas 1:3)." },
          { texto: "Fé, esperança e amor permanecem, e o maior deles é o amor (1 Coríntios 13:13)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Faith in Christianity", url: "https://en.wikipedia.org/wiki/Faith_in_Christianity" },
    ],
  },
  {
    nome: "Pecado",
    formas: ["pecado", "pecados"],
    tambem: ["pecador", "pecadores", "pecar"],
    resumo:
      "Tudo o que vai contra a vontade de Deus: em atos, palavras, pensamentos ou naquilo que se deixa de fazer. O pecado separa as pessoas de Deus, e Jesus veio para tirá-lo.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "A palavra hebraica mais comum, “het”, tem a ideia de errar o alvo.", marca: "historia", fontes: [1] },
          { texto: "No grego do Novo Testamento é “hamartía”. Daí vem “hamartiologia”, o estudo do pecado.", marca: "historia", fontes: [2] },
        ],
      },
      {
        titulo: "Como começou",
        itens: [
          { texto: "Adão e Eva desobedeceram a Deus e se esconderam dele (Gênesis 3:6-8)." },
          { texto: "Deus avisou Caim de que o pecado estava à porta e que ele devia dominá-lo (Gênesis 4:7)." },
          { texto: "Por um homem o pecado entrou no mundo, e pelo pecado, a morte (Romanos 5:12)." },
        ],
      },
      {
        titulo: "O que é pecado",
        itens: [
          { texto: "João diz que o pecado é injustiça (1 João 3:4) e que toda injustiça é pecado (1 João 5:17)." },
          { texto: "Saber fazer o bem e não fazer também é pecado (Tiago 4:17)." },
          { texto: "Jesus mostrou que ele nasce no coração (Marcos 7:20-23), antes mesmo do ato (Mateus 5:27-28)." },
        ],
      },
      {
        titulo: "Quem pecou",
        itens: [
          { texto: "Todos pecaram (Romanos 3:23). Quem diz que não tem pecado engana a si mesmo (1 João 1:8)." },
          { texto: "Jesus foi provado em tudo, mas sem pecado (Hebreus 4:15)." },
        ],
      },
      {
        titulo: "O que ele causa",
        itens: [
          { texto: "Separa de Deus (Isaías 59:2)." },
          { texto: "O salário do pecado é a morte, mas o dom de Deus é a vida eterna em Cristo Jesus (Romanos 6:23)." },
          { texto: "Quem peca se torna escravo do pecado (João 8:34)." },
        ],
      },
      {
        titulo: "O perdão",
        itens: [
          { texto: "João Batista apresentou Jesus como o Cordeiro que tira o pecado do mundo (João 1:29)." },
          { texto: "Se confessarmos os nossos pecados, Deus é fiel e justo para perdoar (1 João 1:9)." },
          { texto: "Davi pediu um coração limpo depois do seu pecado (Salmos 51:1-10)." },
          { texto: "Jesus disse à mulher acusada: “Vai, e não peques mais” (João 8:11)." },
        ],
      },
      {
        titulo: "Em que as igrejas pensam diferente",
        itens: [
          { texto: "Católicos e muitos protestantes ensinam o pecado original, passado de Adão a todos. Igrejas orientais preferem falar em pecado ancestral e explicam de outro modo a culpa.", marca: "debate", fontes: [2] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Jewish views on sin", url: "https://en.wikipedia.org/wiki/Jewish_views_on_sin" },
      { nome: "Wikipédia em inglês, Christian views on sin", url: "https://en.wikipedia.org/wiki/Christian_views_on_sin" },
    ],
  },
  {
    nome: "Arrependimento",
    formas: ["arrependimento"],
    tambem: ["arrepender", "arrependei", "arrependido", "arrependidos"],
    resumo:
      "Mudar de mente e de rumo: reconhecer o pecado, deixá-lo e voltar para Deus. É mais do que sentir remorso.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "No grego é “metánoia”, mudança de mente. Em hebraico, a ideia é dar meia-volta e retornar.", marca: "historia", fontes: [1, 2] },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Deus prometeu ouvir o povo que se humilhasse, orasse e deixasse os maus caminhos (2 Crônicas 7:14)." },
          { texto: "Pediu que rasgassem o coração, e não as roupas (Joel 2:12-13)." },
          { texto: "Disse que não tem prazer na morte do perverso, mas em que ele se converta e viva (Ezequiel 33:11)." },
          { texto: "A cidade de Nínive se arrependeu com a pregação de Jonas (Jonas 3:5-10)." },
        ],
      },
      {
        titulo: "Com João Batista e Jesus",
        itens: [
          { texto: "João pregava o arrependimento (Mateus 3:1-2) e pedia frutos que o mostrassem (Lucas 3:8-14)." },
          { texto: "Jesus começou a pregar assim: “Arrependei-vos, e crede no Evangelho” (Marcos 1:15)." },
          { texto: "Ele disse que há alegria no céu por um pecador que se arrepende (Lucas 15:7)." },
          { texto: "O filho perdido caiu em si e voltou para o pai (Lucas 15:17-20)." },
        ],
      },
      {
        titulo: "Remorso e arrependimento",
        itens: [
          { texto: "Paulo diferencia a tristeza que vem de Deus, que leva ao arrependimento, e a tristeza do mundo, que leva à morte (2 Coríntios 7:10)." },
          { texto: "Pedro negou Jesus, chorou (Lucas 22:61-62) e foi restaurado (João 21:15-17). Judas sentiu remorso e tirou a própria vida (Mateus 27:3-5)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "No dia de Pentecostes, Pedro disse: “Arrependei-vos” (Atos 2:38)." },
          { texto: "Deus deu também aos gentios o arrependimento para a vida (Atos 11:18)." },
          { texto: "É a bondade de Deus que leva ao arrependimento (Romanos 2:4)." },
          { texto: "Deus tem paciência, porque quer que todos se arrependam (2 Pedro 3:9)." },
          { texto: "Jesus chama igrejas inteiras a se arrepender (Apocalipse 2:5; Apocalipse 3:19)." },
        ],
      },
      {
        titulo: "Quando se diz que Deus “se arrependeu”",
        itens: [
          { texto: "Algumas passagens usam essa palavra para a tristeza de Deus ou para a mudança no modo de tratar o povo (Gênesis 6:6; Jonas 3:10)." },
          { texto: "Outras afirmam que Deus não se arrepende como os homens (1 Samuel 15:29; Números 23:19)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Repentance (Christianity)", url: "https://en.wikipedia.org/wiki/Repentance_(Christianity)" },
      { nome: "Wikipédia em inglês, Metanoia (theology)", url: "https://en.wikipedia.org/wiki/Metanoia_(theology)" },
    ],
  },
  {
    nome: "Salvação",
    formas: ["salvacao"],
    tambem: ["salvar", "salvo", "salvos", "salvador"],
    resumo:
      "Livramento. Na Bíblia, Deus salva do perigo, da escravidão e, acima de tudo, do pecado e da morte, por meio de Jesus.",
    secoes: [
      {
        titulo: "O sentido da palavra",
        itens: [
          { texto: "No cristianismo, é ser livre da morte e da separação de Deus, pela morte e ressurreição de Cristo.", marca: "historia", fontes: [1] },
          { texto: "O nome Jesus foi escolhido porque ele salvaria o seu povo dos pecados (Mateus 1:21)." },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Diante do mar, Moisés disse ao povo que visse a salvação do SENHOR (Êxodo 14:13)." },
          { texto: "Davi cantou: “O SENHOR é minha luz e minha salvação” (Salmos 27:1)." },
          { texto: "Isaías anunciou salvação até os confins da terra (Isaías 49:6)." },
          { texto: "Jonas orou de dentro do peixe: a salvação vem do SENHOR (Jonas 2:9)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Ele veio buscar e salvar o que estava perdido (Lucas 19:9-10)." },
          { texto: "Deus enviou o Filho não para condenar o mundo, mas para salvá-lo (João 3:16-17)." },
          { texto: "Quando perguntaram quem podia ser salvo, respondeu que para Deus tudo é possível (Mateus 19:25-26)." },
        ],
      },
      {
        titulo: "Como se recebe",
        itens: [
          { texto: "O carcereiro perguntou o que fazer para ser salvo. Paulo respondeu: “Crê no Senhor Jesus Cristo” (Atos 16:30-31)." },
          { texto: "Não há salvação em nenhum outro (Atos 4:12)." },
          { texto: "Quem confessa Jesus como Senhor e crê na ressurreição será salvo (Romanos 10:9-10)." },
          { texto: "É pela graça, por meio da fé (Efésios 2:8)." },
        ],
      },
      {
        titulo: "Passado, presente e futuro",
        itens: [
          { texto: "A Bíblia fala de quem já foi salvo (Efésios 2:8), de quem está sendo salvo (1 Coríntios 1:18) e da salvação que ainda vai se completar (Romanos 13:11)." },
        ],
      },
      {
        titulo: "Em que as igrejas pensam diferente",
        itens: [
          { texto: "Calvinistas ensinam que quem é salvo de verdade não se perde. Metodistas e outros arminianos ensinam que a salvação pode ser perdida por quem abandona a fé.", marca: "debate", fontes: [1] },
        ],
      },
      {
        titulo: "Outro uso da palavra",
        itens: [
          { texto: "“Salvar” também pode ser curar ou livrar de um perigo, como quando os discípulos gritaram no barco (Mateus 8:25)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Salvation in Christianity", url: "https://en.wikipedia.org/wiki/Salvation_in_Christianity" },
    ],
  },
  {
    nome: "Justificação",
    formas: ["justificacao", "justificado", "justificados", "justificada", "justificar", "justifica", "justificou"],
    resumo:
      "Ser declarado justo por Deus. O Novo Testamento ensina que isso não vem do mérito da pessoa, e sim de Cristo, e é recebido pela fé.",
    secoes: [
      {
        titulo: "De onde vem a ideia",
        itens: [
          { texto: "É uma palavra de tribunal. O juiz devia declarar justo o justo e condenar o culpado (Deuteronômio 25:1)." },
          { texto: "O Salmo 143 reconhece que ninguém é justo diante de Deus por si mesmo (Salmos 143:2)." },
          { texto: "Isaías anunciou que o servo justo justificaria a muitos, levando os pecados deles (Isaías 53:11)." },
        ],
      },
      {
        titulo: "O exemplo de Abraão",
        itens: [
          { texto: "Abraão creu no SENHOR, e isso lhe foi contado como justiça (Gênesis 15:6)." },
          { texto: "Paulo lembra que isso aconteceu antes da circuncisão (Romanos 4:9-11). Por isso, Abraão é pai de todos os que creem." },
        ],
      },
      {
        titulo: "Na parábola de Jesus",
        itens: [
          { texto: "O publicano pediu misericórdia e voltou justificado para casa; o fariseu, que confiava em si, não (Lucas 18:9-14)." },
        ],
      },
      {
        titulo: "O que Paulo ensina",
        itens: [
          { texto: "Todos pecaram e são justificados de graça, pela redenção em Cristo Jesus (Romanos 3:23-24)." },
          { texto: "A pessoa é justificada pela fé, sem as obras da Lei (Romanos 3:28; Gálatas 2:16)." },
          { texto: "Quem foi justificado tem paz com Deus (Romanos 5:1)." },
          { texto: "Se é Deus quem justifica, ninguém pode acusar (Romanos 8:33)." },
        ],
      },
      {
        titulo: "E Tiago?",
        itens: [
          { texto: "Tiago escreve que a pessoa é justificada pelas obras, e não só pela fé (Tiago 2:24). Ele fala contra uma fé que não faz nada pelo necessitado (Tiago 2:14-17)." },
          { texto: "Os dois usam o exemplo de Abraão: Paulo olha para quando ele creu (Romanos 4:3); Tiago, para quando ele ofereceu Isaque (Tiago 2:21-23)." },
        ],
      },
      {
        titulo: "Em que as igrejas pensam diferente",
        itens: [
          { texto: "Luteranos e reformados ensinam que Deus declara justa a pessoa, só pela fé. Católicos e ortodoxos ensinam que Deus também vai tornando a pessoa justa, com a graça e as boas obras. Foi um dos grandes temas da Reforma.", marca: "debate", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Justification (theology)", url: "https://en.wikipedia.org/wiki/Justification_(theology)" },
    ],
  },
  {
    nome: "Redenção",
    formas: ["redencao"],
    tambem: ["redentor", "remir", "resgate", "resgatar"],
    resumo:
      "Libertação mediante um preço pago. A palavra lembra o escravo que era comprado para ficar livre. No Novo Testamento, o preço é a vida de Jesus.",
    secoes: [
      {
        titulo: "De onde vem a ideia",
        itens: [
          { texto: "Na língua comum, era comprar de volta alguém ou alguma coisa, como o escravo libertado com o pagamento de um resgate.", marca: "historia", fontes: [1] },
          { texto: "No grego do Novo Testamento, é “apolýtrosis”.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Um parente podia resgatar a terra vendida (Levítico 25:25) e a pessoa que se vendeu por pobreza (Levítico 25:47-49)." },
          { texto: "Boaz resgatou a terra da família de Noemi e se casou com Rute (Rute 4:9-10)." },
          { texto: "Deus resgatou Israel da escravidão no Egito (Êxodo 6:6; Deuteronômio 7:8)." },
          { texto: "Jó disse: “Eu sei que meu Redentor vive” (Jó 19:25)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Zacarias louvou a Deus porque visitou e redimiu o seu povo (Lucas 1:68)." },
          { texto: "Jesus disse que veio dar a vida em resgate por muitos (Marcos 10:45)." },
        ],
      },
      {
        titulo: "O que o Novo Testamento ensina",
        itens: [
          { texto: "Em Cristo temos a redenção pelo seu sangue, o perdão dos pecados (Efésios 1:7; Colossenses 1:14)." },
          { texto: "Fomos resgatados não com prata ou ouro, mas com o sangue de Cristo (1 Pedro 1:18-19)." },
          { texto: "Ele nos resgatou da maldição da Lei (Gálatas 3:13)." },
          { texto: "Fomos comprados por preço; por isso, devemos glorificar a Deus com o corpo (1 Coríntios 6:20)." },
        ],
      },
      {
        titulo: "O que ainda falta",
        itens: [
          { texto: "Os que creem esperam a redenção do corpo (Romanos 8:23)." },
          { texto: "Jesus disse aos discípulos que levantassem a cabeça, porque a redenção estaria perto (Lucas 21:28)." },
        ],
      },
      {
        titulo: "A quem o preço foi pago?",
        itens: [
          { texto: "A Bíblia não responde diretamente. Orígenes, um mestre antigo, pensou que fosse ao diabo; a maioria dos teólogos evangélicos rejeita essa ideia.", marca: "debate", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Redemption (theology)", url: "https://en.wikipedia.org/wiki/Redemption_(theology)" },
    ],
  },
  {
    nome: "Santificação",
    formas: ["santificacao"],
    tambem: ["santificar", "santificado", "santificados", "santo", "santos", "santidade"],
    resumo:
      "Ser separado para Deus e viver de um modo que combine com isso. Começa quando a pessoa passa a pertencer a Cristo e continua por toda a vida.",
    secoes: [
      {
        titulo: "O sentido da palavra",
        itens: [
          { texto: "Santificar é separar para um uso especial, tornar santo.", marca: "historia", fontes: [1] },
          { texto: "Na Bíblia, dias, lugares e objetos também são santificados: o sétimo dia (Gênesis 2:3) e o tabernáculo com os seus utensílios (Êxodo 40:9)." },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Deus disse a Israel: “Santos sereis, porque santo sou eu o SENHOR vosso Deus” (Levítico 19:2)." },
          { texto: "No mesmo capítulo, isso inclui respeitar os pais, deixar comida para o pobre, não roubar e amar o próximo (Levítico 19:3-18)." },
          { texto: "Isaías viu os serafins clamando: “Santo! Santo! Santo é o SENHOR dos exércitos!” (Isaías 6:3)." },
        ],
      },
      {
        titulo: "O que Jesus pediu",
        itens: [
          { texto: "Jesus orou ao Pai pelos discípulos: “Santifica-os na tua verdade; tua palavra é a verdade” (João 17:17)." },
        ],
      },
      {
        titulo: "O que o Novo Testamento ensina",
        itens: [
          { texto: "Os que creem já foram lavados, santificados e justificados (1 Coríntios 6:11)." },
          { texto: "Ao mesmo tempo, devem crescer: a vontade de Deus é a santificação (1 Tessalonicenses 4:3-4)." },
          { texto: "É Deus quem santifica por completo (1 Tessalonicenses 5:23), e a pessoa também se esforça (Filipenses 2:12-13)." },
          { texto: "Sem a santificação ninguém verá o Senhor (Hebreus 12:14)." },
          { texto: "O fruto do Espírito mostra essa mudança: amor, alegria, paz e o resto da lista (Gálatas 5:22-23)." },
        ],
      },
      {
        titulo: "Quem são os “santos”",
        itens: [
          { texto: "Nas cartas, “santos” são todos os cristãos da igreja, e não só pessoas especiais (1 Coríntios 1:2; Filipenses 1:1)." },
        ],
      },
      {
        titulo: "Em que as igrejas pensam diferente",
        itens: [
          { texto: "Muitas ensinam que a santificação só se completa no céu. Metodistas e igrejas do movimento de santidade ensinam que ela pode ser completa já nesta vida.", marca: "debate", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Sanctification in Christianity", url: "https://en.wikipedia.org/wiki/Sanctification_in_Christianity" },
    ],
  },
  {
    nome: "Misericórdia",
    formas: ["misericordia", "misericordias"],
    tambem: ["misericordioso", "misericordiosos"],
    resumo:
      "Bondade de quem vê a miséria do outro e age para ajudar. A Bíblia mostra Deus como cheio de misericórdia e pede o mesmo de quem o segue.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do latim “misericordia”. No Antigo Testamento, traduz muitas vezes a palavra hebraica “hesed”, que junta bondade, amor e fidelidade. Ela aparece quase 250 vezes.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "Graça e misericórdia",
        itens: [
          { texto: "São parecidas: as duas são presentes de Deus, sem mérito de quem recebe.", marca: "historia", fontes: [2] },
          { texto: "Hebreus junta as duas: no trono da graça alcançamos misericórdia e achamos graça para a hora certa (Hebreus 4:16)." },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Deus se apresentou a Moisés como misericordioso, tardio para a ira e grande em bondade (Êxodo 34:6-7)." },
          { texto: "As misericórdias dele se renovam a cada manhã (Lamentações 3:22-23)." },
          { texto: "O Salmo 136 repete em cada verso que a bondade de Deus dura para sempre (Salmos 136:1-3)." },
          { texto: "Deus disse que quer misericórdia, e não sacrifício (Oseias 6:6). Miqueias resume: praticar a justiça, amar a bondade e andar com humildade (Miqueias 6:8)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Ele chamou de felizes os misericordiosos (Mateus 5:7)." },
          { texto: "Citou Oseias quando o criticaram por comer com pecadores (Mateus 9:13)." },
          { texto: "Cegos pediam: “Tem misericórdia de nós!” (Mateus 20:30-34), e ele os curava." },
          { texto: "O bom samaritano foi quem mostrou misericórdia (Lucas 10:36-37)." },
          { texto: "Na parábola do servo que não perdoou, quem recebeu misericórdia devia também dar (Mateus 18:32-33)." },
        ],
      },
      {
        titulo: "O que o Novo Testamento ensina",
        itens: [
          { texto: "Deus, rico em misericórdia, nos deu vida com Cristo (Efésios 2:4-5)." },
          { texto: "Ele nos salvou por sua misericórdia, e não por obras nossas (Tito 3:5)." },
          { texto: "Quem não teve misericórdia será julgado sem ela (Tiago 2:13)." },
          { texto: "Paulo se via como exemplo: o pior dos pecadores alcançou misericórdia (1 Timóteo 1:15-16)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Hesed", url: "https://en.wikipedia.org/wiki/Hesed" },
      { nome: "Wikipédia em inglês, Mercy", url: "https://en.wikipedia.org/wiki/Mercy" },
    ],
  },
  {
    nome: "Messias",
    formas: ["messias"],
    tambem: ["cristo", "ungido", "ungidos"],
    resumo:
      "Ungido: o rei prometido por Deus, que Israel esperava. O Novo Testamento anuncia que ele é Jesus. “Cristo” é a mesma palavra em grego.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do hebraico “mashíach”, que quer dizer ungido. Em grego se diz “christós”, e daí vem “Cristo”.", marca: "historia", fontes: [1, 2] },
          { texto: "O próprio Evangelho de João explica: “Já achamos o Messias”, que traduzido é o Cristo (João 1:41)." },
        ],
      },
      {
        titulo: "Quem era ungido",
        itens: [
          { texto: "Ungir era derramar azeite sobre alguém, como sinal de que estava separado para uma missão.", marca: "historia", fontes: [1] },
          { texto: "Reis: Davi não quis fazer mal a Saul, porque ele era o ungido do SENHOR (1 Samuel 24:6)." },
          { texto: "Sacerdotes (Levítico 4:3) e profetas: Elias recebeu a ordem de ungir Eliseu (1 Reis 19:16)." },
          { texto: "Até Ciro, um rei estrangeiro, é chamado de ungido, porque Deus o usou para ajudar Israel (Isaías 45:1)." },
        ],
      },
      {
        titulo: "A promessa",
        itens: [
          { texto: "Deus prometeu a Davi um descendente com trono firme para sempre (2 Samuel 7:12-13)." },
          { texto: "Isaías falou de um menino que reinaria no trono de Davi, com paz sem fim (Isaías 9:6-7)." },
          { texto: "Miqueias anunciou que o governante sairia de Belém (Miqueias 5:2)." },
          { texto: "O Salmo 2 fala do Ungido contra quem os reis da terra se levantam (Salmos 2:2). Daniel também fala do Messias (Daniel 9:25-26)." },
        ],
      },
      {
        titulo: "Jesus, o Messias",
        itens: [
          { texto: "O anjo disse aos pastores que tinha nascido o Salvador, que é Cristo, o Senhor (Lucas 2:11)." },
          { texto: "Jesus leu em Isaías “ele me ungiu” e disse que aquilo se cumpria naquele dia (Lucas 4:18-21)." },
          { texto: "Disse claramente à mulher samaritana que era o Messias (João 4:25-26)." },
          { texto: "Pedro respondeu: “Tu és o Cristo, o Filho do Deus vivo” (Mateus 16:16)." },
          { texto: "Quando o sumo sacerdote perguntou se ele era o Cristo, respondeu: “Eu sou” (Marcos 14:61-62)." },
        ],
      },
      {
        titulo: "Um Messias diferente do esperado",
        itens: [
          { texto: "O povo quis fazer dele rei à força, e ele se retirou (João 6:15)." },
          { texto: "Depois de ressuscitar, explicou que era necessário o Cristo sofrer e então entrar na sua glória (Lucas 24:26-27)." },
          { texto: "Pedro anunciou que Deus fez de Jesus Senhor e Cristo (Atos 2:36)." },
        ],
      },
      {
        titulo: "Cuidados e consequências",
        itens: [
          { texto: "Jesus avisou que surgiriam falsos cristos (Mateus 24:24)." },
          { texto: "Os seguidores de Cristo passaram a ser chamados de cristãos em Antioquia (Atos 11:26)." },
          { texto: "João escreveu o seu Evangelho para que as pessoas creiam que Jesus é o Cristo (João 20:31)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Messiah", url: "https://en.wikipedia.org/wiki/Messiah" },
      { nome: "Wikipédia em inglês, Christ (title)", url: "https://en.wikipedia.org/wiki/Christ_(title)" },
    ],
  },
  {
    nome: "Evangelho",
    formas: ["evangelho", "evangelhos"],
    tambem: ["evangelista", "evangelistas", "evangelizar", "boas novas"],
    resumo:
      "Boa notícia: Deus salva por meio de Jesus, que morreu pelos nossos pecados e ressuscitou. A palavra também dá nome aos quatro livros que contam a vida dele.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “euangélion”, que quer dizer boa notícia. Antes, era também a recompensa de quem trazia a notícia.", marca: "historia", fontes: [1] },
          { texto: "No Império Romano, a palavra era usada também no culto ao imperador.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Isaías fala de Sião, que anuncia boas novas (Isaías 40:9), e de como são agradáveis os pés de quem anuncia a paz (Isaías 52:7)." },
          { texto: "Também fala do ungido, enviado para dar boas novas aos mansos (Isaías 61:1). Jesus aplicou esse texto a si mesmo (Lucas 4:18-21)." },
        ],
      },
      {
        titulo: "O que Jesus anunciou",
        itens: [
          { texto: "Ele pregava o Evangelho do Reino de Deus e pedia arrependimento e fé (Marcos 1:14-15)." },
          { texto: "Mandou os discípulos pregarem o Evangelho a toda criatura (Marcos 16:15)." },
          { texto: "Disse que ele seria pregado em todo o mundo (Mateus 24:14)." },
        ],
      },
      {
        titulo: "O resumo de Paulo",
        itens: [
          { texto: "Cristo morreu por nossos pecados, foi sepultado e ressuscitou ao terceiro dia, segundo as Escrituras (1 Coríntios 15:1-4)." },
          { texto: "O Evangelho é o poder de Deus para salvar todo aquele que crê (Romanos 1:16)." },
          { texto: "Paulo o chama de Evangelho da graça de Deus (Atos 20:24)." },
          { texto: "Há um só. Quem anuncia outro evangelho está pervertendo o de Cristo (Gálatas 1:6-8)." },
        ],
      },
      {
        titulo: "Os quatro livros",
        itens: [
          { texto: "São Mateus, Marcos, Lucas e João. Marcos começa assim: “Princípio do Evangelho de Jesus Cristo” (Marcos 1:1)." },
          { texto: "Lucas conta que se informou com precisão, a partir de quem viu os fatos (Lucas 1:1-4)." },
          { texto: "João explica por que escreveu: para que o leitor creia e tenha vida (João 20:31)." },
        ],
      },
      {
        titulo: "Evangelista",
        itens: [
          { texto: "É quem anuncia essa boa notícia. Filipe é chamado assim (Atos 21:8), e Paulo pediu a Timóteo que fizesse a obra de evangelista (2 Timóteo 4:5)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, The gospel", url: "https://en.wikipedia.org/wiki/The_gospel" },
    ],
  },
  {
    nome: "Reino de Deus",
    formas: ["reino de deus", "reino dos ceus"],
    tambem: ["reino", "reinos"],
    resumo:
      "O governo de Deus. Foi o tema principal da pregação de Jesus: Deus reina, esse Reino já chegou com ele e um dia será completo.",
    secoes: [
      {
        titulo: "O sentido da palavra",
        itens: [
          { texto: "Em hebraico, “reino” é primeiro a autoridade de quem governa, e só depois o lugar governado.", marca: "historia", fontes: [1] },
          { texto: "Mateus costuma dizer “Reino dos céus”, e os outros Evangelhos, “Reino de Deus”. É a mesma coisa: o costume judeu evitava dizer o nome de Deus.", marca: "historia", fontes: [1] },
          { texto: "No mesmo ensino, Mateus usa as duas expressões, uma ao lado da outra (Mateus 19:23-24)." },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "O reino do SENHOR domina sobre tudo (Salmos 103:19) e é eterno (Salmos 145:13)." },
          { texto: "Daniel anunciou um reino que nunca será destruído (Daniel 2:44), dado a alguém como um filho do homem (Daniel 7:13-14)." },
        ],
      },
      {
        titulo: "O que Jesus ensinou",
        itens: [
          { texto: "Começou a pregar dizendo que o Reino estava perto e pedindo arrependimento (Mateus 4:17)." },
          { texto: "Contou parábolas sobre ele: o grão de mostarda, o fermento (Mateus 13:31-33) e o tesouro escondido (Mateus 13:44)." },
          { texto: "Ensinou a orar: “Venha o teu Reino” (Mateus 6:10) e a buscá-lo em primeiro lugar (Mateus 6:33)." },
          { texto: "Disse a Pilatos que o seu Reino não é deste mundo (João 18:36)." },
        ],
      },
      {
        titulo: "Quem entra",
        itens: [
          { texto: "Os humildes de espírito (Mateus 5:3) e quem o recebe como criança (Marcos 10:14-15)." },
          { texto: "Quem nasce de novo (João 3:3)." },
          { texto: "É difícil para quem confia nas riquezas (Marcos 10:23-24)." },
          { texto: "Gente de todos os lados: do oriente, do ocidente, do norte e do sul (Lucas 13:29)." },
        ],
      },
      {
        titulo: "Já chegou ou ainda vem?",
        itens: [
          { texto: "Já chegou: Jesus expulsava demônios pelo Espírito de Deus (Mateus 12:28) e disse que o Reino estava no meio deles (Lucas 17:20-21)." },
          { texto: "Ainda vem: no fim, o Rei dirá “Herdai o Reino” (Mateus 25:34), e Cristo reinará para todo o sempre (Apocalipse 11:15)." },
          { texto: "Os estudiosos não têm uma explicação única. Uns destacam o presente, na vida dos cristãos; outros, o mundo que há de vir.", marca: "debate", fontes: [1] },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "Paulo explica que o Reino é justiça, paz e alegria no Espírito Santo (Romanos 14:17)." },
          { texto: "Quem crê já foi levado para o reino do Filho (Colossenses 1:13)." },
          { texto: "O livro de Atos termina com Paulo pregando o Reino de Deus (Atos 28:31)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Kingship and kingdom of God", url: "https://en.wikipedia.org/wiki/Kingship_and_kingdom_of_God" },
    ],
  },
  {
    nome: "Aliança",
    formas: ["alianca", "aliancas", "pacto", "pactos"],
    resumo:
      "Compromisso sério entre duas partes. Na Bíblia, Deus faz aliança com pessoas e com o seu povo: promete, dá um sinal e pede fidelidade. A nova aliança é feita por meio de Jesus.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Em hebraico é “berit”. Fazer uma aliança se dizia “cortar” uma aliança, porque as partes passavam entre animais cortados.", marca: "historia", fontes: [1] },
          { texto: "Foi o que Abraão viu: uma tocha de fogo passou entre os animais divididos (Gênesis 15:9-10; Gênesis 15:17)." },
          { texto: "As alianças da Bíblia se parecem com os tratados que os povos vizinhos faziam.", marca: "historia", fontes: [1] },
          { texto: "A Bíblia Livre usa muitas vezes “pacto”. É a mesma palavra: na história de Noé, aparecem as duas (Gênesis 9:12-13)." },
        ],
      },
      {
        titulo: "Entre pessoas",
        itens: [
          { texto: "Labão e Jacó fizeram aliança para viver em paz (Gênesis 31:44)." },
          { texto: "Jônatas e Davi, por amizade (1 Samuel 18:3)." },
          { texto: "O casamento também é tratado como aliança, e Deus é a testemunha (Malaquias 2:14)." },
        ],
      },
      {
        titulo: "As alianças de Deus",
        itens: [
          { texto: "Com Noé: não destruir mais a terra com dilúvio. O sinal é o arco nas nuvens (Gênesis 9:11-13)." },
          { texto: "Com Abraão: uma terra e uma descendência (Gênesis 15:18). O sinal é a circuncisão (Gênesis 17:10-11)." },
          { texto: "Com Israel, no Sinai: ser o povo especial de Deus (Êxodo 19:5). O povo prometeu obedecer, e Moisés aspergiu o sangue da aliança (Êxodo 24:7-8)." },
          { texto: "Com Davi: um descendente no trono para sempre (Salmos 89:3-4)." },
        ],
      },
      {
        titulo: "Fidelidade",
        itens: [
          { texto: "Deus guarda o pacto e a misericórdia até mil gerações (Deuteronômio 7:9)." },
          { texto: "O povo quebrou a aliança muitas vezes, seguindo outros deuses (Jeremias 11:10)." },
        ],
      },
      {
        titulo: "A nova aliança",
        itens: [
          { texto: "Jeremias anunciou um novo pacto: a lei escrita no coração e os pecados perdoados (Jeremias 31:31-34)." },
          { texto: "Na última ceia, Jesus disse que o cálice era o Novo Testamento no seu sangue (Lucas 22:20)." },
          { texto: "Hebreus chama Jesus de Mediador de um pacto melhor (Hebreus 8:6)." },
          { texto: "Paulo diz que ela não é da letra, mas do Espírito (2 Coríntios 3:6)." },
        ],
      },
      {
        titulo: "Aliança e “Testamento”",
        itens: [
          { texto: "Onde uma tradução diz “nova aliança”, outra diz “Novo Testamento”. A Bíblia Livre usa as duas formas na mesma carta (Hebreus 8:13; Hebreus 9:15). Daí vêm os nomes das duas partes da Bíblia." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Covenant (biblical)", url: "https://en.wikipedia.org/wiki/Covenant_(biblical)" },
    ],
  },
  {
    nome: "Igreja",
    formas: ["igreja", "igrejas"],
    resumo:
      "O povo que pertence a Cristo. No Novo Testamento, a palavra fala de pessoas reunidas, e não de um prédio.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “ekklesía”, que quer dizer assembleia, reunião de pessoas.", marca: "historia", fontes: [1] },
          { texto: "A tradução grega do Antigo Testamento já usava essa palavra para a congregação de Israel.", marca: "historia", fontes: [1] },
          { texto: "Estêvão fala da congregação no deserto, com Moisés (Atos 7:38)." },
        ],
      },
      {
        titulo: "O que Jesus disse",
        itens: [
          { texto: "Ele prometeu edificar a sua igreja e disse que as portas do Xeol, o mundo dos mortos, não prevalecerão contra ela (Mateus 16:18)." },
          { texto: "Ensinou como tratar na igreja o irmão que errou (Mateus 18:15-17)." },
          { texto: "Prometeu estar onde dois ou três se reúnem em seu nome (Mateus 18:20)." },
        ],
      },
      {
        titulo: "Como começou",
        itens: [
          { texto: "No dia de Pentecostes, quase três mil pessoas foram batizadas (Atos 2:41)." },
          { texto: "Perseveravam no ensino, na comunhão, no partir do pão e nas orações (Atos 2:42)." },
          { texto: "Repartiam o que tinham com quem precisava (Atos 2:44-45)." },
          { texto: "A perseguição espalhou os cristãos por outras regiões (Atos 8:1)." },
        ],
      },
      {
        titulo: "Onde se reuniam",
        itens: [
          { texto: "No Templo e nas casas (Atos 2:46)." },
          { texto: "Paulo manda saudações à igreja que se reunia na casa de Priscila e Áquila (Romanos 16:3-5)." },
        ],
      },
      {
        titulo: "Uma cidade ou o mundo todo",
        itens: [
          { texto: "Pode ser a igreja de um lugar, como a de Corinto (1 Coríntios 1:2) ou as sete da Ásia (Apocalipse 1:4)." },
          { texto: "Pode ser também todo o povo de Cristo (Efésios 5:25)." },
          { texto: "Muitos protestantes falam em igreja visível, a que se reúne, e invisível, todos os salvos. Católicos e ortodoxos entendem que a única igreja verdadeira é uma instituição concreta.", marca: "debate", fontes: [1] },
        ],
      },
      {
        titulo: "Comparações que explicam",
        itens: [
          { texto: "Corpo: Cristo é a cabeça, e cada pessoa é um membro (Efésios 1:22-23; 1 Coríntios 12:27)." },
          { texto: "Casa feita de pedras vivas (1 Pedro 2:5)." },
          { texto: "Coluna e alicerce da verdade (1 Timóteo 3:15)." },
          { texto: "Por isso, Hebreus pede que ninguém abandone as reuniões, e que todos se animem (Hebreus 10:25)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Christian Church", url: "https://en.wikipedia.org/wiki/Christian_Church" },
    ],
  },
  {
    nome: "Anjo",
    formas: ["anjo", "anjos"],
    tambem: ["arcanjo", "arcanjos", "querubim", "querubins", "serafim", "serafins"],
    resumo:
      "Mensageiro de Deus. Os anjos são espíritos criados por ele, que levam recados, protegem pessoas e o adoram. Não devem ser adorados.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “ángelos”, que quer dizer mensageiro. Em hebraico é “malach”, com o mesmo sentido.", marca: "historia", fontes: [1] },
          { texto: "Por isso, a palavra às vezes indica uma pessoa enviada. Ageu, por exemplo, é chamado de mensageiro do SENHOR (Ageu 1:13)." },
        ],
      },
      {
        titulo: "O que são",
        itens: [
          { texto: "Espíritos servidores, enviados para ajudar os que vão herdar a salvação (Hebreus 1:14)." },
          { texto: "Foram criados por Deus (Salmos 148:2-5)." },
          { texto: "Não se casam (Mateus 22:30)." },
          { texto: "Jesus é superior a eles (Hebreus 1:4-6)." },
        ],
      },
      {
        titulo: "O que fazem",
        itens: [
          { texto: "Levam mensagens: Gabriel falou com Zacarias (Lucas 1:19) e com Maria (Lucas 1:26-28)." },
          { texto: "Protegem: Deus manda os anjos guardarem os seus (Salmos 91:11)." },
          { texto: "Livram: um anjo tirou Pedro da prisão (Atos 12:7-11)." },
          { texto: "Louvam a Deus, como na noite em que Jesus nasceu (Lucas 2:13-14)." },
          { texto: "Serviram Jesus depois da tentação (Mateus 4:11) e anunciaram a ressurreição (Mateus 28:5-6)." },
        ],
      },
      {
        titulo: "Nomes e grupos",
        itens: [
          { texto: "Nos 66 livros, só dois têm o nome escrito: Gabriel (Daniel 9:21) e Miguel, chamado de arcanjo (Judas 1:9)." },
          { texto: "Querubins guardaram o caminho da árvore da vida (Gênesis 3:24). Ezequiel os viu com asas e quatro rostos (Ezequiel 10:12-14)." },
          { texto: "Serafins, com seis asas, aparecem na visão de Isaías (Isaías 6:2)." },
        ],
      },
      {
        titulo: "Como aparecem",
        itens: [
          { texto: "Muitas vezes como pessoas comuns. Alguns receberam anjos em casa sem saber (Hebreus 13:2)." },
          { texto: "O do túmulo de Jesus brilhava como relâmpago e vestia branco (Mateus 28:3)." },
          { texto: "As asas e a auréola em todos os anjos são costume da arte.", marca: "tradicao", fontes: [1] },
        ],
      },
      {
        titulo: "Anjos que pecaram",
        itens: [
          { texto: "Pedro fala de anjos que pecaram e aguardam o julgamento (2 Pedro 2:4)." },
          { texto: "O Apocalipse mostra Miguel lutando contra o dragão e os anjos dele (Apocalipse 12:7-9)." },
          { texto: "Satanás se disfarça de anjo de luz (2 Coríntios 11:14)." },
        ],
      },
      {
        titulo: "Não adorar anjos",
        itens: [
          { texto: "Quando João se ajoelhou, o anjo o impediu: “Adora a Deus” (Apocalipse 22:8-9). Paulo também alerta contra o culto aos anjos (Colossenses 2:18)." },
        ],
      },
      {
        titulo: "Cada pessoa tem um anjo da guarda?",
        itens: [
          { texto: "Jesus falou dos anjos dos pequeninos, que veem a face do Pai (Mateus 18:10). O texto não explica se cada pessoa tem o seu." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Angel", url: "https://en.wikipedia.org/wiki/Angel" },
    ],
  },
  {
    nome: "Tabernáculo",
    formas: ["tabernaculo", "tabernaculos"],
    tambem: ["tenda da congregacao"],
    resumo:
      "A tenda onde Israel adorava a Deus no deserto. Podia ser desmontada e levada na viagem. Serviu até Salomão construir o Templo.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do latim “tabernaculum”, tenda. Em hebraico é “mishkan”, que quer dizer morada.", marca: "historia", fontes: [1] },
          { texto: "Deus explicou o motivo: “farão para mim um santuário, e eu habitarei entre eles” (Êxodo 25:8)." },
        ],
      },
      {
        titulo: "Como foi feito",
        itens: [
          { texto: "Deus mostrou a Moisés o modelo a seguir (Êxodo 25:9)." },
          { texto: "O povo trouxe as ofertas de boa vontade (Êxodo 35:21)." },
          { texto: "Bezalel e Aoliabe dirigiram o trabalho (Êxodo 31:2-6)." },
          { texto: "Ficou pronto no começo do segundo ano depois da saída do Egito (Êxodo 40:17)." },
        ],
      },
      {
        titulo: "Como era",
        itens: [
          { texto: "Tábuas de madeira com dez côvados de altura (Êxodo 26:16), cortinas de linho colorido (Êxodo 26:1) e, por cima, pelos de cabra e couros (Êxodo 26:7; Êxodo 26:14)." },
          { texto: "Em volta havia um pátio de cem côvados por cinquenta (Êxodo 27:18). Ali ficavam o altar dos sacrifícios (Êxodo 27:1) e a pia de bronze (Êxodo 30:18)." },
          { texto: "Um véu separava o lugar santo do santíssimo (Êxodo 26:33)." },
        ],
      },
      {
        titulo: "O que havia dentro",
        itens: [
          { texto: "No lugar santo: a mesa (Êxodo 25:23), o candelabro de ouro (Êxodo 25:31) e o altar do incenso (Êxodo 30:1)." },
          { texto: "No santíssimo: a arca (Êxodo 26:34). Só o sumo sacerdote entrava ali, uma vez por ano (Hebreus 9:7)." },
        ],
      },
      {
        titulo: "Na viagem",
        itens: [
          { texto: "Quando a nuvem subia, o povo partia; quando ficava, o povo esperava (Êxodo 40:36-38)." },
          { texto: "Os levitas desmontavam, carregavam e armavam tudo (Números 1:50-51)." },
          { texto: "Já na terra prometida, foi armado em Siló (Josué 18:1). No tempo de Salomão estava em Gibeão (2 Crônicas 1:3)." },
          { texto: "Quando o Templo ficou pronto, a arca e o tabernáculo foram levados para lá (1 Reis 8:4)." },
        ],
      },
      {
        titulo: "No Novo Testamento",
        itens: [
          { texto: "Hebreus o chama de sombra das coisas celestiais (Hebreus 8:5). Cristo entrou no próprio céu por nós (Hebreus 9:24)." },
          { texto: "O Apocalipse anuncia: “o tabernáculo de Deus está com os seres humanos” (Apocalipse 21:3)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Tabernacle", url: "https://en.wikipedia.org/wiki/Tabernacle" },
    ],
  },
  {
    nome: "Holocausto",
    formas: ["holocausto", "holocaustos"],
    tambem: ["oferta de queima", "ofertas de queima"],
    resumo:
      "Sacrifício em que o animal era todo queimado no altar. Nada da carne era comido: tudo era entregue a Deus.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “holókauston”, usado na tradução antiga do Antigo Testamento.", marca: "historia", fontes: [1] },
          { texto: "Em hebraico é “olá”, aquilo que sobe. A Bíblia hebraica usa essa palavra 289 vezes.", marca: "historia", fontes: [1] },
          { texto: "A Bíblia Livre às vezes diz “oferta de queima” (Esdras 3:3)." },
        ],
      },
      {
        titulo: "Antes da Lei",
        itens: [
          { texto: "Noé ofereceu holocaustos ao sair da arca (Gênesis 8:20)." },
          { texto: "Deus provou Abraão, pedindo Isaque em holocausto (Gênesis 22:2), e deu um carneiro no lugar do menino (Gênesis 22:13)." },
        ],
      },
      {
        titulo: "Como era feito",
        itens: [
          { texto: "O animal devia ser macho e sem defeito (Levítico 1:3)." },
          { texto: "Quem oferecia punha a mão sobre a cabeça do animal (Levítico 1:4)." },
          { texto: "Os sacerdotes punham o sangue no altar e queimavam tudo (Levítico 1:5-9)." },
          { texto: "Quem não podia dar um animal grande oferecia rolinhas ou pombinhos (Levítico 1:14)." },
          { texto: "Só o couro ficava para o sacerdote (Levítico 7:8)." },
        ],
      },
      {
        titulo: "Quando",
        itens: [
          { texto: "Todos os dias, um cordeiro de manhã e outro à tarde (Êxodo 29:38-42), e mais dois no sábado (Números 28:9-10)." },
          { texto: "O fogo do altar não podia se apagar (Levítico 6:12-13)." },
        ],
      },
      {
        titulo: "O que valia mais",
        itens: [
          { texto: "Samuel disse a Saul que obedecer é melhor que sacrificar (1 Samuel 15:22)." },
          { texto: "Davi entendeu que Deus quer um coração quebrantado (Salmos 51:16-17)." },
          { texto: "Oseias ensinou que conhecer a Deus vale mais que holocaustos (Oseias 6:6)." },
          { texto: "Um escriba disse o mesmo sobre amar a Deus e ao próximo (Marcos 12:33)." },
          { texto: "Queimar os filhos, como faziam alguns, Deus nunca mandou (Jeremias 7:31)." },
        ],
      },
      {
        titulo: "No Novo Testamento",
        itens: [
          { texto: "O sangue de animais não pode tirar pecados. A oferta do corpo de Cristo foi feita uma vez por todas (Hebreus 10:4-10)." },
          { texto: "Agora o sacrifício é a própria vida entregue a Deus (Romanos 12:1)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Burnt offering (Judaism)", url: "https://en.wikipedia.org/wiki/Burnt_offering_(Judaism)" },
    ],
  },
  {
    nome: "Expiação",
    formas: ["expiacao", "expiacoes"],
    tambem: ["expiar", "propiciacao"],
    resumo:
      "O ato que trata do pecado e refaz a paz com Deus. No Antigo Testamento, era feita com sacrifícios. O Novo Testamento ensina que Jesus fez isso de uma vez por todas.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "No Antigo Testamento, traduz palavras hebraicas da família de “kippur”. Daí vem o nome do Dia da Expiação, o Yom Kippur.", marca: "historia", fontes: [1, 2] },
        ],
      },
      {
        titulo: "Como era no Antigo Testamento",
        itens: [
          { texto: "Deus deu o sangue sobre o altar para a expiação, porque a vida está no sangue (Levítico 17:11)." },
          { texto: "O sacerdote fazia a expiação, e a pessoa recebia o perdão (Levítico 4:20)." },
          { texto: "O pobre que não podia comprar nem duas aves levava farinha (Levítico 5:11-13)." },
        ],
      },
      {
        titulo: "O Dia da Expiação",
        itens: [
          { texto: "Era no dia dez do sétimo mês. O povo se humilhava e não trabalhava (Levítico 16:29-30)." },
          { texto: "O sumo sacerdote entrava no santíssimo com o sangue de um bode (Levítico 16:15)." },
          { texto: "Sobre outro bode, vivo, confessava os pecados do povo, e o animal era solto no deserto (Levítico 16:21-22)." },
          { texto: "Isso se repetia todo ano (Levítico 16:34)." },
          { texto: "Provavelmente é “o jejum” de que Atos fala na viagem de Paulo (Atos 27:9)." },
          { texto: "O judaísmo guarda esse dia até hoje, com jejum, orações e confissão, já sem os sacrifícios do Templo.", marca: "historia", fontes: [2] },
        ],
      },
      {
        titulo: "O servo que sofre",
        itens: [
          { texto: "Isaías fala de alguém ferido pelas nossas transgressões, sobre quem Deus pôs o pecado de todos (Isaías 53:5-6)." },
        ],
      },
      {
        titulo: "Em Jesus",
        itens: [
          { texto: "Deus o apresentou como sacrifício de reconciliação (Romanos 3:25)." },
          { texto: "Ele é o sacrifício para perdão dos nossos pecados e dos do mundo todo (1 João 2:2)." },
          { texto: "Entrou no santuário uma vez só, com o próprio sangue (Hebreus 9:12)." },
          { texto: "Quando ele morreu, o véu do Templo se rasgou (Mateus 27:51)." },
          { texto: "Por ele recebemos a reconciliação com Deus (Romanos 5:10-11). A iniciativa foi do amor de Deus (1 João 4:10)." },
        ],
      },
      {
        titulo: "Em que as igrejas pensam diferente",
        itens: [
          { texto: "Para explicar como a morte de Jesus salva, surgiram várias ideias ao longo da história: resgate pago, vitória sobre o mal, castigo levado em nosso lugar, exemplo de amor.", marca: "debate", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Salvation in Christianity", url: "https://en.wikipedia.org/wiki/Salvation_in_Christianity" },
      { nome: "Wikipédia em inglês, Yom Kippur", url: "https://en.wikipedia.org/wiki/Yom_Kippur" },
    ],
  },
  {
    nome: "Dízimo",
    formas: ["dizimo", "dizimos"],
    tambem: ["dizimar", "dizimista"],
    resumo:
      "A décima parte. Em Israel, era separada das colheitas e dos rebanhos para sustentar os levitas, as festas e os necessitados.",
    secoes: [
      {
        titulo: "O sentido da palavra",
        itens: [
          { texto: "É um décimo de alguma coisa.", marca: "historia", fontes: [1] },
          { texto: "A Lei fala dos frutos da terra (Levítico 27:30) e de um em cada dez animais (Levítico 27:32)." },
        ],
      },
      {
        titulo: "Antes da Lei",
        itens: [
          { texto: "Abraão deu a Melquisedeque o dízimo de tudo (Gênesis 14:18-20; Hebreus 7:1-2)." },
          { texto: "Jacó prometeu dar a Deus o dízimo do que recebesse (Gênesis 28:22)." },
        ],
      },
      {
        titulo: "Na Lei de Moisés",
        itens: [
          { texto: "Era dos levitas, que serviam no tabernáculo e não receberam terra (Números 18:21; Números 18:24)." },
          { texto: "Os levitas também davam o dízimo do que recebiam (Números 18:26)." },
          { texto: "Uma parte era comida em festa, diante do SENHOR (Deuteronômio 14:22-23)." },
          { texto: "A cada três anos, ficava na cidade para o levita, o estrangeiro, o órfão e a viúva (Deuteronômio 14:28-29)." },
        ],
      },
      {
        titulo: "Quando o povo deixou de dar",
        itens: [
          { texto: "No tempo de Neemias, os levitas não recebiam a sua parte e voltaram para os campos (Neemias 13:10-12)." },
          { texto: "Malaquias repreendeu o povo e pediu que levassem todos os dízimos à casa do tesouro, para haver alimento ali (Malaquias 3:8-10)." },
          { texto: "Amós criticou quem levava dízimos e continuava pecando (Amós 4:4)." },
        ],
      },
      {
        titulo: "O que Jesus disse",
        itens: [
          { texto: "Criticou fariseus que davam o dízimo até dos temperos e esqueciam a justiça, a misericórdia e a fidelidade. Deviam fazer uma coisa sem deixar a outra (Mateus 23:23)." },
          { texto: "Na parábola, o fariseu se gabava de dar o dízimo (Lucas 18:12)." },
          { texto: "Elogiou a viúva pobre, que deu tudo o que tinha (Marcos 12:41-44)." },
        ],
      },
      {
        titulo: "As ofertas na igreja",
        itens: [
          { texto: "Paulo pediu que cada um separasse algo conforme o que ganhou (1 Coríntios 16:2)." },
          { texto: "Cada um dê como decidiu no coração, com alegria e não por obrigação (2 Coríntios 9:7)." },
          { texto: "Quem anuncia o Evangelho pode viver dele (1 Coríntios 9:13-14)." },
          { texto: "Em Jerusalém, ninguém passava necessidade, porque repartiam (Atos 4:34-35)." },
        ],
      },
      {
        titulo: "O cristão deve dar o dízimo?",
        itens: [
          { texto: "As igrejas respondem de formas diferentes. Adventistas e muitos metodistas ensinam o dízimo. Outras, como parte dos batistas e luteranos, ensinam a contribuir com fidelidade e alegria, sem fixar a décima parte como regra.", marca: "debate", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Tithe", url: "https://en.wikipedia.org/wiki/Tithe" },
    ],
  },
  {
    nome: "Jejum",
    formas: ["jejum", "jejuns"],
    tambem: ["jejuar", "jejuai", "jejuou", "jejuaram", "jejuando", "jejuardes"],
    resumo:
      "Ficar sem comer por um tempo para buscar a Deus. Na Bíblia, aparece junto com oração, tristeza pelo pecado e decisões importantes.",
    secoes: [
      {
        titulo: "O que é",
        itens: [
          { texto: "É deixar de comer e, às vezes, também de beber.", marca: "historia", fontes: [1] },
          { texto: "Ester pediu três dias sem comer nem beber (Ester 4:16). Daniel deixou só a comida saborosa, a carne e o vinho por três semanas (Daniel 10:2-3)." },
        ],
      },
      {
        titulo: "Por que jejuavam",
        itens: [
          { texto: "Para confessar o pecado, como Israel em Mispá (1 Samuel 7:6)." },
          { texto: "Para pedir ajuda no perigo, como Josafá (2 Crônicas 20:3)." },
          { texto: "Na tristeza, como Neemias ao saber da situação de Jerusalém (Neemias 1:4)." },
          { texto: "Para interceder, como Davi pelo filho doente (2 Samuel 12:16; 2 Samuel 12:22)." },
          { texto: "Uma cidade inteira jejuou: Nínive (Jonas 3:5)." },
        ],
      },
      {
        titulo: "O jejum que agrada a Deus",
        itens: [
          { texto: "Isaías repreendeu quem jejuava e continuava brigando e explorando (Isaías 58:3-4). O jejum que Deus quer inclui libertar o oprimido e repartir o pão (Isaías 58:6-7)." },
          { texto: "Joel pediu um coração rasgado, e não só o jejum (Joel 2:12-13)." },
        ],
      },
      {
        titulo: "Com Jesus",
        itens: [
          { texto: "Ele jejuou quarenta dias no deserto (Mateus 4:2)." },
          { texto: "Ensinou a jejuar sem se mostrar aos outros: o Pai vê em segredo (Mateus 6:16-18)." },
          { texto: "Explicou por que os discípulos não jejuavam: o noivo estava com eles. Depois, jejuariam (Mateus 9:14-15)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "Em Antioquia, jejuavam e oravam quando enviaram Barnabé e Saulo (Atos 13:2-3)." },
          { texto: "Também na escolha dos anciãos (Atos 14:23)." },
          { texto: "Um escrito cristão antigo, a Didaqué, mandava jejuar às quartas e sextas.", marca: "historia", fontes: [2] },
        ],
      },
      {
        titulo: "Hoje",
        itens: [
          { texto: "Católicos, ortodoxos, anglicanos, luteranos e metodistas costumam jejuar na Quaresma, os quarenta dias antes da Páscoa. A forma e os dias mudam de igreja para igreja.", marca: "historia", fontes: [2] },
        ],
      },
      {
        titulo: "Cuidado com a saúde",
        itens: [
          { texto: "Quem tem doença, está grávida ou toma remédio deve conversar com um médico antes de jejuar. A própria Bíblia mostra jejuns parciais, como o de Daniel (Daniel 10:3)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Fasting", url: "https://en.wikipedia.org/wiki/Fasting" },
      { nome: "Wikipédia em inglês, Religious fasting", url: "https://en.wikipedia.org/wiki/Religious_fasting" },
    ],
  },
  {
    nome: "Batismo",
    formas: ["batismo", "batismos"],
    tambem: ["batizar", "batizado", "batizados", "batizada", "batizando"],
    resumo:
      "Sinal, com água, de quem se arrepende, crê em Jesus e passa a fazer parte do seu povo. Representa morrer para a vida antiga e viver uma nova.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “báptisma”, que tem o sentido de mergulhar, imergir em água.", marca: "historia", fontes: [1] },
          { texto: "Os judeus já faziam banhos de purificação, em tanques próprios ou em rios.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "O batismo de João",
        itens: [
          { texto: "João batizava no Jordão quem confessava os pecados (Mateus 3:5-6). Era um batismo de arrependimento (Marcos 1:4)." },
          { texto: "Jesus pediu para ser batizado, para cumprir toda a justiça. O Espírito desceu como pomba, e o Pai falou do céu (Mateus 3:13-17)." },
          { texto: "João avisou que viria alguém maior, que batizaria com o Espírito Santo (Mateus 3:11)." },
        ],
      },
      {
        titulo: "A ordem de Jesus",
        itens: [
          { texto: "Fazer discípulos de todas as nações, batizando-os em nome do Pai, do Filho e do Espírito Santo (Mateus 28:19)." },
        ],
      },
      {
        titulo: "Na igreja",
        itens: [
          { texto: "No dia de Pentecostes, quase três mil foram batizados (Atos 2:41)." },
          { texto: "Em Samaria, homens e mulheres creram e foram batizados (Atos 8:12)." },
          { texto: "O eunuco etíope pediu o batismo na estrada, ao ver água (Atos 8:36-38)." },
          { texto: "Cornélio e os seus foram os primeiros gentios que Pedro mandou batizar (Atos 10:47-48)." },
          { texto: "O carcereiro foi batizado na mesma noite, com os seus (Atos 16:33)." },
        ],
      },
      {
        titulo: "O que significa",
        itens: [
          { texto: "Ser sepultado com Cristo e viver uma vida nova (Romanos 6:3-4; Colossenses 2:12)." },
          { texto: "Revestir-se de Cristo (Gálatas 3:27)." },
          { texto: "Fazer parte de um só corpo (1 Coríntios 12:13)." },
          { texto: "Não é para limpar o corpo: é um pedido de boa consciência a Deus (1 Pedro 3:21)." },
        ],
      },
      {
        titulo: "Em que as igrejas pensam diferente",
        itens: [
          { texto: "Quem pode: a maioria dos cristãos batiza também crianças pequenas. Batistas e muitas outras igrejas batizam só quem já crê.", marca: "debate", fontes: [1] },
          { texto: "Como: algumas mergulham a pessoa; outras derramam ou aspergem água.", marca: "debate", fontes: [1] },
        ],
      },
      {
        titulo: "Outro uso da palavra",
        itens: [
          { texto: "Jesus chamou o seu sofrimento de batismo (Marcos 10:38-39)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Baptism", url: "https://en.wikipedia.org/wiki/Baptism" },
    ],
  },
  {
    nome: "Pentecostes",
    formas: ["pentecostes"],
    tambem: ["pentecoste", "festa das semanas", "shavuot"],
    resumo:
      "Festa judaica da colheita, cinquenta dias depois da Páscoa. Foi nesse dia que o Espírito Santo desceu sobre os discípulos, em Jerusalém.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “pentecosté”, que quer dizer quinquagésimo: o dia cinquenta.", marca: "historia", fontes: [1] },
          { texto: "Em hebraico é “Shavuot”, semanas. No Antigo Testamento, o nome é festa das semanas (Êxodo 34:22).", marca: "historia", fontes: [2] },
        ],
      },
      {
        titulo: "A festa em Israel",
        itens: [
          { texto: "Contavam sete semanas completas, e a festa era no dia seguinte (Levítico 23:15-16)." },
          { texto: "Era o tempo da colheita do trigo. Ofereciam dois pães feitos com os primeiros frutos (Levítico 23:17)." },
          { texto: "Era dia de alegria para todos: família, servos, levitas, estrangeiros, órfãos e viúvas (Deuteronômio 16:10-11)." },
          { texto: "Os homens de Israel deviam ir ao lugar que Deus escolhesse (Deuteronômio 16:16). Por isso havia tanta gente em Jerusalém." },
          { texto: "Mais tarde, a festa passou a lembrar também a entrega da Lei no Sinai.", marca: "tradicao", fontes: [2] },
        ],
      },
      {
        titulo: "O dia em Atos 2",
        itens: [
          { texto: "Jesus tinha mandado os discípulos esperarem em Jerusalém a promessa do Pai (Atos 1:4-5)." },
          { texto: "Veio do céu um som como de vento forte, e línguas como de fogo pousaram sobre cada um (Atos 2:1-3)." },
          { texto: "Cheios do Espírito Santo, falaram em outras línguas, e gente de muitos povos entendeu (Atos 2:4-11)." },
          { texto: "Alguns zombaram, dizendo que estavam bêbados (Atos 2:13)." },
        ],
      },
      {
        titulo: "O que Pedro explicou",
        itens: [
          { texto: "Era o que Joel tinha anunciado: Deus derramaria o seu Espírito sobre toda a gente (Joel 2:28-29; Atos 2:16-18)." },
          { texto: "Jesus, exaltado à direita de Deus, derramou o Espírito (Atos 2:33)." },
          { texto: "Quase três mil pessoas foram batizadas (Atos 2:41)." },
        ],
      },
      {
        titulo: "Depois disso",
        itens: [
          { texto: "Paulo ainda se guiava por essa data: queria chegar a Jerusalém para o Pentecostes (Atos 20:16) e ficou em Éfeso até lá (1 Coríntios 16:8)." },
          { texto: "Muitas igrejas comemoram o dia sete semanas depois da Páscoa e o chamam de aniversário da igreja.", marca: "tradicao", fontes: [1] },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Pentecost", url: "https://en.wikipedia.org/wiki/Pentecost" },
      { nome: "Wikipédia em inglês, Shavuot", url: "https://en.wikipedia.org/wiki/Shavuot" },
    ],
  },
  {
    nome: "Parábola",
    formas: ["parabola", "parabolas"],
    resumo:
      "História curta, tirada da vida comum, que ensina uma verdade por comparação. Foi um dos modos preferidos de Jesus ensinar.",
    secoes: [
      {
        titulo: "De onde vem o nome",
        itens: [
          { texto: "Do grego “parabolé”, que quer dizer pôr ao lado, comparar.", marca: "historia", fontes: [1] },
          { texto: "Na fábula, falam bichos e plantas; na parábola, os personagens são pessoas.", marca: "historia", fontes: [1] },
        ],
      },
      {
        titulo: "No Antigo Testamento",
        itens: [
          { texto: "Natã contou a Davi a história da cordeirinha do pobre, e Davi condenou a si mesmo sem perceber (2 Samuel 12:1-7)." },
          { texto: "Isaías comparou Israel a uma vinha que deu uvas ruins (Isaías 5:1-7)." },
          { texto: "Ezequiel recebeu de Deus parábolas para contar ao povo (Ezequiel 17:2; Ezequiel 24:3)." },
        ],
      },
      {
        titulo: "As de Jesus",
        itens: [
          { texto: "São cerca de um terço dos ensinos dele que ficaram registrados.", marca: "historia", fontes: [2] },
          { texto: "O número muda conforme a contagem: uma das listas tem trinta e três, e outras chegam a sessenta, porque incluem comparações curtas.", marca: "historia", fontes: [2] },
          { texto: "Falam de coisas do dia a dia: semente (Mateus 13:3), fermento (Mateus 13:33), rede de pesca (Mateus 13:47), ovelha perdida (Lucas 15:3-7) e trabalhadores da vinha (Mateus 20:1)." },
        ],
      },
      {
        titulo: "Por que ele ensinava assim",
        itens: [
          { texto: "Os discípulos perguntaram isso. Ele disse que os mistérios do Reino eram dados a eles, mas que muitos ouviam sem entender, porque tinham o coração insensível (Mateus 13:10-15)." },
          { texto: "Falava conforme o que as pessoas podiam ouvir e explicava tudo aos discípulos em particular (Marcos 4:33-34)." },
          { texto: "Cumpria o que estava escrito: “Abrirei minha boca em parábolas” (Mateus 13:34-35; Salmos 78:2)." },
        ],
      },
      {
        titulo: "Como ler uma parábola",
        itens: [
          { texto: "Veja a quem Jesus falava. A ovelha perdida responde a quem reclamava de ele receber pecadores (Lucas 15:1-3)." },
          { texto: "Procure a explicação no próprio texto. Jesus explicou a do semeador (Mateus 13:18-23), e Lucas diz o assunto de outra: orar sempre e não desistir (Lucas 18:1)." },
          { texto: "Pergunte o que ela pede. No fim do bom samaritano, Jesus disse: “Vai, e faze da mesma maneira” (Lucas 10:36-37)." },
        ],
      },
      {
        titulo: "As reações",
        itens: [
          { texto: "Os chefes dos sacerdotes e os fariseus entenderam que ele falava deles (Mateus 21:45)." },
          { texto: "Outros não entenderam (João 10:6)." },
        ],
      },
    ],
    fontes: [
      { nome: "Wikipédia em inglês, Parable", url: "https://en.wikipedia.org/wiki/Parable" },
      { nome: "Wikipédia em inglês, Parables of Jesus", url: "https://en.wikipedia.org/wiki/Parables_of_Jesus" },
    ],
  },
];

// "o que é fariseu", "quem eram os fariseus", "significado de fariseu": sobra a palavra.
const PERGUNTA = new Set("o a os as um uma que quem e eh era eram sao foi foram quer dizer significa significado sentido de do da dos das palavra".split(" "));

/** A palavra sem acento e sem a pergunta: "o que é o Reino de Deus?" vira "reino deus". */
const essencial = (texto: string) =>
  (texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/\p{L}+/gu) ?? []).filter((p) => !PERGUNTA.has(p)).join(" ");

/** As formas que a busca junta, quando a palavra digitada é uma delas. */
export const formasDa = (ficha: FichaDePalavra | undefined, busca: string) =>
  ficha?.formas.some((f) => essencial(f) === essencial(busca)) ? ficha.formas : undefined;

/** A ficha da palavra procurada. Entre aspas a pessoa quer só os versículos. */
export function fichaDe(busca: string): FichaDePalavra | undefined {
  if (/^["“]/.test(busca.trim())) return undefined;
  const procurada = essencial(busca);
  return fichas.find((f) => [...f.formas, ...(f.tambem ?? [])].some((p) => essencial(p) === procurada));
}
