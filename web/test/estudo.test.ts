import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { livros, type Capitulos } from "../src/biblia";
import { destacarTermos, escreverReferencia, lerCodigo, procurar, separarPalavras, type Lexico, type Original } from "../src/estudo";

const ler = <T>(nome: string): T => JSON.parse(readFileSync(new URL(`../public/${nome}`, import.meta.url), "utf8"));

test("King James, original e referências seguem os mesmos versículos da Bíblia em português", () => {
  const lexico = ler<Lexico>("estudo/lexico.json");
  let versiculos = 0;
  for (const { id } of livros) {
    const formato = (c: unknown[][]) => c.map((v) => v.length);
    const texto = ler<Capitulos>(`biblia/${id}.json`);
    const portugues = formato(texto);
    const kjv = ler<Capitulos>(`estudo/kjv/${id}.json`);
    const original = ler<Original>(`estudo/original/${id}.json`);
    const referencias = ler<string[][][]>(`estudo/referencias/${id}.json`);
    assert.deepEqual(formato(kjv), portugues, id);
    assert.deepEqual(formato(original.capitulos), portugues, id);
    assert.deepEqual(formato(referencias), portugues, id);
    assert.ok(kjv.flat().every(Boolean), id);
    original.capitulos.forEach((capitulo, c) =>
      capitulo.forEach((verso, v) => {
        const palavras = separarPalavras(texto[c]![v]!);
        const ligacoes = original.ligacoes[c]![v]!;
        assert.ok(verso.length && verso.every((i) => lexico[original.palavras[i]![2]] ?? !original.palavras[i]![2]), id);
        assert.equal(ligacoes.length, verso.length);
        for (const l of ligacoes) assert.ok(typeof l === "string" || palavras[l], `${id} ${c + 1}:${v + 1}`);
      }),
    );
    for (const codigo of referencias.flat(2)) assert.ok(lerCodigo(codigo).de > 0, codigo);
    versiculos += kjv.flat().length;
  }
  assert.equal(versiculos, 31_102);
  assert.ok(lexico.G0026![2].includes("amor"));
  assert.ok(lexico.H7965![2].includes("paz"));
});

test("cada palavra original aponta para a sua tradução no versículo", () => {
  const { palavras, capitulos, ligacoes } = ler<Original>("estudo/original/JOH.json");
  const texto = separarPalavras(ler<Capitulos>("biblia/JOH.json")[2]![15]!);
  const ligadas = Object.fromEntries(capitulos[2]![15]!.map((i, p) => [palavras[i]![1], texto[ligacoes[2]![15]![p] as number]]));
  assert.deepEqual([ligadas["ēgapēsen"], ligadas.theos, ligadas["apolētai"], ligadas["zōēn"]], ["amou", "Deus", "pereça", "vida"]);
});

test("passagens ligadas viram referências em português", () => {
  assert.equal(escreverReferencia(lerCodigo("1JO 4:9-10")), "1 João 4:9-10");
  assert.equal(escreverReferencia(lerCodigo("ROM 5:8")), "Romanos 5:8");
});

const biblia = [{ livro: "JOH", capitulos: [["O amor perdoa", "Os amorreus, e a Graça de Deus", "de Deus, graça"]] }];
const numeros = (busca: string) => procurar(biblia, busca).achados.map((a) => a.de);

test("a busca acha palavras inteiras, sem acento e em qualquer ordem", () => {
  assert.deepEqual(numeros("amor"), [1]);
  assert.deepEqual(numeros("deus graca"), [2, 3]);
  assert.deepEqual(numeros('"graça de deus"'), [2]);
  assert.deepEqual(numeros("perdo"), [1]);
  assert.deepEqual(numeros("?!"), []);
});

test("o resultado marca só o que foi procurado", () => {
  const marcados = (texto: string, termo: string) => destacarTermos(texto, [termo]).filter((p) => p.achado).map((p) => p.texto);
  assert.deepEqual(marcados("Amor e amorreus", "amor"), ["Amor"]);
  assert.deepEqual(marcados("Perdoa e perdoai", "perdo"), ["Perdoa", "perdoai"]);
});
