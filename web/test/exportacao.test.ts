import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import type { MensagemCompleta } from "../src/api";
import { lerWord } from "../src/arquivos";
import {
  gerarPowerPoint,
  gerarWord,
  nomeDeArquivo,
  chaveDoFundo,
  slidesParaExportar,
  tamanhoQueCabe,
  textoDosSlides,
  type Medir,
} from "../src/exportacao";

const mensagem: MensagemCompleta = {
  id: "m",
  titulo: "Graça & paz",
  texto_base: "João 1:16",
  duracao_minutos: 30,
  atualizado_em: "",
  slides: [],
  topicos: [
    {
      id: "t",
      mensagem_id: "m",
      ordem: 0,
      titulo: "Graça <sobre> graça",
      versiculo_base: "João 1:16",
      observacao: 'O ponto central: ninguém compra.\n"Da sua plenitude todos nós recebemos."\u000b',
      aplicacao: "Receba.",
      ilustracao: "",
      frase_chave: "Tudo é presente.",
      notas: "Segredo do pregador",
    },
  ],
};
const medir: Medir = (texto, pontos) => texto.length * pontos * 0.6;
const fundos = new Map([["mata" as const, { imagem: new Uint8Array([1, 2, 3]), cor: "FFFFFF", destaque: "F9DF7B" }]]);

test("o Word sai com todo o texto e só leva as notas quando pedido", () => {
  const texto = lerWord(gerarWord(mensagem, false));
  for (const parte of ["Graça & paz", "1. Graça <sobre> graça", "O ponto central: ninguém compra.", "Da sua plenitude", "Aplicação", "Tudo é presente."]) {
    assert.ok(texto.includes(parte), parte);
  }
  assert.doesNotMatch(texto, /Segredo|Ilustração|\u000b/);
  assert.match(lerWord(gerarWord(mensagem, true)), /Segredo do pregador/);
});

test("os slides começam pelo título e nunca levam notas", () => {
  const slides = slidesParaExportar(mensagem);
  assert.equal(slides.length, 2);
  assert.equal(textoDosSlides(slides), "Graça & paz\nJoão 1:16\n\nGraça <sobre> graça\nTudo é presente.\nJoão 1:16");
  // Quando o primeiro slide já é a abertura, ela não se repete.
  const abertura = { id: "s", mensagem_id: "m", topico_id: null, ordem: 0, titulo: "graça & paz ", subtitulo: "", texto: "", fundo: "mar" as const };
  assert.equal(slidesParaExportar({ ...mensagem, slides: [abertura] }).length, 1);
});

test("o PowerPoint tem uma página por slide e todas as partes que cita", () => {
  const partes = unzipSync(gerarPowerPoint(mensagem.titulo, slidesParaExportar(mensagem), fundos, medir));
  assert.match(strFromU8(partes["ppt/slides/slide2.xml"]!), /GRAÇA &lt;SOBRE&gt; GRAÇA/);
  for (const [nome, dados] of Object.entries(partes)) {
    if (!nome.endsWith(".rels")) continue;
    const pasta = nome.replace(/_rels\/[^/]+$/, "");
    for (const [, alvo] of strFromU8(dados).matchAll(/Target="([^"]+)"/g)) {
      const caminho = new URL(alvo!, `http://x/${pasta}`).pathname.slice(1);
      assert.ok(partes[caminho], `${nome} aponta para ${caminho}`);
    }
  }
});

test("a foto do slide vai para o PowerPoint, e a que ocupa a tela não leva texto", () => {
  const base = { titulo: "Escondido", texto: "", subtitulo: "", fundo: "mata" as const };
  const slides = [{ ...base, imagem: "f1", imagem_modo: "inteira" as const }, { ...base, titulo: "Visto", imagem: "f1", imagem_modo: "lado" as const }];
  const desenho = { imagem: new Uint8Array([1]), cor: "FFFFFF", destaque: "F9DF7B" };
  const partes = unzipSync(gerarPowerPoint("T", slides, new Map(slides.map((s) => [chaveDoFundo(s), desenho])), medir));
  assert.doesNotMatch(strFromU8(partes["ppt/slides/slide1.xml"]!), /ESCONDIDO/);
  assert.match(strFromU8(partes["ppt/slides/slide2.xml"]!), /VISTO/);
  assert.ok(partes["ppt/media/mata-inteira-f1.jpeg"] && partes["ppt/media/mata-lado-f1.jpeg"]);
});

test("a letra diminui até o slide caber", () => {
  const parte = (texto: string) => [{ texto, escala: 1, negrito: false }];
  assert.ok(tamanhoQueCabe(parte("Curto"), medir) > 80);
  const longo = tamanhoQueCabe(parte("palavra comum ".repeat(40)), medir);
  assert.ok(longo > 8 && longo < 45);
});

test("o nome do arquivo serve em qualquer aparelho", () => {
  assert.equal(nomeDeArquivo('Fé: "o que é?" 1/2...', "docx"), "Fé o que é 1 2.docx");
  assert.equal(nomeDeArquivo("???", "pptx"), "Mensagem.pptx");
});
