import assert from "node:assert/strict";
import { test } from "node:test";
import { copiaAtrasada } from "../src/api";
import { soNaRede } from "../src/copiar";

test("avisa quando o endereço só abre na rede da igreja", () => {
  for (const m of ["localhost", "127.0.0.1", "192.168.2.112", "10.0.0.5", "172.16.0.1", "[::1]", "igreja.local"]) assert.ok(soNaRede(m), m);
  for (const m of ["igreja.com.br", "app.exemplo.org", "172.32.0.1", "100.com", "192.169.1.1"]) assert.ok(!soNaRede(m), m);
});

test("cópia atrasada: sem nenhuma, ou com mais de dois dias", () => {
  const agora = Date.parse("2027-01-10T12:00:00Z");
  const ultima = (em: string) => ({ automatica: true, ultima: { em, tamanho: 1 } });
  assert.equal(copiaAtrasada({ automatica: false, ultima: null }, agora), false);
  assert.equal(copiaAtrasada({ automatica: true, ultima: null }, agora), true);
  assert.equal(copiaAtrasada(ultima("2027-01-09T03:00:00Z"), agora), false);
  assert.equal(copiaAtrasada(ultima("2027-01-07T03:00:00Z"), agora), true);
});
