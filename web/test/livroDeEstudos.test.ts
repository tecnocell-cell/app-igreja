import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { livros, nomeDoLivro, type Capitulos } from "../src/biblia";
import { CAPITULOS, type CapituloDoLivro } from "../src/livroDeEstudos";
import { localDoTrecho, type Panorama } from "../src/panorama";
import { separarTrechos } from "../src/referenciasDoPanorama";

const publico = new URL("../public/", import.meta.url);
const ler = <T>(caminho: string): T => JSON.parse(readFileSync(new URL(caminho, publico), "utf8"));
const panorama = ler<Panorama>("biblia/panorama.json");

/** O que cada período tem de aproveitar: quadros do app, páginas do e-book e itens dos textos dele. */
const NADA_SE_PERDE: Record<string, { quadros: string[]; paginas: string[]; textos: string[]; cenas: string[] }> = {
  comecos: {
    quadros: ["historia", "criacao", "arca", "nacoes", "adao"],
    paginas: ["p21", "p22", "p24-topo", "p25", "p26"],
    textos: ["GEN abertura", "GEN jesus", ...[0, 1, 2, 3, 4].map((i) => `GEN temas ${i}`), ...[0, 1, 2].map((i) => `GEN personagens ${i}`)],
    cenas: ["GEN-luz", "GEN-jardim", "GEN-arca", "GEN-babel"],
  },
  patriarcas: {
    quadros: ["patriarcas", "tribos", "moria", "jose", "povo", "amigos", "respostas-jo"],
    paginas: ["p24-topo", "p27", "p28", "p29", "p96"],
    textos: ["JOB abertura", "JOB jesus", ...[5, 6, 7, 8].map((i) => `GEN temas ${i}`), ...[3, 4, 5, 6, 7, 8].map((i) => `GEN personagens ${i}`), ...Array.from({ length: 9 }, (_, i) => `JOB temas ${i}`)],
    cenas: ["GEN-estrelas", "GEN-escada", "GEN-vendido", "GEN-celeiros", "GEN-abraco", "JOB-oferta", "JOB-noticias", "JOB-amigos", "JOB-redemoinho", "JOB-criacao", "JOB-restaurado"],
  },
  egito: {
    quadros: ["pragas", "deserto", "tabernaculo", "leis", "moises", "pascoa", "ofertas", "festas", "censos", "discursos", "ouve", "refugio"],
    paginas: ["p32", "p33", "p34", "p35", "p36", "p37", "p38", "p39", "p40", "p42", "p44", "p45", "p46-topo", "p49", "p52-topo"],
    textos: [
      ...["EXO", "LEV", "NUM", "DEU"].flatMap((l) => [`${l} abertura`, `${l} jesus`]),
      ...Object.entries({ "EXO temas": 9, "LEV temas": 9, "LEV personagens": 6, "NUM temas": 7, "DEU temas": 11, "DEU personagens": 1 }).flatMap(([t, n]) => Array.from({ length: n }, (_, i) => `${t} ${i}`)),
    ],
    cenas: [
      ...["tijolos", "sarca", "pascoa", "mar", "mana", "sinai", "planta", "nuvem", "tabuas"].map((c) => `EXO-${c}`), ...["altar", "uncao", "bode", "cabanas", "espigas", "pombinhos"].map((c) => `LEV-${c}`),
      ...["acampamento", "uvas", "serpente", "jumenta", "filhas", "bencao"].map((c) => `NUM-${c}`), ...["fala", "familia", "feixe", "terraco", "montes", "nebo", "josue"].map((c) => `DEU-${c}`),
    ],
  },
  conquista: {
    quadros: ["refugio"],
    paginas: ["p54", "p56"],
    textos: ["JOS abertura", "JOS jesus", ...Array.from({ length: 8 }, (_, i) => `JOS temas ${i}`)],
    cenas: ["jordao", "raabe", "pedras", "jerico", "calebe", "carvalho"].map((c) => `JOS-${c}`),
  },
  juizes: {
    quadros: ["ciclo", "juizes", "resgate", "mulheres"],
    paginas: ["p59"],
    textos: ["JDG abertura", "JDG jesus", "RUT abertura", "RUT jesus", ...Array.from({ length: 8 }, (_, i) => `JDG temas ${i}`), ...Array.from({ length: 7 }, (_, i) => `RUT temas ${i}`)],
    cenas: [...["ciclo", "colunas", "debora", "portas", "tochas", "velo"].map((c) => `JDG-${c}`), ...["caminho", "campo", "eira", "obede", "sandalia"].map((c) => `RUT-${c}`)],
  },
};

function conferir(referencia: string) {
  const local = localDoTrecho(referencia);
  assert.ok(local, referencia);
  const versos = ler<Capitulos>(`biblia/${local.livro}.json`)[local.capitulo - 1];
  assert.ok(versos, referencia);
  if (local.de) assert.ok(local.de <= versos.length, referencia);
  if (local.ate && local.ate !== Infinity) assert.ok(local.ate >= local.de! && local.ate <= versos.length, referencia);
}

test("cada capítulo tem arquivo e é um período do panorama", () => {
  assert.deepEqual(readdirSync(new URL("estudo/livro/", publico)).sort(), CAPITULOS.map((c) => `${c.id}.json`).sort());
  for (const c of CAPITULOS) {
    assert.ok(panorama.ordens.fatos.some((p) => p.titulo === c.parte), c.parte);
    assert.ok(NADA_SE_PERDE[c.id], c.id);
    for (const l of c.livros) assert.ok(livros.some((x) => x.id === l), l);
  }
});

for (const { id, titulo } of CAPITULOS) {
  const capitulo = ler<CapituloDoLivro>(`estudo/livro/${id}.json`);
  const blocos = capitulo.paginas.flatMap((p) => p.blocos);

  test(`${titulo}: nada do material se perdeu`, () => {
    const usa = {
      quadros: blocos.flatMap((b) => (b.tipo === "quadro" ? b.id : [])),
      paginas: blocos.flatMap((b) => (b.tipo === "ebook" ? b.paginas : [])),
      textos: blocos.flatMap((b) => (b.tipo !== "ebook-texto" ? [] : b.itens ? b.itens.map((i) => `${b.livro} ${b.parte} ${i}`) : `${b.livro} ${b.parte}`)),
      cenas: blocos.flatMap((b) => (b.tipo === "cena" ? b.de : b.tipo === "dias" ? b.itens.map((i) => i.de) : [])),
    };
    for (const [tipo, lista] of Object.entries(NADA_SE_PERDE[id]!)) for (const item of lista) assert.ok(usa[tipo as keyof typeof usa].includes(item), `${tipo}: ${item}`);
    for (const q of usa.quadros) assert.ok(panorama.quadros.some((x) => x.id === q), q);
    for (const c of usa.cenas) assert.ok(existsSync(new URL(`estudo/cenas/${c}.svg`, publico)), c);
  });

  test(`${titulo}: referências que existem, perguntas em toda página e fontes em tudo que vem de fora da Bíblia`, () => {
    const usadas = new Set<number>();
    let total = 0;
    for (const p of capitulo.paginas) {
      assert.ok(livros.some((l) => l.id === p.livro) && p.objetivo, p.titulo);
      assert.ok(p.blocos.some((b) => b.tipo === "perguntas"), p.titulo);
      const percorrer = (x: unknown): void => {
        if (typeof x === "string") for (const t of separarTrechos(x, p.livro)) { if (t.referencia) { conferir(t.referencia); total++; } }
        if (Array.isArray(x)) x.forEach(percorrer);
        else if (x && typeof x === "object") {
          const o = x as Record<string, unknown>;
          // Só números: "2:8-10". Nos trechos de vários capítulos, confere o começo e o fim.
          if (typeof o.ref === "string" && /^\d+:/.test(o.ref)) {
            const dois = /^(\d+:\d+)-(\d+:\d+)$/.exec(o.ref);
            for (const r of dois ? [dois[1], dois[2]] : [o.ref]) conferir(`${nomeDoLivro(p.livro)} ${r}`);
          }
          if (o.tipo === "nota") {
            if (o.marca !== "tradicao") assert.ok((o.fontes as number[] | undefined)?.length, String(o.titulo));
            (o.fontes as number[] | undefined)?.forEach((f) => usadas.add(f));
          }
          Object.values(o).forEach(percorrer);
        }
      };
      percorrer(p.blocos);
      // Todo atalho abre uma tela que existe.
      for (const b of p.blocos) if (b.tipo === "atalhos") for (const i of b.itens) assert.match(i.para, /^\/panorama\/(genealogia(\?p=\d+)?|(aprofundar|mapas)\/[A-Z0-9]{3}(\?p=\d+)?)$/);
      for (const b of p.blocos) if (b.tipo === "leitura") [...b.refs, ...(b.resto ?? [])].forEach(conferir);
    }
    assert.ok(total > 100, String(total));
    assert.deepEqual([...usadas].sort((a, b) => a - b), capitulo.fontes.map((_, i) => i + 1));
  });
}

test("as leituras cobrem Gênesis inteiro, sem repetir capítulo entre os períodos", () => {
  const lidos = ["comecos", "patriarcas"].flatMap((id) => [...new Set(ler<CapituloDoLivro>(`estudo/livro/${id}.json`).paginas.flatMap((p) => p.blocos.flatMap((b) => (b.tipo === "leitura" ? b.refs.map((r) => localDoTrecho(r)!) : []))).filter((l) => l.livro === "GEN").map((l) => l.capitulo))].sort((a, b) => a - b));
  assert.deepEqual(lidos, Array.from({ length: 50 }, (_, i) => i + 1));
});

for (const [id, doPeriodo] of [["egito", ["EXO", "LEV", "NUM", "DEU"]], ["conquista", ["JOS"]], ["juizes", ["JDG", "RUT"]]] as const) test(`${id}: as leituras cobrem os livros inteiros, uma vez cada capítulo`, () => {
  const refs = ler<CapituloDoLivro>(`estudo/livro/${id}.json`).paginas.flatMap((p) => p.blocos.flatMap((b) => (b.tipo === "leitura" ? [...b.refs, ...(b.resto ?? [])].map((r) => localDoTrecho(r)!) : [])));
  for (const l of doPeriodo) {
    assert.deepEqual(refs.filter((r) => r.livro === l).map((r) => r.capitulo).sort((a, b) => a - b), ler<Capitulos>(`biblia/${l}.json`).map((_, i) => i + 1), l);
  }
});

test("Da criação a Babel: o texto diz sete vezes que era bom", () => {
  const bom = ler<Capitulos>("biblia/GEN.json")[0]!.filter((v) => /viu Deus .*(era|bo[am])/.test(v));
  assert.equal(bom.length, 7);
});
