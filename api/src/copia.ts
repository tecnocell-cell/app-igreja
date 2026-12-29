// Uso: npm run copia. No servidor, um relógio do sistema chama todo dia (ver servidor/instalar.sh).
// Copia o banco inteiro para um arquivo, confere lendo tudo de volta e apaga as cópias velhas.
import { spawn } from "node:child_process";
import { chmod, copyFile, mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { devNull } from "node:os";
import path from "node:path";
import "./ambiente.js";
import { copiasQueSaem, nomeDaCopia, pastaDasCopias } from "./copias.js";

const endereco = process.env.DATABASE_URL;

/** Os programas do PostgreSQL. A senha vai pelo ambiente: na linha de comando, qualquer um do servidor a veria. */
function rodar(programa: string, args: string[], senha = "") {
  const caminho = process.env.PASTA_POSTGRES ? path.join(process.env.PASTA_POSTGRES, programa) : programa;
  return new Promise<void>((pronto, falhou) => {
    const p = spawn(caminho, args, { stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, ...(senha && { PGPASSWORD: senha }) } });
    p.once("error", (e) => falhou(new Error(`Não consegui rodar ${programa}: ${e.message}`)));
    p.once("close", (codigo) => (codigo === 0 ? pronto() : falhou(new Error(`${programa} terminou com erro (${codigo}).`))));
  });
}

async function limpar(pasta: string) {
  for (const velha of copiasQueSaem(await readdir(pasta))) await rm(path.join(pasta, velha));
}

async function copiar() {
  if (!endereco) throw new Error("Sem DATABASE_URL. Com o banco embutido, feche o app e copie a pasta api/.dados.");
  process.umask(0o077);
  const pasta = pastaDasCopias();
  await mkdir(pasta, { recursive: true, mode: 0o700 });

  const url = new URL(endereco);
  const senha = decodeURIComponent(url.password);
  url.password = "";
  const nome = nomeDaCopia(new Date());
  // Só ganha o nome definitivo depois de conferida: cópia pela metade nunca passa por boa.
  const parcial = path.join(pasta, `${nome}.parcial`);
  try {
    await rodar("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", `--file=${parcial}`, `--dbname=${url}`], senha);
    await rodar("pg_restore", [`--file=${devNull}`, parcial]);
    await chmod(parcial, 0o600);
    await rename(parcial, path.join(pasta, nome));
  } finally {
    await rm(parcial, { force: true });
  }
  await limpar(pasta);
  const { size } = await stat(path.join(pasta, nome));
  console.log(`Cópia feita e conferida: ${path.join(pasta, nome)} (${(size / 1048576).toFixed(1)} MB)`);

  const outra = process.env.COPIA_EXTRA;
  if (!outra) return;
  // A pasta precisa já existir: se o outro disco não estiver montado, criar aqui gravaria no mesmo disco, sem ninguém notar.
  await stat(outra).catch(() => { throw new Error(`A cópia principal está pronta, mas a pasta de COPIA_EXTRA não existe: ${outra}`); });
  await copyFile(path.join(pasta, nome), path.join(outra, `${nome}.parcial`));
  await rename(path.join(outra, `${nome}.parcial`), path.join(outra, nome));
  await limpar(outra);
  console.log(`Também em ${outra}`);
}

await copiar().catch((erro: Error) => {
  console.error(erro.message);
  process.exitCode = 1;
});
