import { NOME_DA_MARCA } from "./aprofundar";
import { ComReferencias } from "./ComReferencias";
import type { FichaDePalavra } from "./verbetes";

/** O significado de uma palavra da Bíblia, acima dos versículos da busca. */
export function FichaDaPalavra({ ficha, aberta, aoAbrir, abrir }: {
  ficha: FichaDePalavra;
  aberta: boolean;
  aoAbrir: (aberta: boolean) => void;
  abrir: (referencia: string) => void;
}) {
  return (
    <section className="ficha-palavra" aria-label={`Significado de ${ficha.nome}`}>
      <p className="ficha-palavra-selo">Significado</p>
      <h2>{ficha.nome}</h2>
      <p>{ficha.resumo}</p>
      {aberta && (
        <>
          {ficha.secoes.map((s) => (
            <div key={s.titulo}>
              <h3>{s.titulo}</h3>
              <ul>
                {s.itens.map((i) => (
                  <li key={i.texto}>
                    <ComReferencias texto={i.texto} abrir={abrir} />
                    {i.marca && (
                      <small>{NOME_DA_MARCA[i.marca]}{i.fontes && ` · ${i.fontes.length > 1 ? "fontes" : "fonte"} ${i.fontes.join(" e ")}`}</small>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="ficha-palavra-fontes">
            <h3>Fontes</h3>
            <ol>{ficha.fontes.map((f) => <li key={f.url}><a href={f.url} target="_blank" rel="noreferrer">{f.nome}</a></li>)}</ol>
          </div>
        </>
      )}
      <button type="button" className="botao" aria-expanded={aberta} onClick={() => aoAbrir(!aberta)}>
        {aberta ? "Fechar o estudo" : "Ler o estudo completo"}
      </button>
    </section>
  );
}
