import { strFromU8, unzipSync } from "fflate";

/** Lê o texto de PDF, Word e texto simples no próprio aparelho: o arquivo não sai dele. */

const MAXIMO = 30 * 1024 * 1024;
export const TIPOS_ACEITOS = ".pdf,.docx,.txt,.md,application/pdf,text/plain";

export async function lerArquivo(arquivo: File): Promise<string> {
  if (arquivo.size > MAXIMO) throw new Error("Este arquivo passa de 30 MB. Copie o texto e cole aqui.");
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const nome = arquivo.name.toLowerCase();
  // Vale o conteúdo, não a extensão: arquivos baixados costumam vir com o nome trocado.
  const comeco = strFromU8(bytes.subarray(0, 5), true);
  let texto: string;
  if (comeco === "%PDF-") texto = await lerPdf(bytes);
  else if (comeco.startsWith("PK")) texto = lerWord(bytes);
  else if (comeco.startsWith("ÐÏ\u0011à")) {
    throw new Error("Este é um Word antigo (.doc). Abra-o e salve como .docx, ou copie o texto e cole aqui.");
  } else if (/\.(txt|md)$/.test(nome) || arquivo.type.startsWith("text/plain")) texto = decodificar(bytes);
  else throw new Error("Não sei ler este tipo de arquivo. Use PDF, Word (.docx) ou texto.");
  if (!/\p{L}/u.test(texto)) {
    throw new Error("Não há texto neste arquivo. Se for uma foto ou uma página escaneada, digite ou cole o texto.");
  }
  return texto.trim();
}

/** Arquivos .txt antigos do Windows não são UTF-8 e apareceriam com os acentos trocados. */
export function decodificar(bytes: Uint8Array) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

export function lerWord(bytes: Uint8Array) {
  let xml: Uint8Array | undefined;
  try {
    // O limite evita que um arquivo malfeito, pequeno no disco, ocupe toda a memória ao abrir.
    xml = unzipSync(bytes, { filter: (f) => f.name === "word/document.xml" && f.originalSize < MAXIMO })["word/document.xml"];
  } catch {
    // Cai na mensagem abaixo.
  }
  if (!xml) throw new Error("Não consegui abrir este arquivo do Word. Copie o texto e cole aqui.");
  const documento = strFromU8(xml).replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "");
  let texto = "";
  for (const [marca, trecho] of documento.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(?:tab|br|cr)(?:\s[^>]*)?\/>|<\/w:p>/g)) {
    if (trecho !== undefined) {
      texto += trecho.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (tudo, hex, dec, nome) =>
        nome ? (ENTIDADES[nome] ?? tudo) : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)),
      );
    } else texto += marca.startsWith("<w:tab") ? " " : "\n";
  }
  return texto;
}

export interface LinhaPdf {
  texto: string;
  /** Posição a partir do pé da página. */
  y: number;
  fim: number;
}

const CLITICO = /^(?:me|te|se|nos|vos|lhes?|[oa]s?|l[oa]s?|n[oa]s?)(?!\p{L})/iu;

/** O PDF guarda linhas soltas: isto remonta os parágrafos pelo espaço entre elas e pelo comprimento. */
export function montarParagrafos(paginas: LinhaPdf[][]) {
  const todas = paginas.map((p) => p.filter((l) => l.texto.trim() && !/^(?:p[aá]g(?:ina|\.)?\s*)?\d+(?:\s*(?:\/|de)\s*\d+)?$/i.test(l.texto.trim())));
  const espacos = todas.flatMap((p) => p.slice(1).map((l, i) => p[i]!.y - l.y)).filter((e) => e > 6).sort((a, b) => a - b);
  // O menor espaço, e não o mais comum: num esboço de parágrafos curtos, o mais comum é o que fica entre eles.
  const espacoComum = espacos[Math.floor(espacos.length / 20)] ?? 0;
  const margem = Math.max(0, ...todas.flat().map((l) => l.fim));

  let texto = "";
  let anterior: LinhaPdf | undefined;
  for (const pagina of todas) {
    pagina.forEach((linha, i) => {
      const atual = linha.texto.trim();
      if (anterior) {
        const salto = i > 0 ? anterior.y - linha.y : 0;
        const item = /^(?:[•▪●–—-]\s|(?:\d{1,2}|[IVX]{1,5}|[a-z])\s*[.)]\s|(?:aplica[cç]|ilustra[cç])(?:[aã]o|[oõ]es)\s*:)/i.test(atual);
        const novo = salto > espacoComum * 1.4 || salto < 0 || anterior.fim < margem * 0.8 || item;
        if (novo) texto += "\n";
        else if (/\p{Ll}-$/u.test(texto) && /^\p{Ll}/u.test(atual)) {
          // Palavra partida no fim da linha; em "disse-lhe" o hífen faz parte dela.
          if (!CLITICO.test(atual)) texto = texto.slice(0, -1);
        } else texto += " ";
      }
      texto += atual;
      anterior = linha;
    });
  }
  return texto;
}

/**
 * Para hinos e poesia: cada linha do PDF continua uma linha, e o espaço maior entre elas vira linha em branco. Um número
 * no começo da linha (estrofe ou hino) também abre um bloco novo, porque a virada de página esconde o espaço.
 */
export function montarLinhas(paginas: LinhaPdf[][]) {
  const todas = paginas.map((p) => p.filter((l) => l.texto.trim() && !/^(?:p[aá]g(?:ina|\.)?\s*)?\d+(?:\s*(?:\/|de)\s*\d+)?$/i.test(l.texto.trim())));
  const espacos = todas.flatMap((p) => p.slice(1).map((l, i) => p[i]!.y - l.y)).filter((e) => e > 2).sort((a, b) => a - b);
  const espacoComum = espacos[Math.floor(espacos.length / 4)] ?? 0;
  const saida: string[] = [];
  for (const pagina of todas) {
    pagina.forEach((linha, i) => {
      const atual = linha.texto.replace(/\s+/g, " ").trim();
      const salto = i > 0 ? pagina[i - 1]!.y - linha.y : 0;
      const longe = salto > espacoComum * 1.5 || salto < 0;
      if (saida.length && saida.at(-1) !== "" && (longe || /^[1-9]\d{0,2}(?:[.)\-–:]|\s+\S)/.test(atual))) saida.push("");
      saida.push(atual);
    });
  }
  return saida.join("\n");
}

/** Como lerArquivo, mas guardando as linhas: é o que serve para hinários. */
export async function lerLinhas(arquivo: File): Promise<string> {
  if (arquivo.size > MAXIMO) throw new Error("Este arquivo passa de 30 MB. Copie o texto e cole aqui.");
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (strFromU8(bytes.subarray(0, 5), true) !== "%PDF-") return lerArquivo(arquivo);
  const texto = montarLinhas(await paginasDoPdf(bytes, 2000));
  if (!/\p{L}/u.test(texto)) throw new Error("Não há texto neste arquivo. Se for uma foto ou uma página escaneada, digite ou cole o texto.");
  return texto;
}

async function lerPdf(bytes: Uint8Array) {
  return montarParagrafos(await paginasDoPdf(bytes, 400));
}

async function paginasDoPdf(bytes: Uint8Array, maximo: number) {
  // Só quem importa um PDF baixa o leitor. A versão "legacy" cobre tablets com navegador mais antigo.
  const [pdfjs, { default: trabalhador }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]).catch(() => {
    throw new Error("Não consegui carregar o leitor de PDF. Confira a conexão e recarregue o app.");
  });
  pdfjs.GlobalWorkerOptions.workerSrc = trabalhador;
  const carga = pdfjs.getDocument({ data: bytes });
  try {
    const pdf = await carga.promise;
    const paginas: LinhaPdf[][] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, maximo); n++) {
      const { items } = await (await pdf.getPage(n)).getTextContent();
      const linhas: LinhaPdf[] = [];
      let atual: LinhaPdf | undefined;
      for (const item of items) {
        if (!("str" in item)) continue;
        const y = item.transform[5] as number;
        if (item.str) {
          atual ??= { texto: "", y, fim: 0 };
          atual.texto += item.str;
          if (item.str.trim()) atual.fim = Math.max(atual.fim, (item.transform[4] as number) + item.width);
        }
        if (item.hasEOL && atual) {
          linhas.push(atual);
          atual = undefined;
        }
      }
      if (atual) linhas.push(atual);
      paginas.push(linhas);
    }
    return paginas;
  } catch (erro) {
    if ((erro as Error)?.name === "PasswordException") throw new Error("Este PDF tem senha. Salve uma cópia sem senha ou cole o texto.");
    throw new Error("Não consegui ler este PDF. Copie o texto e cole aqui.");
  } finally {
    void carga.destroy();
  }
}
