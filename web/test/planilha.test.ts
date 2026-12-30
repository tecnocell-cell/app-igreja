import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8, zipSync } from "fflate";
import { modeloDaAta } from "../src/ata.ts";
import { lerData, lerTabela, lerXlsx, paraCadastros, reconhecer } from "../src/planilha.ts";
import { frequencia, trimestres, ultimoDomingo } from "../src/trimestre.ts";

const VAZIA = { nome_completo: "", celular: "", cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "", nascimento: null, estado_civil: null, conversao: null, batismo: null, membresia: null } as never;

test("planilha: separa células com aspas, quebras e ponto e vírgula", () => {
  assert.deepEqual(lerTabela('\ufeffNome;Obs\r\n"Silva; Ana";"diz ""oi"""\r\n\r\n'), [["Nome", "Obs"], ["Silva; Ana", 'diz "oi"']]);
  assert.deepEqual(lerTabela("Ana Lima\t11 98888-7777\nRui Reis\t"), [["Ana Lima", "11 98888-7777"], ["Rui Reis", ""]]);
});

test("planilha: lê um arquivo do Excel, com células puladas e texto compartilhado", () => {
  const zip = zipSync({
    "xl/sharedStrings.xml": strToU8("<sst><si><t>Nome</t></si><si><r><t>Ana </t></r><r><t>&amp; Lima</t></r></si></sst>"),
    "xl/worksheets/sheet1.xml": strToU8('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Nascimento</t></is></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2"/><c r="C2"><v>29285</v></c></row></sheetData></worksheet>'),
  });
  assert.deepEqual(lerXlsx(zip), [["Nome", "", "Nascimento"], ["Ana & Lima", "", "29285"]]);
  assert.throws(() => lerXlsx(new Uint8Array([1, 2, 3])), /copie e cole/);
});

test("planilha: datas do Brasil, do Excel e as que não existem", () => {
  assert.equal(lerData("05/03/1980"), "1980-03-05");
  assert.equal(lerData("29285"), "1980-03-05");
  assert.equal(lerData("31/02/1980"), undefined);
  assert.equal(lerData("05/03/80"), undefined);
  assert.equal(lerData("01/01/2990"), undefined);
});

test("planilha: reconhece as colunas e só aproveita o que entendeu, com aviso do resto", () => {
  const linhas = [["Nome do membro", "Telefone", "Data de nascimento", "Cargo", "Endereço"], ["Ana Lima", "98888-7777", "05/03/80", "Diaconisa", "Rua A, 12"], ["Beto", "", "", "", ""], ["Caio Reis", "123", "", "Astronauta", ""]];
  const { colunas, comTitulo } = reconhecer(linhas);
  assert.deepEqual([colunas, comTitulo], [["nome_completo", "celular", "nascimento", "cargo", "logradouro"], true]);
  const [ana, beto, caio] = paraCadastros(linhas, colunas, true, VAZIA, "11");
  assert.equal(ana!.pessoa!.ficha.celular, "11988887777");
  assert.deepEqual([ana!.pessoa!.ficha.logradouro, ana!.pessoa!.ficha.numero, ana!.pessoa!.ficha.nascimento], ["Rua A", "12", null]);
  assert.equal(ana!.avisos.length, 1);
  assert.deepEqual([beto!.pessoa, beto!.linha], [undefined, 3]);
  assert.equal(caio!.pessoa!.cargo, "Membro");
  assert.equal(caio!.avisos.length, 2);
});

test("Escola Bíblica: trimestres, frequência e o domingo mais recente", () => {
  const [este, antes] = trimestres("2027-02-10");
  assert.deepEqual(este, { nome: "1º trimestre de 2027", de: "2027-01-01", ate: "2027-03-31" });
  assert.deepEqual(antes, { nome: "4º trimestre de 2026", de: "2026-10-01", ate: "2026-12-31" });
  assert.deepEqual([frequencia(1, 3), frequencia(0, 0)], [33, null]);
  assert.deepEqual([ultimoDomingo("2026-12-30"), ultimoDomingo("2026-12-27")], ["2026-12-27", "2026-12-27"]);
});

test("ata: o modelo traz o que foi preenchido e marca o que falta", () => {
  const t = modeloDaAta({ titulo: "Assembleia geral", data: "2026-12-30", hora: "19h", local: "", presidiu: "João", secretariou: "" }, "Igreja Exemplo", "Sede");
  assert.match(t, /^Aos 30 dias do mês de dezembro do ano de 2026, às 19h, no local: \[local\]/);
  assert.match(modeloDaAta({ titulo: "X", data: "2026-12-01", hora: "", local: "", presidiu: "", secretariou: "" }, "I", "S"), /^No dia 1º de dezembro de 2026/);
});
