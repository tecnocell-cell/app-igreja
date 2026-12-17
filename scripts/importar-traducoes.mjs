// Gera web/public/estudo/nbv e web/public/estudo/almeida, no formato e na numeração da Bíblia Livre.
// Uso: node scripts/importar-traducoes.mjs caminho/poronbv_vpl.txt pasta/ALM1911
//   Nova Bíblia Viva: https://ebible.org/Scriptures/poronbv_vpl.zip
//   Almeida de 1911: https://github.com/damarals/biblias, pasta data/canonical/ALM1911
// Rode depois de gerar-estudo.py, que apaga a pasta de estudo.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [vpl, pastaAlmeida] = process.argv.slice(2);
if (!vpl || !pastaAlmeida) throw new Error("Informe o poronbv_vpl.txt e a pasta ALM1911");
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

const numeracao = new Map(codigos.map((livro) => [livro, lerJson(`${publico}biblia/${livro}.json`).map((c) => c.length)]));

for (const [pasta, versos] of [["nbv", nbv], ["almeida", almeida]]) {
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
