import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api, type PaginaPublica } from "./api";
import { Icone } from "./componentes";

/** Fechada, continua fechada até recarregar. */
let fechada = false;

/** A faixa que só quem administra vê no site: leva direto ao editor do que está na tela. */
export function BarraDeEdicao({ tipo, slug }: { tipo: PaginaPublica["tipo"]; slug: string }) {
  const [oculta, setOculta] = useState(fechada);
  const [id, setId] = useState<string>();
  const lista = slug === "noticias";
  useEffect(() => {
    if (oculta) return;
    const controle = new AbortController();
    setId(undefined);
    api.paginas(controle.signal).then(
      (paginas) => setId(paginas.find((p) => p.tipo === tipo && (tipo === "inicio" || p.slug === slug))?.id),
      () => {
        // Sem a lista, os outros botões continuam valendo.
      },
    );
    return () => controle.abort();
  }, [tipo, slug, oculta]);
  if (oculta) return null;
  return (
    <aside className="barra-edicao" aria-label="Editar o site">
      <p>Só você vê esta barra</p>
      {lista
        ? <Link className="forte" to="/administracao/site/noticias"><Icone nome="noticia" /> Editar as notícias</Link>
        : id && <Link className="forte" to={`/administracao/site/editar/${id}`}><Icone nome="pincel" /> Editar esta {tipo === "noticia" ? "notícia" : "página"}</Link>}
      <Link to="/administracao/site/cabecalho">Cabeçalho e menu</Link>
      <Link to="/administracao/site/rodape">Rodapé</Link>
      <Link to="/administracao/site/aparencia">Tema</Link>
      <Link to="/administracao/site">Painel</Link>
      <button type="button" aria-label="Fechar a barra" onClick={() => { fechada = true; setOculta(true); }}><Icone nome="fechar" /></button>
    </aside>
  );
}
