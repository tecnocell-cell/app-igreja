import assert from "node:assert/strict";
import { test } from "node:test";
import { telasDoCapitulo } from "../src/ApresentacaoBiblia.tsx";

test("o capítulo vira telas de poucos versículos, na ordem, sem cortar nenhum", () => {
  const curto = "Versículo curto.";
  const longo = "x".repeat(400);
  const telas = telasDoCapitulo([curto, curto, curto, curto, longo, curto]);
  assert.deepEqual(telas.map((t) => t.map((v) => v.numero)), [[1, 2, 3], [4], [5], [6]]);
  assert.equal(telas.flat().length, 6);
});
