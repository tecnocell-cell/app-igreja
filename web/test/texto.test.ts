import assert from "node:assert/strict";
import { test } from "node:test";
import { separarReferencias } from "../src/biblia";
import { hifenizar } from "../src/silabas";
import { separarBlocos } from "../src/TextoFormatado";

test("reconhece subtítulo, citação e linha de apresentação, sem perder texto", () => {
  const texto = `A geometria da cruz (Mt 22:37): o amor a Deus e ao próximo.

Leitura Base — 1 João 4:20
"Quem não ama o seu irmão, a quem vê, não pode amar a Deus."

Chegou às 19:30. Depois disse: vamos.
1) Colhemos o que plantamos: quem semeia.`;
  const blocos = separarBlocos(texto);
  assert.deepEqual(blocos.map((b) => [b.tipo, "chamada" in b ? b.chamada : ""]), [
    ["paragrafo", "A geometria da cruz (Mt 22:37):"],
    ["titulo", ""],
    ["citacao", ""],
    ["paragrafo", ""],
    ["paragrafo", "1) Colhemos o que plantamos:"],
  ]);
  const junto = blocos.map((b) => ("chamada" in b ? b.chamada : "") + b.texto).join("\n");
  assert.equal(junto, texto.replace(/\n+/g, "\n"));
});

test("separa sílabas para justificar, sem mudar as letras", () => {
  const ver = (s: string) => hifenizar(s).replaceAll("\u00AD", "-");
  assert.equal(ver("Frequentemente"), "Fre-quen-te-mente");
  assert.equal(ver("espiritualidade caminham carregar nascimento"), "es-pi-ri-tua-li-dade ca-mi-nham car-re-gar nas-ci-mento");
  assert.equal(ver("coração templo fé"), "co-ra-ção tem-plo fé");
});

test("separa várias referências de um tópico", () => {
  const ler = (s: string) => separarReferencias(s).map((r) => [r.rotulo, r.referencia]);
  assert.deepEqual(ler("Tiago 4:11-12 e Tiago 3:9-10"), [["Tiago 4:11-12", "Tiago 4:11-12"], ["Tiago 3:9-10", "Tiago 3:9-10"]]);
  assert.deepEqual(ler("Êxodo 30:17-21 e 38:8"), [["Êxodo 30:17-21", "Êxodo 30:17-21"], ["Êxodo 38:8", "Êxodo 38:8"]]);
  assert.deepEqual(ler("Salmo 95 e Hebreus 3–4"), [["Salmo 95", "Salmo 95"], ["Hebreus 3–4", "Hebreus 3"]]);
  assert.deepEqual(ler("Salmo 51:1-2, 10"), [["Salmo 51:1-2, 10", "Salmo 51:1-2"]]);
  assert.deepEqual(ler("Jo 3:16; Rm 5.8"), [["Jo 3:16", "Jo 3:16"], ["Rm 5.8", "Rm 5.8"]]);
  assert.deepEqual(ler("o texto do domingo"), [["o texto do domingo", "o texto do domingo"]]);
});
