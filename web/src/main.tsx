import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import "./fontes.css";
import "./estilo.css";
import "./site.css";
import "./painelSite.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from "react-router";
import { Agenda } from "./Agenda";
import { Casca, SoComAcesso } from "./Casca";
import { ExigeConta, TelaSenhaNova } from "./Conta";
import { EditorMensagem } from "./EditorMensagem";
import { TelaChamado, TelaEsboco, TelaGuia, TelaPlanoDoPulpito, TelaPulpito } from "./TelaPulpito";
import { EditorSlides } from "./EditorSlides";
import { Escola, TelaRevista } from "./Escola";
import { TelaLicaoDaSemana } from "./LicaoDaSemana";
import { TelaHinario, TelaHino, TelaHinos } from "./Hinos";
import { Exportar } from "./Exportar";
import { CriarPregacao } from "./CriarPregacao";
import { TelaCongregacoes, TelaDadosDaIgreja, TelaDepartamentos, TelaHistorico, TelaListas, TelaMural, TelaPedidos, TelaPessoas, TelaTermo } from "./Igreja";
import { TelaDepartamento } from "./Mural";
import { PrestacaoConsolidada, PrestacaoDoCaixa, TelaConsolidado } from "./Consolidado";
import { TelaCaixa, TelaFinancas } from "./Financas";
import { TelaContribuicoes } from "./Contribuicoes";
import { TelaRelatorios } from "./RelatoriosFinancas";
import { ImportarPregacao } from "./ImportarPregacao";
import { ImportarRevista } from "./ImportarRevista";
import { Inicio } from "./Inicio";
import { TelaLicao } from "./Licao";
import { ListaMensagens } from "./ListaMensagens";
import { ModoPregacao } from "./ModoPregacao";
import { PainelBiblia } from "./PainelBiblia";
import { TelaAprofundar } from "./TelaAprofundar";
import { TelaGenealogia } from "./TelaGenealogia";
import { TelaDoCapitulo, TelaDoLivro } from "./TelaLivroDeEstudos";
import { TelaMapa, TelaMapas } from "./TelaMapas";
import { Panorama, TelaEtapa } from "./TelaPanorama";
import { Protecao } from "./Protecao";
import { Telao } from "./Telao";
import { SiteIgreja } from "./Site";
import { SiteDeExemplo } from "./SiteDeExemplo";
import { TelaCabecalho, TelaRodape } from "./PainelMoldura";
import { TelaAparencia, TelaDadosDoSite, TelaImagens, TelaNoticias, TelaPaginas } from "./PainelSite";
import { EditorPagina } from "./EditorPagina";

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

function RotaMapa() {
  const { id } = useParams();
  return <TelaMapa key={id} id={id!} />;
}

function RotaAprofundar() {
  const { id } = useParams();
  return <TelaAprofundar key={id} id={id!} />;
}

function RotaEsboco() {
  const { n } = useParams();
  return <TelaEsboco key={n} n={n!} />;
}

function RotaRevista() {
  const { id } = useParams();
  return <TelaRevista key={id} id={id!} />;
}

function RotaLicao() {
  const { id } = useParams();
  return <TelaLicao key={id} id={id!} />;
}

function RotaEditorPagina() {
  const { id } = useParams();
  return <EditorPagina key={id} id={id!} />;
}

/** "/biblia?ref=João 3:16" abre direto no texto. Quem abriu pode dizer para onde a pessoa volta. */
function RotaBiblia() {
  const [parametros] = useSearchParams();
  const { state, key } = useLocation();
  return <PainelBiblia key={key} referencia={parametros.get("ref") ?? undefined} voltar={(state as { voltar?: string } | null)?.voltar} />;
}

function AppComConta() {
  return (
    <ExigeConta>
      <Routes>
        <Route element={<Casca />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/mensagens" element={<ListaMensagens />} />
          <Route path="/pulpito" element={<TelaPulpito />} />
          <Route path="/pulpito/plano" element={<TelaPlanoDoPulpito />} />
          <Route path="/pulpito/chamado" element={<TelaChamado />} />
          <Route path="/pulpito/guia" element={<TelaGuia />} />
          <Route path="/pulpito/esboco/:n" element={<RotaEsboco />} />
          <Route path="/biblia" element={<RotaBiblia />} />
          <Route path="/panorama" element={<Panorama />} />
          <Route path="/panorama/mapas" element={<TelaMapas />} />
          <Route path="/panorama/mapas/:id" element={<RotaMapa />} />
          <Route path="/panorama/aprofundar/:id" element={<RotaAprofundar />} />
          <Route path="/panorama/livro" element={<TelaDoLivro />} />
          <Route path="/panorama/livro/:capitulo" element={<TelaDoCapitulo />} />
          <Route path="/panorama/genealogia" element={<TelaGenealogia />} />
          <Route path="/panorama/:etapa" element={<RotaEtapa />} />
          <Route path="/licao-da-semana" element={<TelaLicaoDaSemana />} />
          <Route path="/escola" element={<Escola />} />
          <Route path="/escola/revistas/:id" element={<RotaRevista />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/hinos" element={<TelaHinos />} />
          <Route path="/hinos/:hinario" element={<TelaHinario />} />
          <Route path="/hinos/:hinario/:hino" element={<TelaHino />} />
          <Route path="/mural" element={<TelaMural />} />
          <Route path="/departamentos" element={<TelaDepartamentos />} />
          <Route path="/contribuicoes" element={<TelaContribuicoes />} />
          <Route path="/pessoas" element={<TelaPessoas />} />
          <Route path="/pessoas/pedidos" element={<TelaPedidos />} />
          <Route path="/pessoas/relatorios" element={<TelaListas />} />
          <Route path="/administracao/congregacoes" element={<TelaCongregacoes />} />
          <Route path="/administracao/site" element={<TelaPaginas />} />
          <Route path="/administracao/site/cabecalho" element={<TelaCabecalho />} />
          <Route path="/administracao/site/rodape" element={<TelaRodape />} />
          <Route path="/administracao/site/noticias" element={<TelaNoticias />} />
          <Route path="/administracao/site/imagens" element={<TelaImagens />} />
          <Route path="/administracao/site/aparencia" element={<TelaAparencia />} />
          <Route path="/administracao/site/dados" element={<TelaDadosDoSite />} />
          <Route path="/administracao/termo" element={<TelaTermo />} />
          <Route path="/administracao/historico" element={<TelaHistorico />} />
          <Route path="/administracao/igreja" element={<TelaDadosDaIgreja />} />
          {/* O endereço antigo, que ainda está em notificações já enviadas. */}
          <Route path="/igreja" element={<Navigate to="/mural" replace />} />
          <Route path="/departamentos/:id" element={<TelaDepartamento />} />
          <Route path="/financas" element={<TelaFinancas />} />
          <Route path="/financas/consolidado" element={<TelaConsolidado />} />
          <Route path="/financas/contribuicoes" element={<TelaRelatorios key="pessoas" pessoas />} />
          <Route path="/financas/relatorios" element={<TelaRelatorios key="todos" />} />
          <Route path="/financas/consolidado/prestacao" element={<PrestacaoConsolidada />} />
          <Route path="/financas/:id" element={<TelaCaixa />} />
          <Route path="/financas/:id/prestacao" element={<PrestacaoDoCaixa />} />
        </Route>
        <Route element={<SoComAcesso />}>
        <Route path="/mensagens/:id" element={<RotaEditor />} />
        <Route path="/mensagens/:id/slides" element={<RotaSlides />} />
        <Route path="/mensagens/:id/exportar" element={<RotaExportar />} />
        <Route path="/escola/importar" element={<ImportarRevista />} />
        <Route path="/escola/licoes/:id" element={<RotaLicao />} />
        <Route path="/administracao/site/editar/:id" element={<RotaEditorPagina />} />
        <Route path="/criar" element={<CriarPregacao />} />
        <Route path="/importar" element={<ImportarPregacao />} />
        <Route path="/mensagens/:id/pregar" element={<RotaPregacao />} />
        </Route>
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
if ("caches" in window) for (const nome of ["estudo", "estudo-2", "estudo-3", "panorama-pdf"]) void caches.delete(nome);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Em tela cheia, sem o menu. Pede login e, depois, o código da projeção. */}
        <Route path="/telao" element={<Protecao telao><ExigeConta><Telao /></ExigeConta></Protecao>} />
        {/* O site também abre para quem já entrou, pelo link na tela da igreja. */}
        <Route path="/senha-nova" element={<Protecao><TelaSenhaNova /></Protecao>} />
        <Route path="/site/*" element={<Protecao><SiteIgreja /></Protecao>} />
        <Route path="/exemplo/*" element={<Protecao><SiteDeExemplo /></Protecao>} />
        <Route path="*" element={<Protecao><AppComConta /></Protecao>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
