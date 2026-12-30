import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar } from "../src/db.js";
import { cadastrar } from "./cadastro.js";

test("a biblioteca de geografia abre só para o e-mail do dono, e não para o presidente", async () => {
  const material = mkdtempSync(path.join(tmpdir(), "geografia-"));
  mkdirSync(path.join(material, "geografia", "02"), { recursive: true });
  writeFileSync(path.join(material, "geografia", "livros.json"), '{"livros":[]}');
  writeFileSync(path.join(material, "geografia", "02", "1.webp"), "imagem inventada");
  writeFileSync(path.join(material, "segredo.txt"), "fora da pasta");
  const db = await abrirPglite();
  await migrar(db);
  const ligar = async (donoDoPulpito?: string) => {
    const servidor = criarApp(db, { pastaMaterial: material, donoDoPulpito }).listen(0, "127.0.0.1");
    await new Promise((pronto) => servidor.once("listening", pronto));
    return { servidor, base: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api` };
  };
  const [{ servidor, base }, sem] = [await ligar(" Dono@Exemplo.com "), await ligar()];
  const pedir = (rota: string, cookie = "", raiz = base, mais = {}) => fetch(raiz + rota, { headers: { Cookie: cookie, ...mais } });
  const conta = async (cookie: string, raiz = base) => ((await (await pedir("/conta", cookie, raiz)).json()) as { conta: { geografia?: boolean } }).conta.geografia;
  try {
    const presidente = await cadastrar(db, base, "presidente@exemplo.com");
    const dono = await cadastrar(db, base, "dono@exemplo.com");
    for (const rota of ["/geografia/livros.json", "/geografia/02/1.webp", "/GEOGRAFIA/02/1.webp", "/geografia//02/1.webp", "/geografia/02/%31.webp"]) {
      assert.equal((await pedir(rota)).status, 401, rota);
      assert.equal((await pedir(rota, presidente.cookie)).status, 404, rota);
      assert.equal((await pedir(rota, dono.cookie, sem.base)).status, 404, `${rota} sem dono configurado`);
    }
    assert.deepEqual([await conta(presidente.cookie), await conta(dono.cookie, sem.base), await conta(dono.cookie)], [undefined, undefined, true]);

    const pagina = await pedir("/geografia/02/1.webp", dono.cookie);
    assert.equal(pagina.status, 200);
    assert.equal(pagina.headers.get("cache-control"), "private, no-cache");
    assert.equal(await pagina.text(), "imagem inventada");
    // A cópia do navegador só vale para o dono: outra conta no mesmo aparelho não recebe "não mudou".
    // Sem o Cache-Control, o fetch do Node manda "no-cache" sozinho e nunca recebe 304.
    const etiqueta = { "If-None-Match": pagina.headers.get("etag")!, "Cache-Control": "max-age=0" };
    assert.equal((await pedir("/geografia/02/1.webp", dono.cookie, base, etiqueta)).status, 304);
    assert.equal((await pedir("/geografia/02/1.webp", presidente.cookie, base, etiqueta)).status, 404);
    for (const rota of ["/geografia/9/1.webp", "/geografia/..%2fsegredo.txt", "/geografia/", "/geografia"]) assert.ok((await pedir(rota, dono.cookie)).status >= 400, rota);
  } finally {
    for (const s of [servidor, sem.servidor]) {
      s.closeAllConnections();
      s.close();
    }
    await db.close();
    rmSync(material, { recursive: true, force: true });
  }
});
