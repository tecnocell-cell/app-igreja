import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import "./fontes.css";
import "./estilo.css";
import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from "react-router";
import { Agenda } from "./Agenda";
import { Casca } from "./Casca";
import { ExigeConta, podePreparar, useConta } from "./Conta";
import { EditorMensagem } from "./EditorMensagem";
import { EditorSlides } from "./EditorSlides";
import { Escola } from "./Escola";
import { Exportar } from "./Exportar";
import { CriarPregacao } from "./CriarPregacao";
import { TelaIgreja } from "./Igreja";
import { TelaDepartamento } from "./Mural";
import { PrestacaoConsolidada, PrestacaoDoCaixa, TelaConsolidado } from "./Consolidado";
import { TelaCaixa, TelaFinancas } from "./Financas";
import { TelaRelatorios } from "./RelatoriosFinancas";
import { ImportarPregacao } from "./ImportarPregacao";
import { ImportarRevista } from "./ImportarRevista";
import { Inicio } from "./Inicio";
import { TelaLicao } from "./Licao";
import { ListaMensagens } from "./ListaMensagens";
import { ModoPregacao } from "./ModoPregacao";
import { PainelBiblia } from "./PainelBiblia";
import { Panorama, TelaEtapa } from "./TelaPanorama";
import { Protecao } from "./Protecao";
import { Telao } from "./Telao";
import { SiteIgreja } from "./Site";

function RotaEditor() {
  const { id } = useParams();
  // A chave recria o editor (e a fila de salvamento) ao trocar de mensagem.
  return <EditorMensagem key={id} id={id!} />;
}

function RotaPregacao() {
  const { id } = useParams();
  return <ModoPregacao key={id} id={id!} />;
}

function RotaSlides() {
  const { id } = useParams();
  return <EditorSlides key={id} id={id!} />;
}

function RotaExportar() {
  const { id } = useParams();
  return <Exportar key={id} id={id!} />;
}

function RotaEtapa() {
  const { etapa } = useParams();
  return <TelaEtapa key={etapa} id={etapa!} />;
}

function RotaLicao() {
  const { id } = useParams();
  return <TelaLicao key={id} id={id!} />;
}

/** "/biblia?ref=João 3:16" abre direto no texto. Quem abriu pode dizer para onde a pessoa volta. */
function RotaBiblia() {
  const [parametros] = useSearchParams();
  const { state, key } = useLocation();
  return <PainelBiblia key={key} referencia={parametros.get("ref") ?? undefined} voltar={(state as { voltar?: string } | null)?.voltar} />;
}

/** As ferramentas de preparo: só para pregadores, professores e quem está acima. */
function SoPreparo({ children }: { children: ReactNode }) {
  if (podePreparar(useConta())) return children;
  return (
    <main className="pagina vazio">
      <h1>Esta parte é para pregadores e professores</h1>
      <p className="discreto">Se você prega ou dá aula, peça ao pastor da sua congregação para mudar o seu acesso.</p>
      <Link className="botao" to="/">Ir para o início</Link>
    </main>
  );
}
const preparo = (tela: ReactNode) => <SoPreparo>{tela}</SoPreparo>;

function AppComConta() {
  return (
    <ExigeConta>
      <Routes>
        <Route element={<Casca />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/mensagens" element={preparo(<ListaMensagens />)} />
          <Route path="/biblia" element={<RotaBiblia />} />
          <Route path="/panorama" element={<Panorama />} />
          <Route path="/panorama/:etapa" element={<RotaEtapa />} />
          <Route path="/escola" element={preparo(<Escola />)} />
          <Route path="/agenda" element={preparo(<Agenda />)} />
          <Route path="/igreja" element={<TelaIgreja />} />
          <Route path="/departamentos/:id" element={<TelaDepartamento />} />
          <Route path="/financas" element={<TelaFinancas />} />
          <Route path="/financas/consolidado" element={<TelaConsolidado />} />
          <Route path="/financas/:id" element={<TelaCaixa />} />
        </Route>
        <Route path="/financas/relatorios" element={<TelaRelatorios />} />
        <Route path="/financas/consolidado/prestacao" element={<PrestacaoConsolidada />} />
        <Route path="/financas/:id/prestacao" element={<PrestacaoDoCaixa />} />
        <Route path="/mensagens/:id" element={preparo(<RotaEditor />)} />
        <Route path="/mensagens/:id/slides" element={preparo(<RotaSlides />)} />
        <Route path="/mensagens/:id/exportar" element={preparo(<RotaExportar />)} />
        <Route path="/escola/importar" element={preparo(<ImportarRevista />)} />
        <Route path="/escola/licoes/:id" element={preparo(<RotaLicao />)} />
        <Route path="/criar" element={preparo(<CriarPregacao />)} />
        <Route path="/importar" element={preparo(<ImportarPregacao />)} />
        <Route path="/mensagens/:id/pregar" element={preparo(<RotaPregacao />)} />
        <Route path="/entrar" element={<Navigate to="/" replace />} />
        <Route
          path="*"
          element={
            <main className="pagina vazio">
              <h1>Página não encontrada</h1>
              <Link className="botao" to="/">Ir para o início</Link>
            </main>
          }
        />
      </Routes>
    </ExigeConta>
  );
}

// A cópia antiga do material de estudo tem textos que saíram ou foram corrigidos. O nome atual está em estudo.ts e vite.config.ts.
if ("caches" in window) for (const nome of ["estudo", "estudo-2"]) void caches.delete(nome);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {/* O telão fica fora do login: ele entra com o código da projeção. */}
        <Route path="/telao" element={<Protecao telao><Telao /></Protecao>} />
        {/* O site também abre para quem já entrou, pelo link na tela da igreja. */}
        <Route path="/site" element={<Protecao><SiteIgreja /></Protecao>} />
        <Route path="*" element={<Protecao><AppComConta /></Protecao>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
