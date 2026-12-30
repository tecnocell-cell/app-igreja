import { strFromU8, unzipSync } from "fflate";
import { CARGOS, ESTADOS_CIVIS, type Cargo, type DadosFicha, type PessoaParaCadastrar } from "./api";
import { decodificar } from "./arquivos";

/* Lê a lista de membros de uma planilha, no próprio aparelho, e a transforma em cadastros. */

const MAXIMO = 20 * 1024 * 1024;
const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const semEntidades = (t: string) => t.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (tudo, hex, dec, nome) => (nome ? (ENTIDADES[nome] ?? tudo) : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec))));
const textoDe = (xml: string) => semEntidades([...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => m[1]).join(""));

/** "AB12" é a coluna 27. */
const colunaDe = (ref: string) => [...ref.replace(/\d+$/, "")].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1;

/** A primeira folha de um arquivo .xlsx. */
export function lerXlsx(bytes: Uint8Array): string[][] {
  let partes: Record<string, Uint8Array> = {};
  try {
    partes = unzipSync(bytes, { filter: (f) => /^xl\/(sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(f.name) && f.originalSize < MAXIMO });
  } catch {
    // Cai na mensagem abaixo.
  }
  const folha = Object.keys(partes).filter((n) => n.includes("worksheets")).sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
  if (!folha) throw new Error("Não consegui abrir esta planilha. Selecione as células, copie e cole aqui.");
  const soltos = partes["xl/sharedStrings.xml"];
  const textos = soltos ? [...strFromU8(soltos).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textoDe(m[1]!)) : [];
  const linhas: string[][] = [];
  for (const [, dentro] of strFromU8(partes[folha]!).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const linha: string[] = [];
    for (const [, atributos, corpo = ""] of dentro!.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /\br="([A-Z]+\d+)"/.exec(atributos!)?.[1];
      const tipo = /\bt="(\w+)"/.exec(atributos!)?.[1];
      const valor = /<v>([^<]*)<\/v>/.exec(corpo)?.[1] ?? "";
      linha[ref ? colunaDe(ref) : linha.length] = (tipo === "s" ? textos[Number(valor)] ?? "" : tipo === "inlineStr" ? textoDe(corpo) : semEntidades(valor)).trim();
    }
    linhas.push(Array.from(linha, (c) => c ?? ""));
  }
  return semVazias(linhas);
}
const semVazias = (linhas: string[][]) => linhas.filter((l) => l.some((c) => c));

/** O que se cola do Excel vem separado por tabulação; o CSV em português, por ponto e vírgula. */
export function lerTabela(texto: string): string[][] {
  const t = texto.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const primeira = t.split("\n").find((l) => l.trim()) ?? "";
  const separador = ["\t", ";", ","].find((s) => primeira.includes(s)) ?? "\t";
  const linhas: string[][] = [[""]];
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    const linha = linhas.at(-1)!;
    const celula = linha.length - 1;
    if (aspas) {
      if (c !== '"') linha[celula] += c;
      else if (t[i + 1] === '"') { linha[celula] += '"'; i++; }
      else aspas = false;
    } else if (c === '"' && !linha[celula]) aspas = true;
    else if (c === separador) linha.push("");
    else if (c === "\n") linhas.push([""]);
    else linha[celula] += c;
  }
  return semVazias(linhas.map((l) => l.map((c) => c.trim())));
}

export async function lerPlanilha(arquivo: File): Promise<string[][]> {
  if (arquivo.size > MAXIMO) throw new Error("Este arquivo é grande demais. Selecione as células, copie e cole aqui.");
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const comeco = strFromU8(bytes.subarray(0, 4), true);
  if (comeco.startsWith("PK")) return lerXlsx(bytes);
  if (comeco.startsWith("ÐÏ\u0011à")) throw new Error("Este é um Excel antigo (.xls). Abra e salve como .xlsx, ou copie as células e cole aqui.");
  if (/^%PDF|^\x89PNG|^ÿØ/.test(comeco)) throw new Error("Use uma planilha (.xlsx ou .csv), ou copie as células e cole aqui.");
  return lerTabela(decodificar(bytes));
}

export const CAMPOS_DA_LISTA = {
  nome_completo: "Nome", celular: "Celular", nascimento: "Nascimento", estado_civil: "Estado civil", batismo: "Batismo nas águas", membresia: "Membro desde", conversao: "Conversão",
  cargo: "Cargo", logradouro: "Rua ou endereço", numero: "Número", complemento: "Complemento", bairro: "Bairro", cidade: "Cidade", uf: "Estado (UF)", cep: "CEP",
} as const;
export type CampoDaLista = keyof typeof CAMPOS_DA_LISTA;

const simples = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const TITULOS: [CampoDaLista, RegExp][] = [
  ["nascimento", /nasc|aniversario/], ["batismo", /batismo|batizad/], ["membresia", /membro desde|membresia|admissao|ingresso|entrada/], ["conversao", /conversao/],
  ["celular", /celular|telefone|whats|fone|contato|^cel$|^tel$/], ["estado_civil", /civil/], ["cargo", /^cargo|^funcao/], ["cep", /^cep$/], ["complemento", /complemento/],
  ["bairro", /bairro/], ["cidade", /cidade|municipio/], ["uf", /^uf$|^estado$/], ["logradouro", /endereco|^rua|logradouro|avenida/], ["numero", /^numero$|^n$|^no$|^num$/],
  ["nome_completo", /^nome|^membro$|^membros$|^irmao/],
];

/** Pelo título de cada coluna, o que ela é. Sem títulos, a primeira coluna é o nome. */
export function reconhecer(linhas: string[][]): { colunas: (CampoDaLista | "")[]; comTitulo: boolean } {
  const largura = Math.max(0, ...linhas.map((l) => l.length));
  const usados = new Set<CampoDaLista>();
  const achar = (titulo: string) => {
    const campo = TITULOS.find(([c, regra]) => !usados.has(c) && regra.test(simples(titulo)))?.[0] ?? "";
    if (campo) usados.add(campo);
    return campo;
  };
  const colunas = Array.from({ length: largura }, (_, i) => achar(linhas[0]?.[i] ?? ""));
  if (usados.has("nome_completo")) return { colunas, comTitulo: true };
  return { colunas: Array.from({ length: largura }, (_, i) => (i ? "" : "nome_completo")), comTitulo: false };
}

const existe = (a: number, m: number, d: number) => {
  const dia = new Date(Date.UTC(a, m - 1, d));
  return a >= 1900 && dia.getUTCMonth() === m - 1 && dia.getUTCDate() === d && dia.getTime() <= Date.now() ? dia.toISOString().slice(0, 10) : undefined;
};
/** "05/03/1980", "1980-03-05" ou o número com que o Excel guarda uma data. Ano com dois números fica de fora: não dá para saber o século. */
export function lerData(t: string) {
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/.exec(t);
  if (br) return existe(Number(br[3]), Number(br[2]), Number(br[1]));
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (iso) return existe(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  if (/^\d{4,5}(\.\d+)?$/.test(t) && Number(t) > 366) {
    const dia = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(t)) * 86_400_000);
    return existe(dia.getUTCFullYear(), dia.getUTCMonth() + 1, dia.getUTCDate());
  }
  return undefined;
}

function lerCelular(t: string, ddd: string) {
  // Com dois números na mesma célula, vale o primeiro.
  let d = (t.split(/[/,;]|\be\b/)[0] ?? "").replace(/\.0$/, "").replace(/\D/g, "").replace(/^0+/, "").replace(/^55(?=\d{10,11}$)/, "");
  if ((d.length === 8 || (d.length === 9 && d[0] === "9")) && /^\d{2}$/.test(ddd)) d = ddd + d;
  return /^[1-9][1-9]\d{8}$/.test(d) || /^[1-9][1-9]9\d{8}$/.test(d) ? d : undefined;
}

export interface LinhaLida { linha: number; nome: string; pessoa?: PessoaParaCadastrar; /** O que não deu para aproveitar, em frases curtas. */ avisos: string[] }

/** Cada linha vira um cadastro. O que não se entende fica em branco, com um aviso, e nunca é adivinhado. */
export function paraCadastros(linhas: string[][], colunas: (CampoDaLista | "")[], comTitulo: boolean, vazia: DadosFicha, ddd = ""): LinhaLida[] {
  return linhas.slice(comTitulo ? 1 : 0).map((celulas, i) => {
    const de = (c: CampoDaLista) => { const n = colunas.indexOf(c); return n < 0 ? "" : (celulas[n] ?? "").replace(/\s+/g, " ").trim(); };
    const avisos: string[] = [];
    const nome = de("nome_completo");
    const saida: LinhaLida = { linha: i + (comTitulo ? 2 : 1), nome, avisos };
    if (!/\S+\s+\S+/.test(nome)) { avisos.push(nome ? "falta o sobrenome" : "falta o nome"); return saida; }
    if (nome.length > 150) { avisos.push("o nome é comprido demais"); return saida; }
    const ficha: DadosFicha = { ...vazia, nome_completo: nome };
    const curto = (campo: "logradouro" | "numero" | "complemento" | "bairro" | "cidade", max: number) => {
      ficha[campo] = de(campo).slice(0, max);
      if (de(campo).length > max) avisos.push(`${CAMPOS_DA_LISTA[campo].toLowerCase()} cortado, passou do tamanho`);
    };
    curto("logradouro", 150); curto("numero", 20); curto("complemento", 80); curto("bairro", 80); curto("cidade", 80);
    const junto = !ficha.numero && /^([^,]+),\s*(?:n[º°.]?\s*)?(\d+\w?|s\/n)$/i.exec(ficha.logradouro);
    if (junto) [ficha.logradouro, ficha.numero] = [junto[1]!.trim(), junto[2]!];
    for (const campo of ["nascimento", "batismo", "membresia", "conversao"] as const) {
      if (!de(campo)) continue;
      const data = lerData(de(campo));
      if (data) ficha[campo] = data;
      else avisos.push(`${CAMPOS_DA_LISTA[campo].toLowerCase()} não entendido: ${de(campo).slice(0, 20)}`);
    }
    if (de("celular")) {
      const celular = lerCelular(de("celular"), ddd);
      if (celular) ficha.celular = celular;
      else avisos.push(`celular não entendido: ${de("celular").slice(0, 25)}`);
    }
    const cep = de("cep").replace(/\D/g, "");
    if (cep.length === 8) ficha.cep = cep;
    else if (cep) avisos.push("CEP incompleto");
    const uf = de("uf").toUpperCase();
    if (/^(A[CLMP]|BA|CE|DF|ES|GO|M[AGST]|P[ABEIR]|R[JNORS]|S[CEP]|TO)$/.test(uf)) ficha.uf = uf;
    else if (uf) avisos.push("use a sigla do estado, com duas letras");
    if (de("estado_civil")) {
      const civil = (Object.entries(ESTADOS_CIVIS) as [keyof typeof ESTADOS_CIVIS, string][]).find(([, n]) => simples(de("estado_civil")).slice(0, 4) === simples(n).slice(0, 4));
      if (civil) ficha.estado_civil = civil[0];
      else avisos.push(`estado civil não entendido: ${de("estado_civil").slice(0, 20)}`);
    }
    let cargo: Cargo = "Membro";
    if (de("cargo")) {
      const base = (t: string) => simples(t.replace(/\(.*\)/, "")).replace(/[ao]$/, "");
      const achado = CARGOS.find((c) => c !== "Pastor presidente" && base(c) === base(de("cargo")));
      if (achado) cargo = achado;
      else avisos.push(`cargo não reconhecido, entra como Membro: ${de("cargo").slice(0, 25)}`);
    }
    return { ...saida, pessoa: { cargo, ficha } };
  });
}
