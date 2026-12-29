import { use, useEffect, useId, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { api, COMO_CONHECEU, textoDoErro, type VisitanteDoSite } from "./api";
import { formatarCelular } from "./Ficha";
import { Previa } from "./SiteBlocos";
import { hoje } from "./useDados";

/* Os formulários do site, para quem não tem conta: o visitante deixa o nome, e quem precisa pede oração. */

export function FormularioDoSite({ qual }: { qual: "visitante" | "oracao" }) {
  const previa = use(Previa);
  const id = useId();
  const [parametros] = useSearchParams();
  const [congregacoes, setCongregacoes] = useState<{ id: string; nome: string }[]>([]);
  // O QR Code de uma congregação já traz qual é: "?em=...".
  const [onde, setOnde] = useState(parametros.get("em") ?? "");
  const [nome, setNome] = useState("");
  const [celular, setCelular] = useState("");
  const [bairro, setBairro] = useState("");
  const [como, setComo] = useState<VisitanteDoSite["como_conheceu"]>("");
  const [texto, setTexto] = useState("");
  const [aceite, setAceite] = useState(false);
  const [empresa, setEmpresa] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const visitante = qual === "visitante";

  useEffect(() => {
    const controle = new AbortController();
    // Sem a lista, o formulário ainda funciona: o que chega vai para a sede.
    api.congregacoesDoSite(controle.signal).then(setCongregacoes, () => {});
    return () => controle.abort();
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (previa || enviando) return;
    setEnviando(true);
    setErro("");
    const comum = { congregacao_id: congregacoes.some((c) => c.id === onde) ? onde : null, aceite, empresa, nome, celular };
    try {
      await (visitante ? api.avisarVisita({ ...comum, bairro, como_conheceu: como, recado: texto, visita: hoje() }) : api.pedirOracaoPeloSite({ ...comum, texto }));
      setEnviado(true);
    } catch (x) {
      setErro(textoDoErro(x));
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <div className="s-enviado" role="status">
        <h3>{visitante ? `Obrigado, ${nome.trim().split(/\s+/)[0]}!` : "Recebemos o seu pedido"}</h3>
        <p>{visitante ? "É uma alegria ter você com a gente." : "A igreja vai orar por você."}{celular && " Se precisar, alguém da igreja entra em contato."}</p>
        <button type="button" className="s-botao" onClick={() => { setEnviado(false); setNome(""); setCelular(""); setBairro(""); setComo(""); setTexto(""); setAceite(false); }}>
          {visitante ? "Cadastrar outra pessoa" : "Fazer outro pedido"}
        </button>
      </div>
    );
  }
  return (
    <form className="s-formulario" onSubmit={(e) => void enviar(e)}>
      <div>
        <label htmlFor={`${id}n`}>{visitante ? "Seu nome" : "Seu nome (se quiser dizer)"}</label>
        <input id={`${id}n`} autoComplete="name" maxLength={120} minLength={visitante ? 2 : undefined} required={visitante} value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}c`}>Celular com DDD (se quiser um contato)</label>
        <input id={`${id}c`} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(00) 00000-0000" value={celular} onChange={(e) => setCelular(formatarCelular(e.target.value))} />
      </div>
      {congregacoes.length > 1 && (
        <div>
          <label htmlFor={`${id}o`}>{visitante ? "Qual congregação você visitou?" : "Congregação"}</label>
          <select id={`${id}o`} value={congregacoes.some((c) => c.id === onde) ? onde : congregacoes[0]!.id} onChange={(e) => setOnde(e.target.value)}>
            {congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
      )}
      {visitante && (
        <>
          <div>
            <label htmlFor={`${id}b`}>Bairro</label>
            <input id={`${id}b`} autoComplete="address-level3" maxLength={80} value={bairro} onChange={(e) => setBairro(e.target.value)} />
          </div>
          <div>
            <label htmlFor={`${id}q`}>Como conheceu a igreja?</label>
            <select id={`${id}q`} value={como} onChange={(e) => setComo(e.target.value as typeof como)}>
              <option value="">Prefiro não dizer</option>
              {Object.entries(COMO_CONHECEU).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
        </>
      )}
      <div className="s-largo">
        <label htmlFor={`${id}t`}>{visitante ? "Quer dizer mais alguma coisa?" : "Seu pedido"}</label>
        <textarea id={`${id}t`} className="com-rolagem" rows={visitante ? 3 : 5} maxLength={visitante ? 600 : 1500} required={!visitante} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </div>
      {/* Fora da tela e do teclado: só um robô preenche. */}
      <div className="so-leitor" aria-hidden="true"><label>Empresa<input tabIndex={-1} autoComplete="off" value={empresa} onChange={(e) => setEmpresa(e.target.value)} /></label></div>
      <label className="marcar s-largo">
        <input type="checkbox" required checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
        <span>{visitante
          ? "Autorizo a igreja a guardar estes dados para falar comigo. Posso pedir para apagar quando quiser."
          : "Autorizo a igreja a guardar este pedido. Só o pastor e a equipe de oração vão ler, e posso pedir para apagar."}</span>
      </label>
      {erro && <p className="aviso s-largo" role="alert">{erro}</p>}
      <div className="s-largo">
        <button className="s-botao s-botao-forte" disabled={enviando}>{enviando ? "Enviando…" : visitante ? "Enviar" : "Enviar pedido"}</button>
        {previa && <p className="s-suave">Na prévia, o formulário não envia.</p>}
      </div>
    </form>
  );
}
