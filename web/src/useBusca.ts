import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

/** O campo de busca de uma lista. Quem chega pela busca geral já encontra o nome escrito. */
export function useBusca() {
  const pedida = useSearchParams()[0].get("busca") ?? "";
  const [busca, setBusca] = useState(pedida);
  useEffect(() => setBusca(pedida), [pedida]);
  return [busca, setBusca] as const;
}
