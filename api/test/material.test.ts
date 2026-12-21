import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { criarApp } from "../src/app.js";
import { abrirPglite, migrar } from "../src/db.js";
import { cadastrar } from "./cadastro.js";

test("o material comprado só abre para quem entrou e foi aprovado", async () => {
  const pasta = mkdtempSync(path.join(tmpdir(), "material-"));
  mkdirSync(path.join(pasta, "mapas"));
  writeFileSync(path.join(pasta, "mapas", "mapas.json"), '{"ok":1}');
  writeFileSync(path.join(pasta, "segredo.txt"), "não");
  mkdirSync(path.join(pasta, "panorama"));
  writeFileSync(path.join(pasta, "panorama", "panorama.json"), '{"livros":{}}');
  const db = await abrirPglite();
  await migrar(db);
  const servidor = criarApp(db, { pastaMaterial: pasta }).listen(0, "127.0.0.1");
  await new Promise((pronto) => servidor.once("listening", pronto));
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
  const pedir = (rota: string, cookie = "") => fetch(base + rota, { headers: { Cookie: cookie } });
  try {
    await cadastrar(db, base, "primeira@exemplo.com");
    const { cookie, corpo } = await cadastrar(db, base, "pessoa@exemplo.com");
    assert.equal((await pedir("/mapas/mapas.json")).status, 401);
    const aberto = await pedir("/mapas/mapas.json", cookie);
    assert.deepEqual([aberto.status, await aberto.json()], [200, { ok: 1 }]);
    assert.equal((await pedir("/mapas/nao-existe.webp", cookie)).status, 404);
    assert.equal((await pedir("/panorama-pdf/panorama.json")).status, 401);
    assert.equal((await pedir("/panorama-pdf/panorama.json", cookie)).status, 200);
    assert.notEqual((await pedir("/mapas/..%2fsegredo.txt", cookie)).status, 200);
    await db.query("UPDATE membros SET situacao = 'pendente' WHERE usuario_id = $1", [corpo.id]);
    assert.equal((await pedir("/mapas/mapas.json", cookie)).status, 403);
    assert.equal((await pedir("/panorama-pdf/panorama.json", cookie)).status, 403);
  } finally {
    servidor.closeAllConnections();
    servidor.close();
    await db.close();
    rmSync(pasta, { recursive: true });
  }
});
