import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { livros, nomeDoLivro, type Capitulos } from "../src/biblia";
import { emGrupos, LIVROS_DA_ARVORE, RAMOS, type Genealogia, type PessoaDaArvore, type Ramo } from "../src/genealogia";
import { localDoTrecho } from "../src/panorama";
import { separarTrechos } from "../src/referenciasDoPanorama";

const publico = new URL("../public/", import.meta.url);
const ler = <T>(caminho: string): T => JSON.parse(readFileSync(new URL(caminho, publico), "utf8"));
const arvore = ler<Genealogia>("estudo/genealogia.json");
const versos = (livro: string, capitulo: number, de: number, ate: number) => ler<Capitulos>(`biblia/${livro}.json`)[capitulo - 1]!.slice(de - 1, ate);
const r = arvore.ramos;
const tronco = [...r.adao, ...r.sem, ...r.isaque];
const formas = (p: PessoaDaArvore) => [p.nome, ...(p.tambem?.split(" ou ") ?? [])];
const mesmos = (nomes: string[], pessoas: PessoaDaArvore[], lista: string) => {
  assert.equal(nomes.length, pessoas.length, lista);
  nomes.forEach((n, i) => assert.ok(formas(pessoas[i]!).includes(n), `${lista}: ${n}, na árvore ${pessoas[i]!.nome}`));
};

test("Lucas 3: todos os nomes, na ordem, de José até Adão", () => {
  const nomes = [...versos("LUK", 3, 23, 38).join(" ").matchAll(/[Ff]ilho\]? de (\p{Lu}\p{L}+)/gu)].map((m) => m[1]!);
  const lista = [...tronco, ...r["maria-reis"], ...r["maria-exilio"]].reverse();
  // A lista de Lucas traz José no lugar em que a árvore põe Maria.
  assert.equal(lista[0]!.nome, "Maria");
  assert.equal(nomes[0], "José");
  mesmos(nomes.slice(1), lista.slice(1), "Lucas 3");
  assert.equal(lista.length, 75);
});

test("Salatiel e Zorobabel abrem as duas listas depois do exílio", () => {
  const [jose, maria] = [r["jose-exilio"], r["maria-exilio"]].map((l) => l.map((p) => p.nome));
  assert.deepEqual(jose!.slice(0, 3), ["Salatiel", "Zorobabel", "Abiúde"]);
  assert.deepEqual(maria!.slice(0, 3), ["Salatiel", "Zorobabel", "Ressa"]);
  assert.deepEqual([r["jose-reis"].at(-1)!.nome, r["maria-reis"].at(-1)!.nome], ["Jeconias", "Neri"]);
  assert.deepEqual([...r["jose-exilio"], ...r["maria-exilio"]].flatMap((p) => p.filiacao ?? []), ["filho de Jeconias", "pai de Abiúde", "filho de Neri", "pai de Ressa"]);
});

test("Mateus 1: todos os nomes, na ordem; os quatro reis a mais levam a etiqueta", () => {
  const texto = versos("MAT", 1, 2, 16).join(" ");
  const nomes = [...texto.matchAll(/(\p{Lu}\p{L}+) gerou/gu)].map((m) => m[1]!);
  const seguidos = nomes.filter((n, i) => n !== nomes[i - 1]);
  const lista = [...tronco.slice(tronco.findIndex((p) => p.nome === "Abraão")), ...r["jose-reis"], ...r["jose-exilio"]];
  const fora = lista.filter((p) => p.etiqueta);
  assert.deepEqual(fora.map((p) => p.nome), ["Acazias", "Joás", "Amazias", "Jeoaquim"]);
  mesmos([...seguidos, "José"], lista.filter((p) => !p.etiqueta), "Mateus 1");
});

test("1 Crônicas 3: a linha dos reis, de Salomão a Jeconias", () => {
  const nomes = ["Salomão", ...[...versos("1CH", 3, 10, 14).join(" ").matchAll(/filho(?: de Salomão)? foi (\p{Lu}\p{L}+)/gu)].map((m) => m[1]!)];
  mesmos(nomes, r["jose-reis"].slice(0, nomes.length), "1 Crônicas 3");
  assert.deepEqual(r["jose-reis"].slice(nomes.length).map((p) => p.nome), ["Jeoaquim", "Jeconias"]);
});

test("a contagem segue de Adão, cada ramo continua a de Davi e nenhum endereço se repete", () => {
  for (const lista of [[...tronco, ...r["jose-reis"], ...r["jose-exilio"]], [...tronco, ...r["maria-reis"], ...r["maria-exilio"]]])
    assert.deepEqual(lista.map((p) => p.n), lista.map((_, i) => i + 1));
  assert.equal(tronco.at(-1)!.nome, "Davi");
  assert.equal(tronco.find((p) => p.nome === "Enoque")!.n, 7);
  const ids = Object.values(r).flat().map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [ramo, { pagina }] of Object.entries(RAMOS)) {
    const mostra = arvore.paginas[pagina - 1]!.blocos.some((b) => b.tipo === "pessoas" && (b.ramo === ramo || b.ao_lado === ramo));
    assert.ok(mostra, `${ramo} não está na página ${pagina}`);
    assert.deepEqual(emGrupos(r[ramo as Ramo]).flatMap((g) => g.pessoas), r[ramo as Ramo]);
  }
  assert.ok(arvore.paginas[5]!.blocos.some((b) => b.tipo === "jesus"));
});

test("as idades batem com as barras de Gênesis 11", () => {
  const barras = arvore.paginas[2]!.blocos.find((b) => b.tipo === "barras")!;
  const idade = (p: PessoaDaArvore, rotulo: string) => Number(/\d+/.exec(p.dados?.find((d) => d.nome.startsWith(rotulo))?.valor ?? "")?.[0]);
  let nasceu = 0;
  for (const i of barras.itens) {
    const p = r.sem.find((x) => x.nome === i.nome)!;
    assert.deepEqual([i.de, i.ate], [nasceu, nasceu + idade(p, "Viveu")], i.nome);
    nasceu += idade(p, "Quando nasceu");
  }
});

test("toda referência existe na Bíblia do app, toda fonte é usada e todo desenho está no lugar", () => {
  const conferir = (referencia: string) => {
    const local = localDoTrecho(referencia);
    assert.ok(local, referencia);
    const capitulo = ler<Capitulos>(`biblia/${local.livro}.json`)[local.capitulo - 1];
    assert.ok(capitulo, referencia);
    if (local.de) assert.ok(local.de <= capitulo.length && (local.ate ?? local.de) >= local.de && (local.ate ?? local.de) <= capitulo.length, referencia);
  };
  const usadas = new Set<number>();
  let total = 0;
  const percorrer = (x: unknown): void => {
    if (typeof x === "string") for (const t of separarTrechos(x)) { if (t.referencia) { conferir(t.referencia); total++; } }
    if (Array.isArray(x)) x.forEach(percorrer);
    else if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      if (typeof o.de === "string" && typeof o.ref === "string") {
        const [livro, numeros] = o.ref.split(" ");
        assert.ok(livros.some((l) => l.id === livro), o.ref);
        conferir(`${nomeDoLivro(livro!)} ${numeros}`);
        assert.ok(existsSync(new URL(`estudo/cenas/${o.de}.svg`, publico)), o.de);
      }
      if (o.tipo === "nota") {
        if (o.marca !== "tradicao") assert.ok((o.fontes as number[] | undefined)?.length, String(o.titulo));
        (o.fontes as number[] | undefined)?.forEach((f) => usadas.add(f));
      }
      Object.values(o).forEach(percorrer);
    }
  };
  percorrer(arvore);
  assert.ok(total > 300, String(total));
  assert.deepEqual([...usadas].sort((a, b) => a - b), arvore.fontes.map((_, i) => i + 1));
  for (const p of Object.values(r).flat()) assert.ok(separarTrechos(p.ref)[0]?.referencia, p.id);
  for (const id of LIVROS_DA_ARVORE) assert.ok(livros.some((l) => l.id === id));
});
