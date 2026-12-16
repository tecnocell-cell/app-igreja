// Gera web/public/biblia/<LIVRO>.json (lista de capítulos, cada um uma lista de versículos)
// a partir do arquivo "vpl" da Bíblia Livre: https://ebible.org/Scriptures/porbr2018_vpl.zip
// Uso: node scripts/importar-biblia.mjs caminho/porbr2018_vpl.txt
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const origem = process.argv[2];
if (!origem) throw new Error("Informe o caminho do arquivo porbr2018_vpl.txt");

const livros = new Map();
let total = 0;
for (const linha of readFileSync(origem, "utf8").replace(/^﻿/, "").split(/\r?\n/)) {
  if (!linha.trim()) continue;
  const partes = /^([A-Z0-9]{3}) (\d+):(\d+)\s*(.*)$/.exec(linha);
  if (!partes) throw new Error(`Linha não reconhecida: ${linha.slice(0, 80)}`);
  const [, livro, capitulo, versiculo, texto] = partes;
  if (!livros.has(livro)) livros.set(livro, []);
  const capitulos = livros.get(livro);
  while (capitulos.length < Number(capitulo)) capitulos.push([]);
  const versos = capitulos[Number(capitulo) - 1];
  while (versos.length < Number(versiculo)) versos.push("");
  // A única mudança no texto é tirar espaços sobrando, como em "[palavra ] ,".
  versos[Number(versiculo) - 1] = texto.trim().replace(/\s+\]/g, "]").replace(/\]\s+([,.;:!?”’])/g, "]$1").replace(/\s{2,}/g, " ");
  total++;
}
if (livros.size !== 66) throw new Error(`Esperava 66 livros, vieram ${livros.size}`);

const destino = fileURLToPath(new URL("../web/public/biblia/", import.meta.url));
mkdirSync(destino, { recursive: true });
for (const [livro, capitulos] of livros) writeFileSync(`${destino}${livro}.json`, JSON.stringify(capitulos));
writeFileSync(
  `${destino}LICENCA.txt`,
  `Bíblia Livre
Copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles
http://sites.google.com/site/biblialivre/

Licença Creative Commons Atribuição 3.0 Brasil
http://creativecommons.org/licenses/by/3.0/br/

Texto obtido em https://ebible.org/porbr2018/ e convertido para JSON.
Foram removidos apenas espaços sobrando junto aos colchetes.
`,
);
console.log(`${livros.size} livros, ${total} versículos`);
