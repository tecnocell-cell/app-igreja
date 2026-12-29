import { useEffect, useState } from "react";
import { api, textoDoErro, type ConteudoDoSite, type VersaoDaPagina } from "./api";
import { Confirmar } from "./Igreja";

const quando = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** O que já foi publicado nesta página. Abrir uma versão só a põe no editor: os visitantes veem depois de publicar. */
export function VersoesDaPagina({ id, versaoAtual, mudou, aoAbrir }: {
  id: string;
  /** Muda a cada publicação, para a lista carregar de novo. */
  versaoAtual: string;
  mudou: boolean;
  aoAbrir: (conteudo: ConteudoDoSite, nome: string) => void;
}) {
  const [versoes, setVersoes] = useState<VersaoDaPagina[]>();
  const [erro, setErro] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    api.versoesDaPagina(id, controle.signal).then(setVersoes, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, [id, versaoAtual]);
  const abrir = (v: VersaoDaPagina) =>
    void api.versaoDaPagina(id, v.id).then((c) => { setErro(""); aoAbrir(c, quando.format(new Date(v.em))); }, (e) => setErro(textoDoErro(e)));
  return (
    <>
      <p className="discreto">Cada vez que a página é publicada, uma cópia fica aqui. O app guarda as 30 últimas.</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {versoes && !versoes.length && <p>Ainda não há versões. A primeira aparece quando você publicar.</p>}
      <ul className="versoes">
        {versoes?.map((v) => (
          <li key={v.id}>
            <span>
              <strong>{quando.format(new Date(v.em))}</strong> {v.no_ar && <span className="etiqueta no-ar">No ar</span>}
              <br /><span className="discreto">{v.autor ? `Por ${v.autor}` : "Como estava antes"} · {v.blocos === 1 ? "1 bloco" : `${v.blocos} blocos`}</span>
            </span>
            {mudou
              ? <Confirmar rotulo="Abrir esta versão" pergunta="As mudanças que você ainda não salvou serão trocadas por esta versão. Continuar?" aoConfirmar={() => abrir(v)} />
              : <button type="button" className="botao" aria-label={`Abrir a versão de ${quando.format(new Date(v.em))}`} onClick={() => abrir(v)}>Abrir esta versão</button>}
          </li>
        ))}
      </ul>
    </>
  );
}
