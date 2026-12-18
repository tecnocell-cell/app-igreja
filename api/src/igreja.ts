// Uso: npm run igreja -- "Nome da igreja"
// Cria outra igreja neste servidor, separada das que já existem, e mostra o código de uso único
// para a primeira pessoa da administração dela criar a conta.
import { porta } from "./ambiente.js";
import { abrirBanco, migrar } from "./db.js";
import { criarIgreja, novoCodigo } from "./igrejas.js";

async function criar() {
  const nome = process.argv.slice(2).join(" ").trim();
  if (!nome) return 'Informe o nome: npm run igreja -- "Igreja Exemplo"';
  if (!process.env.DATABASE_URL) {
    // Dois processos no mesmo banco embutido corrompem os arquivos.
    const ligada = await fetch(`http://127.0.0.1:${porta}/api/saude`).then(() => true, () => false);
    if (ligada) return "Feche o app antes: o banco embutido só aceita um programa por vez.";
  }
  const db = await abrirBanco();
  const codigo = novoCodigo();
  try {
    await migrar(db);
    await db.tx((tx) => criarIgreja(tx, nome.slice(0, 120), codigo));
  } finally {
    await db.close();
  }
  console.log(`Igreja "${nome}" criada.\nCódigo da administração (vale uma vez): ${codigo}\nA pessoa abre o app, toca em "Criar uma conta" e usa este código.`);
  return undefined;
}

const erro = await criar();
if (erro) {
  console.error(erro);
  process.exitCode = 1;
}
