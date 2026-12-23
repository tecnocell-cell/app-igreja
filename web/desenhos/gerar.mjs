// Desenha as cenas do estudo aprofundado: node web/desenhos/gerar.mjs
import { writeFileSync } from "node:fs";
import * as genesis from "./genesis.mjs";
import * as exodo from "./exodo.mjs";
import * as levitico from "./levitico.mjs";
import * as numeros from "./numeros.mjs";
import * as deuteronomio from "./deuteronomio.mjs";
import * as josueARute from "./josue-a-rute.mjs";
import * as neemiasEEster from "./neemias-e-ester.mjs";
import * as joAProverbios from "./jo-a-proverbios.mjs";
import * as eclesiastesECanticos from "./eclesiastes-e-canticos.mjs";
import * as isaiasALamentacoes from "./isaias-a-lamentacoes.mjs";
import * as ezequielEDaniel from "./ezequiel-e-daniel.mjs";
import * as oseiasAAmos from "./oseias-a-amos.mjs";
import * as obadiasAHabacuque from "./obadias-a-habacuque.mjs";
import * as sofoniasAMalaquias from "./sofonias-a-malaquias.mjs";
import * as atos from "./atos.mjs";
import * as romanos from "./romanos.mjs";
import * as corintios from "./corintios.mjs";
import * as corintios2 from "./corintios-2.mjs";
import * as efesios from "./efesios.mjs";
import * as tessalonicenses from "./tessalonicenses.mjs";
import * as tessalonicenses2 from "./tessalonicenses-2.mjs";
import * as timoteo1 from "./timoteo-1.mjs";
import * as timoteo2 from "./timoteo-2.mjs";
import * as colossenses from "./colossenses.mjs";
import * as filipenses from "./filipenses.mjs";
import * as galatas from "./galatas.mjs";
import * as joao from "./joao.mjs";
import * as lucas from "./lucas.mjs";
import * as marcos from "./marcos.mjs";
import * as mateus from "./mateus.mjs";
import * as reis from "./reis.mjs";
import * as cronicasEEsdras from "./cronicas-e-esdras.mjs";
import * as samuel from "./samuel.mjs";
import { comSemente } from "./traco.mjs";

for (const livro of [genesis, exodo, levitico, numeros, deuteronomio, josueARute, samuel, reis, cronicasEEsdras, neemiasEEster, joAProverbios, eclesiastesECanticos, isaiasALamentacoes, ezequielEDaniel, oseiasAAmos, obadiasAHabacuque, sofoniasAMalaquias, mateus, marcos, lucas, joao, atos, romanos, corintios, corintios2, galatas, efesios, filipenses, colossenses, tessalonicenses, tessalonicenses2, timoteo1, timoteo2])
  for (const [nome, desenhar] of Object.entries(comSemente(livro.cenas))) writeFileSync(new URL(`../public/estudo/cenas/${nome}.svg`, import.meta.url), desenhar());
