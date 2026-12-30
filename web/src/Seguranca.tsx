import { useCallback, useEffect, useMemo, useState } from "react";
import { renderSVG } from "uqr";
import { api, textoDoErro, type SegurancaDaConta } from "./api";
import { Topo, Secao } from "./Casca";
import { CampoSenha, useConta, useEnvio } from "./Conta";
import { copiar } from "./copiar";
import { Confirmar } from "./Igreja";
import { usePendencias } from "./Pendencias";

const quando = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** A segurança da própria conta: a entrada em duas etapas e os aparelhos conectados. */
export function TelaSeguranca() {
  const [dados, setDados] = useState<SegurancaDaConta>();
  const [erro, setErro] = useState("");
  const { atualizar } = usePendencias();
  const recarregar = useCallback(
    () => api.seguranca().then((d) => { setDados(d); setErro(""); }, (e) => setErro(textoDoErro(e))),
    [],
  );
  useEffect(() => void recarregar(), [recarregar]);
  const fazer = (acao: () => Promise<void>) => void acao().then(recarregar, (e) => setErro(textoDoErro(e)));
  const outros = dados?.aparelhos.filter((a) => !a.atual) ?? [];
  return (
    <main className="pagina pagina-larga">
      <Topo voltar={{ para: "/", nome: "Início" }} titulo="Segurança da conta" sobre="Proteja a sua entrada e veja onde a sua conta está aberta." />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          <Secao titulo="Entrada em duas etapas">
            <DuasEtapas situacao={dados.duas_etapas} aoMudar={() => { void recarregar(); atualizar(); }} />
          </Secao>
          <Secao
            titulo="Aparelhos conectados"
            acao={outros.length > 1 && <Confirmar rotulo="Sair de todos os outros" pergunta="Desconectar todos os outros aparelhos? Eles vão pedir a senha de novo." aoConfirmar={() => fazer(() => api.desconectarOutros())} />}
          >
            <p className="discreto">Não reconhece algum? Desconecte-o e troque a sua senha.</p>
            <ul className="itens-igreja">
              {dados.aparelhos.map((a) => (
                <li key={a.id}>
                  <span>
                    <strong>{a.aparelho || "Aparelho"}</strong> {a.atual && <span className="etiqueta no-ar">Este aparelho</span>}
                    <br /><span className="discreto">Entrou em {quando.format(new Date(a.criado_em))}{!a.atual && ` · último uso em ${quando.format(new Date(a.usado_em))}`}</span>
                  </span>
                  {!a.atual && <Confirmar rotulo="Desconectar" pergunta={`Desconectar ${a.aparelho || "este aparelho"}? Ele vai pedir a senha de novo.`} aoConfirmar={() => fazer(() => api.desconectar(a.id))} />}
                </li>
              ))}
            </ul>
          </Secao>
        </>
      )}
    </main>
  );
}

type Passo = { nome: "parado" } | { nome: "senha"; para: "ligar" | "desligar" } | { nome: "codigo"; segredo: string; endereco: string } | { nome: "reservas"; codigos: string[] };

function DuasEtapas({ situacao, aoMudar }: { situacao: SegurancaDaConta["duas_etapas"]; aoMudar: () => void }) {
  const conta = useConta();
  const [passo, setPasso] = useState<Passo>({ nome: "parado" });
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [aviso, setAviso] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  const endereco = passo.nome === "codigo" ? passo.endereco : "";
  const qr = useMemo(() => (endereco ? renderSVG(endereco, { border: 2 }) : ""), [endereco]);
  const pedirSenha = (para: "ligar" | "desligar") => { setSenha(""); setCodigo(""); setAviso(""); setPasso({ nome: "senha", para }); };
  const cancelar = <button type="button" className="botao" onClick={() => setPasso({ nome: "parado" })}>Cancelar</button>;
  const falha = erro && <p className="aviso" role="alert">{erro}</p>;

  if (passo.nome === "senha") {
    return (
      <form className="formulario" onSubmit={(e) => enviar(e, async () => {
        if (passo.para === "ligar") return setPasso({ nome: "codigo", ...(await api.prepararDuasEtapas(senha)) });
        await api.desligarDuasEtapas(senha);
        setPasso({ nome: "parado" });
        aoMudar();
      })}>
        <p>Confirme a sua senha para {passo.para} as duas etapas.</p>
        <input type="email" name="email" autoComplete="username" value={conta.email} readOnly hidden />
        <CampoSenha rotulo="Sua senha" nova={false} valor={senha} aoMudar={setSenha} />
        {falha}
        <div className="dialogo-acoes">{cancelar}<button className="botao principal" disabled={enviando}>{passo.para === "ligar" ? "Continuar" : "Desligar"}</button></div>
      </form>
    );
  }
  if (passo.nome === "codigo") {
    return (
      <form className="formulario duas-etapas" onSubmit={(e) => enviar(e, async () => {
        const { reservas } = await api.ligarDuasEtapas(codigo);
        setPasso({ nome: "reservas", codigos: reservas });
        aoMudar();
      })}>
        <ol>
          <li>Instale no celular um aplicativo autenticador, como o Google Authenticator ou o Microsoft Authenticator.</li>
          <li>
            No aplicativo, toque em adicionar conta e aponte a câmera para este QR Code.
            <div className="qr" role="img" aria-label="QR Code para o aplicativo autenticador" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="discreto">Está no próprio celular? <a href={passo.endereco}>Abra no aplicativo</a> ou digite nele esta chave:</p>
            <p><code className="chave">{passo.segredo.match(/.{4}/g)!.join(" ")}</code></p>
            <button type="button" className="botao" onClick={() => void copiar(passo.segredo).then((deu) => setAviso(deu ? "Chave copiada." : "Não deu para copiar. Digite a chave."))}>Copiar a chave</button>
            <p role="status" className="discreto">{aviso}</p>
          </li>
          <li>
            <label htmlFor="codigo-da-etapa">Digite o número de 6 dígitos que o aplicativo mostra</label>
            <input id="codigo-da-etapa" className="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          </li>
        </ol>
        {falha}
        <div className="dialogo-acoes">{cancelar}<button className="botao principal" disabled={enviando}>Ligar as duas etapas</button></div>
      </form>
    );
  }
  if (passo.nome === "reservas") {
    return (
      <div className="duas-etapas">
        <p><strong>As duas etapas estão ligadas.</strong> Guarde agora estes códigos de reserva, de preferência num papel. Se você perder o celular, cada um serve para entrar uma vez. Eles não aparecem de novo.</p>
        <ul className="reservas">{passo.codigos.map((c) => <li key={c}><code>{c}</code></li>)}</ul>
        <p role="status" className="discreto">{aviso}</p>
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={() => void copiar(passo.codigos.join("\n")).then((deu) => setAviso(deu ? "Códigos copiados." : "Não deu para copiar. Anote os códigos."))}>Copiar</button>
          <button type="button" className="botao principal" onClick={() => setPasso({ nome: "parado" })}>Já guardei</button>
        </div>
      </div>
    );
  }
  return situacao.ligada ? (
    <>
      <p><span className="etiqueta no-ar">Ligada</span> Ao entrar num aparelho, o app pede a senha e o número do seu celular.</p>
      <p className={situacao.reservas > 2 ? "discreto" : "aviso"}>
        {situacao.reservas === 0 ? "Os seus códigos de reserva acabaram." : situacao.reservas === 1 ? "Resta 1 código de reserva." : `Restam ${situacao.reservas} códigos de reserva.`} Para receber outros, desligue e ligue de novo.
      </p>
      <div className="pessoas-acoes"><button type="button" className="botao" onClick={() => pedirSenha("desligar")}>Desligar</button></div>
    </>
  ) : (
    <>
      <p>Além da senha, o app pede um número que só o seu celular mostra. Quem descobrir a sua senha não consegue entrar.</p>
      <p className="discreto">Recomendado para a presidência, a secretaria e a tesouraria, que veem dados das pessoas e o dinheiro da igreja.</p>
      <div className="pessoas-acoes"><button type="button" className="botao principal" onClick={() => pedirSenha("ligar")}>Ligar as duas etapas</button></div>
    </>
  );
}
