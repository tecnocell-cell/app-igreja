import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { criarApp } from "../src/app.js";
import { prepararSites, slugDe } from "../src/cms.js";
import { arquivoDaFoto, FOTOS_PRONTAS } from "../src/siteProntas.js";
import { abrirPglite, migrar, type Db } from "../src/db.js";
import { preencherFicha } from "./cadastro.js";

let db: Db;
let servidor: Server;
let raiz: string;
let pasta: string;
let admin = "";
let membro = "";

async function chamar(metodo: string, rota: string, corpo?: unknown, cookie = admin) {
  const r = await fetch(`${raiz}/api${rota}`, {
    method: metodo,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const json = (r.headers.get("content-type") ?? "").startsWith("application/json");
  return { status: r.status, corpo: json ? await r.json() : await r.text(), cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const visitante = (rota: string) => chamar("GET", rota, undefined, "");
const texto = (t: string) => ({ id: "a", tipo: "texto", texto: t });

before(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "cms-"));
  await writeFile(path.join(pasta, "index.html"), '<html><head><meta name="description" content="x" /><title>Pregador</title></head><body>app</body></html>');
  for (const p of ["fundos", "gravuras"]) await mkdir(path.join(pasta, p));
  for (const f of FOTOS_PRONTAS) await writeFile(path.join(pasta, arquivoDaFoto(f)), "RIFFxxxxWEBP");
  db = await abrirPglite();
  await migrar(db);
  await new Promise<void>((pronto) => {
    servidor = criarApp(db, { pastaWeb: pasta }).listen(0, "127.0.0.1", () => pronto());
  });
  raiz = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  assert.equal((await visitante("/site/inicio")).status, 404);
  assert.match(await (await fetch(`${raiz}/`)).text(), /<title>Pregador</);
  admin = (await chamar("POST", "/conta", { email: "adm@exemplo.com", senha: "12345678", igreja: "Igreja da Paz", nome: "Pr. Paulo" }, "")).cookie;
  await preencherFicha(`${raiz}/api`, admin);
  const convite = (await chamar("GET", "/igreja")).corpo.congregacoes[0].convite;
  const m = await chamar("POST", "/conta", { email: "m@exemplo.com", senha: "12345678", convite, nome: "Maria" }, "");
  await preencherFicha(`${raiz}/api`, m.cookie);
  await chamar("PATCH", `/pessoas/${m.corpo.id}`, { situacao: "ativo" });
  membro = m.cookie;
});
after(async () => {
  servidor.closeAllConnections();
  servidor.close();
  await db.close();
  await rm(pasta, { recursive: true });
});

test("endereço a partir do título", () => {
  assert.equal(slugDe("Quem Somos Nós?"), "quem-somos-nos");
  assert.equal(slugDe("Missões & Ação"), "missoes-acao");
  assert.equal(slugDe("!!!"), "pagina");
});

test("o site já nasce pronto com a igreja, sem ninguém abrir o painel, e uma vez só", async () => {
  assert.deepEqual((await visitante("/site/inicio")).corpo.blocos.map((b: { tipo: string }) => b.tipo),
    ["capa", "horarios", "imagem_texto", "cartoes", "eventos", "cartoes", "versiculo", "noticias", "chamada", "contato"]);
  // Duas telas abertas juntas não criam nada em dobro.
  const [{ corpo: lista }] = await Promise.all([chamar("GET", "/igreja/paginas"), chamar("GET", "/igreja/paginas")]);
  type Linha = { id: string; tipo: string; slug: string; no_ar: boolean };
  assert.deepEqual(lista.map((p: Linha) => [p.slug, p.no_ar]), [
    ["", true], ["quem-somos", true], ["ministerios", true], ["sua-primeira-visita", true], ["lideranca", true], ["contribua", true], ["visitante", true], ["oracao", true], ["fotos", false], ["nosso-site-esta-no-ar", true],
  ]);
  const fotos = (await chamar("GET", "/igreja/imagens")).corpo;
  assert.equal(fotos.length, FOTOS_PRONTAS.length);
  const site = (await visitante("/site")).corpo;
  assert.deepEqual(site.menu.map((m: Linha) => m.slug), ["quem-somos", "ministerios", "sua-primeira-visita", "lideranca", "contribua"]);
  assert.deepEqual(site.no_ar.toSorted(), ["contribua", "lideranca", "ministerios", "oracao", "quem-somos", "sua-primeira-visita", "visitante"]);
  assert.ok((await visitante("/site/paginas/ministerios")).corpo.blocos[0].itens.some((c: { titulo: string }) => c.titulo === "Missões"));
  // Pedir de novo só repõe o que falta e não mexe no que a igreja escreveu.
  const { rascunho } = (await chamar("GET", `/igreja/paginas/${lista[1].id}`)).corpo;
  await chamar("PUT", `/igreja/paginas/${lista[1].id}`, { conteudo: { ...rascunho, resumo: "Nosso texto" }, publicar: true });
  await chamar("DELETE", `/igreja/paginas/${lista[2].id}`);
  assert.equal((await chamar("POST", "/igreja/paginas/prontas", {})).status, 204);
  assert.equal((await visitante("/site/paginas/quem-somos")).corpo.resumo, "Nosso texto");
  assert.equal((await visitante("/site/paginas/ministerios")).status, 200);
  assert.equal((await chamar("GET", "/igreja/paginas")).corpo.length, 10);
  assert.equal((await chamar("GET", "/igreja/imagens")).corpo.length, FOTOS_PRONTAS.length);
});

test("as páginas que nasceram depois chegam a quem já tinha o site pronto, uma vez só", async () => {
  const paginas = async () => (await chamar("GET", "/igreja/paginas")).corpo as { id: string; slug: string }[];
  for (const p of await paginas()) if (["visitante", "oracao", "fotos"].includes(p.slug)) await chamar("DELETE", `/igreja/paginas/${p.id}`);
  await db.query("UPDATE igrejas SET site_versao = 5");
  await prepararSites(db, pasta);
  const slugs = (await paginas()).map((p) => p.slug);
  assert.ok(slugs.includes("visitante") && slugs.includes("oracao") && !slugs.includes("fotos"), "a que a igreja apagou não volta");
  await chamar("POST", "/igreja/paginas/prontas", {});
});

test("quando o site pronto muda, só as páginas que ninguém editou recebem o desenho novo", async () => {
  const antes = (await chamar("GET", "/igreja/paginas")).corpo as { id: string; slug: string }[];
  const fotos = antes.find((p) => p.slug === "fotos")!;
  await chamar("DELETE", `/igreja/paginas/${fotos.id}`);
  await chamar("POST", `/igreja/paginas/${antes.find((p) => p.slug === "lideranca")!.id}/tirar-do-ar`);
  await db.query(`UPDATE site_paginas SET rascunho = jsonb_set(rascunho, '{resumo}', '"antigo"'), publicado = jsonb_set(publicado, '{resumo}', '"antigo"')`);
  await db.query("UPDATE igrejas SET site_versao = 0");
  await prepararSites(db, pasta);
  assert.equal((await visitante("/site/paginas/quem-somos")).corpo.resumo, "antigo", "editada pela igreja");
  assert.notEqual((await visitante("/site/paginas/sua-primeira-visita")).corpo.resumo, "antigo");
  assert.equal((await visitante("/site/paginas/lideranca")).status, 404, "a que saiu do ar continua fora");
  assert.equal((await chamar("GET", "/igreja/paginas")).corpo.length, antes.length - 1, "a apagada não volta");
  // Já recebeu esta versão: ligar de novo não mexe em nada.
  await db.query(`UPDATE site_paginas SET publicado = jsonb_set(publicado, '{resumo}', '"fica"') WHERE slug = 'ministerios'`);
  await prepararSites(db, pasta);
  assert.equal((await visitante("/site/paginas/ministerios")).corpo.resumo, "fica");
});

test("igreja que só tinha a página inicial, da versão antiga, recebe as outras páginas e o menu", async () => {
  await db.query("CREATE TEMP TABLE guardadas AS SELECT * FROM site_paginas");
  await db.query("DELETE FROM site_paginas WHERE tipo <> 'inicio'");
  await db.query("UPDATE igrejas SET site_versao = 1");
  await prepararSites(db, pasta);
  assert.deepEqual((await visitante("/site")).corpo.menu.map((m: { slug: string }) => m.slug), ["quem-somos", "ministerios", "sua-primeira-visita", "lideranca", "contribua"]);
  assert.equal((await visitante("/site/noticias")).corpo.length, 1);
  await db.query("DELETE FROM site_paginas");
  await db.query("INSERT INTO site_paginas SELECT * FROM guardadas");
});

test("a foto antiga com cruzes sai de todas as páginas, até das que a igreja editou", async () => {
  const [{ id }] = await db.query<{ id: string }>("SELECT id FROM site_imagens WHERE nome = 'Templo com famílias chegando'") as [{ id: string }];
  await db.query("UPDATE site_imagens SET nome = 'Fundo vinho' WHERE id = $1", [id]);
  await db.query(`UPDATE site_paginas SET rascunho = jsonb_set(rascunho, '{capa}', $1::jsonb), atualizado_em = now() + interval '1 hour' WHERE slug = 'quem-somos'`, [JSON.stringify({ id, descricao: "Três cruzes no alto de um monte ao entardecer" })]);
  await db.query("UPDATE igrejas SET site_versao = 4");
  await prepararSites(db, pasta);
  const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM site_paginas WHERE strpos(coalesce(rascunho::text, '') || coalesce(publicado::text, ''), $1) > 0 OR rascunho::text LIKE '%Três cruzes%'", [id]) as [{ n: number }];
  assert.equal(n, 0);
  const [{ capa }] = await db.query<{ capa: { id: string; descricao: string } }>("SELECT rascunho->'capa' AS capa FROM site_paginas WHERE slug = 'quem-somos'") as [{ capa: { id: string; descricao: string } }];
  const fotos = await db.query<{ id: string }>("SELECT id FROM site_imagens WHERE nome IN ('Templo com famílias chegando', 'Fundo entardecer', 'Fundo vinho')");
  assert.deepEqual([fotos.length, fotos[0]!.id, capa.descricao], [1, capa.id, "Famílias chegando a um templo de portas abertas"]);
});

test("a página inicial não some; as outras podem ser apagadas e não voltam sozinhas", async () => {
  const lista = (await chamar("GET", "/igreja/paginas")).corpo;
  assert.equal((await chamar("DELETE", `/igreja/paginas/${lista[0].id}`)).status, 400);
  assert.equal((await chamar("POST", `/igreja/paginas/${lista[0].id}/tirar-do-ar`)).status, 400);
  // Os testes seguintes partem só da página inicial, sem fotos.
  for (const p of lista.slice(1)) await chamar("DELETE", `/igreja/paginas/${p.id}`);
  const { rascunho } = (await chamar("GET", `/igreja/paginas/${lista[0].id}`)).corpo;
  await chamar("PUT", `/igreja/paginas/${lista[0].id}`, { conteudo: { ...rascunho, blocos: rascunho.blocos.filter((b: { tipo: string; imagem?: object }) => !b.imagem && b.tipo !== "cartoes") }, publicar: true });
  for (const f of (await chamar("GET", "/igreja/imagens")).corpo) assert.equal((await chamar("DELETE", `/igreja/imagens/${f.id}`)).status, 204);
  assert.equal((await chamar("GET", "/igreja/paginas")).corpo.length, 1);
});

test("só o pastor presidente mexe no CMS", async () => {
  const conteudo = { titulo: "X" };
  for (const [metodo, rota, corpo] of [
    ["GET", "/igreja/paginas"], ["POST", "/igreja/paginas", { tipo: "pagina", conteudo }], ["PUT", "/igreja/aparencia", {}],
    ["GET", "/igreja/imagens"], ["POST", "/igreja/imagens", { nome: "x", dados: "AAAA" }], ["PUT", "/igreja/paginas/ordem", { ids: [] }],
    ["POST", "/igreja/paginas/prontas", {}],
  ] as const) {
    assert.equal((await chamar(metodo, rota, corpo, membro)).status, 403, rota);
    assert.equal((await chamar(metodo, rota, corpo, "")).status, 401, rota);
  }
});

test("rascunho não aparece; publicar põe no ar e no menu; mudar depois espera nova publicação", async () => {
  const criar = async (titulo: string) =>
    (await chamar("POST", "/igreja/paginas", { tipo: "pagina", no_menu: true, conteudo: { titulo, blocos: [texto("Um")] } })).corpo.id as string;
  const id = await criar("Quem somos");
  const outra = await criar("Quem somos");
  assert.equal((await chamar("GET", `/igreja/paginas/${outra}`)).corpo.slug, "quem-somos-2");
  assert.equal((await visitante("/site/paginas/quem-somos")).status, 404);
  assert.deepEqual((await visitante("/site")).corpo.menu, []);

  const salvar = (alvo: string, corpo: object) => chamar("PUT", `/igreja/paginas/${alvo}`, corpo);
  await salvar(id, { conteudo: { titulo: "Quem somos", blocos: [texto("Um")] }, publicar: true });
  await salvar(outra, { conteudo: { titulo: "Ministérios" }, slug: "ministerios", publicar: true });
  assert.equal((await visitante("/site/paginas/quem-somos")).corpo.blocos[0].texto, "Um");
  assert.deepEqual((await visitante("/site")).corpo.menu.map((m: { slug: string }) => m.slug), ["quem-somos", "ministerios"]);

  const r = await salvar(id, { conteudo: { titulo: "Quem somos", blocos: [texto("Dois")] } });
  assert.equal(r.corpo.alterada, true);
  assert.equal((await visitante("/site/paginas/quem-somos")).corpo.blocos[0].texto, "Um");

  assert.equal((await salvar(outra, { conteudo: { titulo: "M" }, slug: "quem-somos" })).status, 409);
  assert.equal((await salvar(outra, { conteudo: { titulo: "M" }, slug: "noticias" })).status, 400);
  assert.equal((await salvar(outra, { conteudo: { titulo: "M" }, slug: "Com Espaço" })).status, 400);

  await chamar("PUT", "/igreja/paginas/ordem", { ids: [outra, id] });
  assert.deepEqual((await visitante("/site")).corpo.menu.map((m: { slug: string }) => m.slug), ["ministerios", "quem-somos"]);
  await chamar("POST", `/igreja/paginas/${outra}/tirar-do-ar`);
  assert.equal((await visitante("/site/paginas/ministerios")).status, 404);
  assert.equal((await chamar("DELETE", `/igreja/paginas/${outra}`)).status, 204);
});

test("notícias: lista pública só com as publicadas, sem o texto inteiro", async () => {
  const { id } = (await chamar("POST", "/igreja/paginas", { tipo: "noticia", conteudo: { titulo: "Batismo no domingo", resumo: "Doze irmãos.", blocos: [texto("x")] } })).corpo;
  assert.deepEqual((await visitante("/site/noticias")).corpo, []);
  await chamar("PUT", `/igreja/paginas/${id}`, { conteudo: { titulo: "Batismo no domingo", resumo: "Doze irmãos." }, publicar: true });
  const [n] = (await visitante("/site/noticias")).corpo;
  assert.deepEqual(Object.keys(n).sort(), ["capa", "publicado_em", "resumo", "slug", "titulo"]);
  assert.equal((await visitante("/site/noticias/batismo-no-domingo")).status, 200);
  assert.equal((await visitante("/site/paginas/batismo-no-domingo")).status, 404);
});

test("links e vídeos perigosos não entram", async () => {
  const com = (bloco: object) => chamar("POST", "/igreja/paginas", { tipo: "pagina", conteudo: { titulo: "T", blocos: [{ id: "a", ...bloco }] } });
  const botao = (link: string) => com({ tipo: "chamada", botoes: [{ texto: "x", link }] });
  for (const ruim of ["javascript:alert(1)", "http://a.com", "//a.com", "data:text/html,x", 'https://a.com/"x', "/administracao"]) assert.equal((await botao(ruim)).status, 400, ruim);
  for (const bom of ["", "https://a.com/x?y=1", "/site", "/site/quem-somos", "/site#cultos", "mapa", "whatsapp", "mailto:a@b.com"]) assert.equal((await botao(bom)).status, 201, bom);
  for (const ruim of ["https://a.com/v", "https://youtube.com.a.com/watch?v=abcdefghijk", "https://www.youtube.com/@igreja"]) assert.equal((await com({ tipo: "video", url: ruim })).status, 400, ruim);
  for (const bom of ["https://www.youtube.com/watch?v=abcdefghijk&t=3", "https://youtu.be/abcdefghijk?si=x", "https://www.youtube.com/live/abcdefghijk"]) assert.equal((await com({ tipo: "video", url: bom })).status, 201, bom);
  assert.equal((await com({ tipo: "html", texto: "<script>" })).status, 400);
});

test("imagens: só de verdade, públicas pelo endereço, e a que está em uso não se apaga", async () => {
  const enviar = (b: Buffer) => chamar("POST", "/igreja/imagens", { nome: "templo.png", dados: b.toString("base64") });
  assert.equal((await enviar(Buffer.from("<svg onload=x>"))).status, 400);
  const { id } = (await enviar(Buffer.from("89504e470d0a1a0a0000000d49484452", "hex"))).corpo;
  const r = await fetch(`${raiz}/api/site/imagens/${id}`);
  assert.equal(r.headers.get("content-type"), "image/png");
  assert.match(r.headers.get("cache-control")!, /immutable/);
  const pagina = (await chamar("POST", "/igreja/paginas", { tipo: "pagina", conteudo: { titulo: "Fotos", capa: { id, descricao: "Templo" } } })).corpo.id;
  assert.deepEqual((await chamar("GET", "/igreja/imagens")).corpo[0].paginas, [{ id: pagina, titulo: "Fotos" }]);
  assert.equal((await chamar("PUT", `/igreja/imagens/${id}`, { nome: " Fachada " })).status, 204);
  assert.equal((await chamar("GET", "/igreja/imagens")).corpo[0].nome, "Fachada");
  assert.equal((await chamar("DELETE", `/igreja/imagens/${id}`)).status, 409);
  await chamar("DELETE", `/igreja/paginas/${pagina}`);
  assert.equal((await chamar("DELETE", `/igreja/imagens/${id}`)).status, 204);
  assert.equal((await visitante(`/site/imagens/${id}`)).status, 404);
});

test("contribuição só entra no menu do site depois de preenchida", async () => {
  const { id } = (await chamar("GET", "/igreja/paginas")).corpo.find((p: { tipo: string }) => p.tipo === "inicio");
  const { rascunho } = (await chamar("GET", `/igreja/paginas/${id}`)).corpo;
  const comPix = async (chave: string) => {
    const blocos = [...rascunho.blocos, { id: "pix", tipo: "contribuicao", titulo: "Contribua", chave }];
    assert.equal((await chamar("PUT", `/igreja/paginas/${id}`, { conteudo: { ...rascunho, blocos }, publicar: true })).status, 200);
    return (await visitante("/site")).corpo.secoes.includes("contribua");
  };
  assert.equal(await comPix(""), false);
  assert.equal(await comPix("chave"), true);
  await chamar("PUT", `/igreja/paginas/${id}`, { conteudo: rascunho, publicar: true });
});

test("aparência: tema e cores chegam ao visitante", async () => {
  assert.equal((await visitante("/site")).corpo.aparencia.tema, "assembleia");
  assert.equal((await chamar("PUT", "/igreja/aparencia", { tema: "sol", cor: "#112233" })).status, 204);
  const { aparencia } = (await visitante("/site")).corpo;
  assert.deepEqual([aparencia.tema, aparencia.cor, aparencia.destaque, aparencia.secoes_no_menu], ["sol", "#112233", "", true]);
  assert.equal((await chamar("PUT", "/igreja/aparencia", { tema: "outro" })).status, 400);
  assert.equal((await chamar("PUT", "/igreja/aparencia", { cor: "red;}" })).status, 400);
});

test("cabeçalho, menu e rodapé: cada tela salva a sua parte, e o endereço novo de uma página vai junto", async () => {
  const { id } = (await chamar("POST", "/igreja/paginas", { tipo: "pagina", conteudo: { titulo: "Coral" } })).corpo;
  const menu = [{ texto: "A igreja", link: "", itens: [{ texto: "Coral", link: "/site/coral" }] }];
  assert.equal((await chamar("PUT", "/igreja/aparencia", { menu, cabecalho: { aviso: "Congresso", botao: { texto: "Contribua", link: "/site/contribua" } } })).status, 204);
  assert.equal((await chamar("PUT", "/igreja/aparencia", { colunas: [{ tipo: "texto", titulo: "Sede", texto: "Centro" }, { tipo: "links", titulo: "Links", itens: [{ texto: "Coral", link: "/site/coral" }] }] })).status, 204);
  await chamar("PUT", `/igreja/paginas/${id}`, { conteudo: { titulo: "Coral" }, slug: "coral-jovem", publicar: true });
  const { aparencia, edita } = (await visitante("/site")).corpo;
  assert.deepEqual([aparencia.tema, aparencia.cabecalho.faixa, aparencia.cabecalho.aviso, aparencia.cabecalho.botao.texto], ["sol", true, "Congresso", "Contribua"]);
  assert.equal(aparencia.menu[0].itens[0].link, "/site/coral-jovem");
  assert.equal(aparencia.colunas[1].itens[0].link, "/site/coral-jovem");
  assert.deepEqual([(await visitante("/site")).corpo.conta, (await chamar("GET", "/site")).corpo.conta], [null, "Pr. Paulo"]);
  assert.deepEqual([edita, (await chamar("GET", "/site")).corpo.edita, (await chamar("GET", "/site", undefined, membro)).corpo.edita], [false, true, false]);
  for (const errada of [{ menu: [{ texto: "x", link: "javascript:alert(1)" }] }, { colunas: [{ tipo: "html", titulo: "" }] }, { outra: 1 }]) {
    assert.equal((await chamar("PUT", "/igreja/aparencia", errada)).status, 400);
  }
  assert.equal((await chamar("PUT", "/igreja/aparencia", { menu: null }, membro)).status, 403);
  assert.equal((await chamar("PUT", "/igreja/aparencia", { menu: null, colunas: null, cabecalho: {} })).status, 204);
});

test("quem compartilha o link vê o título e o resumo da página, sem HTML injetado", async () => {
  const { id } = (await chamar("POST", "/igreja/paginas", { tipo: "pagina", conteudo: { titulo: "Visite" } })).corpo;
  await chamar("PUT", `/igreja/paginas/${id}`, { conteudo: { titulo: 'Visite </title><script>"$&', resumo: "Venha" }, slug: "visite", publicar: true });
  const html = await (await fetch(`${raiz}/site/visite`)).text();
  assert.ok(html.includes("<title>Visite &#60;/title&#62;&#60;script&#62;&#34;$&#38; · Igreja da Paz</title>"), html);
  assert.ok(html.includes('<meta property="og:description" content="Venha" />'));
  assert.match(await (await fetch(`${raiz}/`)).text(), /<title>Igreja da Paz</);
  const nada = await fetch(`${raiz}/site/nao-existe`);
  assert.equal(nada.status, 404);
  assert.match(await nada.text(), /app/);
  // As páginas do app só dizem o nome da igreja.
  assert.match(await (await fetch(`${raiz}/biblia`)).text(), /<title>Igreja da Paz</);
});

test("uma igreja não abre nem muda as páginas da outra", async () => {
  const [outra] = await db.query<{ id: string }>("INSERT INTO igrejas (nome) VALUES ('Outra') RETURNING id");
  const [p] = await db.query<{ id: string }>(
    `INSERT INTO site_paginas (igreja_id, tipo, slug, rascunho, publicado) VALUES ($1, 'pagina', 'secreta', '{"titulo":"S"}', '{"titulo":"S"}') RETURNING id`, [outra!.id]);
  assert.equal((await visitante("/site/paginas/secreta")).status, 404);
  assert.equal((await chamar("GET", `/igreja/paginas/${p!.id}`)).status, 404);
  assert.equal((await chamar("PUT", `/igreja/paginas/${p!.id}`, { conteudo: { titulo: "X" } })).status, 404);
  assert.equal((await chamar("DELETE", `/igreja/paginas/${p!.id}`)).status, 404);
});

test("cada publicação guarda uma versão, que pode voltar, e entra no histórico", async () => {
  const { corpo: nova } = await chamar("POST", "/igreja/paginas", { tipo: "pagina", conteudo: { titulo: "Com versões", blocos: [texto("um")] }, no_menu: false });
  const rota = `/igreja/paginas/${nova.id}`;
  const salvar = (t: string, publicar: boolean, blocos: object[] = [texto(t)]) => chamar("PUT", rota, { conteudo: { titulo: "Com versões", blocos }, publicar });
  type Versao = { id: string; autor: string; no_ar: boolean };
  const versoes = async () => (await chamar("GET", `${rota}/versoes`)).corpo as Versao[];
  await salvar("rascunho", false);
  assert.deepEqual(await versoes(), []);
  await salvar("um", true);
  await salvar("um", true);
  await salvar("dois", true);
  const lista = await versoes();
  assert.deepEqual(lista.map((v) => [v.autor, v.no_ar]), [["Pr. Paulo", true], ["Pr. Paulo", false]]);
  const antiga = await chamar("GET", `${rota}/versoes/${lista[1]!.id}`);
  assert.equal(antiga.corpo.blocos[0].texto, "um");
  // Publicar de novo a antiga: só a última conta como no ar, mesmo com outra igual na lista.
  await salvar("um", true);
  assert.deepEqual((await versoes()).map((v) => v.no_ar), [true, false, false]);
  await salvar("dois", true);
  // Abrir uma versão não muda o site.
  assert.equal((await visitante("/site/paginas/com-versoes")).corpo.blocos[0].texto, "dois");

  // A imagem apagada depois sai da versão antiga.
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(20)]).toString("base64");
  const { corpo: imagem } = await chamar("POST", "/igreja/imagens", { nome: "Foto", dados: png });
  await salvar("", true, [{ id: "g", tipo: "galeria", imagens: [{ id: imagem.id, descricao: "" }] }]);
  await salvar("fim", true);
  assert.equal((await chamar("DELETE", `/igreja/imagens/${imagem.id}`)).status, 204);
  assert.deepEqual((await chamar("GET", `${rota}/versoes/${(await versoes())[1]!.id}`)).corpo.blocos[0].imagens, []);

  // Só as 30 últimas ficam, e quem não cuida do site não vê nenhuma.
  for (let i = 0; i < 32; i++) await salvar(`v${i}`, true);
  assert.equal((await versoes()).length, 30);
  assert.equal((await chamar("GET", `${rota}/versoes`, undefined, membro)).status, 403);
  await chamar("DELETE", rota);
  const historico = (await chamar("GET", "/igreja/auditoria")).corpo as { acao: string; detalhes: { pagina?: string } }[];
  assert.deepEqual([historico[0]!.acao, historico[0]!.detalhes.pagina], ["site_excluiu", "Com versões"]);
  assert.ok(historico.some((h) => h.acao === "site_publicou"));
});

test("a página que já estava no ar guarda também como estava antes", async () => {
  const lista = (await chamar("GET", "/igreja/paginas")).corpo as { id: string; slug: string }[];
  const { id } = lista.find((p) => p.slug === "")!;
  await db.query("DELETE FROM site_versoes WHERE pagina_id = $1", [id]);
  const { rascunho } = (await chamar("GET", `/igreja/paginas/${id}`)).corpo;
  await chamar("PUT", `/igreja/paginas/${id}`, { conteudo: { ...rascunho, resumo: "Mudou" }, publicar: true });
  const versoes = (await chamar("GET", `/igreja/paginas/${id}/versoes`)).corpo as { autor: string | null }[];
  assert.deepEqual(versoes.map((v) => v.autor), ["Pr. Paulo", null]);
});
