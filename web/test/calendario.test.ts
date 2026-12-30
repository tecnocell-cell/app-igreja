import assert from "node:assert/strict";
import { test } from "node:test";
import type { ItemDaAgendaGeral } from "../src/api";
import { cultosEntre, juntarAgenda } from "../src/calendario";
import { comecaPalavra } from "../src/Busca";
import { comparar } from "../src/ResumoDoPastor";

const CULTOS = [
  { dia: "Domingo", hora: "19:00", nome: "Culto da família" },
  { dia: "terça-feira", hora: "19:30", nome: "" },
  { dia: "Todo dia 5", hora: "20:00", nome: "Fora da semana" },
  { dia: "Quinta", hora: "a combinar", nome: "Sem hora" },
];
const janeiro = [new Date(2027, 0, 1), new Date(2027, 1, 1)] as const;

test("cultos da semana aparecem em cada dia do mês, sem passar para o outro", () => {
  const lista = cultosEntre(CULTOS, ...janeiro);
  const dias = (t: string) => lista.filter((i) => i.titulo === t).map((i) => i.inicio.getDate());
  assert.deepEqual(dias("Culto da família"), [3, 10, 17, 24, 31]);
  assert.deepEqual(dias("Culto"), [5, 12, 19, 26]);
  assert.equal(lista.length, 9, "o que não tem dia da semana ou hora fica de fora");
  assert.equal(lista.find((i) => i.titulo === "Culto")!.inicio.getMinutes(), 30);
});

test("a agenda junta tudo em ordem, e o culto não repete o evento que já foi marcado", () => {
  const item = (tipo: ItemDaAgendaGeral["tipo"], id: string, titulo: string, inicio: Date, inscricao = false): ItemDaAgendaGeral =>
    ({ tipo, id, titulo, inicio: inicio.toISOString(), local: "", onde: "", detalhe: "", inscricao });
  const itens = juntarAgenda([
    item("evento", "1", "culto da Familia", new Date(2027, 0, 3, 19)),
    item("evento", "2", "Retiro", new Date(2027, 0, 2, 8), true),
    item("escala", "3", "Som", new Date(2027, 0, 10, 18)),
    item("escala", "5", "Culto da família", new Date(2027, 0, 17, 19)),
    item("pregacao", "4", "Vila", new Date(2027, 0, 5, 20)),
  ], cultosEntre(CULTOS, ...janeiro));
  assert.equal(itens.filter((i) => i.inicio.getDate() === 3).length, 1);
  assert.deepEqual(itens.filter((i) => i.inicio.getDate() === 17).map((i) => i.tipo), ["escala"], "quem está na escala vê o culto uma vez só");
  assert.deepEqual(itens.slice(0, 4).map((i) => [i.tipo, i.para]), [["evento", "/eventos/2"], ["evento", "/mural"], ["culto", undefined], ["pregacao", "/agenda"]]);
  assert.deepEqual(itens.map((i) => i.inicio.getTime()), itens.map((i) => i.inicio.getTime()).toSorted((a, b) => a - b));
  assert.equal(new Set(itens.map((i) => i.chave)).size, itens.length);
});

test("a busca acha a página pelo começo da palavra, sem acento", () => {
  assert.ok(comecaPalavra("Lição da semana", "lic") && comecaPalavra("Lição da semana", "SEM") && comecaPalavra("Lição da semana", "lição da s"));
  assert.ok(!comecaPalavra("Lição da semana", "ma"));
});

test("o resumo só compara quando há presença nos dois períodos", () => {
  assert.equal(comparar(null, 10), "");
  assert.equal(comparar(10, null), "");
  assert.equal(comparar(10, 10), "igual aos 30 dias anteriores");
  assert.equal(comparar(12, 10), "2 a mais que nos 30 dias anteriores");
  assert.equal(comparar(7, 10), "3 a menos que nos 30 dias anteriores");
});
