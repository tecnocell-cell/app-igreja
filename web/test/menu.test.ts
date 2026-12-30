import assert from "node:assert/strict";
import { test } from "node:test";
import { acessoDe } from "../src/acessos";
import type { Conta, Funcao } from "../src/api";
import { barraDoCelular, menuDe, ondeEsta, podeAbrir } from "../src/menu";

const vila = { id: "v", nome: "Vila" };
const jovens = { id: "j", nome: "Jovens" };
const pessoa = (funcoes: Funcao[], departamentos: object[] = []) =>
  acessoDe({
    id: "eu", email: "", nome: "",
    vinculo: {
      congregacao: vila, departamentos,
      funcoes: funcoes.map((funcao) => ({
        funcao,
        congregacao: ["presidente", "secretaria_geral", "tesouraria_geral", "editor_site"].includes(funcao) ? null : vila,
        departamento: ["lider", "tesoureiro"].includes(funcao) ? jovens : null,
      })),
    },
  } as unknown as Conta);

const ESTUDO = ["/", "/ajuda", "/biblia", "/hinos", "/panorama", "/licao-da-semana"];
const IGREJA = ["/calendario", "/mural", "/eventos", "/oracao", "/escalas", "/departamentos", "/contribuicoes"];
const TURMAS = "/ebd";
const ENSINO = ["/mensagens", "/escola", "/agenda", "/telao"];
const ENSINO_COM_TURMAS = ["/mensagens", "/escola", TURMAS, "/agenda", "/telao"];
const SECRETARIA = ["/pessoas", "/pessoas/pedidos", "/familias", "/visitantes", "/presenca", "/documentos", "/atas", "/patrimonio", "/pessoas/relatorios"];
const CONVERTIDOS = "/convertidos";
const CUIDADO = [CONVERTIDOS, "/visitas-pastorais"];
const SITE = ["site", "site/cabecalho", "site/rodape", "site/noticias", "site/pregacoes", "site/imagens", "site/aparencia", "site/dados"].map((x) => `/administracao/${x}`);
const ADMINISTRACAO = ["congregacoes", "termo", "historico", "igreja"].map((x) => `/administracao/${x}`);
const [CAIXAS, CONSOLIDADO, ORCAMENTO, CONTRIBUICOES, RELATORIOS] = ["/financas", "/financas/consolidado", "/financas/orcamento", "/financas/contribuicoes", "/financas/relatorios"] as const;

const ESPERADO: [string, ReturnType<typeof pessoa>, string[]][] = [
  ["membro", pessoa([]), [...ESTUDO, ...IGREJA]],
  ["membro de departamento", pessoa([], [jovens]), [...ESTUDO, ...IGREJA, CAIXAS]],
  ["pregador", pessoa(["pregador"]), [...ESTUDO, ...ENSINO, ...IGREJA]],
  ["secretário", pessoa(["secretario"]), [...ESTUDO, TURMAS, ...IGREJA, CONVERTIDOS, ...SECRETARIA]],
  ["secretaria geral", pessoa(["secretaria_geral"]), [...ESTUDO, TURMAS, ...IGREJA, CONVERTIDOS, ...SECRETARIA]],
  ["recepção", pessoa(["recepcao"]), [...ESTUDO, ...IGREJA, "/visitantes", "/presenca"]],
  ["equipe de oração", pessoa(["intercessao"]), [...ESTUDO, ...IGREJA]],
  ["superintendente da Escola Bíblica", pessoa(["escola"]), [...ESTUDO, TURMAS, ...IGREJA]],
  ["editor do site", pessoa(["editor_site"]), [...ESTUDO, ...IGREJA, ...SITE]],
  ["líder", pessoa(["lider"], [jovens]), [...ESTUDO, ...IGREJA, "/presenca", CAIXAS, ORCAMENTO, RELATORIOS]],
  ["tesoureiro de departamento", pessoa(["tesoureiro"], [jovens]), [...ESTUDO, ...IGREJA, CAIXAS, ORCAMENTO, CONTRIBUICOES, RELATORIOS]],
  ["tesoureiro da congregação", pessoa(["tesoureiro_congregacao"]), [...ESTUDO, ...IGREJA, "/patrimonio", CAIXAS, ORCAMENTO, CONTRIBUICOES, RELATORIOS]],
  ["tesouraria geral", pessoa(["tesouraria_geral"]), [...ESTUDO, ...IGREJA, "/patrimonio", CAIXAS, CONSOLIDADO, ORCAMENTO, CONTRIBUICOES, RELATORIOS]],
  ["dirigente", pessoa(["dirigente"]), [...ESTUDO, ...ENSINO_COM_TURMAS, ...IGREJA, ...CUIDADO, ...SECRETARIA, CAIXAS, CONSOLIDADO, ORCAMENTO, RELATORIOS]],
  ["presidente", pessoa(["presidente"]), [...ESTUDO, ...ENSINO_COM_TURMAS, ...IGREJA, ...CUIDADO, ...SECRETARIA, CAIXAS, CONSOLIDADO, ORCAMENTO, CONTRIBUICOES, RELATORIOS, ...SITE, ...ADMINISTRACAO]],
];
const TODOS = ESPERADO.at(-1)![2];

for (const [nome, acesso, esperado] of ESPERADO) {
  test(`${nome}: o menu tem só o que é dele, e o resto não abre nem digitando o endereço`, () => {
    assert.deepEqual(menuDe(acesso).flatMap((g) => g.itens.map((i) => i.para)), esperado);
    for (const para of TODOS) assert.equal(podeAbrir(acesso, para), esperado.includes(para) || para === CONVERTIDOS, para);
    assert.ok(menuDe(acesso).every((g) => g.itens.length), "grupo vazio não aparece");
    assert.ok(barraDoCelular(acesso).length === 4 && barraDoCelular(acesso).every((i) => esperado.includes(i.para)));
  });
}

test("as páginas de dentro seguem a regra da página mais próxima", () => {
  const membro = pessoa([]);
  for (const x of ["/mensagens/1/pregar", "/criar", "/importar", "/escola/licoes/1", "/administracao", "/administracao/site/", "/administracao/site/editar/1", "/financas/abc", "/financas/consolidado/prestacao", "/pessoas/qualquer"]) {
    assert.equal(podeAbrir(membro, x), false, x);
  }
  for (const x of ["/departamentos/1", "/panorama/1", "/endereco-que-nao-existe"]) assert.equal(podeAbrir(membro, x), true, x);
  assert.equal(podeAbrir(pessoa(["lider"]), "/financas/abc/prestacao"), true);
  assert.equal(podeAbrir(pessoa(["lider"]), "/financas/consolidado/prestacao"), false);
  const menu = menuDe(pessoa(["presidente"]));
  assert.equal(ondeEsta(menu, "/pessoas/pedidos").item?.nome, "Pedidos e convites");
  assert.equal(ondeEsta(menu, "/financas/abc").item?.nome, "Caixas");
  assert.equal(ondeEsta(menu, "/administracao/site/editar/1").grupo?.id, "site");
  assert.equal(ondeEsta(menu, "/administracao/termo").grupo?.id, "administracao");
});
