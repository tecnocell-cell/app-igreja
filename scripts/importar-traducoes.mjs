// Gera as pastas nbv, almeida e jfaal em web/public/estudo, no formato e na numeração da Bíblia Livre.
// Uso: node scripts/importar-traducoes.mjs caminho/poronbv_vpl.txt pasta/ALM1911 caminho/1911-JFAAtualizadaLivre.json
//   Nova Bíblia Viva: https://ebible.org/Scriptures/poronbv_vpl.zip
//   Almeida de 1911: https://github.com/damarals/biblias, pasta data/canonical/ALM1911
//   Almeida atualizada: https://github.com/BibliaJFAAL/JFAAL, pasta atualizada, commit 5d41ae97bbe1fee9c48d8a3a36404addbb149621
// Rode depois de gerar-estudo.py, que apaga a pasta de estudo.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [vpl, pastaAlmeida, arquivoJfaal] = process.argv.slice(2);
if (!vpl || !pastaAlmeida || !arquivoJfaal) throw new Error("Informe o poronbv_vpl.txt, a pasta ALM1911 e o JSON da JFAAL");
const publico = fileURLToPath(new URL("../web/public/", import.meta.url));
const estudo = `${publico}estudo/`;
const codigos = readdirSync(`${publico}biblia`).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, 3));
const lerJson = (caminho) => JSON.parse(readFileSync(caminho, "utf8"));
const limpar = (t) => t.replace(/\s+/g, " ").trim();

const nbv = new Map();
for (const linha of readFileSync(vpl, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  if (!linha.trim()) continue;
  const partes = /^([A-Z0-9]{3}) (\d+):(\d+)\s*(.*)$/.exec(linha);
  if (!partes) throw new Error(`Linha não reconhecida: ${linha.slice(0, 80)}`);
  nbv.set(`${partes[1]} ${partes[2]}:${partes[3]}`, limpar(partes[4]));
}

const CODIGO_DE = { JHN: "JOH", "1JN": "1JO", "2JN": "2JO", "3JN": "3JO", MRK: "MAR", JAS: "JAM", PHP: "PHI", EZK: "EZE", JOL: "JOE", SNG: "SOL", NAM: "NAH" };
const almeida = new Map();
for (const arquivo of readdirSync(pastaAlmeida).filter((f) => f !== "meta.json")) {
  const { code, chapters } = lerJson(`${pastaAlmeida}/${arquivo}`);
  for (const c of chapters) for (const v of c.verses) almeida.set(`${CODIGO_DE[code] ?? code} ${c.number}:${v.number}`, limpar(v.text));
}

/** Divide o texto em dois onde começa `inicio`. */
function dividir(chave, inicio) {
  const texto = almeida.get(chave);
  const corte = texto?.indexOf(inicio) ?? -1;
  if (corte < 1) throw new Error(`${chave} mudou na fonte: não achei "${inicio}"`);
  return [texto.slice(0, corte).trim(), texto.slice(corte)];
}
// A edição de 1911 numera dois trechos de outro jeito. Sem isto, os textos lado a lado ficariam desencontrados.
const [beijo, santos] = dividir("2CO 13:12", "Todos os sanctos");
almeida.set("2CO 13:14", almeida.get("2CO 13:13")).set("2CO 13:13", santos).set("2CO 13:12", beijo);
const [mau, baal] = dividir("1KI 22:53", "E serviu a Baal");
almeida.set("1KI 22:43", `${almeida.get("1KI 22:43")} ${almeida.get("1KI 22:44")}`);
for (let v = 44; v < 52; v++) almeida.set(`1KI 22:${v}`, almeida.get(`1KI 22:${v + 1}`));
almeida.set("1KI 22:52", mau).set("1KI 22:53", baal);

// Na JFAAL, atualizada com IA, estes versículos vieram cortados, com texto de outro ou com frases que não existem no
// original, ou estão fora da numeração. Neles entra o texto da Bíblia Livre. Achados comparando tamanho e palavras com
// duas traduções: erros menores podem ter passado.
const DEFEITUOSOS = `EXO 39:10;1KI 22:43;1KI 22:44;1KI 22:45;1KI 22:46;1KI 22:47;1KI 22:48;1KI 22:49;1KI 22:50;1KI 22:52;1KI 22:53;
1CH 3:6;1CH 3:9;1CH 4:34;2CH 13:1;NEH 13:22;PSA 39:13;PSA 44:18;PSA 70:3;PSA 145:13;ECC 12:4;JER 3:1;EZE 8:7;EZE 33:14;HOS 9:15;
ZEC 8:3;MAT 15:6;MAT 17:14;MAT 27:23;MAR 14:20;LUK 3:4;LUK 9:51;JOH 6:61;JOH 6:67;JOH 8:3;JOH 8:7;JOH 12:10;ACT 9:10;ACT 11:4;
ACT 24:2;1CO 12:24;2CO 2:16;2CO 13:12;GAL 2:19;2TH 2:9;1TI 2:3;1PE 1:16;1JO 3:19;REV 2:28`.split(/;\s*/);
// Os livros vêm numerados na ordem da Bíblia, que é a da tabela do app.
const ordem = [...readFileSync(new URL("../web/src/biblia.ts", import.meta.url), "utf8").matchAll(/\["([1-3A-Z]{3})", "/g)].map((m) => m[1]);
const jfaal = new Map();
for (const { nr, chapters } of lerJson(arquivoJfaal).books) {
  for (const c of chapters) for (const v of c.verses) jfaal.set(`${ordem[nr - 1]} ${v.chapter}:${v.verse}`, limpar(v.text));
}
for (const chave of DEFEITUOSOS) {
  const [, livro, c, v] = /^(\w{3}) (\d+):(\d+)$/.exec(chave);
  jfaal.set(chave, lerJson(`${publico}biblia/${livro}.json`)[c - 1][v - 1]);
}

const numeracao = new Map(codigos.map((livro) => [livro, lerJson(`${publico}biblia/${livro}.json`).map((c) => c.length)]));

for (const [pasta, versos] of [["nbv", nbv], ["almeida", almeida], ["jfaal", jfaal]]) {
  // Três capítulos têm um versículo a mais na fonte: ele continua o último, e nada do texto se perde.
  const sobras = [];
  for (const [chave, texto] of versos) {
    const [, livro, c, v] = /^(\w{3}) (\d+):(\d+)$/.exec(chave) ?? [];
    const ultimo = numeracao.get(livro)?.[c - 1];
    if (!ultimo) throw new Error(`Fora da Bíblia: ${chave}`);
    if (v <= ultimo) continue;
    versos.set(`${livro} ${c}:${ultimo}`, `${versos.get(`${livro} ${c}:${ultimo}`)} ${texto}`);
    sobras.push(chave);
  }
  const vazios = [];
  mkdirSync(`${estudo}${pasta}`, { recursive: true });
  for (const livro of codigos) {
    const capitulos = lerJson(`${publico}biblia/${livro}.json`).map((capitulo, c) =>
      capitulo.map((_, v) => {
        const chave = `${livro} ${c + 1}:${v + 1}`;
        const texto = versos.get(chave) ?? "";
        if (!texto) vazios.push(chave);
        return texto;
      }),
    );
    writeFileSync(`${estudo}${pasta}/${livro}.json`, JSON.stringify(capitulos));
  }
  console.log(pasta, versos.size, "versículos; sem texto:", vazios.join(", ") || "nenhum", "; juntados ao anterior:", sobras.join(", ") || "nenhum");
}

const arquivos = readdirSync(estudo, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "lista.json")
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll("\\", "/").split("/public/estudo/")[1].replace(/^\/+/, ""))
  .map((f) => f.replace(/\/+/g, "/"))
  .sort();
const bytes = arquivos.reduce((soma, f) => soma + statSync(estudo + f).size, 0);
writeFileSync(`${estudo}lista.json`, JSON.stringify({ bytes, arquivos }));
console.log(arquivos.length, "arquivos,", Math.round(bytes / 1e6), "MB");
