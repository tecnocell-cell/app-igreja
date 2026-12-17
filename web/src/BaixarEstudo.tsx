import { useEffect, useState } from "react";
import { baixarEstudo, faltaBaixar, podeBaixar } from "./estudo";

/** A Bíblia em português já vem com o app; os outros textos, o original e as passagens ligadas são opcionais. */
export function BaixarEstudo() {
  const [megas, setMegas] = useState<number>();
  const [porcento, setPorcento] = useState<number>();
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (podeBaixar()) faltaBaixar().then(setMegas, () => {});
  }, []);

  async function baixar() {
    setFalhou(false);
    setPorcento(0);
    try {
      await baixarEstudo(setPorcento);
      setMegas(0);
    } catch {
      setFalhou(true);
    } finally {
      setPorcento(undefined);
    }
  }

  if (megas === undefined) return null;
  if (megas === 0) return <p className="baixar discreto">Todas as Bíblias, o original e as passagens ligadas estão prontos para usar sem internet.</p>;
  return (
    <div className="baixar">
      <p>A Bíblia Livre já funciona sem internet. Baixe também as outras Bíblias, o original e as passagens ligadas.</p>
      <button type="button" className="botao" disabled={porcento !== undefined} onClick={() => void baixar()}>
        {porcento === undefined ? `Baixar (${megas} MB)` : `Baixando ${porcento}%`}
      </button>
      {falhou && <p className="aviso" role="alert">O download parou. Toque de novo para continuar de onde estava.</p>}
    </div>
  );
}
