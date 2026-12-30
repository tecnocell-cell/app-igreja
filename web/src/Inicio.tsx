import { useEffect, useState } from "react";
import { Link } from "react-router";
import { lerAgenda, listarMensagens } from "./acervo";
import { ItemDaAgenda } from "./Agenda";
import { ConviteDaAjuda } from "./Ajuda";
import { textoDoErro, type Compromisso, type MensagemResumo } from "./api";
import { CartaoMensagem, capaDe, NovaMensagem, resumoDe } from "./CartaoMensagem";
import { Secao } from "./Casca";
import { Icone } from "./componentes";
import { podePreparar, useConta } from "./Conta";
import { AvisoFicha } from "./Ficha";
import { ConviteDaLicao } from "./LicaoDaSemana";
import { Mural, PedirNome } from "./Mural";
import { PrecisaDeVoce } from "./Pendencias";
import { ResumoDoPastor } from "./ResumoDoPastor";
import { jaPassou } from "./historico";
import { aguardarSalvamentos } from "./salvamento";

const hoje = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const quando = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function saudacao() {
  const hora = new Date().getHours();
  return hora < 5 || hora >= 18 ? "Boa noite" : hora < 12 ? "Bom dia" : "Boa tarde";
}

export function Inicio() {
  return podePreparar(useConta()) ? <InicioDePregador /> : <InicioDeMembro />;
}

/** Para quem não prega nem dá aula: a leitura, o estudo e a igreja. */
function InicioDeMembro() {
  const v = useConta().vinculo!;
  return (
    <main className="pagina pagina-larga">
      <header className="inicio-topo">
        <h1>{saudacao()}</h1>
        <p className="discreto">{hoje.format(new Date())}</p>
      </header>
      <ConviteDaAjuda />
      <PrecisaDeVoce />
      <section className="destaque fundo-noite">
        <p>{v.congregacao.nome} · {v.igreja.nome}</p>
        <h2>Leia e estude a Palavra</h2>
        <p>A Bíblia completa, com estudo de cada versículo, e o panorama bíblico com cronograma de leitura.</p>
        <div className="destaque-acoes">
          <Link className="botao principal" to="/biblia"><Icone nome="biblia" /> Abrir a Bíblia</Link>
          <Link className="botao" to="/panorama">Panorama bíblico</Link>
        </div>
      </section>
      <ConviteDaLicao />
      <PedirNome />
      <AvisoFicha />
      <div className="inicio-colunas">
        <Mural resumo />
        <Secao titulo="Seus departamentos" acao={<Link to="/departamentos">Ver todos</Link>}>
          {v.departamentos.length ? (
            <ul className="etiquetas">
              {v.departamentos.map((d) => (
                <li key={d.id}><Link to={`/departamentos/${d.id}`}>{d.nome}{d.lider && <strong> · líder</strong>}</Link></li>
              ))}
            </ul>
          ) : (
            <p className="discreto">Você ainda não participa de nenhum departamento.</p>
          )}
        </Secao>
      </div>
    </main>
  );
}

function InicioDePregador() {
  const [mensagens, setMensagens] = useState<MensagemResumo[]>();
  const [agenda, setAgenda] = useState<Compromisso[]>([]);
  const [doAparelho, setDoAparelho] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [criando, setCriando] = useState(false);

  useEffect(() => {
    const controle = new AbortController();
    const { signal } = controle;
    void (async () => {
      try {
        await aguardarSalvamentos();
        // A agenda é um complemento: sem ela, o início ainda mostra as mensagens.
        const [lista, marcados] = await Promise.all([listarMensagens("", signal), lerAgenda(signal).catch(() => undefined)]);
        if (signal.aborted) return;
        setMensagens(lista.dados);
        setDoAparelho(lista.doAparelho);
        setAgenda(marcados?.dados ?? []);
        setErro("");
      } catch (e) {
        if (!signal.aborted) setErro(textoDoErro(e));
      }
    })();
    return () => controle.abort();
  }, [tentativa]);

  useEffect(() => {
    const aoVoltarRede = () => setTentativa((n) => n + 1);
    window.addEventListener("online", aoVoltarRede);
    return () => window.removeEventListener("online", aoVoltarRede);
  }, []);

  const proximos = agenda.filter((c) => !jaPassou(c));
  const marcado = proximos.find((c) => c.mensagem_id && mensagens?.some((m) => m.id === c.mensagem_id));
  const destaque = mensagens?.find((m) => m.id === marcado?.mensagem_id) ?? mensagens?.[0];
  const outras = mensagens?.filter((m) => m !== destaque).slice(0, 4) ?? [];

  return (
    <main className="pagina pagina-larga">
      <header className="inicio-topo">
        <h1>{saudacao()}</h1>
        <p className="discreto">{hoje.format(new Date())}</p>
      </header>
      <ConviteDaAjuda />
      <PrecisaDeVoce />
      <ResumoDoPastor />

      {erro && (
        <div className="aviso" role="alert">
          <span>{erro}</span>
          <button type="button" className="botao" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
        </div>
      )}
      {doAparelho && !erro && <p className="nota" role="status">Sem conexão. Você está vendo o que foi guardado neste aparelho.</p>}
      {!mensagens && !erro && <p className="discreto">Carregando…</p>}

      {destaque && (
        <section className={`destaque fundo-${capaDe(destaque)}`}>
          <p>
            {marcado
              ? `Próxima pregação: ${quando.format(new Date(marcado.inicio))}${marcado.local ? `, ${marcado.local}` : ""}`
              : "Continue de onde parou"}
          </p>
          <h2>{destaque.titulo}</h2>
          <p>{[destaque.texto_base, resumoDe(destaque)].filter(Boolean).join(", ")}</p>
          <div className="destaque-acoes">
            {destaque.total_topicos > 0 && (
              <Link className="botao principal" to={`/mensagens/${destaque.id}/pregar`}><Icone nome="iniciar" /> Pregar</Link>
            )}
            <Link className="botao" to={`/mensagens/${destaque.id}`}>{destaque.total_topicos ? "Editar" : "Preparar"}</Link>
          </div>
        </section>
      )}
      {mensagens?.length === 0 && (
        <section className="destaque fundo-noite">
          <h2>Prepare a sua primeira mensagem</h2>
          <p>Comece do zero, peça um rascunho pelo tema ou traga uma pregação que você já escreveu.</p>
          <div className="destaque-acoes">
            <button type="button" className="botao principal" onClick={() => setCriando(true)}>Nova mensagem</button>
            <Link className="botao" to="/criar">Criar pelo tema</Link>
            <Link className="botao" to="/importar">Importar pregação</Link>
          </div>
        </section>
      )}

      {mensagens && mensagens.length > 0 && (
        <div className="atalhos">
          <button type="button" onClick={() => setCriando(true)}><Icone nome="mais" /> Nova mensagem</button>
          <Link to="/criar"><Icone nome="criar" /> Criar pelo tema</Link>
          <Link to="/importar"><Icone nome="importar" /> Importar pregação</Link>
          <Link to="/agenda?nova"><Icone nome="agenda" /> Marcar data</Link>
        </div>
      )}

      {mensagens && (
        <div className="inicio-colunas">
          <PedirNome />
          <AvisoFicha />
          <Mural resumo />
          {outras.length > 0 && (
            <Secao titulo="Mensagens recentes" acao={<Link to="/mensagens">Ver todas</Link>}>
              <ul className="cartoes">{outras.map((m) => <CartaoMensagem key={m.id} mensagem={m} />)}</ul>
            </Secao>
          )}
          <Secao titulo="Próximos compromissos" acao={<Link to="/agenda">Ver todos</Link>}>
            {proximos.length ? (
              <ul className="cartoes compromissos">{proximos.slice(0, 3).map((c) => <ItemDaAgenda key={c.id} compromisso={c} />)}</ul>
            ) : (
              <p className="discreto">Nada marcado por enquanto.</p>
            )}
          </Secao>
        </div>
      )}
      {criando && <NovaMensagem aoFechar={() => setCriando(false)} />}
    </main>
  );
}
