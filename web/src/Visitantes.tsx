import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { renderSVG } from "uqr";
import { acessoDe } from "./acessos";
import { api, COMO_CONHECEU, SITUACOES_DO_VISITANTE, textoDoErro, type ContatoComVisitante, type NovoVisitante, type SituacaoDoVisitante, type Visitante } from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { copiar, soNaRede } from "./copiar";
import { formatarCelular } from "./Ficha";
import { baixarCsv, Confirmar } from "./Igreja";
import { usePendencias } from "./Pendencias";
import { useSite } from "./Site";
import { useAosPoucos } from "./useAosPoucos";
import { dataEmTexto, hoje, useDados } from "./useDados";
import { useBusca } from "./useBusca";

type Congregacao = { id: string; nome: string };
const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const momento = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ACOMPANHANDO: SituacaoDoVisitante[] = ["novo", "em_contato", "frequentando"];

export function TelaVisitantes() {
  const { dados, erro, recarregar } = useDados(api.visitantes);
  const { atualizar } = usePendencias();
  const [abrindo, setAbrindo] = useState<"novo" | "convite">();
  const [aberto, setAberto] = useState<string>();
  const [filtro, setFiltro] = useState<"" | "todos" | SituacaoDoVisitante>("");
  const [onde, setOnde] = useState("");
  const [busca, setBusca] = useBusca();
  const mudou = useCallback(() => { recarregar(); atualizar(); }, [recarregar, atualizar]);

  const varias = (dados?.congregacoes.length ?? 0) > 1;
  const nomeDe = (id: string) => dados?.congregacoes.find((c) => c.id === id)?.nome ?? "";
  const termo = semAcento(busca.trim());
  const digitos = busca.replace(/\D/g, "");
  const vistos = dados?.visitantes.filter((v) =>
    (!onde || v.congregacao_id === onde)
    && (filtro === "todos" || (filtro ? v.situacao === filtro : ACOMPANHANDO.includes(v.situacao)))
    && (!termo || semAcento(v.nome).includes(termo) || (digitos.length >= 3 && v.celular.includes(digitos)))) ?? [];
  const [naTela, verMais] = useAosPoucos(vistos);
  const visitante = dados?.visitantes.find((v) => v.id === aberto);
  const trintaDias = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);

  return (
    <main className="pagina pagina-larga igreja">
      <Topo
        titulo="Visitantes"
        sobre="Quem visitou a igreja, e quem já falou com cada um."
        acoes={<>
          <button type="button" className="botao" onClick={() => setAbrindo("convite")}>Formulário e QR Code</button>
          <button type="button" className="botao principal" onClick={() => setAbrindo("novo")}><Icone nome="mais" /> Cadastrar visitante</button>
        </>}
      />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          <dl className="numeros">
            <div><dt>Nos últimos 30 dias</dt><dd>{dados.visitantes.filter((v) => v.ultima_visita >= trintaDias).length}</dd></div>
            <div><dt>Esperando um contato</dt><dd>{dados.visitantes.filter((v) => v.situacao === "novo").length}</dd></div>
            <div><dt>Frequentando</dt><dd>{dados.visitantes.filter((v) => v.situacao === "frequentando").length}</dd></div>
            <div><dt>Viraram membros</dt><dd>{dados.visitantes.filter((v) => v.situacao === "membro").length}</dd></div>
          </dl>
          {dados.visitantes.length === 0 ? (
            <div className="secao">
              <p>Nenhum visitante ainda. Cadastre quem chegou hoje, ou deixe o QR Code na entrada para a própria pessoa preencher.</p>
            </div>
          ) : (
            <>
              <div className="busca-pessoas">
                <input type="search" aria-label="Buscar visitante" placeholder="Buscar por nome ou celular" value={busca} onChange={(e) => setBusca(e.target.value)} />
                <select aria-label="Situação" value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)}>
                  <option value="">Em acompanhamento</option>
                  {Object.entries(SITUACOES_DO_VISITANTE).map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
                  <option value="todos">Todos</option>
                </select>
                {varias && (
                  <select aria-label="Congregação" value={onde} onChange={(e) => setOnde(e.target.value)}>
                    <option value="">Todas as congregações</option>
                    {dados.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                )}
              </div>
              {!vistos.length ? <p className="discreto">Ninguém encontrado.</p> : (
                <table className="tabela">
                  <thead><tr><th>Nome</th><th>Última visita</th><th>Situação</th><th>Quem cuida</th><th><span className="so-leitor">Ações</span></th></tr></thead>
                  <tbody>
                    {naTela.map((v) => (
                      <tr key={v.id}>
                        <td><strong>{v.nome}</strong>{varias && <><br /><span className="discreto">{nomeDe(v.congregacao_id)}</span></>}</td>
                        <td data-rotulo="Última visita">{dataEmTexto(v.ultima_visita)}{v.visitas > 1 && ` · ${v.visitas} visitas`}</td>
                        <td><span className={v.situacao === "novo" ? "etiqueta alerta" : "etiqueta"}>{v.situacao === "novo" ? "Esperando contato" : SITUACOES_DO_VISITANTE[v.situacao]}</span></td>
                        <td data-rotulo="Quem cuida">{v.responsavel ?? ""}</td>
                        <td className="tabela-acoes"><button type="button" className="botao" aria-label={`Abrir ${v.nome}`} onClick={() => setAberto(v.id)}>Abrir</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {verMais}
              {vistos.length > 0 && (
                <div className="pessoas-acoes">
                  <button type="button" className="botao" onClick={() => baixarCsv(
                    "visitantes.csv",
                    ["Nome", "Celular", "Bairro", "Primeira visita", "Última visita", "Visitas", "Situação", "Como conheceu", "Congregação"],
                    vistos.map((v) => [v.nome, formatarCelular(v.celular), v.bairro, v.primeira_visita, v.ultima_visita, String(v.visitas), SITUACOES_DO_VISITANTE[v.situacao], v.como_conheceu && COMO_CONHECEU[v.como_conheceu], nomeDe(v.congregacao_id)]),
                  )}>Baixar planilha</button>
                </div>
              )}
            </>
          )}
          {abrindo === "novo" && <NovoCadastro congregacoes={dados.congregacoes} aoFechar={() => setAbrindo(undefined)} aoSalvar={() => { setAbrindo(undefined); mudou(); }} />}
          {abrindo === "convite" && <FormularioPublico congregacoes={dados.congregacoes} aoFechar={() => setAbrindo(undefined)} />}
          {visitante && <JanelaDoVisitante key={visitante.id} v={visitante} onde={nomeDe(visitante.congregacao_id)} aoMudar={mudou} aoFechar={() => setAberto(undefined)} />}
        </>
      )}
    </main>
  );
}

type Campos = Pick<NovoVisitante, "nome" | "celular" | "bairro" | "como_conheceu" | "convidado_por" | "observacao">;
function CamposDoVisitante({ c, mudar }: { c: Campos; mudar: (m: Partial<Campos>) => void }) {
  return (
    <>
      <div><label htmlFor="v-nome">Nome</label><input id="v-nome" required minLength={2} maxLength={120} autoComplete="off" value={c.nome} onChange={(e) => mudar({ nome: e.target.value })} /></div>
      <div className="formulario-dupla">
        <div><label htmlFor="v-celular">Celular com DDD</label><input id="v-celular" type="tel" autoComplete="off" placeholder="(00) 00000-0000" value={c.celular} onChange={(e) => mudar({ celular: formatarCelular(e.target.value) })} /></div>
        <div><label htmlFor="v-bairro">Bairro</label><input id="v-bairro" maxLength={80} autoComplete="off" value={c.bairro} onChange={(e) => mudar({ bairro: e.target.value })} /></div>
      </div>
      <div className="formulario-dupla">
        <div>
          <label htmlFor="v-como">Como conheceu a igreja</label>
          <select id="v-como" value={c.como_conheceu} onChange={(e) => mudar({ como_conheceu: e.target.value as Campos["como_conheceu"] })}>
            <option value="">Não informado</option>
            {Object.entries(COMO_CONHECEU).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div><label htmlFor="v-convidado">Convidado por</label><input id="v-convidado" maxLength={120} autoComplete="off" value={c.convidado_por} onChange={(e) => mudar({ convidado_por: e.target.value })} /></div>
      </div>
      <div><label htmlFor="v-obs">Observação</label><textarea id="v-obs" className="com-rolagem" rows={2} maxLength={1000} value={c.observacao} onChange={(e) => mudar({ observacao: e.target.value })} /></div>
    </>
  );
}

function NovoCadastro({ congregacoes, aoFechar, aoSalvar }: { congregacoes: Congregacao[]; aoFechar: () => void; aoSalvar: () => void }) {
  const minha = useConta().vinculo!.congregacao.id;
  const [c, setC] = useState<NovoVisitante>({
    nome: "", celular: "", bairro: "", como_conheceu: "", convidado_por: "", observacao: "", visita: hoje(),
    congregacao_id: congregacoes.some((x) => x.id === minha) ? minha : congregacoes[0]!.id,
  });
  const { enviando, erro, enviar } = useEnvio();
  const mudar = (m: Partial<NovoVisitante>) => setC((x) => ({ ...x, ...m }));
  return (
    <Dialogo rotulo="Cadastrar visitante" aoFechar={aoFechar}>
      <h2>Cadastrar visitante</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.novoVisitante(c); aoSalvar(); })}>
        <p className="discreto">Diga à pessoa que a igreja vai guardar estes dados para falar com ela.</p>
        <CamposDoVisitante c={c} mudar={mudar} />
        <div className="formulario-dupla">
          {congregacoes.length > 1 && (
            <div>
              <label htmlFor="v-onde">Congregação</label>
              <select id="v-onde" value={c.congregacao_id} onChange={(e) => mudar({ congregacao_id: e.target.value })}>{congregacoes.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
            </div>
          )}
          <div><label htmlFor="v-visita">Dia da visita</label><input id="v-visita" type="date" required max={hoje()} value={c.visita} onChange={(e) => mudar({ visita: e.target.value })} /></div>
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}

function JanelaDoVisitante({ v, onde, aoMudar, aoFechar }: { v: Visitante; onde: string; aoMudar: () => void; aoFechar: () => void }) {
  const conta = useConta();
  const pode = acessoDe(conta);
  const [contatos, setContatos] = useState<ContatoComVisitante[]>();
  const [versao, setVersao] = useState(0);
  const [texto, setTexto] = useState("");
  const [corrigindo, setCorrigindo] = useState<Campos>();
  const [falha, setFalha] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  useEffect(() => {
    const controle = new AbortController();
    api.contatosDoVisitante(v.id, controle.signal).then(setContatos, (e) => !controle.signal.aborted && setFalha(textoDoErro(e)));
    return () => controle.abort();
  }, [v.id, versao]);
  const fazer = async (acao: () => Promise<unknown>) => {
    try {
      await acao();
      setFalha("");
    } catch (e) {
      setFalha(textoDoErro(e));
    }
    aoMudar();
  };
  const primeiro = v.nome.split(/\s+/)[0];
  const recado = `A paz do Senhor, ${primeiro}! Aqui é ${conta.nome || "da igreja"}, da ${conta.vinculo!.igreja.nome}. Foi uma alegria ter você com a gente.`;
  const meu = v.responsavel_id === conta.id;

  if (corrigindo) {
    return (
      <Dialogo rotulo={`Corrigir ${v.nome}`} aoFechar={() => setCorrigindo(undefined)}>
        <h2>Corrigir o cadastro</h2>
        <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.editarVisitante(v.id, corrigindo); setCorrigindo(undefined); aoMudar(); })}>
          <CamposDoVisitante c={corrigindo} mudar={(m) => setCorrigindo({ ...corrigindo, ...m })} />
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes"><button type="button" className="botao" onClick={() => setCorrigindo(undefined)}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
        </form>
      </Dialogo>
    );
  }
  return (
    <Dialogo rotulo={v.nome} classe="janela-larga" aoFechar={aoFechar}>
      <div className="janela-topo">
        <div><h2>{v.nome}</h2><p className="discreto">{onde} · {v.visitas === 1 ? `Visitou em ${dataEmTexto(v.primeira_visita)}` : `${v.visitas} visitas, a última em ${dataEmTexto(v.ultima_visita)}`}</p></div>
        <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}><Icone nome="fechar" /></button>
      </div>
      {falha && <p className="aviso" role="alert">{falha}</p>}
      <div className="pessoas-acoes">
        {v.celular && <a className="botao principal" href={`https://wa.me/55${v.celular}?text=${encodeURIComponent(recado)}`} target="_blank" rel="noreferrer">Chamar no WhatsApp</a>}
        {v.celular && <a className="botao" href={`tel:+55${v.celular}`}>{formatarCelular(v.celular)}</a>}
        {pode.cuidaCadastro(v.congregacao_id) && v.situacao !== "membro" && <Link className="botao" to={`/convertidos?visitante=${v.id}`}>Decidiu seguir a Jesus</Link>}
        {v.ultima_visita < hoje() && <button type="button" className="botao" onClick={() => void fazer(() => api.visitanteVoltou(v.id, hoje()))}>Veio de novo hoje</button>}
      </div>
      <dl className="ficha-curta">
        {v.bairro && <div><dt>Bairro</dt><dd>{v.bairro}</dd></div>}
        {v.como_conheceu && <div><dt>Como conheceu</dt><dd>{COMO_CONHECEU[v.como_conheceu]}{v.convidado_por && ` (${v.convidado_por})`}</dd></div>}
        {!v.como_conheceu && v.convidado_por && <div><dt>Convidado por</dt><dd>{v.convidado_por}</dd></div>}
        {v.observacao && <div><dt>{v.do_site ? "Escreveu no site" : "Observação"}</dt><dd>{v.observacao}</dd></div>}
        {!v.celular && <div><dt>Celular</dt><dd>Não informou</dd></div>}
      </dl>
      <div className="formulario-dupla">
        <div>
          <label htmlFor="v-situacao">Situação</label>
          <select id="v-situacao" value={v.situacao} onChange={(e) => void fazer(() => api.editarVisitante(v.id, { situacao: e.target.value as SituacaoDoVisitante }))}>
            {Object.entries(SITUACOES_DO_VISITANTE).map(([s, nome]) => <option key={s} value={s}>{nome}</option>)}
          </select>
        </div>
        <div>
          <p className="rotulo">Quem cuida</p>
          <button type="button" className="botao" onClick={() => void fazer(() => api.editarVisitante(v.id, { cuido: !meu }))}>{meu ? "Deixar de cuidar" : v.responsavel ? `${v.responsavel}. Passar para mim` : "Eu cuido"}</button>
        </div>
      </div>
      {v.situacao === "membro" && pode.cuidaDePessoas && <p className="nota">Para a pessoa ter conta no app, envie o convite em Secretaria, Pedidos e convites.</p>}
      <Secao titulo="Conversas e visitas">
        <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.anotarContato(v.id, texto); setTexto(""); setVersao((n) => n + 1); aoMudar(); })}>
          <div><label htmlFor="v-contato">O que aconteceu</label><textarea id="v-contato" className="com-rolagem" rows={2} required maxLength={1000} placeholder="Ex.: liguei, e ela vem no domingo com a família" value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes inicio"><button className="botao" disabled={enviando || !texto.trim()}>Anotar</button></div>
        </form>
        {contatos?.length ? (
          <ul className="linha-do-tempo">
            {contatos.map((c) => <li key={c.id}><p>{c.texto}</p><p className="discreto miudo">{momento.format(new Date(c.em))}{c.autor && ` · ${c.autor}`}</p></li>)}
          </ul>
        ) : contatos && <p className="discreto">Ninguém anotou uma conversa ainda.</p>}
      </Secao>
      <div className="dialogo-acoes">
        {pode.cuidaCadastro(v.congregacao_id) && <Confirmar rotulo="Apagar" pergunta={`Apagar tudo o que a igreja guardou de ${v.nome}? Não dá para desfazer.`} aoConfirmar={() => void fazer(async () => { await api.excluirVisitante(v.id); aoFechar(); })} />}
        <button type="button" className="botao" onClick={() => setCorrigindo({ nome: v.nome, celular: formatarCelular(v.celular), bairro: v.bairro, como_conheceu: v.como_conheceu, convidado_por: v.convidado_por, observacao: v.observacao })}>Corrigir o cadastro</button>
      </div>
    </Dialogo>
  );
}

/** O link e o QR Code dos formulários do site, para a porta da igreja e para o WhatsApp. */
export function FormularioPublico({ congregacoes, pagina = "visitante", aoFechar }: { congregacoes: Congregacao[]; pagina?: "visitante" | "oracao"; aoFechar: () => void }) {
  const [onde, setOnde] = useState(congregacoes[0]?.id ?? "");
  const [aviso, setAviso] = useState("");
  const site = useSite();
  const link = `${location.origin}/site/${pagina}${congregacoes.length > 1 ? `?em=${onde}` : ""}`;
  const qr = useMemo(() => renderSVG(link, { border: 2 }), [link]);
  const titulo = pagina === "visitante" ? "Formulário do visitante" : "Pedido de oração pelo site";
  const nome = congregacoes.find((c) => c.id === onde)?.nome;
  function imprimir() {
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const janela = window.open("", "_blank");
    if (!janela) return setAviso("O navegador não deixou abrir a página de impressão. Libere as janelas deste endereço e tente de novo.");
    janela.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>body{margin:2cm;font-family:system-ui,sans-serif;text-align:center;color:#111}h1{font-size:34pt;margin:0 0 .5cm}p{font-size:17pt;margin:.4cm 0}svg{width:11cm;height:11cm}small{font-size:12pt;color:#444}</style></head><body>
<h1>${pagina === "visitante" ? "Seja bem-vindo!" : "Precisa de oração?"}</h1><p>${pagina === "visitante" ? "É a sua primeira vez aqui? Queremos conhecer você." : "Conte o seu pedido. A igreja vai orar por você."}</p>${qr}
<p>Aponte a câmera do celular para o código.</p><small>${esc([site?.nome, congregacoes.length > 1 && nome].filter(Boolean).join(" · "))}</small></body></html>`);
    janela.document.close();
    janela.focus();
    janela.print();
  }
  return (
    <Dialogo rotulo={titulo} aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      {site && !site.no_ar.includes(pagina) && <p className="aviso">A página “{pagina === "visitante" ? "Seja bem-vindo" : "Pedir oração"}” não está no ar. O pastor presidente publica em Site da igreja, Páginas.</p>}
      {soNaRede(location.hostname) && <p className="aviso">O app ainda está num endereço interno. O código só abre em aparelhos ligados ao Wi-Fi desta rede.</p>}
      <div className="formulario">
        {congregacoes.length > 1 && (
          <div>
            <label htmlFor="q-onde">Congregação</label>
            <select id="q-onde" value={onde} onChange={(e) => setOnde(e.target.value)}>{congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
          </div>
        )}
        <div className="convite-qr"><div className="qr" role="img" aria-label="QR Code do formulário" dangerouslySetInnerHTML={{ __html: qr }} /><p className="discreto">{pagina === "visitante" ? "Deixe na entrada. A pessoa aponta a câmera e preenche no próprio celular." : "Só o pastor e a equipe de oração leem o que chega por aqui."}</p></div>
        <p role="status" className="discreto">{aviso}</p>
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={() => void copiar(link).then((deu) => setAviso(deu ? "Link copiado." : `Copie este link: ${link}`))}>Copiar link</button>
          <button type="button" className="botao" onClick={imprimir}>Imprimir</button>
          <button type="button" className="botao principal" onClick={aoFechar}>Fechar</button>
        </div>
      </div>
    </Dialogo>
  );
}
