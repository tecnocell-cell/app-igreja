import { useState } from "react";

/** Numa igreja grande, a lista inteira deixaria o celular lento: aparece uma parte, e o resto quando a pessoa pedir. */
export function useAosPoucos<T>(lista: T[], deCada = 60) {
  const [quantos, setQuantos] = useState(deCada);
  const faltam = lista.length - quantos;
  return [
    lista.slice(0, quantos),
    faltam > 0 && (
      <p className="ver-mais">
        <span className="discreto">Mostrando {quantos} de {lista.length}.</span>
        <button type="button" className="botao" onClick={() => setQuantos((n) => n + deCada * 3)}>Mostrar mais</button>
      </p>
    ),
  ] as const;
}
