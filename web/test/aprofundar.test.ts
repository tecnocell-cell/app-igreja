import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { COM_ESTUDO, DEUTEROCANONICOS, DEUTEROCANONICOS_COM_ESTUDO, emDuplas, type EstudoAprofundado } from "../src/aprofundar";
import { livroExato, livros, nomeDoLivro, type Capitulos, type Local } from "../src/biblia";
import { gravuras } from "../src/gravuras";
import { localDoTrecho, localNoLivro } from "../src/panorama";
import { separarTrechos } from "../src/referenciasDoPanorama";

const publico = new URL("../public/", import.meta.url);
const ler = <T>(caminho: string): T => JSON.parse(readFileSync(new URL(caminho, publico), "utf8"));

function existe(local: Local | undefined, rotulo: string) {
  assert.ok(local, rotulo);
  const versos = ler<Capitulos>(`biblia/${local.livro}.json`)[local.capitulo - 1];
  assert.ok(versos, rotulo);
  if (local.de) assert.ok(local.de <= versos.length, rotulo);
  if (local.ate && local.ate !== Infinity) assert.ok(local.ate >= local.de! && local.ate <= versos.length, rotulo);
}

test("a lista de livros com estudo é a mesma dos arquivos", () => {
  assert.deepEqual(readdirSync(new URL("estudo/aprofundar/", publico)).map((n) => n.replace(".json", "")).sort(), [...COM_ESTUDO, ...DEUTEROCANONICOS_COM_ESTUDO].sort());
});

test("os blocos de leitura vizinhos vão de dois em dois, sem mudar a ordem nem perder nenhum", () => {
  for (const id of [...COM_ESTUDO, ...DEUTEROCANONICOS_COM_ESTUDO])
    for (const { blocos } of ler<EstudoAprofundado>(`estudo/aprofundar/${id}.json`).paginas) {
      const grupos = emDuplas(blocos);
      assert.deepEqual(grupos.flat(), blocos);
      for (const g of grupos) {
        assert.ok(g.length <= 2);
        if (g.length === 2) for (const b of g) assert.ok(["texto", "nota", "passos", "linha"].includes(b.tipo));
      }
    }
});

test("os deuterocanônicos ficam à parte dos 66", () => {
  assert.equal(COM_ESTUDO.length, 66);
  assert.equal(Object.keys(DEUTEROCANONICOS).length, 7);
  for (const [id, { nome }] of Object.entries(DEUTEROCANONICOS)) {
    assert.ok(!COM_ESTUDO.includes(id) && !livros.some((l) => l.id === id), id);
    assert.equal(livroExato(nome), undefined, `${nome} abriria outro livro`);
  }
});

for (const id of [...COM_ESTUDO, ...DEUTEROCANONICOS_COM_ESTUDO]) {
  const aParte = DEUTEROCANONICOS[id];
  // O livro à parte não está na Bíblia do app: só dá para conferir o capítulo, e a referência é sempre só dele.
  const existeNoLivro = (ref: string, rotulo: string) => {
    if (!aParte) return existe(localNoLivro(id, ref), rotulo);
    const [de, ate = de] = ref.split("-").map(Number);
    assert.ok(/^\d+(-\d+)?$/.test(ref) && de! >= 1 && de! <= ate! && ate! <= aParte.capitulos, rotulo);
  };
  test(`${aParte?.nome ?? nomeDoLivro(id)}: cinco páginas, referências que existem e fontes em tudo que vem de fora da Bíblia`, () => {
    const estudo = ler<EstudoAprofundado>(`estudo/aprofundar/${id}.json`);
    assert.ok(estudo.paginas.length >= 5);
    const usadas = new Set<number>();
    for (const [n, pagina] of estudo.paginas.entries()) {
      const onde = `${id} página ${n + 1}`;
      assert.ok(pagina.objetivo && pagina.blocos.some((b) => b.tipo === "perguntas"), onde);
      const conferir = (texto: string) => {
        for (const t of separarTrechos(texto, aParte ? undefined : id)) if (t.referencia) existe(localDoTrecho(t.referencia), `${onde}: ${t.referencia}`);
      };
      for (const b of pagina.blocos) {
        if (b.tipo === "texto") b.paragrafos.forEach(conferir);
        if (b.tipo === "verso") existe(localDoTrecho(b.ref), `${onde}: ${b.ref}`);
        if (b.tipo === "gravura") assert.ok(gravuras[b.de], `${onde}: gravura ${b.de}`);
        if (b.tipo === "cena") {
          assert.ok(existsSync(new URL(`estudo/cenas/${b.de}.svg`, publico)), `${onde}: cena ${b.de}`);
          existeNoLivro(b.ref, `${onde}: ${b.ref}`);
        }
        if (b.tipo === "tabela") {
          for (const l of b.linhas) assert.equal(l.length, b.colunas.length, `${onde}: ${b.titulo}`);
          [b.titulo, ...b.linhas.flat()].forEach(conferir);
        }
        if (b.tipo === "passos") {
          for (const i of b.itens) {
            if (i.ref) existeNoLivro(i.ref, `${onde}: ${i.ref}`);
            conferir(i.texto);
          }
        }
        if (b.tipo === "linha") for (const i of b.itens) if (i.ref) existeNoLivro(i.ref, `${onde}: ${i.ref}`);
        if (b.tipo === "mapa") {
          const [oeste, sul, leste, norte] = b.area;
          for (const [lon, lat] of [...b.lugares.map((l) => l.em), ...b.rotas.flatMap((r) => r.pontos)]) assert.ok(lon > oeste && lon < leste && lat > sul && lat < norte, `${onde}: ${lon}, ${lat}`);
        }
        if (b.tipo === "perguntas") for (const i of b.itens) [i.pergunta, i.resposta].forEach(conferir);
        if (b.tipo === "nota") {
          conferir(b.texto);
          if (b.marca !== "tradicao") assert.ok(b.fontes?.length, `${onde}: ${b.titulo} sem fonte`);
          b.fontes?.forEach((f) => usadas.add(f));
        }
      }
    }
    assert.deepEqual([...usadas].sort((a, b) => a - b), estudo.fontes.map((_, i) => i + 1), "cada fonte é usada, e cada número existe");
  });
}
