import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8, zipSync } from "fflate";
import { decodificar, lerArquivo, lerWord, montarParagrafos, type LinhaPdf } from "../src/arquivos";

const word = (corpo: string) => zipSync({ "word/document.xml": strToU8(`<w:document><w:body>${corpo}</w:body></w:document>`) });

test("Word: parágrafos, quebras, entidades e texto apagado na revisão", () => {
  const bytes = word(
    '<w:p><w:r><w:t xml:space="preserve">Graça </w:t></w:r><w:r><w:t>&amp; paz&#233;</w:t><w:br/><w:t>linha</w:t></w:r></w:p>' +
      "<w:p><w:del><w:r><w:delText>sumiu</w:delText></w:r></w:del><w:r><w:tab/><w:t>fim</w:t></w:r></w:p>" +
      "<w:p><mc:AlternateContent><mc:Choice><w:t>caixa</w:t></mc:Choice><mc:Fallback><w:t>caixa</w:t></mc:Fallback></mc:AlternateContent></w:p>",
  );
  assert.equal(lerWord(bytes), "Graça & pazé\nlinha\n fim\ncaixa\n");
});

test("arquivos que não dão para ler explicam o que fazer", async () => {
  const ler = (dados: Uint8Array | string, nome: string) => lerArquivo(new File([dados as BlobPart], nome));
  await assert.rejects(ler(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1]), "a.doc"), /\.docx/);
  await assert.rejects(ler(zipSync({ "outro.xml": strToU8("x") }), "a.docx"), /Word/);
  await assert.rejects(ler("PK quebrado", "a.docx"), /Word/);
  await assert.rejects(ler("\u0089PNG", "a.png"), /tipo de arquivo/);
  await assert.rejects(ler("  ", "a.txt"), /Não há texto/);
  assert.equal(await ler("﻿Graça\n", "a.txt"), "Graça");
});

test("texto antigo do Windows mantém os acentos", () => {
  assert.equal(decodificar(new Uint8Array([0x6f, 0x72, 0x61, 0xe7, 0xe3, 0x6f])), "oração");
});

test("PDF: junta as linhas de um parágrafo e separa os parágrafos", () => {
  const pagina = (linhas: [string, number, number][]): LinhaPdf[] => linhas.map(([texto, y, fim]) => ({ texto, y, fim }));
  const texto = montarParagrafos([
    pagina([
      ["1. O espinho", 700, 200],
      ["Paulo pediu três vezes ao Senhor que tirasse o espi-", 680, 500],
      ["nho, e o Senhor disse-", 666, 490],
      ["lhe que a graça basta, e ele se alegrou muito com", 652, 495],
      ["isso.", 638, 100],
      ["Outro parágrafo que vai até o fim da linha inteira e", 624, 498],
      ["1", 30, 300],
    ]),
    pagina([["continua na outra página.", 700, 250], ["2. A graça", 660, 180]]),
  ]);
  assert.equal(
    texto,
    "1. O espinho\nPaulo pediu três vezes ao Senhor que tirasse o espinho, e o Senhor disse-lhe que a graça basta, e ele se alegrou muito com isso.\n" +
      "Outro parágrafo que vai até o fim da linha inteira e continua na outra página.\n2. A graça",
  );
});

test("PDF: esboço de parágrafos curtos, com a última linha cheia", () => {
  const linha = (texto: string, y: number, fim = 500): LinhaPdf => ({ texto, y, fim });
  const pagina = [linha("Um", 700), linha("Dois", 674), linha("segue", 660), linha("Três", 634), linha("Quatro", 608), linha("Cinco", 582)];
  assert.equal(montarParagrafos([pagina]), "Um\nDois segue\nTrês\nQuatro\nCinco");
});
