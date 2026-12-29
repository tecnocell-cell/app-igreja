// Uso: npm run senha -- pessoa@exemplo.com
// Cria uma senha nova para quem esqueceu a sua. Só quem tem acesso ao servidor consegue rodar.
import { randomInt } from "node:crypto";
import { porta } from "./ambiente.js";
import { criarContas } from "./contas.js";
import { abrirBanco, migrar } from "./db.js";
import { email as esquemaEmail } from "./esquemas.js";

async function redefinir() {
  const lido = esquemaEmail.safeParse(process.argv[2]);
  if (!lido.success) return "Informe o e-mail da conta: npm run senha -- pessoa@exemplo.com";

  if (!process.env.DATABASE_URL) {
    // Dois processos no mesmo banco embutido corrompem os arquivos.
    const ligada = await fetch(`http://127.0.0.1:${porta}/api/saude`).then(() => true, () => false);
    if (ligada) return "Feche o app (npm run dev) antes: o banco embutido só aceita um programa por vez.";
  }

  // Sem letras e números que se confundem ao copiar à mão.
  const alfabeto = "abcdefghjkmnpqrstuvwxyz23456789";
  const senha = Array.from({ length: 14 }, () => alfabeto[randomInt(alfabeto.length)]).join("");
  const db = await abrirBanco();
  try {
    await migrar(db);
    if (!(await criarContas(db).redefinirSenha(lido.data, senha))) return `Não há conta com o e-mail ${lido.data}.`;
  } finally {
    await db.close();
  }
  console.log(`Nova senha de ${lido.data}: ${senha}\nEntre com ela e troque em "Conta". Os aparelhos conectados foram desconectados, e a entrada em duas etapas, se havia, foi desligada.`);
  return undefined;
}

const erro = await redefinir();
if (erro) {
  console.error(erro);
  process.exitCode = 1;
}
