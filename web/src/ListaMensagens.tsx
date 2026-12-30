import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { lerAgenda, listarMensagens } from "./acervo";
import { textoDoErro, type Compromisso, type MensagemResumo } from "./api";
import { CartaoMensagem, NovaMensagem } from "./CartaoMensagem";
import { Topo } from "./Casca";
import { Icone } from "./componentes";
import { mesmaSerie, ordenarSerie, semRepetir } from "./historico";
import { aguardarSalvamentos } from "./salvamento";

export function ListaMensagens() {
  const [busca, setBusca] = useState("");
  const [mensagens, setMensagens] = useState<MensagemResumo[]>();
  const [doAparelho, setDoAparelho] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [criando, setCriando] = useState(false);
  const [agenda, setAgenda] = useState<Compromisso[]>([]);
  // Na barra de endereço, para voltar do editor para a mesma série.
  const [parametros, setParametros] = useSearchParams();
  const serie = parametros.get("serie") ?? "";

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
    const controle = new AbortController();
    lerAgenda(controle.signal).then(
      (r) => !controle.signal.aborted && setAgenda(r.dados),
      () => {
        // Sem a agenda, os cartões só não dizem quando a mensagem foi pregada.
      },
    );
    return () => controle.abort();
  }, [tentativa]);

  const series = semRepetir(mensagens?.map((m) => m.serie ?? "") ?? []);
  // Durante uma busca, a série escolhida pode não ter nenhum resultado.
  if (serie && !series.some((s) => mesmaSerie(s, serie))) series.push(serie);
  const visiveis = mensagens && (serie ? ordenarSerie(mensagens.filter((m) => mesmaSerie(m.serie, serie)), agenda) : mensagens);

  useEffect(() => {
    const aoVoltarRede = () => setTentativa((n) => n + 1);
    window.addEventListener("online", aoVoltarRede);
    return () => window.removeEventListener("online", aoVoltarRede);
  }, []);

  return (
    <main className="pagina pagina-larga">
      <Topo
        titulo="Mensagens"
        sobre="As suas pregações, prontas para abrir no púlpito."
        acoes={<>
          <Link className="botao" to="/importar"><Icone nome="importar" /> Importar</Link>
          <button type="button" className="botao principal" onClick={() => setCriando(true)}><Icone nome="mais" /> Nova mensagem</button>
        </>}
      />

      <input
        className="busca"
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        maxLength={200}
        placeholder="Buscar por título, texto bíblico ou série"
        aria-label="Buscar mensagens"
      />
      {series.length > 0 && (
        <select
          className="filtro-serie"
          aria-label="Série"
          value={series.find((s) => mesmaSerie(s, serie)) ?? ""}
          onChange={(e) => setParametros(e.target.value ? { serie: e.target.value } : {}, { replace: true })}
        >
          <option value="">Todas as séries</option>
          {series.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      )}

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
      {visiveis?.length === 0 && !erro && (
        <p className="discreto">
          {busca
            ? `Nada encontrado para “${busca}”.`
            : serie
            ? "Nenhuma mensagem nesta série."
            : "Você ainda não tem mensagens. Toque em Nova mensagem para começar, ou em Importar se já tem uma escrita."}
        </p>
      )}

      <ul className="cartoes cartoes-grade">
        {visiveis?.map((m) => <CartaoMensagem key={m.id} mensagem={m} agenda={agenda} />)}
      </ul>
      {criando && <NovaMensagem serie={serie} aoFechar={() => setCriando(false)} />}
    </main>
  );
}
