import assert from "node:assert/strict";
import { test } from "node:test";
import { montarDatas, reordenarDatas } from "../src/cronograma";

test("trocar a ordem reparte os mesmos dias na nova sequência, e voltar devolve as datas", () => {
  const biblia = ["GEN", "EXO", "JOB", "MAT"];
  const fatos = ["GEN", "JOB", "EXO", "MAT"];
  const datas = montarDatas(biblia, ["GEN"], "2026-01-05", [1, 3]);
  const novas = reordenarDatas(fatos, datas);
  assert.deepEqual(novas, { JOB: "2026-01-05", EXO: "2026-01-07", MAT: "2026-01-12" });
  assert.deepEqual(Object.keys(novas), ["JOB", "EXO", "MAT"]);
  assert.deepEqual(reordenarDatas(biblia, novas), datas);
});
