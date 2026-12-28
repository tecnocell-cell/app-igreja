import { useEffect, useState, type MouseEvent } from "react";
import { Link, useLocation } from "react-router";
import type { Tema } from "./api";
import { NOTICIAS_DO_EXEMPLO, PAGINAS_DO_EXEMPLO, SITE_DE_EXEMPLO } from "./exemploDoSite";
import { MolduraDoSite, PaginaDeNoticias, Recado, useRolagem } from "./Site";
import { BaseDoSite, PaginaDoSite } from "./SiteBlocos";
import { TEMAS } from "./temas";

/** O site de uma igreja inventada, todo preenchido. A faixa embaixo diz que é exemplo e troca o tema. */
export function SiteDeExemplo() {
  const { pathname } = useLocation();
  const [tema, setTema] = useState<Tema>(SITE_DE_EXEMPLO.aparencia.tema);
  const [recado, setRecado] = useState("");
  const [, , parte = "", noticia = ""] = pathname.split("/");
  const lista = parte === "noticias" && !noticia;
  const conteudo = noticia ? NOTICIAS_DO_EXEMPLO.find((n) => parte === "noticias" && n.slug === noticia) : PAGINAS_DO_EXEMPLO.find((p) => p.slug === parte);
  useRolagem(true, pathname);
  useEffect(() => {
    document.title = "Site de exemplo";
    setRecado("");
  }, [pathname]);

  // Telefone e endereço são inventados: os links para fora só explicam o que fariam.
  function segurar(e: MouseEvent) {
    if (!(e.target as Element).closest("a[target=_blank]")) return;
    e.preventDefault();
    setRecado("Neste exemplo, os links para fora não abrem. No site da igreja, abrem.");
  }

  return (
    <BaseDoSite value="/exemplo">
      <div className="exemplo">
        <div onClickCapture={segurar}>
          <MolduraDoSite site={SITE_DE_EXEMPLO} aparencia={{ ...SITE_DE_EXEMPLO.aparencia, tema }}>
            {lista
              ? <PaginaDeNoticias noticias={SITE_DE_EXEMPLO.noticias} />
              : conteudo
                ? <PaginaDoSite key={pathname} conteudo={conteudo} tipo={conteudo.tipo} slug={conteudo.slug} data={conteudo.publicado_em} site={SITE_DE_EXEMPLO} />
                : <Recado titulo="Página não encontrada" />}
          </MolduraDoSite>
        </div>
        <aside className="exemplo-faixa" aria-label="Sobre este exemplo">
          <p role="status">{recado || <><strong>Site de exemplo.</strong> A igreja, os nomes e as notícias são inventados.</>}</p>
          <label>Tema
            <select value={tema} onChange={(e) => setTema(e.target.value as Tema)}>
              {Object.entries(TEMAS).map(([id, t]) => <option key={id} value={id}>{t.nome}</option>)}
            </select>
          </label>
          <Link to="/site">Sair do exemplo</Link>
        </aside>
      </div>
    </BaseDoSite>
  );
}
