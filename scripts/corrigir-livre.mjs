// Corrige erros de digitação da Bíblia Livre e a grafia das outras duas Bíblias, depois de importá-las.
// Não muda a tradução. Uso: node scripts/corrigir-livre.mjs [--gravar]   Sem --gravar, só mostra.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const raiz = new URL("../web/public/", import.meta.url);
const palavras = (t) => t.match(/\p{L}+/gu) ?? [];
// "se se", "a cada um um bolo" e "seguindo-os os" são português correto.
const REPETIDA = /(?<![-\p{L}])(\p{L}+) \1(?![-\p{L}])/gu;
const CERTAS = new Set(["se", "um"]);

/** O texto corrigido e as posições das palavras tiradas. */
function corrigir(texto) {
  const tiradas = [];
  let t = texto;
  for (let m; (m = [...t.matchAll(REPETIDA)].find((x) => !CERTAS.has(x[1]))); ) {
    tiradas.push(palavras(t.slice(0, m.index)).length + 1);
    t = t.slice(0, m.index) + m[1] + t.slice(m.index + m[0].length);
  }
  t = t
    .replace(/[{}]/g, "")
    .replace(/´/g, "'")
    // "acusá [-lo]" é "acusá[-lo]": o pronome acrescentado pela tradução fica colado ao verbo.
    .replace(/(\p{L}) \[-/gu, "$1[-")
    .replace(/:;(?=\p{L})/gu, "; ")
    .replace(/,\./g, ".")
    .replace(/\s+([,.;:!?”’)\]])/g, "$1")
    .replace(/([.,;:!?])(?=\p{L})/gu, "$1 ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { t, tiradas };
}

/** Conferidos um a um: [livro, capítulo, versículo, como estava, como fica]. */
const A_MAO = [
  ["MAT", 5, 44, "perseguem, perseguem”. Comparar com Lucas 6:27,28", "perseguem,"],
  ["LUK", 11, 8, "por seu seu amigo", "por ser seu amigo"],
  ["PRO", 23, 25, "aquela te te gerou", "aquela que te gerou"],
  ["1KI", 13, 3, "Esta é o sinal", "Este é o sinal"],
  ["2CH", 9, 6, "até que ei vindo", "até que hei vindo"],
  ["ISA", 66, 14, "pelos seu servos", "pelos seus servos"],
  ["JDG", 20, 42, "das das cidade ", "das cidades "],
  ["EZE", 47, 9, "que estes rio", "que este rio"],
  ["1CH", 2, 7, "maldiçãos", "maldição"],
  ["1CH", 2, 19, "tmou", "tomou"],
  ["1CH", 5, 20, "enregues", "entregues"],
  ["1CH", 11, 45, "Jedaiel", "Jediael"],
  ["1CH", 18, 10, "utensílos", "utensílios"],
  ["1CH", 19, 6, "carruragens", "carruagens"],
  ["1CH", 19, 11, "pôes", "pôs"],
  ["1CH", 24, 10, "sétiam", "sétima"],
  ["1CO", 10, 15, "jugai", "julgai"],
  ["1CO", 16, 2, "pate", "parte"],
  ["1KI", 8, 37, "herra", "terra"],
  ["1KI", 11, 23, "fugído", "fugido"],
  ["1SA", 4, 3, "campamento", "acampamento"],
  ["1TH", 4, 11, "trantando", "tratando"],
  ["2CH", 1, 17, "trziam", "traziam"],
  ["2CH", 6, 16, "antaste", "andaste"],
  ["2CH", 18, 7, "preguntar", "perguntar"],
  ["2CH", 22, 7, "destruíção", "destruição"],
  ["2CH", 36, 10, "utensílos", "utensílios"],
  ["2KI", 9, 27, "siguiu", "seguiu"],
  ["2KI", 23, 26, "encendido", "acendido"],
  ["2SA", 7, 12, "establecerei", "estabelecerei"],
  ["2SA", 11, 3, "preguntar", "perguntar"],
  ["2TI", 2, 16, "inútes", "inúteis"],
  ["ACT", 1, 12, "disstância", "distância"],
  ["ACT", 10, 7, "E e quando", "E quando"],
  ["ACT", 16, 29, "termendo", "tremendo"],
  ["ACT", 22, 23, "lançavm", "lançavam"],
  ["ACT", 23, 27, "a ponte de", "a ponto de"],
  ["AMO", 9, 3, "mandia", "mandarei"],
  ["COL", 1, 5, "pala", "pela"],
  ["DAN", 11, 38, "horará", "honrará"],
  ["ECC", 5, 11, "cosomem", "consomem"],
  ["ECC", 8, 13, "diane", "diante"],
  ["ECC", 10, 18, "pala", "pela"],
  ["EXO", 8, 2, "todo os teu território", "todo o teu território"],
  ["EXO", 34, 30, "resplandescente", "resplandecente"],
  ["EXO", 34, 35, "resplandescente", "resplandecente"],
  ["EZE", 38, 20, "arrastrando", "arrastando"],
  ["EZE", 39, 27, "eu trouxé-los", "eu os trouxer"],
  ["EZE", 48, 17, "o arrebaldes", "os arrabaldes"],
  ["EZR", 6, 2, "Memórial", "Memorial"],
  ["GEN", 49, 8, "esterá", "estará"],
  ["HEB", 11, 34, "tonaram", "tornaram"],
  ["HEB", 12, 5, "reprendido", "repreendido"],
  ["HEB", 13, 3, "prisoneiros", "prisioneiros"],
  ["HOS", 1, 2, "munto", "muito"],
  ["ISA", 23, 12, "alinda", "ainda"],
  ["ISA", 44, 23, "regatou", "resgatou"],
  ["ISA", 51, 11, "regatados", "resgatados"],
  ["ISA", 59, 17, "vestu", "vestiu"],
  ["ISA", 66, 3, "proco", "porco"],
  ["JDG", 13, 24, "creceu", "cresceu"],
  ["JER", 4, 6, "bandeia", "bandeira"],
  ["JER", 13, 26, "Asim", "Assim"],
  ["JER", 23, 33, "peguntar", "perguntar"],
  ["JER", 25, 36, "lideres", "líderes"],
  ["JER", 29, 14, "restauarei", "restaurarei"],
  ["JER", 47, 3, "caruagens", "carruagens"],
  ["JOB", 15, 30, "desparecerá", "desaparecerá"],
  ["JOB", 20, 16, "subará", "sugará"],
  ["JOB", 20, 18, "comério", "comércio"],
  ["JOB", 20, 23, "vendre", "ventre"],
  ["JOB", 35, 4, "reposta", "resposta"],
  ["JOH", 1, 18, "Ningúem", "Ninguém"],
  ["JOH", 6, 5, "comparemos", "compraremos"],
  ["JOH", 6, 7, "Felipe", "Filipe"],
  ["JOH", 7, 25, "dizam", "diziam"],
  ["JOH", 8, 52, "disserams", "disseram"],
  ["JOH", 14, 5, "diss", "disse"],
  ["JOH", 14, 8, "suficente", "suficiente"],
  ["JOH", 18, 31, "julguai", "julgai"],
  ["JON", 1, 8, "por que nos este mal", "por que este mal"],
  ["JOS", 6, 14, "rodeararm", "rodearam"],
  ["JOS", 7, 15, "porquae", "porque"],
  ["JOS", 19, 9, "escessiva", "excessiva"],
  ["LUK", 3, 1, "tetraca", "tetrarca"],
  ["ISA", 2, 2, "no últimos dias", "nos últimos dias"],
  ["ISA", 2, 2, "monte da cada", "monte da casa"],
  ["ISA", 37, 21, "filho de Amós", "filho de Amoz"],
  // O hebraico traz "e cinco", como em 2 Reis 19:35.
  ["ISA", 37, 36, "cento e oitenta mil", "cento e oitenta e cinco mil"],
  ["ISA", 38, 8, "voltarei voltar", "farei voltar"],
  ["JER", 4, 14, "teus meus pensamentos", "teus maus pensamentos"],
  ["JER", 37, 14, "disse Jeremias diz", "disse Jeremias"],
  ["JER", 39, 5, "plancíes", "planícies"],
  ["JER", 43, 5, "Em vez disse", "Em vez disso"],
  ["JER", 44, 28, "do espada", "da espada"],
  ["LAM", 1, 11, "todas os seus bens", "todos os seus bens"],
  ["LAM", 1, 20, "tormentam-se", "atormentam-se"],
  ["LAM", 3, 6, "já morrera", "já morreram"],
  ["LAM", 5, 12, "por sua mãos", "por suas mãos"],
  ["LAM", 5, 21, "renova o nossos dias", "renova os nossos dias"],
  ["SOL", 7, 5, "dos cabelos cabeça", "dos cabelos da cabeça"],
  ["SOL", 8, 8, "não têm seios", "não tem seios"],
  ["JOB", 39, 27, "a água voa", "a águia voa"],
  ["LUK", 9, 40, "exupulsassem", "expulsassem"],
  ["LUK", 11, 32, "aquie", "aqui"],
  ["LUK", 12, 26, "tends", "tendes"],
  ["LUK", 12, 28, "amanhá", "amanhã"],
  ["LUK", 18, 4, "ningúem", "ninguém"],
  ["LUK", 20, 31, "semm", "sem"],
  ["LUK", 21, 19, "perserverança", "perseverança"],
  ["LUK", 24, 12, "lençois", "lençóis"],
  ["MAR", 2, 19, "dissem", "disse"],
  ["MAR", 9, 3, "resplandescentes", "resplandecentes"],
  ["MAR", 14, 53, "runiram", "reuniram"],
  ["MAT", 5, 33, "ouvstes", "ouvistes"],
  ["MAT", 14, 3, "acorrrentado", "acorrentado"],
  ["MAT", 14, 16, "ncessário", "necessário"],
  ["MAT", 16, 9, "levanstastes", "levantastes"],
  ["MAT", 20, 13, "Poré", "Porém"],
  ["MAT", 21, 30, "respdondendo", "respondendo"],
  ["NAH", 2, 7, "descobarta", "descoberta"],
  ["NAH", 3, 17, "em nas paredes", "nas paredes"],
  ["NEH", 11, 20, "estevem", "esteve"],
  ["NEH", 13, 15, "presnas", "prensas"],
  ["NUM", 22, 17, "almaldiçoa", "amaldiçoa"],
  ["PRO", 16, 1, "reposta", "resposta"],
  ["PRO", 16, 22, "queles", "aqueles"],
  ["PSA", 10, 14, "adjudador", "ajudador"],
  ["PSA", 20, 4, "todos os teu planos", "todos os teus planos"],
  ["PSA", 37, 25, "medigar", "mendigar"],
  ["PSA", 50, 16, "preverso", "perverso"],
  ["PSA", 55, 23, "decer", "descer"],
  ["PSA", 60, 1, "síerios", "sírios"],
  ["PSA", 68, 9, "quuando", "quando"],
  ["PSA", 68, 33, "antinguidade", "antiguidade"],
  ["PSA", 94, 19, "mulitdão", "multidão"],
  ["PSA", 105, 22, "sabeoria", "sabedoria"],
  ["PSA", 109, 12, "misercórdia", "misericórdia"],
  ["PSA", 123, 3, "misercórdia", "misericórdia"],
  ["PSA", 137, 3, "operessores", "opressores"],
  ["REV", 2, 24, "dourina", "doutrina"],
  ["REV", 6, 5, "celo", "selo"],
  ["REV", 6, 15, "rigos", "ricos"],
  ["ROM", 8, 36, "entreges", "entregues"],
  ["ZEC", 1, 6, "antos", "atos"],
  ["ZEP", 3, 20, "resutaurar", "restaurar"],
  ["EZE", 1, 20, "para onde era o espírito ia", "para onde o espírito ia"],
  ["EZE", 1, 23, "suas asas deles estendidas", "suas asas estendidas"],
  ["EZE", 1, 23, "a cada um tinha duas", "cada um tinha duas"],
  ["EZE", 1, 28, "era o aparência", "era a aparência"],
  ["EZE", 4, 8, "teu lado ao para", "teu lado para"],
  ["EZE", 4, 15, "dos fezes", "das fezes"],
  ["EZE", 4, 17, "o água", "a água"],
  ["EZE", 5, 14, "tonarei", "tornarei"],
  ["EZE", 9, 4, "uma sinal", "um sinal"],
  ["EZE", 10, 9, "o aparência das rodas era como o de", "a aparência das rodas era como a de"],
  ["EZE", 10, 12, "toda o seu corpo", "todo o seu corpo"],
  ["EZE", 10, 21, "seus asas", "suas asas"],
  ["EZE", 13, 12, "a reboco", "o reboco"],
  ["EZE", 14, 11, "as seus", "as suas"],
  ["EZE", 15, 2, "em que é a madeira", "em que a madeira"],
  ["EZE", 15, 8, "tonarei", "tornarei"],
  ["EZE", 16, 12, "joias pendente", "joias pendentes"],
  ["EZE", 17, 23, "tronará", "tornará"],
  ["EZE", 17, 24, "todas os árvores", "todas as árvores"],
  ["EZE", 18, 19, "todas o meus estatutos, e as praticou", "todos os meus estatutos, e os praticou"],
  ["EZE", 20, 8, "meu ira", "minha ira"],
  ["EZE", 20, 28, "suas sacrifícios", "seus sacrifícios"],
  ["EZE", 21, 24, "todas vossos", "todos vossos"],
  ["EZE", 24, 14, "tonarei", "tornarei"],
  ["EZE", 24, 21, "a orgulho", "o orgulho"],
  ["EZE", 24, 21, "cairão a espada", "cairão à espada"],
  ["EZE", 26, 21, "tonarei", "tornarei"],
  ["EZE", 27, 32, "sobre em seu pranto", "sobre ti em seu pranto"],
  ["EZE", 32, 8, "Todas os", "Todos os"],
  ["EZE", 32, 13, "todas os", "todos os"],
  ["EZE", 36, 30, "dos árvores", "das árvores"],
  ["EZE", 37, 12, "vossos sepulturas", "vossas sepulturas"],
  ["EZE", 37, 17, "as um à outra", "as uma à outra"],
  ["EZE", 37, 27, "ele serão", "eles serão"],
  ["EZE", 40, 39, "da um lado", "de um lado"],
  ["EZE", 41, 19, "voltado para palmeira", "voltado para a palmeira"],
  ["EZE", 41, 19, "da uma lado", "de um lado"],
  ["EZE", 43, 1, "me levou-me", "me levou"],
  ["EZE", 43, 1, "para oriente", "para o oriente"],
  ["EZE", 43, 11, "todas os", "todos os"],
  ["EZE", 44, 5, "todas os", "todos os"],
  ["DAN", 2, 4, "para sempre vive", "para sempre"],
  ["DAN", 2, 21, "a conhecimento", "o conhecimento"],
  ["DAN", 2, 32, "seus peito", "seu peito"],
  ["DAN", 2, 39, "inferior ao;", "inferior ao teu;"],
  ["DAN", 2, 41, "um o reino", "um reino"],
  ["DAN", 3, 27, "seus cabeças", "suas cabeças"],
  ["DAN", 3, 29, "seja se torne", "se torne"],
  ["DAN", 4, 26, "das raízes", "as raízes"],
  ["DAN", 4, 26, "se te será", "te será"],
  ["DAN", 5, 28, "aos a medos", "aos medos"],
  ["DAN", 6, 15, "decreto um ordenança", "decreto ou ordenança"],
  ["DAN", 6, 20, "O teus Deus", "O teu Deus"],
  ["DAN", 7, 5, "outra segundo animal, semelhante a um urso, a qual", "outro segundo animal, semelhante a um urso, o qual"],
  ["DAN", 7, 7, "o quarta besta", "o quarto animal"],
  ["DAN", 7, 17, "Estas grandes", "Estes grandes"],
  ["DAN", 11, 5, "seus domínio", "seu domínio"],
  ["DAN", 11, 23, "de fizerem", "de fazerem"],
  ["HOS", 1, 1, "Joeroboão", "Jeroboão"],
  ["HOS", 2, 5, "atrás meus", "atrás de meus"],
  ["HOS", 3, 1, "como SENHOR", "como o SENHOR"],
  ["HOS", 3, 3, "nem e eu", "e também eu"],
  ["AMO", 1, 13, "pelo quarta", "pela quarta"],
  ["AMO", 3, 5, "o ave", "a ave"],
  ["AMO", 5, 11, "um carga", "uma carga"],
  ["AMO", 5, 26, "vossos deus", "vosso deus"],
  ["AMO", 8, 5, "abriremos", "abrirmos"],
  ["AMO", 9, 1, "as cabeça", "as cabeças"],
  ["AMO", 9, 1, "eles que fuja", "eles quem fuja"],
  ["AMO", 9, 11, "seus brechas", "suas brechas"],
  ["AMO", 9, 14, "Isarael", "Israel"],
  ["ROM", 9, 25, "a que não era Não", "a que era Não"],
  ["OBA", 1, 3, "em teu alta", "em tua alta"],
  ["JON", 1, 9, "dos céu", "dos céus"],
  ["JON", 3, 8, "convertam- se", "convertam-se"],
  ["JON", 4, 11, "cem e vinte mil", "cento e vinte mil"],
  ["MIC", 1, 3, "eis que SENHOR", "eis que o SENHOR"],
  ["MIC", 1, 10, "Não anunciai", "Não anuncieis"],
  ["MIC", 1, 12, "anseiam", "anseia"],
  ["MIC", 1, 16, "a quem gostavas", "de quem gostavas"],
  ["MIC", 2, 11, "profetizarei vinho", "profetizarei de vinho"],
  ["MIC", 5, 4, "E eles se levantará", "E ele se levantará"],
  ["MIC", 5, 6, "do assírios", "dos assírios"],
  ["MIC", 6, 5, "do Balaque", "do que Balaque"],
  ["MIC", 6, 6, "diante ele", "diante dele"],
  ["MIC", 7, 5, "guardas as portas", "guarda as portas"],
  ["NAH", 1, 2, "e que guarda", "e guarda"],
  ["NAH", 3, 9, "era sua fortaleza", "eram sua fortaleza"],
  ["HAB", 1, 4, "por o juízo", "por isso o juízo"],
  ["HAB", 1, 7, "espantosa é e terrível", "espantosa e terrível"],
  ["HAB", 1, 15, "em seu rede", "em sua rede"],
  ["HAB", 2, 6, "daquele de se enriquece", "daquele que se enriquece"],
  ["HAB", 3, 19, "altos\\.\\(Para", "altos. (Para"],
  ["ZEP", 1, 16, "cidades forte e", "cidades fortes e"],
  ["ZEP", 1, 16, "torres as altas", "torres altas"],
  ["ZEP", 2, 14, "todas os animais", "todos os animais"],
  ["ZEP", 2, 14, "o corvo a coruja", "o corvo e a coruja"],
  ["ZEP", 3, 8, "pelo o fogo", "pelo fogo"],
  ["ZEP", 3, 18, "uma peso", "um peso"],
  ["HAG", 1, 1, "segundo ano segundo do", "segundo ano do"],
  ["HAG", 1, 11, "os homens sobre e os animais", "os homens e sobre os animais"],
  ["HAG", 2, 18, "vigésimo quatro dia", "vigésimo quarto dia"],
  ["HAG", 2, 19, "e oliveira ainda", "e a oliveira ainda"],
  ["ZEC", 1, 10, "os murtas", "as murtas"],
  ["ZEC", 1, 11, "os murtas", "as murtas"],
  ["ZEC", 1, 19, "dissiparam Judá", "dissiparam a Judá"],
  ["ZEC", 2, 6, "dos céu,", "dos céus,"],
  ["ZEC", 3, 4, "diante de dele", "diante dele"],
  ["ZEC", 4, 5, "não sabes que é isto", "não sabes o que é isto"],
  ["ZEC", 4, 6, "Esta é palavra", "Esta é a palavra"],
  ["ZEC", 4, 8, "E palavra do", "E a palavra do"],
  ["ZEC", 4, 12, "de lado dos", "ao lado dos"],
  ["ZEC", 5, 11, "pronta, e seja posto", "pronta, seja posto"],
  ["ZEC", 6, 3, "na quarto carruagem", "na quarta carruagem"],
  ["ZEC", 6, 7, "ir a andarem pela", "ir andar pela"],
  ["ZEC", 7, 1, "noquarto", "no quarto"],
  ["ZEC", 7, 13, "tamb\\sem", "também"],
  ["ZEC", 8, 17, "diz o SENHOR$", "diz o SENHOR."],
  ["ZEC", 8, 19, "se voltarão à casa de Judá", "à casa de Judá"],
  ["ZEC", 9, 1, "contra terra de", "contra a terra de"],
  ["ZEC", 10, 2, "e falado sonhos", "e falam sonhos"],
  ["ZEC", 10, 4, "De ele", "Dele"],
  ["ZEC", 10, 11, "pela mar", "pelo mar"],
  ["ZEC", 11, 8, "a almas deles", "as almas deles"],
  ["ZEC", 12, 8, "o que mais fraco", "o mais fraco"],
  ["ZEC", 12, 12, "prateará", "pranteará"],
  ["ZEC", 12, 14, "Todos as demais", "Todas as demais"],
  ["ZEC", 13, 2, "de modo nunca", "de modo que nunca"],
  ["ZEC", 13, 4, "para mentir$", "para mentir."],
  ["ZEC", 14, 6, "naquele dias", "naquele dia"],
  ["ZEC", 14, 7, "acontecerá no tempo", "acontecerá que no tempo"],
  ["ZEC", 14, 20, "as sinos", "os sinos"],
  ["MAL", 1, 2, "mas vos dizeis", "mas vós dizeis"],
  ["MAL", 2, 17, "aos olhos ao SENHOR", "aos olhos do SENHOR"],
  ["MAL", 3, 10, "dos céu,", "dos céus,"],
  ["MAL", 3, 11, "para não corrompa", "para que não corrompa"],
  ["MAL", 3, 16, "que se honraram", "que honraram"],
    // Evangelhos. Onde faltavam palavras (Marcos 12:36, Lucas 4:8, 7:28, 9:56, 14:4-5 e João 16:14), o texto é o dos
    // originais da Bíblia Livre: github.com/blivre/BibliaLivre, textos/f4/geral.
    ["MAT", 8, 2, "podes me limpar\\.", "podes me limpar”."],
    ["MAT", 8, 32, "saindo, e entraram", "saindo, entraram"],
    ["MAT", 9, 12, "respondeu -lhes", "respondeu-lhes"],
    ["MAT", 9, 24, "disse:-lhes:", "disse-lhes:"],
    ["MAT", 6, 19, "onde e a traça", "onde a traça"],
    ["MAT", 5, 47, "se cumprimentarem somente", "se cumprimentardes somente"],
    ["MAT", 7, 17, "a arvore má", "a árvore má"],
    ["MAT", 10, 41, "na qualidade justo", "na qualidade de justo"],
    ["MAT", 12, 8, "até do sábado\\.", "até do sábado”."],
    ["MAT", 13, 35, "do mundo\\.", "do mundo”."],
    ["MAT", 13, 41, "todas os motivos", "todos os motivos"],
    ["MAT", 14, 22, "mandou que discípulos", "mandou que os discípulos"],
    ["MAT", 14, 31, "“ \\[Homem\\]", "“[Homem]"],
    ["MAT", 15, 15, "Explica-nos: essa", "Explica-nos essa"],
    ["MAT", 15, 22, "clamou -lhe", "clamou-lhe"],
    ["MAT", 16, 2, "“ \\[Haverá\\]", "“[Haverá]"],
    ["MAT", 16, 8, "disse -lhes: Por", "disse-lhes: “Por"],
    ["MAT", 16, 13, "sou”\\?", "sou?”"],
    ["MAT", 17, 5, "ainda estava falando", "ainda falando"],
    ["MAT", 17, 20, "lá’, E ele", "lá’, e ele"],
    ["MAT", 17, 27, "e dê a eles", "e dá a eles"],
    ["MAT", 18, 26, "‘ Senhor", "‘Senhor"],
    ["MAT", 19, 3, "fariseus se e, provando-o, disseram -lhe: É lícito", "fariseus e, provando-o, disseram-lhe: “É lícito"],
    ["MAT", 19, 3, "qualquer causa\\?(?![”.])", "qualquer causa?”"],
    ["MAT", 19, 4, "disse -lhes", "disse-lhes"],
    ["MAT", 19, 16, "“ Bom", "“Bom"],
    ["MAT", 19, 27, "para nós\\?(?![”.])", "para nós?”"],
    ["MAT", 20, 23, "a minha direita, e a minha esquerda", "à minha direita, e à minha esquerda"],
    ["MAT", 21, 11, "Nazaré de Galileia", "Nazaré da Galileia"],
    ["MAT", 21, 16, "nunca leram", "nunca lestes"],
    ["MAT", 21, 24, "dise-lhes", "disse-lhes"],
    ["MAT", 21, 39, "agarrarando-o", "agarrando-o"],
    ["MAT", 22, 36, "na Lei\\?(?![”.])", "na Lei?”"],
    ["MAT", 23, 13, "do que tentam", "dos que tentam"],
    ["MAT", 23, 23, "Pois dai o", "Pois dais o"],
    ["MAT", 24, 16, "os que estiveram", "os que estiverem"],
    ["MAT", 25, 9, "‘ \\[Não\\]", "‘[Não]"],
    ["MAT", 26, 11, "sempre têm os", "sempre tendes os"],
    ["MAT", 26, 45, "Agora durmi", "Agora dormi"],
    ["MAT", 26, 50, "para que veio\\?", "para que vieste?"],
    ["MAT", 27, 24, "é vossa\\.", "é vossa”."],
    ["MAT", 27, 35, "lançaram sortes”\\. entre si minhas vestes, e sobre minha túnica lançaram sortes”", "lançaram sortes”."],
    ["MAT", 27, 43, "(?<!“)Confiou em", "“Confiou em"],
    ["MAT", 27, 46, "porque me", "por que me"],
    ["MAT", 28, 7, "vos disse\\.", "vos disse”."],
    ["MAT", 28, 20, "Amém\\.", "Amém”."],
    ["MAR", 1, 41, "sê limpo\\.", "sê limpo”."],
    ["MAR", 2, 4, "fazendo um buraco, e baixaram", "fazendo um buraco, baixaram"],
    ["MAR", 2, 8, "disse-lhe: “Por", "disse-lhes: “Por"],
    ["MAR", 2, 10, "perdoar pecados’, disse", "perdoar pecados” – disse"],
    ["MAR", 2, 11, "‘A ti eu digo", "“A ti eu digo"],
    ["MAR", 2, 11, "tua casa’”\\.", "tua casa”."],
    ["MAR", 2, 17, "ao arrependimento\\.", "ao arrependimento”."],
    ["MAR", 2, 22, "em odres novos\\.", "em odres novos”."],
    ["MAR", 3, 21, "os seus \\[familiares\\], ouviram", "os seus [familiares] ouviram"],
    ["MAR", 3, 32, "lá fora\\.", "lá fora”."],
    ["MAR", 4, 9, "disse -lhes", "disse-lhes"],
    ["MAR", 4, 11, "por de parábolas", "por parábolas"],
    ["MAR", 4, 12, "sejam -lhes", "sejam-lhes"],
    ["MAR", 4, 20, "e outro cem\\.", "e outro cem”."],
    ["MAR", 5, 7, "contigo Jesus", "contigo, Jesus"],
    ["MAR", 6, 2, "por suas mãos\\?(?![”.])", "por suas mãos?”"],
    ["MAR", 6, 11, "contra eles Em", "contra eles. Em"],
    ["MAR", 6, 11, "aquela cidade\\.", "aquela cidade”."],
    ["MAR", 6, 16, "Herodes, ouviu falar \\[disso\\], disse", "Herodes, ouvindo falar [disso], disse"],
    ["MAR", 6, 49, "era uma fantasma", "era um fantasma"],
    ["MAR", 7, 11, "uma oferta\\),", "uma oferta)’,"],
    ["MAR", 7, 16, "para ouvir, ouça\\.", "para ouvir, ouça”."],
    ["MAR", 7, 19, "\\( \\[Assim\\]", "([Assim]"],
    ["MAR", 7, 28, "Sim Senhor", "Sim, Senhor"],
    ["MAR", 7, 31, "de Sidom, e foi", "de Sidom, foi"],
    ["MAR", 7, 31, "mar da Galilea", "mar da Galileia"],
    ["MAR", 8, 13, "para a outro lado", "para o outro lado"],
    ["MAR", 8, 21, "“ Como", "“Como"],
    ["MAR", 8, 23, "sobre dele", "sobre ele"],
    ["MAR", 8, 29, "quem vos dizeis", "quem vós dizeis"],
    ["MAR", 8, 34, "“ Quem", "“Quem"],
    ["MAR", 9, 11, "necessário Elias venha", "necessário que Elias venha"],
    ["MAR", 9, 12, "está escrito sobre o Filho do homem deverá", "está escrito sobre o Filho do homem que deverá"],
    ["MAR", 9, 19, "respondendo- lhe", "respondendo-lhe"],
    ["MAR", 9, 23, "“ Se", "“Se"],
    ["MAR", 10, 1, "voltou ensiná-los", "voltou a ensiná-los"],
    ["MAR", 10, 14, "disse-lhe: “Deixai", "disse-lhes: “Deixai"],
    ["MAR", 10, 16, "no seus braços", "nos seus braços"],
    ["MAR", 11, 2, "entrardes nela", "entrardes nele"],
    ["MAR", 11, 8, "E Muitos", "E muitos"],
    ["MAR", 11, 17, "as nações\\?’", "as nações’?"],
    ["MAR", 11, 26, "vossas ofensas\\.", "vossas ofensas”."],
    ["MAR", 12, 26, "Deus de Jacó\\?’", "Deus de Jacó’?"],
    ["MAR", 12, 38, "dizia -lhes", "dizia-lhes"],
    ["MAR", 14, 5, "e dá-lo aos", "e dado aos"],
    ["MAR", 14, 29, "eu não \\[acharei\\](?![”.])", "eu não [acharei]”."],
    ["MAR", 14, 32, "enquanto eu oro”,", "enquanto eu oro”."],
    ["MAR", 14, 41, "disse-lhes: Agora", "disse-lhes: “Agora"],
    ["MAR", 14, 42, "me trai está perto\\.", "me trai está perto”."],
    ["MAR", 14, 68, "dizendo\\.”; e", "dizendo”; e"],
    ["MAR", 15, 24, "a roupas dele", "as roupas dele"],
    ["MAR", 15, 24, "para a que cada", "para o que cada"],
    ["MAR", 15, 35, "ele está chama por", "ele chama por"],
    ["MAR", 15, 43, "Veio José", "veio José"],
    ["MAR", 15, 46, "da cruz\\], e o envolveu", "da cruz], o envolveu"],
    ["LUK", 1, 2, "os que as viram que desde o princípio", "os que as viram desde o princípio"],
    ["LUK", 1, 12, "vendo- \\[o\\]", "vendo-[o]"],
    ["LUK", 1, 19, "E anjo, respondendo", "E o anjo, respondendo"],
    ["LUK", 1, 28, "entre as mulheres\\.", "entre as mulheres”."],
    ["LUK", 1, 29, "vendo- \\[o\\]", "vendo-[o]"],
    ["LUK", 2, 17, "vendo- \\[o\\]", "vendo-[o]"],
    ["LUK", 2, 35, "tua própria alma\\.", "tua própria alma”."],
    ["LUK", 2, 36, "a profetiza Ana", "a profetisa Ana"],
    ["LUK", 4, 38, "e sogra de Simão", "e a sogra de Simão"],
    ["LUK", 4, 40, "de varias doenças", "de várias doenças"],
    ["LUK", 5, 5, "disse -lhe", "disse-lhe"],
    ["LUK", 5, 5, "lançarei a rede\\.", "lançarei a rede”."],
    ["LUK", 5, 13, "sê limpo\\.", "sê limpo”."],
    ["LUK", 5, 20, "a fé deles, e disse -lhe", "a fé deles, disse-lhe"],
    ["LUK", 5, 33, "“ Por", "“Por"],
    ["LUK", 6, 6, "e estava ensinado", "e estava ensinando"],
    ["LUK", 6, 9, "“ Uma", "“Uma"],
    ["LUK", 7, 21, "e a deu vista", "e deu vista"],
    ["LUK", 7, 23, "por minha causa\\.", "por minha causa”."],
    ["LUK", 8, 5, "(?<!“)Um semeador saiu", "“Um semeador saiu"],
    ["LUK", 8, 37, "E toda o povo", "E todo o povo"],
    ["LUK", 9, 5, "a todo os que", "a todos os que"],
    ["LUK", 9, 17, "que lhes sobrou recolheram", "que lhes sobraram recolheram"],
    ["LUK", 9, 19, "“ \\[Uns\\]", "“[Uns]"],
    ["LUK", 9, 35, "a ele ouvi\\.", "a ele ouvi”."],
    ["LUK", 9, 55, "e disse: Vós", "e disse: “Vós"],
    ["LUK", 10, 21, "o Pai, Senhor", "ó Pai, Senhor"],
    ["LUK", 11, 4, "livra-nos do mal\\.", "livra-nos do mal”."],
    ["LUK", 11, 16, "tentá- \\[lo\\]", "tentá-[lo]"],
    ["LUK", 11, 22, "tira- \\[lhe\\]", "tira-[lhe]"],
    ["LUK", 11, 34, "também \\[todo\\] teu o corpo", "também [todo] o teu corpo"],
    ["LUK", 11, 42, "Mais ai de vós", "Mas ai de vós"],
    ["LUK", 11, 48, "\\[seus sepulcros\\](?![”.])", "[seus sepulcros]."],
    ["LUK", 12, 24, "não tem armazém", "não têm armazém"],
    ["LUK", 12, 30, "coisas, são os gentios", "coisas os gentios"],
    ["LUK", 12, 30, "mundo as buscam", "mundo buscam"],
    ["LUK", 12, 39, "à que hora", "a que hora"],
    ["LUK", 13, 3, "se não se arrependerdes", "se não vos arrependerdes"],
    ["LUK", 13, 5, "se não se arrependerdes", "se não vos arrependerdes"],
    ["LUK", 13, 25, "Quando que o chefe", "Quando o chefe"],
    ["LUK", 13, 35, "digais: “Bendito", "digais: ‘Bendito"],
    ["LUK", 13, 35, "nome do Senhor”\\.", "nome do Senhor’”."],
    ["LUK", 15, 4, "(?<!“)Quem de vós, tendo", "“Quem de vós, tendo"],
    ["LUK", 16, 29, "ouçam-lhes", "ouçam-nos"],
    ["LUK", 17, 1, "discípulos: É", "discípulos: “É"],
    ["LUK", 17, 19, "Levanta-te, e vá", "Levanta-te, e vai"],
    ["LUK", 18, 34, "essa palavra lhe era", "essa palavra lhes era"],
    ["LUK", 18, 43, "E o todo o povo", "E todo o povo"],
    ["LUK", 19, 15, "lhe chamassem a aqueles servos", "lhe chamassem aqueles servos"],
    ["LUK", 19, 39, "teus discípulos\\.", "teus discípulos”."],
    ["LUK", 19, 42, "se tu também soubesse", "se tu também soubesses"],
    ["LUK", 19, 46, "de oração’; Mas", "de oração’; mas"],
    ["LUK", 20, 5, "‘ Então", "‘Então"],
    ["LUK", 21, 14, "que võs decidais", "que vós decidais"],
    ["LUK", 21, 36, "e possam ficar", "e possais ficar"],
    ["LUK", 22, 31, "“ Simão", "“Simão"],
    ["LUK", 22, 32, "fortaleça os teus", "fortalece os teus"],
    ["LUK", 22, 36, "compre uma”\\.", "compre uma."],
    ["LUK", 23, 14, "Vós me trouxeram", "Vós me trouxestes"],
    ["LUK", 23, 14, "das que vós o acusais", "das de que vós o acusais"],
    ["LUK", 23, 39, "“ Se", "“Se"],
    ["LUK", 24, 24, "E alguns do que", "E alguns dos que"],
    ["JOH", 1, 34, "o Filho de Deus\\.", "o Filho de Deus”."],
    ["JOH", 2, 10, "E disse-lhe", "e disse-lhe"],
    ["JOH", 3, 12, "vós não creedes", "vós não credes"],
    ["JOH", 3, 14, "necessário que Filho do homem", "necessário que o Filho do homem"],
    ["JOH", 3, 26, "de quem tu deu testemunho", "de quem tu deste testemunho"],
    ["JOH", 3, 26, "todos vem até ele", "todos vêm até ele"],
    ["JOH", 3, 28, "disse: “Eu não sou o Cristo; mas sou enviado adiante dele\\.", "disse: ‘Eu não sou o Cristo; mas sou enviado adiante dele’."],
    ["JOH", 4, 9, "com o samaritanos", "com os samaritanos"],
    ["JOH", 4, 12, "poço, de que ele mesmo dele bebeu", "poço, do qual ele mesmo bebeu"],
    ["JOH", 5, 20, "mostrará obras maiores obras que estas", "mostrará obras maiores que estas"],
    ["JOH", 6, 69, "o Filho do Deus vivo\\.", "o Filho do Deus vivo”."],
    ["JOH", 8, 25, "“Quem és tu\\? Jesus", "“Quem és tu?” Jesus"],
    ["JOH", 8, 30, "falado essa coisas", "falado essas coisas"],
    ["JOH", 8, 33, "sereis livres’\\?(?![”.])", "sereis livres’?”"],
    ["JOH", 8, 38, "do vosso pai\\.", "do vosso pai”."],
    ["JOH", 8, 39, "faréis as obras", "faríeis as obras"],
    ["JOH", 8, 51, "jamais verá a morte\\.", "jamais verá a morte”."],
    ["JOH", 9, 9, "“ É um", "“É um"],
    ["JOH", 9, 12, "Ele disse ele: “Não", "Ele disse: “Não"],
    ["JOH", 9, 17, "os teus olhos\\? E ele", "os teus olhos?” E ele"],
    ["JOH", 9, 20, "Então seus Seus pais", "Então seus pais"],
    ["JOH", 9, 32, "ouviu de que alguém que tenha", "ouviu que alguém tenha"],
    ["JOH", 10, 36, "porque disse: Sou", "porque eu disse: Sou"],
    ["JOH", 11, 31, "vai para ao sepulcro", "vai ao sepulcro"],
    ["JOH", 11, 41, "disse: Pai, graças", "disse: “Pai, graças"],
    ["JOH", 12, 27, "mas por isso que eu vim", "mas foi por isso que eu vim"],
    ["JOH", 13, 7, "depois o entenderá", "depois o entenderás"],
    ["JOH", 13, 21, "um de vós me trairá\\.", "um de vós me trairá”."],
    ["JOH", 13, 29, "Compra o que para o que nos é", "Compra o que nos é"],
    ["JOH", 13, 37, "Pedro lhe disse-lhe", "Pedro disse-lhe"],
    ["JOH", 14, 7, "também conheceríes", "também conheceríeis"],
    ["JOH", 15, 2, "todo o que da fruto", "todo o que dá fruto"],
    ["JOH", 15, 16, "Não foram vós que", "Não fostes vós que"],
    ["JOH", 18, 40, "todos voltaram todos a gritar", "todos voltaram a gritar"],
    ["JOH", 19, 5, "lhes-disse", "lhes disse"],
    ["JOH", 19, 12, "Se soltar este homem", "Se soltares este homem"],
    ["JOH", 19, 13, "de pedra,, e", "de pedra, e"],
    ["JOH", 19, 19, "o pôs encima da cruz", "o pôs em cima da cruz"],
    ["JOH", 20, 2, "correu, pois e foi", "correu, pois, e foi"],
    ["JOH", 20, 7, "mas sim, enrolada num", "mas sim, enrolado num"],
    ["JOH", 20, 10, "os discípulos voltaram", "Os discípulos voltaram"],
    ["JOH", 20, 17, "e o vosso Deus’\\.", "e o vosso Deus’”."],
    ["JOH", 20, 18, "e essas coisas ele lhe dissera", "e que essas coisas ele lhe dissera"],
    ["JOH", 20, 27, "incrédulo, mas crê\\.", "incrédulo, mas crê”."],
    ["JOH", 20, 29, "“ Tomé", "“Tomé"],
    ["JOH", 21, 12, "Jesus lhes disse-lhes", "Jesus disse-lhes"],
    ["JOH", 21, 16, "Voltou a lhe a dizer", "Voltou a lhe dizer"],
    ["JOH", 21, 17, "minhas ovelhas\\.", "minhas ovelhas”."],
    ["JOH", 21, 22, "Quando a tu, segue-me", "Quanto a ti, segue-me"],
    ["JOH", 21, 25, "que se escrevessem cada", "que, se escrevessem cada"],
    ["MAR", 12, 36, "Porque o direita", "Porque o próprio Davi disse pelo Espírito Santo: ‘O Senhor disse a meu Senhor: Assenta-te à minha direita"],
    ["LUK", 4, 8, "“ Para trás de mim, Satanás! Porque está ‘Adorarás", "“Para trás de mim, Satanás! Porque está escrito: ‘Adorarás"],
    ["LUK", 7, 28, "Pois eu não", "Pois eu vos digo, que dentre os nascidos de mulheres, não"],
    ["LUK", 7, 28, "há profeta mas o menor", "há profeta maior que João, o Batista; mas o menor"],
    ["LUK", 9, 56, "salvá-las\\. E salvá-las\\.” no início do versículo foram", "salvá-las”. E foram"],
    ["LUK", 14, 4, "tomando aquele homem,(?! curou)", "tomando aquele homem, curou-o, e o despediu."],
    ["LUK", 14, 5, "(?<!jumento )ou boi que caiu", "E ele, respondendo-lhes, disse: “Qual de vós será o que, tendo um jumento ou boi que caiu"],
    ["JOH", 16, 14, "receberá do \\[o\\]", "receberá do [que é] meu, e [o]"],
];

/** Ligações com o grego refeitas palavra a palavra nos versículos que ganharam texto ou mudaram de ordem. */
const LIGACOES = {
  "LUK 12:30": [2, 0, 1, 4, 5, 6, 7, "seeks for", 14, 9, "", 11, 12, 13, 15, 16],
  "JOH 4:12": [0, 2, 3, 1, 5, 7, 6, 8, 9, 11, 10, 12, 13, "", 17, "of", 15, "drank", "and", "the", 22, 21, 23, "the", "livestock", 24],
  "JOH 5:20": [1, 0, 2, 3, 4, 5, 6, 9, 8, 7, 12, 15, 13, 14, 19, 21, 17, 16, 18, 22, 24, 26],
  "JOH 9:32": [3, 1, "age", "never", 7, 8, 11, 9, 13, 16, "born"],
  "JOH 13:29": [1, 0, "were thinking", "since", "the", "money bag", 6, 7, 5, 15, "is saying", 11, 14, 9, 13, 15, "need of", "we have", 19, 20, 21, 22, 14, 28, "", 25, "he may give"],
  "JOH 13:37": [1, 2, "", 0, 3, 4, "why", 6, 7, 8, 9, 10, 14, 16, 15, "for", 12, "I will lay down"],
  "JOH 18:40": ["They cried out", 0, 2, 1, 5, 7, 6, 8, 3, 10, 13, 11, "", 12, "an insurrectionist"],
  "JOH 21:12": [1, 2, "", 0, 3, "do have breakfast", 6, 5, 9, 7, 8, "to ask", 10, 14, 12, 13, 15, 16, 18, 19, 17],
  "MAR 12:36": [2, 0, 3, 4, 5, "", 6, "", 7, 10, 8, 9, 11, 13, 12, 14, 16, 18, 17, 19, 20, 22, "", 24, 23, 26, 27, 29, 28],
  "LUK 4:8": [0, 2, "", 1, 3, 4, 5, 6, 8, 9, 12, 10, 15, 14, 17, 16, 13, 18, 21, 19, 22],
  "LUK 7:28": [3, 0, 2, 13, 5, 7, 9, 12, 16, 17, 10, 11, 19, 18, 20, 21, "", 22, 23, 24, 26, 28, 25],
  "LUK 9:56": [1, 0, 2, 3, 4, 5, 6, 10, 12, 8, 13, 16, 18, 19, 20, 21, 22],
  "LUK 14:4": [0, 1, 3, 4, 6, 9, 10, 11, 13],
  "LUK 14:5": [0, 2, "", 3, 4, 5, 7, 13, 14, 15, 18, 19, 17, "also", 22, 25, 24, 23, 20, "", "day", "", 21],
  "JOH 16:14": [0, 1, 2, 3, 5, 6, 8, 4, 9, 11, 13],
  "LUK 11:34": [0, 1, 2, 3, 4, 5, 6, "When", 8, "the", 10, 16, 12, "may be", 13, 14, 15, 17, 9, "light", "is", "when", 22, 25, "it may be", 26, 28, 30, 29, 32],
};

const gravar = process.argv.includes("--gravar");
let mudados = 0;
for (const nome of readdirSync(new URL("biblia/", raiz)).filter((n) => /^[1-3A-Z]{3}\.json$/.test(n))) {
  const caminho = new URL(`biblia/${nome}`, raiz);
  const caminhoOriginal = new URL(`estudo/original/${nome}`, raiz);
  const livro = JSON.parse(readFileSync(caminho, "utf8"));
  const original = JSON.parse(readFileSync(caminhoOriginal, "utf8"));
  let mexeu = false;
  const id = nome.slice(0, 3);
  // Nesta edição, Marcos 5:19 vinha emendado no 18, e Atos 28:29 vinha em branco.
  if (id === "MAR" && !livro[4][18]) {
    const corte = livro[4][17].indexOf("Porém Jesus não lhe permitiu");
    [livro[4][17], livro[4][18]] = [livro[4][17].slice(0, corte).trim(), livro[4][17].slice(corte)];
    mexeu = true;
  }
  // Lucas 21:1 veio cortado ("E [do Templo]."). O texto completo é o da Bíblia Livre publicada na Bíblia Online
  // (bibliaonline.com.br/blivre/lc/21), com as palavras acrescentadas entre colchetes, como no resto desta edição.
  // A ligação com o grego é refeita palavra a palavra; artigos sem par ficam sem ligação.
  if (id === "LUK" && livro[20][0] === "E [do Templo].") {
    livro[20][0] = "E [Jesus], olhando, viu os ricos lançarem suas ofertas na arca do tesouro [do Templo].";
    const l = original.ligacoes[20][0];
    // Ἀναβλέψας δὲ εἶδεν τοὺς βάλλοντας εἰς τὸ γαζοφυλάκιον τὰ δῶρα αὐτῶν πλουσίους
    [2, 0, 3, 4, 6, 9, l[6], 12, l[8], 8, 7, 5].forEach((x, i) => (l[i] = x));
    mexeu = true;
  }
  if (id === "ACT" && !livro[27][28]) {
    livro[27][28] = JSON.parse(readFileSync(new URL("estudo/jfaal/ACT.json", raiz), "utf8"))[27][28];
    mexeu = true;
  }
  for (const [b, c, v, de, para] of A_MAO) {
    if (b !== id) continue;
    const antes = livro[c - 1][v - 1];
    const depois = antes.replace(new RegExp(`(?<!\\p{L})${de}(?!\\p{L})`, "gu"), para);
    if (depois === antes) continue;
    livro[c - 1][v - 1] = depois;
    const [a, d] = [palavras(antes), palavras(depois)];
    const l = original.ligacoes[c - 1][v - 1];
    const dif = a.findIndex((x, i) => x !== d[i]);
    const p = dif < 0 ? a.length : dif;
    if (d.length < a.length) l.forEach((x, i) => typeof x === "number" && x > p && (l[i] = x - (a.length - d.length)));
    const novas = d.length - a.length;
    if (novas > 0) l.forEach((x, i) => (l[i] = typeof x === "number" && x >= p ? x + novas : x === "and five" && d[p + 1] === "cinco" ? p + 1 : x));
    mudados++;
    mexeu = true;
  }
  for (const [ref, l] of Object.entries(LIGACOES)) {
    const [b, c, v] = ref.split(/[ :]/);
    if (b !== id || JSON.stringify(original.ligacoes[c - 1][v - 1]) === JSON.stringify(l)) continue;
    original.ligacoes[c - 1][v - 1] = l;
    mexeu = true;
  }
  livro.forEach((cap, c) =>
    cap.forEach((texto, v) => {
      const { t, tiradas } = corrigir(texto);
      if (!texto) console.log(`VAZIO ${nome} ${c + 1}:${v + 1}`);
      if (t === texto) return;
      mexeu = true;
      mudados++;
      if (tiradas.length) console.log(`${nome} ${c + 1}:${v + 1} ${texto}`);
      cap[v] = t;
      // O palavra por palavra guarda a posição no versículo; sem a palavra repetida, as seguintes recuam.
      const l = original.ligacoes[c][v];
      for (const p of tiradas) l.forEach((x, i) => typeof x === "number" && x >= p && (l[i] = x - 1));
      if (palavras(t).length !== palavras(texto).length - tiradas.length) throw new Error(`${nome} ${c + 1}:${v + 1}`);
    }),
  );
  // Uma palavra que saiu do versículo deixa de ter ligação.
  original.ligacoes.forEach((cap, c) => cap.forEach((l, v) => {
    const total = palavras(livro[c][v]).length;
    l.forEach((x, i) => typeof x === "number" && x >= total && (l[i] = ""));
  }));
  if (gravar && mexeu) {
    writeFileSync(caminho, JSON.stringify(livro));
    writeFileSync(caminhoOriginal, JSON.stringify(original));
  }
}

// As outras duas: erros conferidos e a grafia do acordo ortográfico ("Judéia", "dêem").
const OUTRAS = {
  jfaal: [["EXO", 34, 14, "prostará", "prostrará"]],
  nbv: [
    ["1SA", 31, 3, "agravouse", "agravou-se"], ["1SA", 31, 4, "atravesseme", "atravesse-me"], ["2SA", 12, 20, "penteouse", "penteou-se"],
    ["DEU", 2, 33, "entregouo", "entregou-o"], ["GEN", 19, 17, "arriscamse", "arriscam-se"], ["NEH", 12, 30, "consagraramse", "consagraram-se"],
    ["PSA", 51, 2, "Purifiqueme", "Purifique-me"], ["LEV", 11, 42, "quatros", "quatro"], ["MAT", 14, 19, "cincos", "cinco"],
    ["NUM", 13, 15, "Güel", "Guel"],
  ],
};
const acordo = (t) => t
  .replace(/éi(as?)(?!\p{L})/gu, "ei$1")
  .replace(/ói(as?)(?!\p{L})/gu, "oi$1")
  .replace(/êem(?!\p{L})/gu, "eem")
  .replace(/(?<!\p{L})(p)êl(os?)(?!\p{L})/giu, "$1el$2")
  .replace(/([qg])ü/gu, "$1u");
for (const [pasta, lista] of Object.entries(OUTRAS)) {
  let n = 0;
  for (const nome of readdirSync(new URL(`estudo/${pasta}/`, raiz))) {
    const caminho = new URL(`estudo/${pasta}/${nome}`, raiz);
    const livro = JSON.parse(readFileSync(caminho, "utf8"));
    const antes = n;
    livro.forEach((cap, c) => cap.forEach((t, v) => {
      let novo = acordo(t);
      for (const [b, bc, bv, de, para] of lista) if (`${b}.json` === nome && bc === c + 1 && bv === v + 1) novo = novo.replace(de, para);
      if (novo !== t) n++;
      cap[v] = novo;
    }));
    if (gravar && n > antes) writeFileSync(caminho, JSON.stringify(livro));
  }
  console.log(`${pasta}: ${n} versículos`);
}
console.log(`${mudados} versículos ${gravar ? "corrigidos" : "a corrigir"}`);
