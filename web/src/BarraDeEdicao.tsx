import { useEffect, useState } from "react";
import { Link } from "react-router";
import { sairDaConta } from "./sair";
import { api, textoDoErro, type PaginaPublica } from "./api";
import { Icone } from "./componentes";

/** Fechada, continua fechada até recarregar. */
let fechada = false;

/** A faixa que só quem administra vê no site: leva direto ao editor do que está na tela. */
export function BarraDeEdicao({ tipo, slug, conta }: { tipo: PaginaPublica["tipo"]; slug: string; conta?: string | null }) {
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
      <p>{conta ? <>Sua conta está aberta: <strong>{conta}</strong>. </> : ""}Os visitantes não veem esta barra.</p>
      {slug === "pregacoes"
        ? <Link className="forte" to="/administracao/site/pregacoes"><Icone nome="video" /> Editar as pregações</Link>
        : lista
        ? <Link className="forte" to="/administracao/site/noticias"><Icone nome="noticia" /> Editar as notícias</Link>
        : id && <Link className="forte" to={`/administracao/site/editar/${id}`}><Icone nome="pincel" /> Editar esta {tipo === "noticia" ? "notícia" : "página"}</Link>}
      <Link to="/administracao/site/cabecalho">Cabeçalho e menu</Link>
      <Link to="/administracao/site/rodape">Rodapé</Link>
      <Link to="/administracao/site/aparencia">Tema</Link>
      <Link to="/administracao/site">Painel</Link>
      {/* Recarrega tudo: nada da conta fica na tela. */}
      <button type="button" onClick={() => void sairDaConta().then(() => location.reload(), (e) => alert(textoDoErro(e)))}>Sair</button>
      <button type="button" aria-label="Fechar a barra" onClick={() => { fechada = true; setOculta(true); }}><Icone nome="fechar" /></button>
    </aside>
  );
}
