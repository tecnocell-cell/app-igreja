/** Reduz a imagem no aparelho, para o envio ser leve. Devolve em base64, sem o "data:" do começo. */
export async function reduzirImagem(arquivo: File, lado: number, limite: number) {
  const imagem = await createImageBitmap(arquivo).catch(() => {
    throw new Error("Não consegui abrir esta imagem. Use PNG, JPG ou WebP.");
  });
  const tela = document.createElement("canvas");
  // Uma foto cheia de detalhes pode passar do limite: tenta de novo, menor.
  for (const parte of [1, 0.75, 0.5]) {
    const escala = Math.min(1, (lado * parte) / Math.max(imagem.width, imagem.height));
    tela.width = Math.max(1, Math.round(imagem.width * escala));
    tela.height = Math.max(1, Math.round(imagem.height * escala));
    tela.getContext("2d")!.drawImage(imagem, 0, 0, tela.width, tela.height);
    // O Safari não gera WebP; aí vai PNG (mantém o fundo transparente) ou, se pesar demais, JPG.
    for (const [tipo, qualidade] of [["image/webp", 0.86], ["image/png", undefined], ["image/jpeg", 0.85]] as const) {
      const url = tela.toDataURL(tipo, qualidade);
      const base64 = url.slice(url.indexOf(",") + 1);
      if (url.startsWith(`data:${tipo}`) && base64.length <= limite) return base64;
    }
  }
  throw new Error("A imagem ficou grande demais. Tente outra.");
}
