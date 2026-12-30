import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { host, porta, proxies } from "./ambiente.js";
import { criarApp } from "./app.js";
import { prepararSites } from "./cms.js";
import { criarContas } from "./contas.js";
import { pastaDasCopias } from "./copias.js";
import { abrirBanco, migrar } from "./db.js";
import { criarCriadorComIa, criarApoiadorComIa, criarExplicadorComIa, criarGeradorComIa, criarImportadorComIa } from "./ia.js";
import { codigoLimpo, novoCodigo } from "./igrejas.js";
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

// Sem nenhuma conta, quem chegasse primeiro ficaria com a presidência. O código só aparece aqui, no servidor, e muda a
// cada vez que o app é ligado, até a primeira conta existir.
const { primeira } = await criarContas(db).situacao();
const codigoDeInstalacao = codigoLimpo(process.env.CODIGO_INSTALACAO ?? "") || novoCodigo();
if (primeira) console.log(`Ainda não há contas. Código de instalação, para criar a do pastor presidente: ${codigoDeInstalacao}`);

const lembretes = await criarLembretes(db, process.env.CONTATO_PUSH ?? "https://example.com");
const mandarLembretes = () =>
  void lembretes.enviarDevidos().catch((erro: Error) => console.error("Lembretes:", erro.message));
const relogio = setInterval(mandarLembretes, 30_000);

// A IA só liga quando alguém põe a chave de propósito: cada uso é cobrado.
const temChave = Boolean(process.env.ANTHROPIC_API_KEY);

const pastaBiblia = fileURLToPath(new URL("../../web/public", import.meta.url));

const pastaWeb = fileURLToPath(new URL("../../web/dist", import.meta.url));
// Sem o site montado não há fotos: fica para a próxima vez que ligar.
if (existsSync(pastaWeb)) await prepararSites(db, pastaWeb).catch((erro: Error) => console.error("Site pronto:", erro.message));

const app = criarApp(db, {
  pastaWeb,
  pastaMaterial: process.env.PASTA_MATERIAL ?? fileURLToPath(new URL("../material", import.meta.url)),
  donoDoPulpito: process.env.PULPITO_DONO,
  donoDoSistema: process.env.SISTEMA_DONO || process.env.PULPITO_DONO,
  codigoDeInstalacao,
  cookieSeguro: process.env.NODE_ENV === "production",
  proxies,
  // Com o banco embutido não há cópia automática: ela depende dos programas do PostgreSQL.
  pastaCopias: process.env.DATABASE_URL ? pastaDasCopias() : undefined,
  gerarComIa: temChave ? criarGeradorComIa(process.env.IA_MODELO) : undefined,
  importarComIa: temChave ? criarImportadorComIa(process.env.IA_MODELO) : undefined,
  criarComIa: temChave ? criarCriadorComIa(pastaBiblia, process.env.IA_MODELO) : undefined,
  explicarComIa: temChave ? criarExplicadorComIa(process.env.IA_MODELO) : undefined,
  apoiarComIa: temChave ? criarApoiadorComIa(process.env.IA_MODELO) : undefined,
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
