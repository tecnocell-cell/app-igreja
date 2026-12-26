import { separarTrechos } from "./referenciasDoPanorama";

/** Um texto com as referências virando botões que abrem a Bíblia. `abrir` recebe por extenso, como "Gênesis 12-25". */
export function ComReferencias({ texto, livro, abrir }: { texto: string; livro?: string; abrir: (referencia: string) => void }) {
  return (
    <>
      {separarTrechos(texto, livro).map((t, k) =>
        t.referencia ? (
          <button key={k} type="button" className="referencia-texto" onClick={() => abrir(t.referencia!)} title={`Abrir ${t.referencia}`}>
            {t.texto}
          </button>
        ) : (
          t.texto
        ),
      )}
    </>
  );
}
