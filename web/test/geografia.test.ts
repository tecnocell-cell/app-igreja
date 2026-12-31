import assert from "node:assert/strict";
import { test } from "node:test";
import { acessoDe } from "../src/acessos";
import type { Conta } from "../src/api";
import { aulasLiberadas, buscarNosLivros, duracao, paginaValida, pdfDoLivro, type LivroDeGeografia } from "../src/geografia";
import { menuDe, podeAbrir } from "../src/menu";

const sumario = [{ nome: "Letra J", pagina: 3 }, { nome: "Nova Jericó", pagina: 5, dentro: true }, { nome: "Jericó", pagina: 4, dentro: true }];
const livros: LivroDeGeografia[] = [
  { id: "01", titulo: "Livro de teste", paginas: 9, deitado: false, sumario },
  { id: "01a", titulo: "Livro de teste (para celular)", paginas: 9, deitado: false, sumario },
  { id: "02", titulo: "Êxodo inventado", paginas: 2, deitado: true, sumario: [] },
];

test("a busca acha livros e lugares, sem ligar para acento e sem repetir", () => {
  assert.deepEqual(buscarNosLivros(livros, "jerico", false).lugares.map((l) => [l.nome, l.livro]), [["Jericó", "01"], ["Nova Jericó", "01"]]);
  assert.deepEqual(buscarNosLivros(livros, "JERICÓ", true).lugares.map((l) => l.livro), ["01a", "01a"]);
  assert.deepEqual(buscarNosLivros(livros, "exodo", false).livros.map((l) => l.id), ["02"]);
  assert.equal(buscarNosLivros(livros, "letra", false).lugares.length, 0);
  assert.equal(buscarNosLivros(livros, " ", false).livros.length, 3);
});

test("o endereço digitado cai sempre numa página que existe", () => {
  for (const [texto, certa] of [["3", 3], ["0", 1], ["-4", 1], ["99", 9], ["abc", 1], ["2.7", 2], ["", 1], [null, 1], ["Infinity", 9]] as const) assert.equal(paginaValida(texto, 9), certa, String(texto));
});

test("o PDF abre na página que a pessoa estava lendo", () => {
  assert.deepEqual([pdfDoLivro("02"), pdfDoLivro("02", 7)], ["/api/geografia/02/livro.pdf", "/api/geografia/02/livro.pdf#page=7"]);
});

test("a aula ainda não liberada aparece na lista, mas não entra na sequência", () => {
  const episodios = [{ titulo: "Um", aulas: [{ nome: "A", video: "inventado01", segundos: 65 }, { nome: "B" }] }, { titulo: "Dois", aulas: [{ nome: "C", video: "inventado02", segundos: 600 }] }];
  assert.deepEqual(aulasLiberadas(episodios).map((a) => [a.nome, a.episodio]), [["A", "Um"], ["C", "Dois"]]);
  assert.deepEqual([65, 600, 9].map(duracao), ["1:05", "10:00", "0:09"]);
});

test("só a conta com a biblioteca vê o menu e abre a página", () => {
  const conta = (geografia?: boolean) => acessoDe({ id: "eu", email: "", nome: "", geografia, vinculo: { departamentos: [], funcoes: [{ funcao: "presidente", congregacao: null, departamento: null }] } } as unknown as Conta);
  const tem = (a: ReturnType<typeof conta>) => menuDe(a).some((g) => g.itens.some((i) => i.para === "/geografia"));
  assert.ok(tem(conta(true)) && podeAbrir(conta(true), "/geografia/02"));
  assert.ok(!tem(conta()) && !podeAbrir(conta(), "/geografia/02") && !podeAbrir(conta(), "/geografia"));
});
