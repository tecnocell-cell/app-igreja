import assert from "node:assert/strict";
import { test } from "node:test";
import type { Tema } from "../src/api";
import { TEMAS as TEMAS_DO_SERVIDOR } from "../../api/src/esquemasSite";
import { contraste, coresDoSite, TEMAS } from "../src/temas";

test("qualquer cor escolhida pela igreja continua legível, em todos os temas", () => {
  const cores = ["", "#ffffff", "#000000", "#ffff00", "#ff0000", "#00ff00", "#7f7f7f", "#1f3a5f", "#f7c6d9", "#808000", "#777777"];
  for (const tema of Object.keys(TEMAS) as Tema[]) {
    for (const cor of cores) for (const destaque of cores) {
      const c = coresDoSite({ tema, cor, destaque });
      const caso = `${tema} ${cor} ${destaque}`;
      assert.ok(contraste(c["--mata"]!, TEMAS[tema].papel) >= 4.5, `texto ${caso}`);
      assert.ok(contraste(c["--sobre-mata"]!, c["--mata"]!) >= 4.4, `botão ${caso}`);
      assert.ok(contraste(c["--s-sobre-cor"]!, c["--s-cor"]!) >= 4.4, `capa ${caso}`);
      assert.ok(contraste(c["--s-sobre-cor"]!, c["--s-cor-fim"]!) >= 4.4, `fim da capa ${caso}`);
      assert.ok(contraste(c["--s-sobre-destaque"]!, c["--s-destaque"]!) >= 4.4, `destaque ${caso}`);
      assert.ok(contraste(c["--s-destaque-na-cor"]!, c["--s-cor"]!) >= 4.5, `rótulo ${caso}`);
    }
  }
});

test("os temas do painel são os mesmos que o servidor aceita, e o Assembleia vem primeiro", () => {
  assert.deepEqual(Object.keys(TEMAS), [...TEMAS_DO_SERVIDOR]);
  assert.equal(Object.keys(TEMAS)[0], "assembleia");
});
