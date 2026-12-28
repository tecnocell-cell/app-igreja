import { strToU8, zipSync, type Zippable } from "fflate";
import type { Fundo, MensagemCompleta, ModoDaImagem, Topico } from "./api";
import { separarBlocos } from "./TextoFormatado";

/** Monta os arquivos no próprio aparelho: funciona sem internet e a mensagem não sai dele. */

const SECOES = [
  ["observacao", ""],
  ["aplicacao", "Aplicação"],
  ["ilustracao", "Ilustração"],
  ["notas", "Notas"],
] as const;

/** As partes preenchidas de um tópico, na ordem do púlpito. As notas só saem quando a pessoa pede. */
export const secoesDe = (t: Topico, comNotas: boolean) =>
  SECOES.filter(([campo]) => t[campo].trim() && (campo !== "notas" || comNotas)).map(([campo, rotulo]) => ({
    campo,
    rotulo,
    texto: t[campo],
  }));

export function nomeDeArquivo(titulo: string, extensao: string) {
  const nome = titulo
    .replace(/[\u0000-\u001f\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    // O Windows não aceita nome terminado em ponto ou espaço.
    .replace(/[. ]+$/, "");
  return `${nome || "Mensagem"}.${extensao}`;
}

const escapar = (s: string) =>
  s
    // Caracteres de controle, comuns em texto colado, fazem o Office recusar o arquivo inteiro.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACOTE = "http://schemas.openxmlformats.org/package/2006";

const tipos = (padroes: [string, string][], partes: [string, string][]) =>
  `${XML}<Types xmlns="${PACOTE}/content-types">` +
  [["rels", "application/vnd.openxmlformats-package.relationships+xml"], ["xml", "application/xml"], ...padroes]
    .map(([ext, tipo]) => `<Default Extension="${ext}" ContentType="${tipo}"/>`)
    .join("") +
  partes.map(([parte, tipo]) => `<Override PartName="${parte}" ContentType="${tipo}"/>`).join("") +
  "</Types>";

const relacoes = (lista: [tipo: string, alvo: string][]) =>
  `${XML}<Relationships xmlns="${PACOTE}/relationships">` +
  lista
    .map(([tipo, alvo], i) => {
      const completo = tipo === "core-properties" ? `${PACOTE}/relationships/metadata/core-properties` : `${REL}/${tipo}`;
      return `<Relationship Id="rId${i + 1}" Type="${completo}" Target="${alvo}"/>`;
    })
    .join("") +
  "</Relationships>";

const propriedades = (titulo: string) =>
  `${XML}<cp:coreProperties xmlns:cp="${PACOTE}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${escapar(titulo)}</dc:title></cp:coreProperties>`;
const TIPO_PROPRIEDADES: [string, string] = [
  "/docProps/core.xml",
  "application/vnd.openxmlformats-package.core-properties+xml",
];

function empacotar(partes: Record<string, string | Uint8Array>) {
  const arquivos: Zippable = {};
  for (const [caminho, conteudo] of Object.entries(partes)) {
    // Imagens já são comprimidas; tentar de novo só gasta tempo do aparelho.
    arquivos[caminho] = typeof conteudo === "string" ? strToU8(conteudo) : [conteudo, { level: 0 }];
  }
  return zipSync(arquivos);
}

// ---------- Word ----------

const W = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${REL}"`;

const trecho = (texto: string, formato = "") =>
  `<w:r>${formato && `<w:rPr>${formato}</w:rPr>`}${texto
    .split("\n")
    .map((linha) => `<w:t xml:space="preserve">${escapar(linha)}</w:t>`)
    .join("<w:br/>")}</w:r>`;
const paragrafo = (estilo: string, ...trechos: string[]) =>
  `<w:p><w:pPr><w:pStyle w:val="${estilo}"/></w:pPr>${trechos.join("")}</w:p>`;

const estilo = (id: string, nome: string, forma: string, letra: string, base = '<w:basedOn w:val="Normal"/>') =>
  `<w:style w:type="paragraph"${id === "Normal" ? ' w:default="1"' : ""} w:styleId="${id}"><w:name w:val="${nome}"/>${base}<w:qFormat/><w:pPr>${forma}</w:pPr><w:rPr>${letra}</w:rPr></w:style>`;
const espaco = (antes: number, depois: number, linha = 300) =>
  `<w:spacing w:before="${antes}" w:after="${depois}" w:line="${linha}" w:lineRule="auto"/>`;
const ESQUERDA = '<w:jc w:val="left"/>';

const ESTILOS =
  `${XML}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault></w:docDefaults>` +
  estilo("Normal", "Normal", `${espaco(0, 140)}<w:jc w:val="both"/>`, "", "") +
  estilo("Title", "Title", `${espaco(0, 60, 240)}${ESQUERDA}`, '<w:b/><w:sz w:val="48"/>') +
  estilo("Subtitle", "Subtitle", `${espaco(0, 280, 240)}${ESQUERDA}`, '<w:color w:val="506058"/><w:sz w:val="26"/>') +
  estilo("Heading1", "heading 1", `<w:keepNext/>${espaco(360, 80, 240)}${ESQUERDA}<w:outlineLvl w:val="0"/>`, '<w:b/><w:color w:val="14573F"/><w:sz w:val="34"/>') +
  estilo("Heading2", "heading 2", `<w:keepNext/>${espaco(200, 60, 240)}${ESQUERDA}<w:outlineLvl w:val="1"/>`, '<w:b/><w:color w:val="14573F"/><w:sz w:val="26"/>') +
  estilo("Heading3", "heading 3", `<w:keepNext/>${espaco(160, 60, 240)}${ESQUERDA}<w:outlineLvl w:val="2"/>`, "<w:b/>") +
  estilo("Versiculo", "Versículo base", `<w:keepNext/>${espaco(0, 120, 240)}${ESQUERDA}`, '<w:b/><w:color w:val="506058"/>') +
  estilo("FraseChave", "Frase-chave", `<w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="E0B93A"/></w:pBdr>${espaco(60, 60, 260)}<w:ind w:left="200"/>${ESQUERDA}`, '<w:b/><w:sz w:val="26"/>') +
  estilo("Quote", "Quote", `${espaco(0, 140)}<w:ind w:left="480" w:right="240"/>`, "<w:i/>") +
  "</w:styles>";

export function gerarWord(mensagem: MensagemCompleta, comNotas: boolean) {
  const corpo = [paragrafo("Title", trecho(mensagem.titulo))];
  if (mensagem.texto_base.trim()) corpo.push(paragrafo("Subtitle", trecho(mensagem.texto_base)));
  mensagem.topicos.forEach((t, i) => {
    corpo.push(paragrafo("Heading1", trecho(`${i + 1}. ${t.titulo.trim() || "Sem título"}`)));
    if (t.versiculo_base.trim()) corpo.push(paragrafo("Versiculo", trecho(t.versiculo_base)));
    if (t.frase_chave.trim()) corpo.push(paragrafo("FraseChave", trecho(t.frase_chave.trim())));
    for (const { rotulo, texto } of secoesDe(t, comNotas)) {
      if (rotulo) corpo.push(paragrafo("Heading2", trecho(rotulo)));
      for (const b of separarBlocos(texto)) {
        if (b.tipo === "titulo") corpo.push(paragrafo("Heading3", trecho(b.texto)));
        else if (b.tipo === "citacao") corpo.push(paragrafo("Quote", trecho(b.texto)));
        else corpo.push(paragrafo("Normal", b.chamada ? trecho(b.chamada, "<w:b/>") : "", trecho(b.texto)));
      }
    }
  });
  const word = "application/vnd.openxmlformats-officedocument.wordprocessingml";
  return empacotar({
    "[Content_Types].xml": tipos([], [
      ["/word/document.xml", `${word}.document.main+xml`],
      ["/word/styles.xml", `${word}.styles+xml`],
      ["/word/settings.xml", `${word}.settings+xml`],
      ["/word/footer1.xml", `${word}.footer+xml`],
      TIPO_PROPRIEDADES,
    ]),
    "_rels/.rels": relacoes([["officeDocument", "word/document.xml"], ["core-properties", "docProps/core.xml"]]),
    "docProps/core.xml": propriedades(mensagem.titulo),
    "word/document.xml": `${XML}<w:document ${W}><w:body>${corpo.join("")}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1247" w:right="1247" w:bottom="1247" w:left="1247" w:header="624" w:footer="624" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    "word/_rels/document.xml.rels": relacoes([["styles", "styles.xml"], ["settings", "settings.xml"], ["footer", "footer1.xml"]]),
    "word/styles.xml": ESTILOS,
    // Sem separar sílabas, o texto justificado abre buracos entre as palavras.
    "word/settings.xml": `${XML}<w:settings ${W}><w:autoHyphenation/></w:settings>`,
    "word/footer1.xml": `${XML}<w:ftr ${W}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`,
  });
}

// ---------- Slides ----------

export interface SlideExportado {
  titulo: string;
  texto: string;
  subtitulo: string;
  fundo: Fundo;
  imagem?: string | null;
  imagem_modo?: ModoDaImagem;
}

/** Cada mistura de fundo e foto vira um desenho só, que pode se repetir nos slides. */
export const chaveDoFundo = (s: SlideExportado) => (s.imagem ? `${s.fundo}-${s.imagem_modo ?? "fundo"}-${s.imagem}` : s.fundo);

/** O que o telão mostraria do começo ao fim. Sem slides prontos, sai um por tópico. */
export function slidesParaExportar({ titulo, texto_base, topicos, slides }: MensagemCompleta): SlideExportado[] {
  const corpo: SlideExportado[] = slides.length
    ? slides
    : topicos.map((t) => ({ titulo: t.titulo, texto: t.frase_chave, subtitulo: t.versiculo_base, fundo: "mata" }));
  const visiveis = corpo.filter((s) => s.imagem || `${s.titulo}${s.texto}${s.subtitulo}`.trim());
  const igual = (a = "", b = "") => a.trim().toLowerCase() === b.trim().toLowerCase();
  if (igual(visiveis[0]?.titulo, titulo)) return visiveis;
  return [{ titulo, texto: "", subtitulo: texto_base, fundo: visiveis[0]?.fundo ?? "mata" }, ...visiveis];
}

/** Um slide por bloco, separados por linha em branco: a forma que os programas de projeção costumam aceitar. */
export const textoDosSlides = (slides: SlideExportado[]) =>
  slides
    .map((s) =>
      (s.imagem && s.imagem_modo === "inteira" ? [] : [s.titulo, s.texto, s.subtitulo])
        .map((parte) => parte.trim().replace(/\n\s*\n/g, "\n"))
        .filter(Boolean)
        .join("\n"),
    )
    .filter(Boolean)
    .join("\n\n");

/** Largura, em pontos, de um texto de uma linha escrito em Arial. */
export type Medir = (texto: string, pontos: number, negrito: boolean) => number;
export interface FundoExportado {
  imagem: Uint8Array;
  cor: string;
  destaque: string;
}

// Em pontos. As medidas repetem as do telão (.slide, em estilo.css): margem de 7% e a letra que couber.
const TELA = { largura: 960, altura: 540 };
const CAIXA = { x: 67, y: 38, largura: 826, altura: 464 };
const ENTRELINHA = 1.2;
const EMU = 12700;

interface Parte {
  texto: string;
  /** Tamanho em relação à letra do slide. */
  escala: number;
  negrito: boolean;
  destaque?: boolean;
}

const partesDe = (s: SlideExportado): Parte[] =>
  [
    { texto: s.titulo.trim().toUpperCase(), escala: 1.05, negrito: true },
    { texto: s.texto.trim(), escala: 0.72, negrito: false },
    { texto: s.subtitulo.trim(), escala: 0.5, negrito: true, destaque: true },
  ].filter((p) => p.texto);

function contarLinhas(texto: string, pontos: number, negrito: boolean, medir: Medir, largura: number) {
  let total = 0;
  for (const linha of texto.split("\n")) {
    total++;
    let atual = "";
    for (const palavra of linha.split(/\s+/)) {
      // Uma palavra que não cabe sozinha seria partida no meio.
      if (medir(palavra, pontos, negrito) > largura) return Infinity;
      const junto = atual ? `${atual} ${palavra}` : palavra;
      if (medir(junto, pontos, negrito) > largura) {
        total++;
        atual = palavra;
      } else atual = junto;
    }
  }
  return total;
}

/** A maior letra em que o slide inteiro cabe. */
export function tamanhoQueCabe(partes: Parte[], medir: Medir, largura = CAIXA.largura) {
  let menor = 8;
  let maior = 87;
  for (let i = 0; i < 9; i++) {
    const meio = (menor + maior) / 2;
    const altura = partes.reduce((soma, p, n) => {
      const letra = meio * p.escala;
      return soma + (n ? meio * 0.55 : 0) + contarLinhas(p.texto, letra, p.negrito, medir, largura) * letra * ENTRELINHA;
    }, 0);
    if (altura <= CAIXA.altura) menor = meio;
    else maior = meio;
  }
  return menor;
}

const P = `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`;
const GRUPO =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

function paginaDe(s: SlideExportado, { cor, destaque }: FundoExportado, medir: Medir) {
  const modo = s.imagem ? (s.imagem_modo ?? "fundo") : undefined;
  const partes = modo === "inteira" ? [] : partesDe(s);
  // Com a foto ao lado, o texto fica na metade esquerda, como no telão.
  const largura = modo === "lado" ? TELA.largura / 2 - CAIXA.x : CAIXA.largura;
  const letra = tamanhoQueCabe(partes, medir, largura);
  const alinhar = s.texto.trim() ? "l" : "ctr";
  const paragrafos = partes
    .flatMap((p, n) =>
      p.texto.split("\n").map((linha, i) => {
        const antes = n && !i ? Math.round(letra * 55) : 0;
        const atributos = `lang="pt-BR" sz="${Math.floor(letra * p.escala) * 100}" b="${p.negrito ? 1 : 0}"`;
        const pintura = `<a:solidFill><a:srgbClr val="${p.destaque ? destaque : cor}"/></a:solidFill><a:latin typeface="Arial"/><a:cs typeface="Arial"/>`;
        return (
          `<a:p><a:pPr algn="${alinhar}"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="${antes}"/></a:spcBef></a:pPr>` +
          (linha.trim() ? `<a:r><a:rPr ${atributos}>${pintura}</a:rPr><a:t>${escapar(linha)}</a:t></a:r>` : "") +
          `<a:endParaRPr ${atributos}/></a:p>`
        );
      }),
    )
    .join("");
  const { x, y, altura } = CAIXA;
  return (
    `${XML}<p:sld ${P}><p:cSld><p:bg><p:bgPr><a:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GRUPO}` +
    `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Texto"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x * EMU}" y="${y * EMU}"/><a:ext cx="${largura * EMU}" cy="${altura * EMU}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>` +
    `<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paragrafos || "<a:p/>"}</p:txBody></p:sp>` +
    `</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
  );
}

const corDoTema = (nome: string, valor: string) => `<a:${nome}><a:srgbClr val="${valor}"/></a:${nome}>`;
const PREENCHIMENTO = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const CONTORNO = `<a:ln w="9525">${PREENCHIMENTO}</a:ln>`;
const EFEITO = "<a:effectStyle><a:effectLst/></a:effectStyle>";
const FONTE = '<a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/>';
const TEMA =
  `${XML}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Pregador"><a:themeElements><a:clrScheme name="Pregador">` +
  corDoTema("dk1", "12201A") + corDoTema("lt1", "FFFFFF") + corDoTema("dk2", "14573F") + corDoTema("lt2", "F3F5F2") +
  corDoTema("accent1", "14573F") + corDoTema("accent2", "F9DF7B") + corDoTema("accent3", "7FD6B0") +
  corDoTema("accent4", "EE6C1F") + corDoTema("accent5", "506058") + corDoTema("accent6", "A8281E") +
  corDoTema("hlink", "14573F") + corDoTema("folHlink", "506058") +
  `</a:clrScheme><a:fontScheme name="Pregador"><a:majorFont>${FONTE}</a:majorFont><a:minorFont>${FONTE}</a:minorFont></a:fontScheme>` +
  `<a:fmtScheme name="Pregador"><a:fillStyleLst>${PREENCHIMENTO.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${CONTORNO.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${EFEITO.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${PREENCHIMENTO.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

export function gerarPowerPoint(
  titulo: string,
  slides: SlideExportado[],
  /** Pela chaveDoFundo. */
  fundos: Map<string, FundoExportado>,
  medir: Medir,
) {
  const tipo = "application/vnd.openxmlformats-officedocument.presentationml";
  const partes: Record<string, string | Uint8Array> = {
    "[Content_Types].xml": tipos([["jpeg", "image/jpeg"]], [
      ["/ppt/presentation.xml", `${tipo}.presentation.main+xml`],
      ["/ppt/slideMasters/slideMaster1.xml", `${tipo}.slideMaster+xml`],
      ["/ppt/slideLayouts/slideLayout1.xml", `${tipo}.slideLayout+xml`],
      ["/ppt/theme/theme1.xml", "application/vnd.openxmlformats-officedocument.theme+xml"],
      ...slides.map((_, i): [string, string] => [`/ppt/slides/slide${i + 1}.xml`, `${tipo}.slide+xml`]),
      TIPO_PROPRIEDADES,
    ]),
    "_rels/.rels": relacoes([["officeDocument", "ppt/presentation.xml"], ["core-properties", "docProps/core.xml"]]),
    "docProps/core.xml": propriedades(titulo),
    "ppt/presentation.xml": `${XML}<p:presentation ${P}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides
      .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`)
      .join("")}</p:sldIdLst><p:sldSz cx="${TELA.largura * EMU}" cy="${TELA.altura * EMU}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    "ppt/_rels/presentation.xml.rels": relacoes([
      ["slideMaster", "slideMasters/slideMaster1.xml"],
      ["theme", "theme/theme1.xml"],
      ...slides.map((_, i): [string, string] => ["slide", `slides/slide${i + 1}.xml`]),
    ]),
    "ppt/theme/theme1.xml": TEMA,
    "ppt/slideMasters/slideMaster1.xml": `${XML}<p:sldMaster ${P}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="0B1D16"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GRUPO}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
    "ppt/slideMasters/_rels/slideMaster1.xml.rels": relacoes([["slideLayout", "../slideLayouts/slideLayout1.xml"], ["theme", "../theme/theme1.xml"]]),
    "ppt/slideLayouts/slideLayout1.xml": `${XML}<p:sldLayout ${P} type="blank"><p:cSld name="Em branco"><p:spTree>${GRUPO}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels": relacoes([["slideMaster", "../slideMasters/slideMaster1.xml"]]),
  };
  for (const [nome, { imagem }] of fundos) partes[`ppt/media/${nome}.jpeg`] = imagem;
  slides.forEach((s, i) => {
    partes[`ppt/slides/slide${i + 1}.xml`] = paginaDe(s, fundos.get(chaveDoFundo(s))!, medir);
    partes[`ppt/slides/_rels/slide${i + 1}.xml.rels`] = relacoes([
      ["slideLayout", "../slideLayouts/slideLayout1.xml"],
      ["image", `../media/${chaveDoFundo(s)}.jpeg`],
    ]);
  });
  return empacotar(partes);
}
