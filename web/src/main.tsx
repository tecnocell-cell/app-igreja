import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import "./fontes.css";
import "./estilo.css";
import "./site.css";
import "./painelSite.css";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { ExigeConta, TelaSenhaNova } from "./Conta";
import { ouvirFalhas } from "./falhas";
import { Protecao } from "./Protecao";
import { SiteIgreja } from "./Site";

// O visitante do site baixa só o site. O app vem depois que a pessoa entra.
const AppComConta = lazy(() => import("./AppComConta"));
const SiteDeExemplo = lazy(() => import("./SiteDeExemplo").then((m) => ({ default: m.SiteDeExemplo })));
const Telao = lazy(() => import("./Telao").then((m) => ({ default: m.Telao })));
const carregando = <main className="pagina vazio"><p className="discreto">Carregando…</p></main>;

// O servidor recebeu uma versão nova com esta aba aberta, e o pedaço antigo não existe mais: recarregar busca o novo.
window.addEventListener("vite:preloadError", (e) => {
  const antes = Number(sessionStorage.getItem("recarregou") ?? 0);
  if (Date.now() - antes < 60_000) return;
  e.preventDefault();
  sessionStorage.setItem("recarregou", String(Date.now()));
  location.reload();
});

// A cópia antiga do material de estudo tem textos que saíram ou foram corrigidos. O nome atual está em estudo.ts e vite.config.ts.
if ("caches" in window) for (const nome of ["estudo", "estudo-2", "estudo-3", "panorama-pdf"]) void caches.delete(nome);

ouvirFalhas();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Em tela cheia, sem o menu. Pede login e, depois, o código da projeção. */}
        <Route path="/telao" element={<Protecao telao><ExigeConta><Suspense fallback={<main className="telao apagado" />}><Telao /></Suspense></ExigeConta></Protecao>} />
        {/* O site também abre para quem já entrou, pelo link na tela da igreja. */}
        <Route path="/senha-nova" element={<Protecao><TelaSenhaNova /></Protecao>} />
        <Route path="/site/*" element={<Protecao><SiteIgreja /></Protecao>} />
        <Route path="/exemplo/*" element={<Protecao><Suspense fallback={carregando}><SiteDeExemplo /></Suspense></Protecao>} />
        <Route path="*" element={<Protecao><ExigeConta><Suspense fallback={carregando}><AppComConta /></Suspense></ExigeConta></Protecao>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
