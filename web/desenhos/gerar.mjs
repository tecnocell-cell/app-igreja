// Desenha as cenas do estudo aprofundado: node web/desenhos/gerar.mjs
import { writeFileSync } from "node:fs";
import { cenas } from "./genesis.mjs";

for (const [nome, desenhar] of Object.entries(cenas)) writeFileSync(new URL(`../public/estudo/cenas/${nome}.svg`, import.meta.url), desenhar());
