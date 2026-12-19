import { pdfDosMapas } from "./mapas";

let limpar: (() => void) | undefined;

/** Imprime só uma página do PDF dos mapas. O leitor de PDF do navegador sempre mandaria o documento inteiro. */
export async function imprimirMapa(pagina: number, titulo: string) {
  const [pdfjs, { default: trabalhador }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = trabalhador;
  // Baixa só os pedaços do arquivo que esta página usa.
  const carga = pdfjs.getDocument({ url: pdfDosMapas(), disableAutoFetch: true, disableStream: true });
  let endereco: string;
  try {
    const folha = await (await carga.promise).getPage(pagina);
    // 250 pontos por polegada: nítido no papel, e cabe no limite de imagem dos celulares.
    const viewport = folha.getViewport({ scale: 250 / 72 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await folha.render({ canvas, viewport, intent: "print" }).promise;
    const imagem = await new Promise<Blob | null>((pronto) => canvas.toBlob(pronto, "image/png"));
    canvas.width = 0;
    if (!imagem) throw new Error("A página não foi desenhada");
    endereco = URL.createObjectURL(imagem);
  } finally {
    void carga.destroy();
  }

  limpar?.();
  const img = document.createElement("img");
  img.className = "folha-mapa";
  img.alt = "";
  img.src = endereco;
  // A folha vai até a borda. As outras impressões do app seguem com as margens delas.
  const margem = document.createElement("style");
  margem.textContent = "@page { size: A4 portrait; margin: 0; }";
  const tituloAntes = document.title;
  limpar = () => {
    limpar = undefined;
    document.removeEventListener("pointerdown", aoTocar, true);
    document.body.classList.remove("imprimindo-mapa");
    if (document.title === titulo) document.title = tituloAntes;
    img.remove();
    margem.remove();
    URL.revokeObjectURL(endereco);
  };
  const aoTocar = () => limpar?.();
  document.body.append(img);
  document.head.append(margem);
  await img.decode();
  document.body.classList.add("imprimindo-mapa");
  document.title = titulo; // vira o nome do arquivo em "Salvar como PDF"
  window.print();
  // No celular, print() volta antes de a folha ficar pronta: só desfaz quando a pessoa tocar no app de novo.
  document.addEventListener("pointerdown", aoTocar, true);
}
