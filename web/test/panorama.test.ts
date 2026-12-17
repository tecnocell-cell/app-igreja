import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { livros, type Capitulos, type Local } from "../src/biblia";
import { cenas } from "../src/cenas";
import { figuras } from "../src/figuras";
import { gravuras } from "../src/gravuras";
import { localDoTrecho, localNoLivro, sequencia, tempoDeLeitura, type Panorama } from "../src/panorama";

const ler = <T>(nome: string): T => JSON.parse(readFileSync(new URL(`../public/biblia/${nome}.json`, import.meta.url), "utf8"));
const panorama = ler<Panorama>("panorama");

function existe(local: Local | undefined, rotulo: string) {
  assert.ok(local, rotulo);
  const versos = ler<Capitulos>(local.livro)[local.capitulo - 1];
  assert.ok(versos, rotulo);
  if (local.de) assert.ok(local.de <= versos.length, rotulo);
  if (local.ate && local.ate !== Infinity) assert.ok(local.ate >= local.de! && local.ate <= versos.length, rotulo);
}

test("os 66 livros têm panorama completo, com referências que existem", () => {
  assert.deepEqual(Object.keys(panorama.livros), livros.map((l) => l.id));
  for (const [id, p] of Object.entries(panorama.livros)) {
    for (const campo of ["tema", "autor", "data", "estilo", "resumo", "contexto", "cristo", "pregar"] as const) assert.ok(p[campo], `${id} ${campo}`);
    assert.ok(p.versos.length >= 2, id);
    assert.ok(p.explicacao.length >= 3 && p.propositos.length >= 3, `${id} explicação`);
    assert.ok(p.linha.length >= 3 && p.linha.every((f) => f.nome && f.quando), `${id} linha`);
    for (const ref of [...p.versos, ...p.partes.map((x) => x.ref)]) existe(localNoLivro(id, ref), `${id} ${ref}`);
  }
});

test("as partes cobrem o livro inteiro, sem buraco nem repetição", () => {
  for (const [id, p] of Object.entries(panorama.livros)) {
    const capitulos = ler<Capitulos>(id);
    // Cada versículo vira um número corrido, para comparar o fim de uma parte com o começo da outra.
    const posicao = (c: number, v: number) => capitulos.slice(0, c - 1).flat().length + v;
    let esperado = 1;
    for (const { ref } of p.partes) {
      const [, c1, v1, c2, v2] = /^(\d+)(?::(\d+))?(?:-(?:(\d+):)?(\d+))?$/.exec(ref) ?? assert.fail(`${id} ${ref}`);
      const de = posicao(Number(c1), Number(v1 ?? 1));
      const capituloFinal = Number(c2 ?? (v1 ? c1 : (v2 ?? c1)));
      const ate = posicao(capituloFinal, v1 ? Number(v2 ?? v1) : capitulos[capituloFinal - 1]!.length);
      assert.equal(de, esperado, `${id} ${ref}`);
      esperado = ate + 1;
    }
    assert.equal(esperado - 1, capitulos.flat().length, id);
  }
});

test("as duas ordens passam uma vez por cada etapa, e cada livro e cada quadro está em uma só", () => {
  const ids = Object.keys(panorama.etapas).sort();
  for (const ordem of ["biblia", "fatos"] as const) assert.deepEqual(sequencia(panorama, ordem).sort(), ids);
  const etapas = sequencia(panorama, "biblia").map((id) => panorama.etapas[id]!);
  assert.deepEqual(etapas.flatMap((e) => e.livro ?? []), livros.map((l) => l.id));
  assert.deepEqual(etapas.flatMap((e) => e.quadros), panorama.quadros.map((q) => q.id));
  for (const q of panorama.quadros) assert.equal(new Set(q.itens.map((i) => i.nome)).size, q.itens.length, q.id);
});

test("toda ilustração pertence a um quadro", () => {
  for (const id of Object.keys({ ...figuras, ...cenas })) assert.ok(panorama.quadros.some((q) => q.id === id), id);
});

test("toda gravura existe e pertence a um livro ou quadro", () => {
  for (const [id, g] of Object.entries(gravuras)) {
    assert.ok(id in panorama.livros || panorama.quadros.some((q) => q.id === id), id);
    assert.ok(existsSync(new URL(`../public/gravuras/${g.arquivo}.webp`, import.meta.url)), g.arquivo);
  }
});

test("os quadros apontam para trechos que existem", () => {
  for (const q of panorama.quadros) for (const i of q.itens) if (i.ref) existe(localDoTrecho(i.ref), `${q.titulo}: ${i.ref}`);
});

test("trecho de capítulos abre no primeiro, e o tempo de leitura é arredondado", () => {
  assert.deepEqual(localDoTrecho("1 Reis 12-16"), { livro: "1KI", capitulo: 12 });
  assert.equal(tempoDeLeitura([["uma frase curta"]]), "5 min");
  assert.equal(tempoDeLeitura([[Array(180 * 75).fill("a").join(" ")]]), "1 h 15 min");
});
