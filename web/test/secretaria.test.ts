import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PARENTESCOS, TIPOS_DE_DOCUMENTO, type TipoDeDocumento } from "../src/api";
import * as servidor from "../../api/src/esquemasSecretaria";
import { inscricaoDoEvento } from "../../api/src/esquemas";
import { escreverRegras, lerRegras, regrasEmBranco } from "../src/CamposDaInscricao";
import { candidatosDe } from "../src/Documentos";
import { lotacao, recebendo } from "../src/Eventos";
import { recortar } from "../src/FotoDoMembro";
import { idade, idadeEmTexto, nomeDaFamilia } from "../src/Familias";
import { emGrupos, modelo, porExtenso, VERSICULOS, type DadosDoModelo } from "../src/modelosDeDocumento";

test("as listas são as mesmas do servidor", () => {
  assert.deepEqual(Object.keys(PARENTESCOS), [...servidor.PARENTESCOS]);
  assert.deepEqual(Object.keys(TIPOS_DE_DOCUMENTO), [...servidor.TIPOS_DE_DOCUMENTO]);
});

test("os versículos dos documentos são iguais aos da Bíblia do app", () => {
  for (const { texto, referencia, onde: [livro, capitulo, versiculo] } of Object.values(VERSICULOS)) {
    const biblia = JSON.parse(readFileSync(new URL(`../public/biblia/${livro}.json`, import.meta.url), "utf8")) as string[][];
    assert.equal(texto, biblia[capitulo - 1]![versiculo - 1], referencia);
    assert.ok(referencia.endsWith(` ${capitulo}:${versiculo}`));
  }
});

const vazio: DadosDoModelo = { nome: "Ana Exemplo", cargo: "", igreja: "Igreja Exemplo", congregacao: "Vila", desde: "", nascimento: "", batismo: "", apresentacao: "", pais: "", destino: "" };
const cheio = { ...vazio, cargo: "Diaconisa", desde: "2010-01-01", nascimento: "1990-05-10", batismo: "2009-12-20", apresentacao: "2026-12-27", pais: "Rui e Bia", destino: "Igreja do Norte" };

test("o modelo só diz o que se sabe, e o servidor aceita todos", () => {
  for (const tipo of Object.keys(TIPOS_DE_DOCUMENTO) as TipoDeDocumento[]) {
    for (const d of [vazio, cheio]) {
      const m = modelo(tipo, d);
      assert.ok(!/undefined|Invalid|null| ,|,,| {2}/.test(m.texto), m.texto);
      const r = servidor.novosDocumentos.safeParse({ congregacao_id: crypto.randomUUID(), tipo, data: "2026-12-30", validade: null, cidade: "Cidade", assinaturas: [{ nome: "Pastor", cargo: "" }], itens: [{ usuario_id: null, nome: d.nome, ...m }] });
      assert.ok(r.success, `${tipo}: ${r.error?.message}`);
    }
  }
  assert.match(modelo("membro", cheio).texto, /Ana Exemplo é membro da igreja Igreja Exemplo, na congregação Vila desde 1º de janeiro de 2010, onde serve como diaconisa\./);
  assert.doesNotMatch(modelo("membro", { ...vazio, cargo: "Membro" }).texto, /serve/);
  assert.deepEqual(modelo("carteirinha", vazio).campos.map((c) => c.rotulo), ["Congregação"]);
  assert.equal(porExtenso("2026-12-30"), "30 de dezembro de 2026");
});

test("na apresentação, a criança já vem com os pais", () => {
  const pessoa = { situacao: "ativo" as const, celular: "", falecido: false, nascimento: null };
  const familias = { congregacoes: [], membros: [], familias: [{ id: "f", congregacao_id: "c", nome: "Família", observacao: "", pessoas: [
    { ...pessoa, usuario_id: "1", nome: "Rui", parentesco: "responsavel" as const }, { ...pessoa, usuario_id: "2", nome: "Bia", parentesco: "conjuge" as const },
    { ...pessoa, usuario_id: null, nome: "Téo", nascimento: "2026-01-02", parentesco: "filho" as const },
  ] }] };
  assert.deepEqual(candidatosDe("apresentacao", "c", { pessoas: [], familias }).map((c) => [c.nome, c.dados]), [["Téo", { nascimento: "2026-01-02", pais: "Rui e Bia" }]]);
  assert.deepEqual(candidatosDe("apresentacao", "outra", { pessoas: [], familias }), []);
});

test("idade, nome da família e cinco cartões por folha", () => {
  assert.equal(idade("2020-12-31", "2026-12-30"), 5);
  assert.equal(idade("2020-12-30", "2026-12-30"), 6);
  assert.equal(idadeEmTexto("2026-06-01", "2026-12-30"), "menos de 1 ano");
  assert.equal(nomeDaFamilia("José da Silva Júnior"), "Família Silva");
  assert.equal(nomeDaFamilia("José"), "");
  assert.deepEqual(emGrupos([1, 2, 3, 4, 5, 6], 5), [[1, 2, 3, 4, 5], [6]]);
});

test("as regras do evento vão e voltam sem mudar", () => {
  const regras = { vagas: 30, ate: new Date(2027, 0, 5, 18, 30).toISOString(), valor: 123450, no_site: true, encerrada: false };
  assert.deepEqual(lerRegras(escreverRegras(regras)), regras);
  assert.deepEqual(inscricaoDoEvento.parse(lerRegras(regrasEmBranco)), { vagas: null, ate: null, valor: null, no_site: false, encerrada: false });
});

test("o que se diz do evento segue as vagas e o prazo", () => {
  assert.equal(lotacao({ vagas: null, confirmados: 1, espera: 0 }), "1 inscrito");
  assert.equal(lotacao({ vagas: 30, confirmados: 12, espera: 2 }), "12 de 30 vagas ocupadas, 2 na espera");
  assert.equal(lotacao({ vagas: 30, confirmados: 31, espera: 0 }), "Lotado");
  const agora = Date.now();
  const em = (h: number) => new Date(agora + h * 3_600_000).toISOString();
  assert.equal(recebendo({ encerrada: false, ate: null, inicio: em(2) }, agora), true);
  assert.equal(recebendo({ encerrada: false, ate: em(-1), inicio: em(2) }, agora), false);
  assert.equal(recebendo({ encerrada: true, ate: null, inicio: em(2) }, agora), false);
});

test("o recorte da foto é sempre 3 por 4 e nunca sai da imagem", () => {
  for (const [l, a] of [[4000, 3000], [3000, 4000], [500, 500], [90, 1000]] as const) {
    for (const zoom of [1, 2.5, 4]) {
      for (const [x, y] of [[0.5, 0.45], [0, 0], [1, 1], [-3, 9]] as const) {
        const r = recortar(l, a, { zoom, x, y });
        assert.ok(Math.abs(r.w / r.h - 0.75) < 1e-9);
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= l + 1e-6 && r.y + r.h <= a + 1e-6, `${l}x${a} ${zoom} ${x},${y}`);
      }
    }
  }
});
