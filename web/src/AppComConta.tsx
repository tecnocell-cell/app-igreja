import { Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from "react-router";
import { Agenda } from "./Agenda";
import { TelaAgendaGeral } from "./AgendaGeral";
import { Casca, SoComAcesso } from "./Casca";
import { EditorMensagem } from "./EditorMensagem";
import { TelaGeografia, TelaLivroDeGeografia, TelaVideosDeGeografia } from "./TelaGeografia";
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
import { TelaAjuda } from "./Ajuda";
import { TelaContribuicoes } from "./Contribuicoes";
import { TelaConvertidos } from "./Convertidos";
import { TelaOrcamento } from "./Orcamento";
import { TelaProblemas } from "./Problemas";
import { TelaRecibo } from "./Recibo";
import { TelaVisitasPastorais } from "./VisitasPastorais";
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
import { TelaCabecalho, TelaRodape } from "./PainelMoldura";
import { TelaAparencia, TelaDadosDoSite, TelaImagens, TelaNoticias, TelaPaginas } from "./PainelSite";
import { EditorPagina } from "./EditorPagina";
import { TelaSeguranca } from "./Seguranca";
import { TelaVisitantes } from "./Visitantes";
import { TelaOracao } from "./Oracao";
import { TelaEscalas } from "./Escalas";
import { TelaDocumentos, TelaFolhas, TelaNovoDocumento } from "./Documentos";
import { TelaEvento, TelaEventos } from "./Eventos";
import { TelaFamilias } from "./Familias";
import { TelaAula, TelaRelatorioDaEscola, TelaTurma, TelaTurmas } from "./Ebd";
import { TelaAta, TelaAtas, TelaImprimirAta } from "./Atas";
import { TelaPatrimonio } from "./Patrimonio";
import { TelaPregacoesDoSite } from "./PainelPregacoes";
import { TelaPessoa } from "./PaginaDaPessoa";
import { TelaPresenca, TelaReuniao } from "./Presenca";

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

function RotaReuniao() {
  const { id } = useParams();
  return <TelaReuniao key={id} id={id!} />;
}

function RotaEvento() {
  const { id } = useParams();
  return <TelaEvento key={id} id={id!} />;
}

function RotaNovoDocumento() {
  const { tipo } = useParams();
  return <TelaNovoDocumento key={tipo} tipo={tipo!} />;
}

function RotaTurma() {
  const { id } = useParams();
  return <TelaTurma key={id} id={id!} />;
}

function RotaAula() {
  const { id } = useParams();
  return <TelaAula key={id} id={id!} />;
}

function RotaPessoa() {
  const { id } = useParams();
  return <TelaPessoa key={id} id={id!} />;
}

/** "/calendario?dia=2027-01-10" abre naquele dia. */
function RotaCalendario() {
  const pedido = useSearchParams()[0].get("dia") ?? "";
  const dia = /^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(pedido) ? pedido : undefined;
  return <TelaAgendaGeral key={dia} inicial={dia} />;
}

function RotaRelatorioDaEscola() {
  const [parametros] = useSearchParams();
  return <TelaRelatorioDaEscola inicial={parametros.get("congregacao") ?? undefined} />;
}

function RotaAta() {
  const { id } = useParams();
  return <TelaAta key={id} id={id!} />;
}

function RotaImprimirAta() {
  const { id } = useParams();
  return <TelaImprimirAta key={id} id={id!} />;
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

/** Tudo o que só existe para quem entrou. É um pedaço à parte (ver main.tsx): quem visita o site não o baixa. */
export default function AppComConta() {
  return (
      <Routes>
        <Route element={<Casca />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/mensagens" element={<ListaMensagens />} />
          <Route path="/pulpito" element={<TelaPulpito />} />
          <Route path="/pulpito/plano" element={<TelaPlanoDoPulpito />} />
          <Route path="/pulpito/chamado" element={<TelaChamado />} />
          <Route path="/pulpito/guia" element={<TelaGuia />} />
          <Route path="/pulpito/esboco/:n" element={<RotaEsboco />} />
          <Route path="/geografia" element={<TelaGeografia />} />
          <Route path="/geografia/videos" element={<TelaVideosDeGeografia />} />
          <Route path="/geografia/:id" element={<TelaLivroDeGeografia />} />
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
          <Route path="/criar" element={<CriarPregacao />} />
          <Route path="/importar" element={<ImportarPregacao />} />
          <Route path="/escola/importar" element={<ImportarRevista />} />
          <Route path="/escola" element={<Escola />} />
          <Route path="/escola/revistas/:id" element={<RotaRevista />} />
          <Route path="/conta/seguranca" element={<TelaSeguranca />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/calendario" element={<RotaCalendario />} />
          <Route path="/hinos" element={<TelaHinos />} />
          <Route path="/hinos/:hinario" element={<TelaHinario />} />
          <Route path="/hinos/:hinario/:hino" element={<TelaHino />} />
          <Route path="/mural" element={<TelaMural />} />
          <Route path="/eventos" element={<TelaEventos />} />
          <Route path="/eventos/:id" element={<RotaEvento />} />
          <Route path="/familias" element={<TelaFamilias />} />
          <Route path="/documentos" element={<TelaDocumentos />} />
          <Route path="/documentos/imprimir" element={<TelaFolhas />} />
          <Route path="/documentos/novo/:tipo" element={<RotaNovoDocumento />} />
          <Route path="/oracao" element={<TelaOracao />} />
          <Route path="/escalas" element={<TelaEscalas />} />
          <Route path="/visitantes" element={<TelaVisitantes />} />
          <Route path="/presenca" element={<TelaPresenca />} />
          <Route path="/presenca/:id" element={<RotaReuniao />} />
          <Route path="/ebd" element={<TelaTurmas />} />
          <Route path="/ebd/relatorio" element={<RotaRelatorioDaEscola />} />
          <Route path="/ebd/turmas/:id" element={<RotaTurma />} />
          <Route path="/ebd/aulas/:id" element={<RotaAula />} />
          <Route path="/atas" element={<TelaAtas />} />
          <Route path="/atas/:id" element={<RotaAta />} />
          <Route path="/atas/:id/imprimir" element={<RotaImprimirAta />} />
          <Route path="/patrimonio" element={<TelaPatrimonio />} />
          <Route path="/departamentos" element={<TelaDepartamentos />} />
          <Route path="/contribuicoes" element={<TelaContribuicoes />} />
          <Route path="/contribuicoes/recibo/:id" element={<TelaRecibo />} />
          <Route path="/convertidos" element={<TelaConvertidos />} />
          <Route path="/visitas-pastorais" element={<TelaVisitasPastorais />} />
          <Route path="/ajuda" element={<TelaAjuda />} />
          <Route path="/problemas" element={<TelaProblemas />} />
          <Route path="/pessoas" element={<TelaPessoas />} />
          <Route path="/pessoas/pedidos" element={<TelaPedidos />} />
          <Route path="/pessoas/relatorios" element={<TelaListas />} />
          <Route path="/pessoas/:id" element={<RotaPessoa />} />
          <Route path="/administracao/congregacoes" element={<TelaCongregacoes />} />
          <Route path="/administracao/site" element={<TelaPaginas />} />
          <Route path="/administracao/site/cabecalho" element={<TelaCabecalho />} />
          <Route path="/administracao/site/rodape" element={<TelaRodape />} />
          <Route path="/administracao/site/noticias" element={<TelaNoticias />} />
          <Route path="/administracao/site/pregacoes" element={<TelaPregacoesDoSite />} />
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
          <Route path="/financas/orcamento" element={<TelaOrcamento />} />
          <Route path="/financas/relatorios" element={<TelaRelatorios key="todos" />} />
          <Route path="/financas/consolidado/prestacao" element={<PrestacaoConsolidada />} />
          <Route path="/financas/:id" element={<TelaCaixa />} />
          <Route path="/financas/:id/prestacao" element={<PrestacaoDoCaixa />} />
        </Route>
        <Route element={<SoComAcesso />}>
        <Route path="/mensagens/:id" element={<RotaEditor />} />
        <Route path="/mensagens/:id/slides" element={<RotaSlides />} />
        <Route path="/mensagens/:id/exportar" element={<RotaExportar />} />
        <Route path="/escola/licoes/:id" element={<RotaLicao />} />
        <Route path="/administracao/site/editar/:id" element={<RotaEditorPagina />} />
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
  );
}
