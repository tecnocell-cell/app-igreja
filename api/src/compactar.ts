import type { RequestHandler } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { gzip } from "node:zlib";

const compactar = promisify(gzip);
/** Abaixo disto, compactar não compensa. */
const MINIMO = 1400;
const TIPOS: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8",
};
const aceita = (cabecalho: string | undefined) => /\bgzip\b(?!\s*;\s*q=0(?:\.0*)?(?:,|$))/.test(cabecalho ?? "");

/** As respostas grandes da API vão compactadas: a lista de pessoas ou os hinos chegam bem mais rápido no celular. */
export const jsonCompactado: RequestHandler = (req, res, next) => {
  const comum = res.json.bind(res);
  res.json = (corpo) => {
    const texto = JSON.stringify(corpo);
    if (texto === undefined || texto.length < MINIMO) return comum(corpo);
    res.vary("Accept-Encoding");
    if (!aceita(req.get("Accept-Encoding"))) return comum(corpo);
    void compactar(texto).then((dados) => {
      if (res.headersSent || res.destroyed) return;
      if (!res.get("Content-Type")) res.type("json");
      res.set("Content-Encoding", "gzip").send(dados);
    }, next);
    return res;
  };
  next();
};

/** Entrega a cópia .gz feita na montagem (web/compactar.mjs), quando existe. Quem não aceita recebe o arquivo comum. */
export function arquivosCompactados(pasta: string): RequestHandler {
  const raiz = path.resolve(pasta);
  return (req, res, next) => {
    const tipo = TIPOS[path.extname(req.path)];
    if (!tipo || (req.method !== "GET" && req.method !== "HEAD")) return next();
    let arquivo: string;
    try {
      arquivo = path.join(raiz, `${decodeURIComponent(req.path)}.gz`);
    } catch {
      return next();
    }
    if (!arquivo.startsWith(raiz + path.sep) || !existsSync(arquivo)) return next();
    res.vary("Accept-Encoding");
    if (!aceita(req.get("Accept-Encoding"))) return next();
    // Quem entrega continua sendo o express.static: a etiqueta, a validade e o "não mudou" valem do mesmo jeito.
    res.set({ "Content-Encoding": "gzip", "Content-Type": tipo });
    req.url = req.url.replace(/(\?|$)/, ".gz$1");
    next();
  };
}
