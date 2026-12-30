import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// Parâmetros recomendados pela OWASP para scrypt com 32 MB por cálculo.
const N = 2 ** 15;
const r = 8;
const p = 3;
const TAMANHO = 32;

function derivar(senha: string, sal: Buffer, tamanho: number, opcoes: ScryptOptions) {
  return new Promise<Buffer>((ok, falha) => {
    // NFKC: a mesma senha acentuada pode chegar com bytes diferentes de cada teclado.
    scrypt(senha.normalize("NFKC"), sal, tamanho, { ...opcoes, maxmem: 128 * 1024 * 1024 }, (erro, chave) =>
      erro ? falha(erro) : ok(chave),
    );
  });
}

/** Guarda os parâmetros junto, para poder aumentá-los sem invalidar senhas antigas. */
export async function gerarHash(senha: string) {
  const sal = randomBytes(16);
  const chave = await derivar(senha, sal, TAMANHO, { N, r, p });
  return ["scrypt", N, r, p, sal.toString("base64"), chave.toString("base64")].join("$");
}

const hashFalso = gerarHash(randomBytes(16).toString("hex"));

/** Sem `hash` (conta inexistente) gasta o mesmo tempo, para a demora não revelar quem tem conta. */
export async function conferirSenha(senha: string, hash: string | null | undefined) {
  const [, n, rr, pp, sal, chave] = (hash ?? (await hashFalso)).split("$");
  const esperada = Buffer.from(chave!, "base64");
  const obtida = await derivar(senha, Buffer.from(sal!, "base64"), esperada.length, {
    N: Number(n),
    r: Number(rr),
    p: Number(pp),
  });
  return timingSafeEqual(obtida, esperada) && hash != null;
}
