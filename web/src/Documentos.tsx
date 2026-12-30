import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { api, TIPOS_DE_DOCUMENTO, type Assinatura, type DocumentoNaLista, type Folha, type ItemDoDocumento, type TipoDeDocumento } from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { Carteirinha, FolhaDoDocumento, papelDaIgreja, type FolhaParaVer } from "./FolhaDoDocumento";
import { enderecoDaFoto, EscolherFoto } from "./FotoDoMembro";
import { ehCertificado, emGrupos, emNumeros, modelo, VERSICULOS, type DadosDoModelo } from "./modelosDeDocumento";
import { useAosPoucos } from "./useAosPoucos";
import { hoje, useDados } from "./useDados";

const SOBRE: Record<TipoDeDocumento, string> = {
  carteirinha: "Cartão com foto, para uma ou várias pessoas",
  membro: "Confirma que a pessoa é da igreja",
  recomendacao: "Para quem vai visitar outra igreja",
  mudanca: "Para quem vai passar para outra igreja",
  batismo: "Para uma pessoa ou para a turma toda",
  apresentacao: "Para os pais que apresentaram a criança",
};
const TIPOS = Object.keys(TIPOS_DE_DOCUMENTO) as TipoDeDocumento[];
const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function TelaDocumentos() {
  const { dados, erro, recarregar } = useDados(api.documentos);
  const [parametros] = useSearchParams();
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [cancelando, setCancelando] = useState<DocumentoNaLista>();
  const pessoa = parametros.get("pessoa");
  const termo = semAcento(busca.trim());
  const vistos = dados?.documentos.filter((d) => (!tipo || d.tipo === tipo) && (!termo || semAcento(`${d.nome} ${d.numero}/${d.ano}`).includes(termo))) ?? [];
  const [naTela, verMais] = useAosPoucos(vistos);
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo="Documentos" sobre="Carteirinhas, cartas e certificados com o nome, o logotipo e as cores da igreja." />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          <Secao titulo={pessoa ? "Qual documento?" : "Fazer um documento"}>
            <ul className="tipos-documento">{TIPOS.map((t) => <li key={t}><Link to={`/documentos/novo/${t}${pessoa ? `?pessoa=${pessoa}` : ""}`}><Icone nome="documento" /><span><strong>{TIPOS_DE_DOCUMENTO[t]}</strong><span className="discreto">{SOBRE[t]}</span></span></Link></li>)}</ul>
          </Secao>
          <Secao titulo="Já emitidos">
            {!dados.documentos.length ? <p className="discreto">Nenhum documento ainda. Cada um recebe um número e fica guardado aqui, para imprimir de novo quando precisar.</p> : (
              <>
                <div className="busca-pessoas">
                  <input type="search" aria-label="Buscar documento" placeholder="Buscar pelo nome ou número" value={busca} onChange={(e) => setBusca(e.target.value)} />
                  <select aria-label="Tipo de documento" value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos os tipos</option>{TIPOS.map((t) => <option key={t} value={t}>{TIPOS_DE_DOCUMENTO[t]}</option>)}</select>
                </div>
                {!vistos.length ? <p className="discreto">Nenhum documento encontrado.</p> : (
                  <table className="tabela">
                    <thead><tr><th>Número</th><th>Para</th><th>Documento</th><th>Data</th><th><span className="so-leitor">Ações</span></th></tr></thead>
                    <tbody>
                      {naTela.map((d) => (
                        <tr key={d.id}>
                          <td className="inteiro" data-rotulo="Número">{d.numero}/{d.ano}</td>
                          <td><strong>{d.nome}</strong>{d.cancelado_em ? <> <span className="etiqueta alerta">Cancelado</span><br /><span className="discreto">{d.motivo}</span></> : d.validade && d.validade < hoje() && <> <span className="etiqueta">Vencido</span></>}</td>
                          <td data-rotulo="Documento">{TIPOS_DE_DOCUMENTO[d.tipo]}{d.autor && <><br /><span className="discreto miudo">Feito por {d.autor}</span></>}</td>
                          <td className="inteiro" data-rotulo="Data">{emNumeros(d.data)}</td>
                          <td className="tabela-acoes">
                            <Link className="botao" to={`/documentos/imprimir?ids=${d.id}`} aria-label={`Abrir o documento ${d.numero}/${d.ano}`}>Abrir</Link>
                            {!d.cancelado_em && <button type="button" className="botao" aria-label={`Cancelar o documento ${d.numero}/${d.ano}`} onClick={() => setCancelando(d)}>Cancelar</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {verMais}
              </>
            )}
          </Secao>
          {cancelando && <CancelarDocumento d={cancelando} aoFechar={() => setCancelando(undefined)} aoCancelar={() => { setCancelando(undefined); recarregar(); }} />}
        </>
      )}
    </main>
  );
}

function CancelarDocumento({ d, aoFechar, aoCancelar }: { d: DocumentoNaLista; aoFechar: () => void; aoCancelar: () => void }) {
  const [motivo, setMotivo] = useState("");
  const { enviando, erro, enviar } = useEnvio();
  return (
    <Dialogo rotulo="Cancelar documento" aoFechar={aoFechar}>
      <h2>Cancelar o documento {d.numero}/{d.ano}</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => { await api.cancelarDocumento(d.id, motivo); aoCancelar(); })}>
        <p>{TIPOS_DE_DOCUMENTO[d.tipo]} de {d.nome}. Ele continua na lista, marcado como cancelado. Não dá para voltar atrás.</p>
        <div><label htmlFor="doc-motivo">Motivo</label><input id="doc-motivo" required maxLength={300} autoComplete="off" placeholder="Ex.: nome escrito errado" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Voltar</button><button className="botao perigo" disabled={enviando}>Cancelar documento</button></div>
      </form>
    </Dialogo>
  );
}

const lerParaEmitir = async (signal: AbortSignal) => {
  const [docs, igreja, pessoas, familias, site] = await Promise.all([api.documentos(signal), api.igreja(signal), api.pessoas(signal), api.familias(signal), api.site(signal).catch(() => undefined)]);
  return { docs, igreja, pessoas, familias, site };
};
type ParaEmitir = Awaited<ReturnType<typeof lerParaEmitir>>;

export function TelaNovoDocumento({ tipo }: { tipo: string }) {
  const { dados, erro } = useDados(lerParaEmitir);
  const valido = tipo in TIPOS_DE_DOCUMENTO;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo voltar={{ para: "/documentos", nome: "Documentos" }} titulo={valido ? TIPOS_DE_DOCUMENTO[tipo as TipoDeDocumento] : "Documento não encontrado"} sobre={valido && SOBRE[tipo as TipoDeDocumento]} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {valido && (dados ? <Emissao tipo={tipo as TipoDeDocumento} dados={dados} /> : !erro && <p className="discreto">Carregando…</p>)}
    </main>
  );
}

/** Alguém que pode receber o documento, com o que o cadastro sabe. */
interface Candidato { chave: string; usuario_id: string | null; nome: string; foto?: string | null; dados: Partial<DadosDoModelo> }
interface Escolhido extends Candidato { /** O que foi escrito à mão por cima do modelo. */ mudado: Partial<Pick<ItemDoDocumento, "titulo" | "texto">> }
let escritos = 0;

/** Todos da congregação; na apresentação, as crianças das famílias com os pais. */
export function candidatosDe(tipo: TipoDeDocumento, congregacao: string, { pessoas, familias }: Pick<ParaEmitir, "pessoas" | "familias">): Candidato[] {
  if (tipo === "apresentacao") {
    return familias.familias.filter((f) => f.congregacao_id === congregacao).flatMap((f) => {
      const pais = f.pessoas.filter((p) => p.parentesco === "responsavel" || p.parentesco === "conjuge").map((p) => p.nome).join(" e ");
      return f.pessoas.flatMap((p, i) => (!p.usuario_id && p.parentesco === "filho" ? [{ chave: `${f.id}-${i}`, usuario_id: null, nome: p.nome, dados: { nascimento: p.nascimento ?? "", pais } }] : []));
    });
  }
  return pessoas
    .filter((p) => p.congregacao_id === congregacao && p.situacao !== "pendente" && p.situacao !== "desativado")
    .map((p) => ({ chave: p.id, usuario_id: p.id, foto: p.foto, nome: p.ficha?.nome_completo || p.nome || p.email || "Sem nome", dados: { cargo: p.cargo, nascimento: p.ficha?.nascimento ?? "", batismo: p.ficha?.batismo ?? "", desde: p.ficha?.membresia ?? "" } }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

function Emissao({ tipo, dados }: { tipo: TipoDeDocumento; dados: ParaEmitir }) {
  const id = useId();
  const ir = useNavigate();
  const [parametros] = useSearchParams();
  const conta = useConta();
  const { congregacoes, ultimo } = dados.docs;
  const pedida = tipo === "apresentacao" ? undefined : dados.pessoas.find((p) => p.id === parametros.get("pessoa") && congregacoes.some((c) => c.id === p.congregacao_id));
  const minha = conta.vinculo!.congregacao.id;
  const [congregacao, setCongregacao] = useState(pedida?.congregacao_id ?? (congregacoes.some((c) => c.id === minha) ? minha : congregacoes[0]!.id));
  const candidatos = useMemo(() => candidatosDe(tipo, congregacao, dados), [tipo, congregacao, dados]);
  const [escolhidos, setEscolhidos] = useState<Escolhido[]>(() => candidatos.filter((c) => c.usuario_id && c.usuario_id === pedida?.id).map((c) => ({ ...c, mudado: {} })));
  const [vendo, setVendo] = useState(0);
  const [busca, setBusca] = useState("");
  const [escrito, setEscrito] = useState("");
  const [destino, setDestino] = useState("");
  const [data, setData] = useState(hoje);
  const [validade, setValidade] = useState("");
  const [versiculo, setVersiculo] = useState(true);
  const minhaCidade = dados.pessoas.find((p) => p.id === conta.id)?.ficha?.cidade ?? "";
  const [cidade, setCidade] = useState(ultimo?.cidade ?? minhaCidade);
  const [assinaturas, setAssinaturas] = useState<Assinatura[]>(ultimo?.assinaturas ?? [{ nome: dados.igreja.igreja.presidente ?? "", cargo: "Pastor presidente" }]);
  const [cabe, setCabe] = useState(true);
  const { enviando, erro, enviar } = useEnvio();

  const nomeDaCongregacao = congregacoes.find((c) => c.id === congregacao)!.nome;
  const igreja = dados.site?.nome || dados.igreja.igreja.nome;
  const papel = papelDaIgreja(igreja, dados.site);
  const item = (e: Escolhido): ItemDoDocumento => {
    const pronto = modelo(tipo, { cargo: "", desde: "", nascimento: "", batismo: "", apresentacao: data, pais: "", ...e.dados, nome: e.nome, igreja, congregacao: nomeDaCongregacao, destino: destino.trim() });
    return { usuario_id: e.usuario_id, nome: e.nome, ...pronto, ...e.mudado, versiculo: versiculo ? pronto.versiculo : null };
  };
  const atual = escolhidos[Math.min(vendo, escolhidos.length - 1)];
  const mudarAtual = (m: Partial<Escolhido>) => setEscolhidos((l) => l.map((x) => (x.chave === atual!.chave ? { ...x, ...m } : x)));
  const termo = semAcento(busca.trim());
  const livres = candidatos.filter((c) => !escolhidos.some((e) => e.chave === c.chave));
  const achados = livres.filter((c) => !termo || semAcento(c.nome).includes(termo));
  const juntar = (novos: Candidato[]) => { setEscolhidos((l) => [...l, ...novos.map((c) => ({ ...c, mudado: {} }))].slice(0, 80)); setVendo(escolhidos.length); setBusca(""); };
  const doAtual = atual && item(atual);
  const folha: FolhaParaVer | undefined = doAtual && { tipo, nome: doAtual.nome, data, validade: validade || null, congregacao: nomeDaCongregacao, conteudo: { ...doAtual, cidade: cidade || "Cidade", assinaturas }, cancelado_em: null, numero: null, ano: Number(data.slice(0, 4)) };
  const semFoto = tipo === "carteirinha" ? escolhidos.filter((e) => e.usuario_id && !e.foto) : [];
  const campoDeData = (chave: "nascimento" | "batismo" | "desde", rotulo: string) => (
    <div><label htmlFor={`${id}${chave}`}>{rotulo}</label><input id={`${id}${chave}`} type="date" value={atual!.dados[chave] ?? ""} onChange={(e) => mudarAtual({ dados: { ...atual!.dados, [chave]: e.target.value } })} /></div>
  );

  return (
    <form className="emissao" onSubmit={(e) => enviar(e, async () => {
      if (!escolhidos.length) throw new Error("Escolha pelo menos uma pessoa.");
      const { ids } = await api.emitirDocumentos({ congregacao_id: congregacao, tipo, data, validade: validade || null, cidade, assinaturas, itens: escolhidos.map(item) });
      void ir(`/documentos/imprimir?ids=${ids.join(",")}`);
    })}>
      <div className="formulario">
        <Secao titulo="1. Para quem">
          {congregacoes.length > 1 && <div><label htmlFor={`${id}c`}>Congregação</label><select id={`${id}c`} value={congregacao} onChange={(e) => { setCongregacao(e.target.value); setEscolhidos([]); }}>{congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>}
          {escolhidos.length > 0 && (
            <ul className="escolhidos" aria-label="Pessoas escolhidas">
              {escolhidos.map((e, i) => (
                <li key={e.chave}>
                  <button type="button" aria-pressed={e === atual} onClick={() => setVendo(i)}>{e.nome}</button>
                  <button type="button" className="botao-icone" aria-label={`Tirar ${e.nome}`} onClick={() => { setEscolhidos((l) => l.filter((x) => x !== e)); setVendo(0); }}><Icone nome="fechar" /></button>
                </li>
              ))}
            </ul>
          )}
          {candidatos.length > 0 && (
            <div>
              <label htmlFor={`${id}b`}>{tipo === "apresentacao" ? "Escolher das famílias" : "Escolher da lista de membros"}</label>
              <input id={`${id}b`} type="search" autoComplete="off" placeholder="Buscar pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (termo && achados[0]) juntar([achados[0]]); } }} />
              <ul className="candidatos">{achados.slice(0, 8).map((c) => <li key={c.chave}><button type="button" onClick={() => juntar([c])}><Icone nome="mais" /> {c.nome}</button></li>)}</ul>
              {!achados.length && livres.length > 0 && <p className="discreto">Ninguém com este nome.</p>}
              {achados.length > 8 && <p className="discreto">E mais {achados.length - 8}. Escreva parte do nome.</p>}
              {tipo === "carteirinha" && livres.length > 1 && livres.length + escolhidos.length <= 80 && <button type="button" className="botao" onClick={() => juntar(livres)}>Escolher todos ({livres.length})</button>}
            </div>
          )}
          <div>
            <label htmlFor={`${id}e`}>{tipo === "apresentacao" ? "Ou escreva o nome da criança" : "Ou escreva o nome de quem não tem cadastro"}</label>
            <div className="com-botao"><input id={`${id}e`} maxLength={160} autoComplete="off" value={escrito} onChange={(e) => setEscrito(e.target.value)} /><button type="button" className="botao" disabled={escrito.trim().length < 2} onClick={() => { juntar([{ chave: `escrito-${++escritos}`, usuario_id: null, nome: escrito.trim(), dados: {} }]); setEscrito(""); }}>Colocar</button></div>
          </div>
        </Secao>

        {atual && doAtual && (
          <Secao titulo={escolhidos.length > 1 ? `2. Conferir: ${atual.nome}` : "2. Conferir"}>
            {escolhidos.length > 1 && <p className="discreto">Toque em cada nome acima para conferir o documento da pessoa.</p>}
            <div className="formulario-dupla">
              {(tipo === "carteirinha" || tipo === "apresentacao") && campoDeData("nascimento", "Nascimento")}
              {(tipo === "carteirinha" || tipo === "batismo") && campoDeData("batismo", "Batismo nas águas")}
              {tipo !== "batismo" && tipo !== "apresentacao" && campoDeData("desde", "Membro desde")}
              {(tipo === "recomendacao" || tipo === "mudanca") && <div><label htmlFor={`${id}d`}>Igreja de destino</label><input id={`${id}d`} maxLength={120} autoComplete="off" placeholder="Se já souber" value={destino} onChange={(e) => setDestino(e.target.value)} /></div>}
              {tipo === "carteirinha" && <div><label htmlFor={`${id}g`}>Cargo</label><input id={`${id}g`} maxLength={80} autoComplete="off" value={atual.dados.cargo ?? ""} onChange={(e) => mudarAtual({ dados: { ...atual.dados, cargo: e.target.value } })} /></div>}
            </div>
            {tipo === "carteirinha" && (atual.usuario_id
              ? <div className="pessoas-acoes"><EscolherFoto deOutro rotulo={atual.foto ? "Trocar a foto" : "Colocar a foto"} principal={!atual.foto} aoEscolher={async (d) => { const { foto } = await api.mudarFoto(atual.usuario_id!, d); mudarAtual({ foto }); }} /></div>
              : <p className="discreto">Quem não tem cadastro recebe a foto na próxima tela.</p>)}
            {semFoto.length > 0 && <p className="aviso">{semFoto.length === 1 ? `Falta a foto de ${semFoto[0]!.nome}.` : `Faltam ${semFoto.length} fotos: ${semFoto.slice(0, 6).map((e) => e.nome).join(", ")}${semFoto.length > 6 ? "…" : "."}`}</p>}
            {tipo === "apresentacao" && <div><label htmlFor={`${id}p`}>Pais ou responsáveis</label><input id={`${id}p`} maxLength={250} autoComplete="off" value={atual.dados.pais ?? ""} onChange={(e) => mudarAtual({ dados: { ...atual.dados, pais: e.target.value } })} /></div>}
            {tipo !== "carteirinha" && (
              <div>
                <label htmlFor={`${id}x`}>{ehCertificado(tipo) ? "Texto depois do nome" : "Texto"}</label>
                <textarea id={`${id}x`} className="com-rolagem" required rows={ehCertificado(tipo) ? 4 : 10} maxLength={ehCertificado(tipo) ? 420 : 1800} value={doAtual.texto} onChange={(e) => mudarAtual({ mudado: { ...atual.mudado, texto: e.target.value } })} />
                {atual.mudado.texto !== undefined && <button type="button" className="botao" onClick={() => mudarAtual({ mudado: {} })}>Voltar ao texto pronto</button>}
              </div>
            )}
            {tipo in { recomendacao: 1, mudanca: 1, batismo: 1, apresentacao: 1 } && <label className="marcar"><input type="checkbox" checked={versiculo} onChange={(e) => setVersiculo(e.target.checked)} /> Colocar um versículo ({(tipo === "batismo" ? VERSICULOS.batismo : tipo === "apresentacao" ? VERSICULOS.filhos : VERSICULOS.acolher).referencia})</label>}
            {tipo === "mudanca" && atual.usuario_id && <p className="aviso">A carta não tira a pessoa da lista de membros. Depois de entregar, vá em <Link to="/pessoas">Pessoas</Link> e registre a saída.</p>}
          </Secao>
        )}

        <Secao titulo={atual ? "3. Data e assinatura" : "2. Data e assinatura"}>
          <div className="formulario-dupla">
            <div><label htmlFor={`${id}ci`}>Cidade</label><input id={`${id}ci`} required maxLength={120} autoComplete="off" value={cidade} onChange={(e) => setCidade(e.target.value)} /></div>
            <div><label htmlFor={`${id}da`}>{tipo === "apresentacao" ? "Data da apresentação" : "Data"}</label><input id={`${id}da`} type="date" required value={data} onChange={(e) => setData(e.target.value || hoje())} /></div>
            {!ehCertificado(tipo) && <div><label htmlFor={`${id}v`}>Vale até</label><input id={`${id}v`} type="date" min={data} value={validade} onChange={(e) => setValidade(e.target.value)} /><p className="dica discreto">Pode ficar em branco.</p></div>}
          </div>
          {assinaturas.map((a, i) => (
            <div key={i} className="assinatura-linha">
              <div><label htmlFor={`${id}n${i}`}>Quem assina</label><input id={`${id}n${i}`} required maxLength={120} autoComplete="off" value={a.nome} onChange={(e) => setAssinaturas((l) => l.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} /></div>
              <div><label htmlFor={`${id}k${i}`}>Cargo</label><input id={`${id}k${i}`} maxLength={80} autoComplete="off" value={a.cargo} onChange={(e) => setAssinaturas((l) => l.map((x, j) => (j === i ? { ...x, cargo: e.target.value } : x)))} /></div>
              {assinaturas.length > 1 && <button type="button" className="botao-icone" aria-label={`Tirar a assinatura ${i + 1}`} onClick={() => setAssinaturas((l) => l.filter((_, j) => j !== i))}><Icone nome="fechar" /></button>}
            </div>
          ))}
          {tipo !== "carteirinha" && assinaturas.length < 3 && <button type="button" className="botao" onClick={() => setAssinaturas((l) => [...l, { nome: "", cargo: "" }])}><Icone nome="mais" /> Outra assinatura</button>}
        </Secao>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes inicio"><button className="botao principal" disabled={enviando || !escolhidos.length || !cabe}>{enviando ? "Emitindo…" : escolhidos.length > 1 ? `Emitir ${escolhidos.length} documentos` : "Emitir documento"}</button></div>
        <p className="discreto">Ao emitir, o documento ganha um número e fica guardado. {tipo === "carteirinha" ? "A próxima tela já é a de imprimir." : "A próxima tela já é a de imprimir."}</p>
      </div>
      <aside className="emissao-previa" aria-label="Como vai ficar">
        {folha ? <div className="d-tela">{tipo === "carteirinha" ? <Carteirinha f={folha} papel={papel} foto={atual?.usuario_id ? enderecoDaFoto({ id: atual.usuario_id, foto: atual.foto ?? null }) : null} /> : <FolhaDoDocumento f={folha} papel={papel} aoMedir={setCabe} />}</div> : <p className="discreto">Escolha uma pessoa para ver como vai ficar.</p>}
      </aside>
    </form>
  );
}

/** "/documentos/imprimir?ids=a,b": as folhas no tamanho certo do papel. */
export function TelaFolhas() {
  const [parametros] = useSearchParams();
  const ids = parametros.get("ids") ?? "";
  const buscar = useCallback(async (signal: AbortSignal) => {
    const [folhas, igreja, site] = await Promise.all([api.folhas(ids, signal), api.igreja(signal), api.site(signal).catch(() => undefined)]);
    return { folhas, papel: papelDaIgreja(site?.nome || igreja.igreja.nome, site) };
  }, [ids]);
  const { dados, erro, recarregar } = useDados(buscar);
  const [fotos, setFotos] = useState<Record<string, string>>({});
  const folhas: Folha[] = dados?.folhas ?? [];
  const fotoDe = (f: Folha) => fotos[f.id] ?? (f.usuario_id ? enderecoDaFoto({ id: f.usuario_id, foto: f.foto }) : null);
  const cartoes = folhas.filter((f) => f.tipo === "carteirinha");
  const outras = folhas.filter((f) => f.tipo !== "carteirinha");
  const deitada = outras.length > 0 && outras.every((f) => ehCertificado(f.tipo));
  // O papel desta tela não tem margem: a folha já traz a dela.
  useEffect(() => {
    if (!folhas.length) return;
    const estilo = document.createElement("style");
    estilo.textContent = `@page { size: A4 ${deitada ? "landscape" : "portrait"}; margin: 0; }`;
    document.head.append(estilo);
    const antes = document.title;
    document.title = folhas.length === 1 ? `${folhas[0]!.conteudo.titulo} - ${folhas[0]!.nome}` : "Documentos";
    return () => { estilo.remove(); document.title = antes; };
  }, [folhas, deitada]);
  return (
    <main className="pagina pagina-larga igreja folhas-documento">
      <div className="nao-imprime">
        <Topo voltar={{ para: "/documentos", nome: "Documentos" }} titulo={folhas.length === 1 ? folhas[0]!.conteudo.titulo : "Imprimir documentos"} sobre={folhas.length > 0 && `${folhas.length === 1 ? folhas[0]!.nome : `${folhas.length} documentos`} · Na janela da impressão também dá para salvar em PDF.`} acoes={folhas.length > 0 && <button type="button" className="botao principal" onClick={() => window.print()}>Imprimir</button>} />
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {!dados && !erro && <p className="discreto">Carregando…</p>}
        {cartoes.length > 0 && (
          <Secao titulo="Fotos">
            {cartoes.some((f) => !f.usuario_id) && <p className="discreto">A foto de quem não tem cadastro vale só para esta impressão: não fica guardada.</p>}
            <ul className="fotos-cartao">{cartoes.map((f) => <li key={f.id}><EscolherFoto deOutro rotulo={`${fotoDe(f) ? "Trocar" : "Colocar"}: ${f.nome}`} principal={!fotoDe(f)} aoEscolher={async (d) => { if (f.usuario_id) { await api.mudarFoto(f.usuario_id, d); recarregar(); } else setFotos((x) => ({ ...x, [f.id]: `data:image/jpeg;base64,${d}` })); }} /></li>)}</ul>
          </Secao>
        )}
        {folhas.length > 0 && <p className="discreto">{cartoes.length ? "Imprima em papel grosso, em tamanho real (100%). Recorte cada cartão pela linha de fora e dobre no meio." : `Imprima em papel A4${deitada ? ", deitado" : ""}. Se a cor não sair, ligue “gráficos de segundo plano” na janela de impressão.`}</p>}
      </div>
      {dados && emGrupos(cartoes, 5).map((grupo, i) => <div key={i} className="d-tela d-cartela">{grupo.map((f) => <Carteirinha key={f.id} f={f} papel={dados.papel} foto={fotoDe(f)} />)}</div>)}
      {dados && outras.map((f) => <div key={f.id} className="d-tela"><FolhaDoDocumento f={f} papel={dados.papel} /></div>)}
    </main>
  );
}
