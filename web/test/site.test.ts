import assert from "node:assert/strict";
import { test } from "node:test";
import type { TipoDeBloco } from "../src/api";
import { conteudo } from "../../api/src/esquemasSite";
import { arrumarLink, linkValido, MODELOS, noticiaVazia, novoBloco, TIPOS_DE_BLOCO } from "../src/modelosDoSite";
import type { Site } from "../src/api";
import { proximoCulto } from "../src/TopoDoSite";
import { semConteudo } from "../src/SiteBlocos";
import { NOTICIAS_DO_EXEMPLO, PAGINAS_DO_EXEMPLO, SITE_DE_EXEMPLO } from "../src/exemploDoSite";
import { existsSync } from "node:fs";
import { paginasProntas } from "../../api/src/siteProntas";
import { colunasAutomaticas, completar, linksDaColuna, menuDoSite } from "../src/molduraDoSite";
import { porImagem } from "../src/modelosDoSite";
import { aparencia as esquemaDaAparencia } from "../../api/src/esquemasSite";
import { separarPartes, separarPerguntas, separarTrechos } from "../src/SiteTexto";

test("o servidor aceita todo bloco novo e todo modelo, sem mudar nada", () => {
  for (const tipo of Object.keys(TIPOS_DE_BLOCO) as TipoDeBloco[]) {
    const c = { titulo: "T", resumo: "", capa: null, blocos: [novoBloco(tipo)] };
    assert.deepEqual(conteudo.parse(c), c, tipo);
  }
  for (const m of MODELOS) {
    const c = m.criar("Título");
    assert.deepEqual(conteudo.parse(c), c, m.nome);
    assert.equal(new Set(c.blocos.map((b) => b.id)).size, c.blocos.length);
  }
  assert.ok(conteudo.parse(noticiaVazia("N")));
});

test("um bloco novo não divide listas com o anterior", () => {
  const [a, b] = [novoBloco("chamada"), novoBloco("chamada")];
  assert.ok(a.tipo === "chamada" && b.tipo === "chamada" && a.botoes !== b.botoes);
});

test("texto do site: subtítulo, lista, negrito e link; o resto é texto", () => {
  assert.deepEqual(separarPartes("## Fé\nUm\nDois\n\nTrês\n- a\n- b").map((p) => [p.tipo, p.linhas.length]), [["subtitulo", 1], ["paragrafo", 2], ["paragrafo", 1], ["lista", 2]]);
  assert.deepEqual(separarTrechos("a **b** [c](https://d.com)!"), [
    { tipo: "texto", texto: "a " }, { tipo: "forte", texto: "b" }, { tipo: "texto", texto: " " }, { tipo: "link", texto: "c", link: "https://d.com" }, { tipo: "texto", texto: "!" },
  ]);
  for (const t of ["[x](javascript:alert(1))", "<b>oi</b>", "[x](/administracao)"]) assert.ok(separarTrechos(t).every((x) => x.tipo === "texto"), t);
});

test("três perguntas com resposta viram uma lista que abre; outros subtítulos continuam como texto", () => {
  const ler = (t: string) => separarPerguntas(separarPartes(t));
  assert.equal(ler("## A?\nUm\n## B?\nDois\n\nMais\n## C?\n- x")?.length, 3);
  for (const t of ["## A?\nUm\n## B?\nDois", "Antes\n## A?\nUm\n## B?\nDois\n## C?\nTrês", "## A?\nUm\n## B\nDois\n## C?\nTrês", "## A?\n## B?\nDois\n## C?\nTrês"]) assert.equal(ler(t), undefined, t);
});

test("links digitados do jeito comum são arrumados", () => {
  assert.equal(arrumarLink("www.igreja.com.br/x"), "https://www.igreja.com.br/x");
  assert.equal(arrumarLink("a@b.com"), "mailto:a@b.com");
  assert.equal(arrumarLink("http://a.com"), "https://a.com");
  assert.equal(arrumarLink("/site/quem-somos"), "/site/quem-somos");
  assert.ok(!linkValido(arrumarLink("javascript:alert(1)")) && linkValido("mapa") && linkValido(""));
});

test("bloco sem conteúdo some do site e volta quando é preenchido", () => {
  const site = { horarios: [], eventos: [], noticias: [] } as unknown as Site;
  const cheio = { texto: { texto: "a" }, imagem_texto: { texto: "a" }, cartoes: { itens: [{ titulo: "a", texto: "", imagem: null, link: "" }] }, contribuicao: { chave: "a" }, versiculo: { texto: "a" } };
  for (const [tipo, campos] of Object.entries(cheio)) {
    const vazio = { ...novoBloco(tipo as TipoDeBloco), titulo: "Só o título", texto: "", itens: [], botoes: [] } as Parameters<typeof semConteudo>[0];
    assert.equal(semConteudo(vazio, site), true, tipo);
    assert.equal(semConteudo({ ...vazio, ...campos } as typeof vazio, site), false, tipo);
  }
});

test("as páginas que nascem no ar não têm texto por preencher", () => {
  for (const p of paginasProntas({}, ["Jovens"]).filter((x) => x.no_ar)) {
    assert.doesNotMatch(JSON.stringify(p.conteudo), /escreva aqui|conte aqui|explique|diga para|"Nome"/i, p.slug);
  }
});

test("no site de exemplo, todo bloco tem conteúdo, todo link leva a algum lugar e toda foto existe", () => {
  const todas = [...PAGINAS_DO_EXEMPLO, ...NOTICIAS_DO_EXEMPLO];
  for (const p of todas) for (const b of p.blocos) assert.equal(semConteudo(b, SITE_DE_EXEMPLO), false, `${p.slug} ${b.tipo}`);
  const texto = JSON.stringify(todas);
  for (const [, slug] of texto.matchAll(/"\/site\/([a-z-]+)"/g)) assert.ok(SITE_DE_EXEMPLO.no_ar.includes(slug!), slug);
  const fotos = new Set([...texto.matchAll(/"id":"(\/[^"]+)"/g)].map((m) => m[1]!));
  assert.ok(fotos.size > 5);
  for (const f of fotos) assert.ok(existsSync(new URL(`../public${f}`, import.meta.url)), f);
  // Os eventos do exemplo nunca estão no passado.
  for (const e of SITE_DE_EXEMPLO.eventos) assert.ok(new Date(e.inicio) > new Date(), e.titulo);
});

test("a faixa do topo diz qual é o próximo culto", () => {
  const h = [{ dia: "Domingo", hora: "18:30", nome: "Culto da família" }, { dia: "Sábado", hora: "19:00", nome: "" }, { dia: "Terça-feira", hora: "15:00", nome: "Oração" }, { dia: "Todo dia 5", hora: "20:00", nome: "" }];
  // 27/12/2026 é um domingo.
  assert.equal(proximoCulto(h, new Date(2026, 11, 27, 10, 0)), "hoje, 18h30 · Culto da família");
  assert.equal(proximoCulto(h, new Date(2026, 11, 27, 18, 30)), "terça-feira, 15h · Oração");
  assert.equal(proximoCulto(h, new Date(2026, 11, 28, 9, 0)), "amanhã, 15h · Oração");
  assert.equal(proximoCulto([h[0]!], new Date(2026, 11, 27, 20, 0)), "domingo, 18h30 · Culto da família");
  assert.equal(proximoCulto([h[3]!]), undefined);
});

test("o padrão do cabeçalho e do rodapé é o mesmo no site e no servidor", () => {
  const { tema, cor, destaque, secoes_no_menu, ...resto } = esquemaDaAparencia.parse({});
  assert.deepEqual(completar({ tema, cor, destaque, secoes_no_menu }), { tema, cor, destaque, secoes_no_menu, ...resto });
});

test("menu e rodapé: automáticos com as páginas; montados à mão, só com o que abre", () => {
  const site = SITE_DE_EXEMPLO;
  const automatico = menuDoSite(site, site.aparencia);
  assert.ok(automatico.some((i) => i.para === `/site/${site.menu[0]!.slug}`) && automatico.some((i) => i.para === "/site#cultos"));
  assert.deepEqual(colunasAutomaticas(site, site.aparencia).map((c) => c.titulo), ["A igreja", "Participe", "Visite-nos", "Horários", "Contato"]);
  const links = colunasAutomaticas(site, site.aparencia).flatMap((c) => (c.tipo === "links" ? linksDaColuna(c.itens, site) : []));
  assert.equal(links.length, automatico.length + 1);
  const slug = site.menu[0]!.slug;
  const menu = [
    { texto: "Igreja", link: "", itens: [{ texto: "Quem somos", link: `/site/${slug}` }, { texto: "Rascunho", link: "/site/nao-publicada" }] },
    { texto: "Vazio", link: "", itens: [] },
    { texto: "Rádio", link: "https://exemplo.com", itens: [] },
  ];
  assert.deepEqual(menuDoSite(site, { ...site.aparencia, menu }), [{ nome: "Igreja", itens: [{ nome: "Quem somos", para: `/site/${slug}` }] }, { nome: "Rádio", para: "https://exemplo.com" }]);
});

test("a foto escolhida em Imagens entra no lugar pedido", () => {
  const pagina = { titulo: "T", resumo: "", capa: null, blocos: [novoBloco("texto")] };
  const id = "b6f1c1de-0000-4000-8000-000000000000";
  const lado = porImagem(pagina, false, { id, lugar: "imagem_texto" });
  assert.equal(lado.conteudo.blocos.at(-1)!.id, lado.bloco);
  assert.equal(porImagem(pagina, false, { id, lugar: "capa" }).conteudo.capa?.id, id);
  assert.equal(porImagem(pagina, true, { id, lugar: "capa" }).conteudo.blocos[0]!.tipo, "capa");
  const uma = porImagem(pagina, false, { id, lugar: "galeria" }).conteudo;
  const duas = porImagem(uma, false, { id, lugar: "galeria" }).conteudo;
  assert.deepEqual([duas.blocos.length, duas.blocos[1]!.tipo === "galeria" && duas.blocos[1]!.imagens.length], [2, 2]);
  for (const c of [lado.conteudo, duas]) assert.ok(conteudo.parse(c));
});
