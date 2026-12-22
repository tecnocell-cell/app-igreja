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
];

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
    const p = a.findIndex((x, i) => x !== d[i]);
    if (d.length < a.length) l.forEach((x, i) => typeof x === "number" && x > p && (l[i] = x - 1));
    const novas = d.length - a.length;
    if (novas > 0) l.forEach((x, i) => (l[i] = typeof x === "number" && x >= p ? x + novas : x === "and five" && d[p + 1] === "cinco" ? p + 1 : x));
    mudados++;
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
