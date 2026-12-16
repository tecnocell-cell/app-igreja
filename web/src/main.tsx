import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import "./fontes.css";
import "./estilo.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes, useParams } from "react-router";
import { Agenda } from "./Agenda";
import { Casca } from "./Casca";
import { ExigeConta } from "./Conta";
import { EditorMensagem } from "./EditorMensagem";
import { EditorSlides } from "./EditorSlides";
import { Exportar } from "./Exportar";
import { ImportarPregacao } from "./ImportarPregacao";
import { Inicio } from "./Inicio";
import { ListaMensagens } from "./ListaMensagens";
import { ModoPregacao } from "./ModoPregacao";
import { PainelBiblia } from "./PainelBiblia";
import { Protecao } from "./Protecao";
import { Telao } from "./Telao";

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

function AppComConta() {
  return (
    <ExigeConta>
      <Routes>
        <Route element={<Casca />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/mensagens" element={<ListaMensagens />} />
          <Route path="/biblia" element={<PainelBiblia />} />
          <Route path="/agenda" element={<Agenda />} />
        </Route>
        <Route path="/mensagens/:id" element={<RotaEditor />} />
        <Route path="/mensagens/:id/slides" element={<RotaSlides />} />
        <Route path="/mensagens/:id/exportar" element={<RotaExportar />} />
        <Route path="/importar" element={<ImportarPregacao />} />
        <Route path="/mensagens/:id/pregar" element={<RotaPregacao />} />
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

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {/* O telão fica fora do login: ele entra com o código da projeção. */}
        <Route path="/telao" element={<Protecao telao><Telao /></Protecao>} />
        <Route path="*" element={<Protecao><AppComConta /></Protecao>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
