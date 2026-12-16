import { useEffect, useState } from "react";
import { Link } from "react-router";
import { listarMensagens } from "./acervo";
import { textoDoErro, type MensagemResumo } from "./api";
import { CartaoMensagem, NovaMensagem } from "./CartaoMensagem";
import { Icone } from "./componentes";
import { aguardarSalvamentos } from "./salvamento";

export function ListaMensagens() {
  const [busca, setBusca] = useState("");
  const [mensagens, setMensagens] = useState<MensagemResumo[]>();
  const [doAparelho, setDoAparelho] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [criando, setCriando] = useState(false);

  useEffect(() => {
    const controle = new AbortController();
    const relogio = setTimeout(async () => {
      try {
        await aguardarSalvamentos();
        const resultado = await listarMensagens(busca, controle.signal);
        if (controle.signal.aborted) return;
        setMensagens(resultado.dados);
        setDoAparelho(resultado.doAparelho);
        setErro("");
      } catch (e) {
        if (!controle.signal.aborted) setErro(textoDoErro(e));
      }
    }, busca ? 250 : 0);
    return () => {
      clearTimeout(relogio);
      controle.abort();
    };
  }, [busca, tentativa]);

  useEffect(() => {
    const aoVoltarRede = () => setTentativa((n) => n + 1);
    window.addEventListener("online", aoVoltarRede);
    return () => window.removeEventListener("online", aoVoltarRede);
  }, []);

  return (
    <main className="pagina pagina-larga">
      <header className="lista-topo">
        <h1>Mensagens</h1>
        <div className="lista-acoes">
          <Link className="botao" to="/importar"><Icone nome="importar" /> Importar</Link>
          <button type="button" className="botao principal" onClick={() => setCriando(true)}><Icone nome="mais" /> Nova</button>
        </div>
      </header>

      <input
        className="busca"
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        maxLength={200}
        placeholder="Buscar por título ou texto bíblico"
        aria-label="Buscar mensagens"
      />

      {erro && (
        <div className="aviso" role="alert">
          <span>{erro}</span>
          <button type="button" className="botao" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
        </div>
      )}

      {doAparelho && !erro && (
        <div className="nota" role="status">
          <span>Sem conexão. Estas são as mensagens guardadas neste aparelho.</span>
          <button type="button" className="botao" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
        </div>
      )}

      {!mensagens && !erro && <p className="discreto">Carregando…</p>}
      {mensagens?.length === 0 && !erro && (
        <p className="discreto">
          {busca
            ? `Nada encontrado para “${busca}”.`
            : "Você ainda não tem mensagens. Toque em Nova para começar, ou em Importar se já tem uma escrita."}
        </p>
      )}

      <ul className="cartoes cartoes-grade">
        {mensagens?.map((m) => <CartaoMensagem key={m.id} mensagem={m} />)}
      </ul>
      {criando && <NovaMensagem aoFechar={() => setCriando(false)} />}
    </main>
  );
}
