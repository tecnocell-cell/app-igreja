import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mock, test } from "node:test";
import type { Request, Response } from "express";
import { Transmissao } from "../src/transmissao.js";

function conexaoFalsa() {
  const res = Object.assign(new EventEmitter(), {
    encerrada: false,
    set() {},
    flushHeaders() {},
    write: () => true,
    end() {
      this.encerrada = true;
    },
  });
  const req = { socket: { setNoDelay() {} } };
  return { req: req as unknown as Request, res: res as unknown as Response & { encerrada: boolean } };
}

test("telão que para de responder deixa de contar; o que responde continua", () => {
  mock.timers.enable({ apis: ["setInterval", "Date"] });
  try {
    const avisos: string[] = [];
    const transmissao = new Transmissao((canal) => avisos.push(canal));
    const mudo = conexaoFalsa();
    const vivo = conexaoFalsa();
    transmissao.abrir("c", "telao", "mudo", mudo.req, mudo.res);
    transmissao.abrir("c", "telao", "vivo", vivo.req, vivo.res);
    assert.equal(transmissao.telas("c"), 2);

    for (let i = 0; i < 4; i++) {
      mock.timers.tick(15_000);
      transmissao.visto("c", "vivo");
    }
    assert.equal(transmissao.telas("c"), 1);
    assert.equal(mudo.res.encerrada, true);
    assert.equal(vivo.res.encerrada, false);
    assert.equal(avisos.length, 3);
    assert.equal(transmissao.visto("c", "mudo"), false);
  } finally {
    mock.timers.reset();
  }
});
