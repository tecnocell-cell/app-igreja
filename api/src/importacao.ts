import { randomUUID } from "node:crypto";

/**
 * Importar uma pregação pronta. Quem separa (a IA ou `separarSemIa`) só diz a que campo pertence cada
 * trecho numerado; o texto é copiado daqui. Assim nada do pregador é reescrito, e o que sobra vai para as notas.
 */
export interface Trecho {
  linha: number;
  texto: string;
}
export interface TopicoDoPlano {
  titulo: string;
  versiculo_base: string;
  frase_chave: string;
  observacao: number[];
  aplicacao: number[];
  ilustracao: number[];
}
export interface Plano {
  titulo: string;
  texto_base: string;
  topicos: TopicoDoPlano[];
}

const MAXIMO_DO_CAMPO = 20_000;
const MAXIMO_DO_TRECHO = 600;

/** Uma linha por trecho; as muito longas são divididas entre frases, para caberem em campos diferentes. */
export function dividir(texto: string): Trecho[] {
  const linhas = texto.replace(/\0/g, "").split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);
  return linhas.flatMap((linha, i) => {
    if (linha.length <= MAXIMO_DO_TRECHO) return [{ linha: i, texto: linha }];
    const partes: string[] = [];
    for (const frase of linha.split(/(?<=[.!?…]["”’)]?)\s+/)) {
      const ultima = partes.at(-1);
      if (ultima !== undefined && ultima.length + frase.length < MAXIMO_DO_TRECHO) partes[partes.length - 1] = `${ultima} ${frase}`;
      else partes.push(frase);
    }
    return partes.map((parte) => ({ linha: i, texto: parte }));
  });
}

const semEnfeite = (s: string) =>
  s.replace(/^#+\s*/, "").replace(/^(\d{1,2}|[IVX]{1,5})\s*[.)\-–—]\s+/, "").replace(/\s*:$/, "").trim();
const comparavel = (s: string) =>
  semEnfeite(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const ROTULOS = {
  aplicacao: /^aplica[cç](?:[aã]o|[oõ]es)(?: pr[aá]ticas?)?\s*(?::\s*|$)/i,
  ilustracao: /^ilustra[cç](?:[aã]o|[oõ]es)\s*(?::\s*|$)/i,
  frase_chave: /^frase[- ]chave\s*:\s*/i,
};
const semRotulo = (s: string) => s.replace(ROTULOS.aplicacao, "").replace(ROTULOS.ilustracao, "");

/** Só aceita uma referência cujos números estejam no texto: a IA não pode trazer versículos de fora. */
function referenciaDoTexto(referencia: string, texto: string) {
  const numeros = referencia.match(/\d+/g) ?? [];
  const noTexto = new Set(texto.match(/\d+/g));
  return numeros.length && numeros.every((n) => noTexto.has(n)) ? referencia.trim().slice(0, 200) : "";
}

const linhaSolta = (s: string) => s.length <= 80 && !/[.!?…]["”]?$/.test(s);

function juntar(trechos: Trecho[], numeros: number[]) {
  let texto = "";
  let anterior: Trecho | undefined;
  for (const n of [...numeros].sort((a, b) => a - b)) {
    const trecho = trechos[n]!;
    const parte = semRotulo(trecho.texto);
    if (!parte) continue;
    // Um subtítulo fica junto do que ele apresenta; entre parágrafos vai uma linha em branco.
    const separador = anterior?.linha === trecho.linha ? " " : anterior && linhaSolta(anterior.texto) ? "\n" : "\n\n";
    texto += (texto && separador) + parte;
    anterior = trecho;
  }
  return texto;
}

/** Parte um texto maior que o campo, de preferência numa quebra de linha. */
function fatiar(texto: string) {
  const fatias: string[] = [];
  while (texto.length > MAXIMO_DO_CAMPO) {
    const quebra = texto.lastIndexOf("\n\n", MAXIMO_DO_CAMPO);
    const fim = quebra > 0 ? quebra : MAXIMO_DO_CAMPO;
    fatias.push(texto.slice(0, fim));
    texto = texto.slice(fim).trimStart();
  }
  return [...fatias, texto];
}

const CAMPOS = ["observacao", "aplicacao", "ilustracao"] as const;

/** Transforma o plano em campos prontos para gravar. Os índices de trecho no plano começam em 0. */
export function montar(plano: Plano, trechos: Trecho[]) {
  const textoTodo = trechos.map((t) => t.texto).join("\n");
  const livres = new Set(trechos.keys());
  const separados = plano.topicos.map((topico) => {
    const numeros = { observacao: [] as number[], aplicacao: [] as number[], ilustracao: [] as number[], notas: [] as number[] };
    // Um trecho repetido fica só no primeiro lugar em que apareceu.
    for (const campo of CAMPOS) for (const n of topico[campo]) if (livres.delete(n)) numeros[campo].push(n);
    return { topico, numeros };
  });

  // Títulos e referências que já viraram campo não precisam se repetir nas notas.
  const jaUsados = new Set(
    [plano.titulo, plano.texto_base, ...plano.topicos.flatMap((t) => [t.titulo, t.versiculo_base, t.frase_chave, `${t.titulo} ${t.versiculo_base}`])].map(comparavel),
  );
  const donos = new Map<number, number>();
  separados.forEach(({ numeros }, i) => CAMPOS.forEach((c) => numeros[c].forEach((n) => donos.set(n, i))));
  let dono = 0;
  for (const n of trechos.keys()) {
    dono = donos.get(n) ?? dono;
    const conteudo = semRotulo(trechos[n]!.texto).replace(ROTULOS.frase_chave, "").replace(ROTULO_TITULO, "").replace(ROTULO_TEXTO, "");
    if (livres.has(n) && !jaUsados.has(comparavel(conteudo))) separados[dono]?.numeros.notas.push(n);
  }

  const sobras: string[] = [];
  const caber = (texto: string) => {
    const [primeira, ...resto] = fatiar(texto);
    sobras.push(...resto);
    return primeira!;
  };
  const topicos = separados.map(({ topico, numeros }, i) => ({
    id: randomUUID() as string,
    titulo: semEnfeite(topico.titulo).slice(0, 200) || `Tópico ${i + 1}`,
    versiculo_base: referenciaDoTexto(topico.versiculo_base, textoTodo),
    frase_chave: topico.frase_chave.trim().slice(0, 500),
    observacao: caber(juntar(trechos, numeros.observacao)),
    aplicacao: caber(juntar(trechos, numeros.aplicacao)),
    ilustracao: caber(juntar(trechos, numeros.ilustracao)),
    notas: caber(juntar(trechos, numeros.notas)),
  }));
  for (const observacao of sobras) {
    topicos.push({
      id: randomUUID(), titulo: "Continuação do texto", versiculo_base: "", frase_chave: "", observacao, aplicacao: "", ilustracao: "", notas: "",
    });
  }
  return {
    titulo: semEnfeite(plano.titulo).slice(0, 200) || "Pregação importada",
    texto_base: referenciaDoTexto(plano.texto_base, textoTodo),
    topicos,
  };
}
export type Importada = ReturnType<typeof montar>;

const LIVROS =
  "g[eê]nesis|gn|[eê]xodo|[eê]x|lev[ií]tico|lv|n[uú]meros|nm|deuteron[oô]mio|dt|josu[eé]|js|ju[ií]zes|jz|rute|rt|samuel|sm|reis|rs|cr[oô]nicas|cr|" +
  "esdras|ed|neemias|ne|ester|et|j[oó]|salmos?|sl|prov[eé]rbios|pv|eclesiastes|ec|c[aâ]nticos|cantares|ct|isa[ií]as|is|jeremias|jr|lamenta[cç][oõ]es|lm|" +
  "ezequiel|ez|daniel|dn|os[eé]ias|os|joel|jl|am[oó]s|am|obadias|ob|jonas|jn|miqu[eé]ias|mq|naum|na|habacuque|hc|sofonias|sf|ageu|ag|zacarias|zc|malaquias|ml|" +
  "mateus|mt|marcos|mc|lucas|lc|jo[aã]o|jo|atos|at|romanos|rm|cor[ií]ntios|co|g[aá]latas|gl|ef[eé]sios|ef|filipenses|fp|colossenses|cl|tessalonicenses|ts|" +
  "tim[oó]teo|tm|tito|tt|filemom|fm|hebreus|hb|tiago|tg|pedro|pe|judas|jd|apocalipse|ap";
const REFERENCIA = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:[1-3]\\s?[ªa]?\\s?)?(?:${LIVROS})\\.?\\s*\\d{1,3}(?:\\s*[:.]\\s*\\d{1,3}(?:\\s*[-–]\\s*\\d{1,3})?(?:\\s*,\\s*\\d{1,3})*)?(?!\\p{N})`,
  "iu",
);
const acharReferencia = (s: string) => {
  const achada = s.match(REFERENCIA)?.[0].trim() ?? "";
  // "Os 12 discípulos" e "na 3ª" não são referências: abreviação sem versículo só vale com inicial maiúscula e dois pontos.
  return /[:.]\s*\d/.test(achada) || /\p{L}{4,}/u.test(achada) ? achada : "";
};

const ROTULO_TITULO = /^(?:tema|t[ií]tulo|mensagem|serm[aã]o)\s*:\s*/i;
const ROTULO_TEXTO = /^(?:(?:texto|leitura)(?: base| b[ií]blic[ao]| principal| central| [aá]ureo)?|passagem)\s*(?::|\s[—–-])\s*/i;
const terminaFrase = /[.,;!?…]["”]?$/;
/** Número e sinal de "1. Título" ou "II - Título". */
const marcaDoTitulo = (s: string) => {
  const m = s.length <= 160 ? /^(\d{1,2}|[IVX]{1,5})\s*([.)\-–—])\s+\S/.exec(s) : null;
  return m && { numero: m[1]!, estilo: `${/\d/.test(m[1]!) ? "1" : "I"}${m[2]}` };
};
const tituloNumerado = (s: string) => marcaDoTitulo(s) !== null;

/** "O veneno da língua (Tiago 4:11-12 e 3:9)" guarda a referência no campo dela, e não no título. */
function separarTitulo(linha: string) {
  const m = /^(.{3,}?)\s*\(([^()]+)\)\s*:?$/.exec(linha);
  return m && acharReferencia(m[2]!) ? { titulo: semEnfeite(m[1]!), versiculo_base: m[2]!.trim() } : { titulo: semEnfeite(linha), versiculo_base: "" };
}

/** Os subtítulos de um texto: "A geometria da cruz: na teologia…" e "De onde veio o bronze? (Êx 38:8): …". */
export function chamadas(texto: string) {
  return texto.split("\n").flatMap((l) => {
    const [, nome] = /^(\p{Lu}[^:.!\n]{4,90}?(?:\([^()]*\))?)\s*:\s/u.exec(l) ?? [];
    return nome ? [nome.replace(/\s*\([^()]*\)$/, "").trim()] : [];
  });
}
const tituloClaro = (s: string) =>
  /^#{1,4}\s+\S/.test(s) ||
  (s.length <= 80 && /^(?:introdu[cç][aã]o|conclus[aã]o)(?!\p{L})/iu.test(s) && !terminaFrase.test(s)) ||
  (s.length <= 80 && !terminaFrase.test(s) && /\p{Lu}{4,}/u.test(s) && s === s.toUpperCase());

/** Sem IA: reconhece títulos, "Aplicação:", "Ilustração:" e referências pela forma do texto. */
export function separarSemIa(trechos: Trecho[]): Plano {
  const texto = (n: number) => trechos[n]?.texto ?? "";
  const usados = new Set<number>();

  let titulo = "";
  const rotulado = [...trechos.keys()].slice(0, 5).find((n) => ROTULO_TITULO.test(texto(n)) && texto(n).length <= 200);
  const primeira = texto(0);
  if (rotulado !== undefined) {
    titulo = texto(rotulado).replace(ROTULO_TITULO, "");
    usados.add(rotulado);
  } else if (primeira.length <= 120 && !/[.,;]$/.test(primeira) && !tituloNumerado(primeira) && !/^introdu/i.test(primeira) && !ROTULO_TEXTO.test(primeira)) {
    titulo = primeira;
    usados.add(0);
  }

  let texto_base = "";
  for (const n of [...trechos.keys()].slice(0, 8)) {
    const linha = texto(n);
    const referencia = acharReferencia(linha);
    if (usados.has(n) || !referencia) continue;
    if (ROTULO_TEXTO.test(linha) || linha.length <= referencia.length + 2) {
      texto_base = referencia;
      // Seguida da citação, a linha continua no texto, como título dela.
      if (linha.replace(ROTULO_TEXTO, "").length <= referencia.length + 2 && !/^["“]/.test(texto(n + 1))) usados.add(n);
      break;
    }
  }

  const restantes = [...trechos.keys()].filter((n) => !usados.has(n));
  // Vale o jeito de numerar do primeiro título: em "1. Ponto", uma lista "1) item" no meio do texto não é outro ponto.
  const estilo = restantes.map((n) => marcaDoTitulo(texto(n))?.estilo).find(Boolean);
  const comTitulo = new Set(restantes.filter((n) => tituloClaro(texto(n)) || (estilo && marcaDoTitulo(texto(n))?.estilo === estilo)));
  if (!comTitulo.size) {
    // Sem marcas claras, vale a linha curta, sem ponto final, seguida de um parágrafo.
    for (const n of restantes) {
      const s = texto(n);
      if (s.length <= 60 && !terminaFrase.test(s) && !Object.values(ROTULOS).some((r) => r.test(s)) && texto(n + 1).length > 80) comTitulo.add(n);
    }
  }

  const topicos: TopicoDoPlano[] = [];
  const novo = (nome: string, versiculo_base = "") => {
    const t: TopicoDoPlano = { titulo: nome, versiculo_base, frase_chave: "", observacao: [], aplicacao: [], ilustracao: [] };
    topicos.push(t);
    return t;
  };
  let campo: (typeof CAMPOS)[number] = "observacao";
  // Um subtítulo ou uma data antes do primeiro título não é uma introdução: sobra, e vai para as notas.
  const antes = comTitulo.size ? restantes.slice(0, restantes.findIndex((n) => comTitulo.has(n))) : [];
  const soltas = new Set(antes.reduce((soma, n) => soma + texto(n).length, 0) < 250 ? antes : []);
  for (const n of restantes) {
    if (soltas.has(n)) continue;
    const linha = texto(n);
    let topico = topicos.at(-1);
    if (comTitulo.has(n) && topicos.length < 60) {
      const separado = separarTitulo(linha);
      topico = novo(separado.titulo, separado.versiculo_base);
      campo = "observacao";
    } else {
      topico ??= novo(comTitulo.size ? "Introdução" : titulo || "Mensagem");
      const rotulo = (["aplicacao", "ilustracao"] as const).find((c) => ROTULOS[c].test(linha));
      if (ROTULOS.frase_chave.test(linha) && !topico.frase_chave) {
        topico.frase_chave = linha.replace(ROTULOS.frase_chave, "");
        continue;
      }
      // O rótulo sozinho na linha vale até o próximo; na mesma linha do texto, vale só para ela.
      if (rotulo && !semRotulo(linha)) campo = rotulo;
      else topico[rotulo ?? campo].push(n);
    }
    topico.versiculo_base ||= acharReferencia(linha);
  }
  if (!topicos.length) novo(titulo || "Mensagem");
  return { titulo, texto_base, topicos };
}
