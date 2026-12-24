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
