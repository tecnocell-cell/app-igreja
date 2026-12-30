import { useEffect, useId, useState, type FormEvent } from "react";
import { api, ErroApi, textoDoErro, type EventoDoSite } from "./api";
import { formatarCelular } from "./Ficha";
import { Recado, useTituloDaIgreja } from "./Site";
import { diaPorExtenso, horaDoEvento, LinkDoSite } from "./SiteBlocos";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const prazo = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** "/site/eventos/<id>": o evento e a inscrição de quem não tem conta. */
export function InscricaoNoSite({ id }: { id: string }) {
  const [evento, setEvento] = useState<EventoDoSite>();
  const [falha, setFalha] = useState("");
  useTituloDaIgreja(evento?.titulo ?? "");
  useEffect(() => {
    window.scrollTo(0, 0);
    const controle = new AbortController();
    api.eventoDoSite(id, controle.signal).then(setEvento, (e) => !controle.signal.aborted && setFalha(e instanceof ErroApi && (e.status === 404 || e.status === 400) ? "Este evento não está mais recebendo inscrições" : textoDoErro(e)));
    return () => controle.abort();
  }, [id]);
  if (!evento) return <Recado titulo={falha} />;
  const d = new Date(evento.inicio);
  return (
    <div>
      <header className="s-titulo"><div className="s-largura"><h1>{evento.titulo}</h1><p className="s-capa-texto s-quando-evento">{diaPorExtenso.format(d)}, {horaDoEvento(d)}{[evento.local, evento.onde].filter(Boolean).map((x) => ` · ${x}`)}</p></div></header>
      <section className="s-secao">
        <div className="s-largura">
          {evento.texto && <p className="s-evento-texto">{evento.texto}</p>}
          <p className="s-evento-dados">
            {evento.valor ? <>Valor por pessoa: <strong>{moeda.format(evento.valor / 100)}</strong>. </> : "A inscrição é gratuita. "}
            {evento.ate && !evento.fechada && `Inscrições até ${prazo.format(new Date(evento.ate))}.`}
          </p>
          {evento.fechada ? <><h2>{evento.fechada}</h2><div className="s-botoes"><LinkDoSite className="s-botao" to="/site">Ir para o início</LinkDoSite></div></> : <Formulario evento={evento} />}
        </div>
      </section>
    </div>
  );
}

function Formulario({ evento }: { evento: EventoDoSite }) {
  const id = useId();
  const [nome, setNome] = useState("");
  const [celular, setCelular] = useState("");
  const [pessoas, setPessoas] = useState(1);
  const [observacao, setObservacao] = useState("");
  const [aceite, setAceite] = useState(false);
  const [empresa, setEmpresa] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [situacao, setSituacao] = useState<"confirmada" | "espera">();
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro("");
    try {
      setSituacao((await api.inscreverPeloSite(evento.id, { nome, celular, pessoas, observacao, aceite, empresa })).situacao);
    } catch (x) {
      setErro(textoDoErro(x));
    } finally {
      setEnviando(false);
    }
  }
  if (situacao) {
    return (
      <div className="s-enviado" role="status">
        <h3>{situacao === "confirmada" ? "Inscrição feita!" : "Você está na lista de espera"}</h3>
        <p>{situacao === "confirmada" ? `Esperamos você, ${nome.trim().split(/\s+/)[0]}.` : "As vagas acabaram. Se alguém desistir, a igreja fala com você pelo celular."}</p>
        <button type="button" className="s-botao" onClick={() => { setSituacao(undefined); setNome(""); setPessoas(1); setObservacao(""); }}>Inscrever outra pessoa</button>
      </div>
    );
  }
  return (
    <form className="s-formulario" onSubmit={(e) => void enviar(e)}>
      {evento.lotado && <p className="s-largo"><strong>As vagas acabaram.</strong> Você ainda pode entrar na lista de espera.</p>}
      <div><label htmlFor={`${id}n`}>Seu nome</label><input id={`${id}n`} autoComplete="name" required minLength={2} maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} /></div>
      <div><label htmlFor={`${id}c`}>Celular com DDD</label><input id={`${id}c`} type="tel" inputMode="tel" autoComplete="tel-national" required placeholder="(00) 00000-0000" value={celular} onChange={(e) => setCelular(formatarCelular(e.target.value))} /></div>
      <div><label htmlFor={`${id}p`}>Quantas pessoas, contando você</label><select id={`${id}p`} value={pessoas} onChange={(e) => setPessoas(Number(e.target.value))}>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></div>
      <div className="s-largo"><label htmlFor={`${id}o`}>Quer avisar alguma coisa?</label><textarea id={`${id}o`} className="com-rolagem" rows={2} maxLength={300} value={observacao} onChange={(e) => setObservacao(e.target.value)} /></div>
      {/* Fora da tela e do teclado: só um robô preenche. */}
      <div className="so-leitor" aria-hidden="true"><label>Empresa<input tabIndex={-1} autoComplete="off" value={empresa} onChange={(e) => setEmpresa(e.target.value)} /></label></div>
      <label className="marcar s-largo"><input type="checkbox" required checked={aceite} onChange={(e) => setAceite(e.target.checked)} /><span>Autorizo a igreja a guardar estes dados para cuidar da minha inscrição. Posso pedir para apagar quando quiser.</span></label>
      {erro && <p className="aviso s-largo" role="alert">{erro}</p>}
      <div className="s-largo"><button className="s-botao s-botao-forte" disabled={enviando}>{enviando ? "Enviando…" : evento.lotado ? "Entrar na lista de espera" : "Fazer inscrição"}</button></div>
    </form>
  );
}
