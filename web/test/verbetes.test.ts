import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { livros, lerReferencia, type Capitulos } from "../src/biblia";
import { procurar } from "../src/estudo";
import { localDoTrecho } from "../src/panorama";
import { separarTrechos } from "../src/referenciasDoPanorama";
import { fichaDe, fichas, formasDa } from "../src/verbetes";

const capitulos = (livro: string): Capitulos => JSON.parse(readFileSync(new URL(`../public/biblia/${livro}.json`, import.meta.url), "utf8"));

test("a busca reconhece a palavra, o plural e a pergunta, e as aspas pedem só os versículos", () => {
  for (const b of ["fariseu", "Fariseus", "o que é fariseu?", "quem eram os fariseus", "significado de fariseu"]) assert.equal(fichaDe(b)?.nome, "Fariseu", b);
  assert.equal(fichaDe("O que é um centurião?")?.nome, "Centurião");
  for (const b of ['"fariseu"', "fariseu hipócrita", "o que é", "caminho"]) assert.equal(fichaDe(b), undefined, b);
});

test("a busca com ficha acha todas as formas da palavra", () => {
  const biblia = [{ livro: "MAT", capitulos: capitulos("MAT") }];
  const { achados } = procurar(biblia, "fariseu", fichaDe("fariseu")!.formas);
  assert.ok(achados.length > procurar(biblia, "fariseu").achados.length);
  assert.ok(achados.every((a) => /fariseu/i.test(a.texto)));
});

test("a expressão junta todas as suas formas, e a palavra vizinha mantém a busca comum", () => {
  const reino = fichaDe("o que é o Reino de Deus?");
  if (!reino) return;
  assert.equal(formasDa(reino, "reino de Deus"), reino.formas);
  assert.equal(formasDa(fichaDe("reino"), "reino"), undefined);
  const { achados } = procurar([{ livro: "MAT", capitulos: capitulos("MAT") }], "reino de deus", reino.formas);
  assert.ok(achados.some((a) => /Reino dos céus/i.test(a.texto)) && achados.some((a) => /Reino de Deus/i.test(a.texto)));
});

test("nenhuma forma aparece em duas fichas nem abre um livro da Bíblia", () => {
  const formas = fichas.flatMap((f) => [...f.formas, ...(f.tambem ?? [])]);
  assert.equal(new Set(formas).size, formas.length);
  for (const f of formas) {
    assert.match(f, /^[a-z]+( [a-z]+)*$/);
    assert.equal(lerReferencia(f), undefined, f);
  }
});

for (const ficha of fichas)
  test(`ficha ${ficha.nome}: referências que existem e fonte em tudo que vem de fora da Bíblia`, () => {
    const usadas = new Set<number>();
    for (const { texto, marca, fontes } of ficha.secoes.flatMap((s) => s.itens)) {
      const referencias = separarTrechos(texto).filter((t) => t.referencia);
      assert.ok(referencias.length || (marca && fontes?.length), `sem referência nem fonte: ${texto}`);
      for (const { referencia } of referencias) {
        const local = localDoTrecho(referencia!);
        assert.ok(local && livros.some((l) => l.id === local.livro), referencia);
        const versos = capitulos(local.livro)[local.capitulo - 1];
        assert.ok(versos && (local.ate ?? local.de ?? 1) <= versos.length, referencia);
      }
      fontes?.forEach((f) => usadas.add(f));
    }
    assert.deepEqual([...usadas].sort((a, b) => a - b), ficha.fontes.map((_, i) => i + 1));
  });
