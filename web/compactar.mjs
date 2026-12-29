// Deixa uma cópia .gz ao lado de cada arquivo de texto do app montado. O servidor entrega a cópia pronta,
// sem gastar tempo compactando a cada visita.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { gzip } from "node:zlib";

const compactar = promisify(gzip);
const pasta = path.join(import.meta.dirname, "dist");
const nomes = (await readdir(pasta, { recursive: true })).filter((n) => /\.(js|mjs|css|json|svg|txt)$/.test(n));
let antes = 0;
let depois = 0;
async function trabalhar() {
  for (let nome = nomes.pop(); nome; nome = nomes.pop()) {
    const dados = await readFile(path.join(pasta, nome));
    if (dados.length < 1400) continue;
    const menor = await compactar(dados, { level: 9 });
    antes += dados.length;
    depois += menor.length;
    await writeFile(path.join(pasta, `${nome}.gz`), menor);
  }
}
await Promise.all([1, 2, 3, 4].map(trabalhar));
const mb = (n) => (n / 1_048_576).toFixed(1);
console.log(`Compactado: ${mb(antes)} MB viraram ${mb(depois)} MB`);
