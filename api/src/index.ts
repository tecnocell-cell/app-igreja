import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { host, porta } from "./ambiente.js";
import { criarApp } from "./app.js";
import { abrirBanco, migrar } from "./db.js";
import { criarCriadorComIa, criarExplicadorComIa, criarGeradorComIa, criarImportadorComIa } from "./ia.js";
import { criarLembretes } from "./lembretes.js";

// O banco embutido é uma pasta que só um programa pode abrir por vez. Se a porta já está em uso, o app já está ligado:
// sai antes de tocar nos dados.
await new Promise<void>((seguir) => {
  const teste = createServer();
  teste.once("error", (erro: NodeJS.ErrnoException) => {
    console.error(erro.code === "EADDRINUSE" ? `A porta ${porta} já está em uso. O app já deve estar ligado.` : erro.message);
    process.exit(1);
  });
  teste.listen(porta, host, () => teste.close(() => seguir()));
});

const db = await abrirBanco();
const novas = await migrar(db);
if (novas.length) console.log(`Migrações aplicadas: ${novas.join(", ")}`);

const lembretes = await criarLembretes(db, process.env.CONTATO_PUSH ?? "https://example.com");
const mandarLembretes = () =>
  void lembretes.enviarDevidos().catch((erro: Error) => console.error("Lembretes:", erro.message));
const relogio = setInterval(mandarLembretes, 30_000);

// A IA só liga quando alguém põe a chave de propósito: cada uso é cobrado.
const temChave = Boolean(process.env.ANTHROPIC_API_KEY);

const pastaBiblia = fileURLToPath(new URL("../../web/public", import.meta.url));

const app = criarApp(db, {
  pastaWeb: fileURLToPath(new URL("../../web/dist", import.meta.url)),
  cookieSeguro: process.env.NODE_ENV === "production",
  proxies: Number(process.env.PROXIES ?? 0),
  gerarComIa: temChave ? criarGeradorComIa(process.env.IA_MODELO) : undefined,
  importarComIa: temChave ? criarImportadorComIa(process.env.IA_MODELO) : undefined,
  criarComIa: temChave ? criarCriadorComIa(pastaBiblia, process.env.IA_MODELO) : undefined,
  explicarComIa: temChave ? criarExplicadorComIa(process.env.IA_MODELO) : undefined,
  pastaBiblia,
  lembretes,
});
const servidor = app.listen(porta, host, (erro) => {
  if (erro) throw erro;
  console.log(`API em http://${host}:${porta} (${process.env.DATABASE_URL ? "PostgreSQL" : "banco embutido"})`);
});

for (const sinal of ["SIGINT", "SIGTERM"] as const) {
  process.once(sinal, () => {
    clearInterval(relogio);
    servidor.close(() => void db.close().finally(() => process.exit(0)));
    servidor.closeAllConnections();
  });
}
