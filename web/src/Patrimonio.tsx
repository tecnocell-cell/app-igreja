import { useId, useState } from "react";
import { api, CATEGORIAS_DE_BENS, ESTADOS_DO_BEM, ORIGENS_DO_BEM, type Bem, type DadosDoBem } from "./api";
import { Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { CampoValor, dinheiro, paraCentavos, valorParaCampo } from "./Financas";
import { baixarCsv, Confirmar, imprimir } from "./Igreja";
import { numeroDePlanilha } from "./relatorios";
import { useAosPoucos } from "./useAosPoucos";
import { dataEmTexto, hoje, useDados } from "./useDados";
import { useBusca } from "./useBusca";

/* Os bens da igreja, com número, lugar e estado. Quem sai recebe baixa, com o motivo, e continua no registro. */

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function TelaPatrimonio() {
  const minha = useConta().vinculo!.congregacao.id;
  const { dados, erro, recarregar } = useDados(api.patrimonio);
  const [busca, setBusca] = useBusca();
  const [lugar, setLugar] = useState("");
  const [categoria, setCategoria] = useState("");
  const [baixados, setBaixados] = useState(false);
  const [aberto, setAberto] = useState<Bem | "novo">();
  const termo = semAcento(busca.trim());
  const nomeDoLugar = (id: string) => dados?.congregacoes.find((c) => c.id === id)?.nome ?? "";
  const vistos = dados?.bens.filter((b) => !!b.baixa_em === baixados && (!lugar || b.congregacao_id === lugar) && (!categoria || b.categoria === categoria) && (!termo || semAcento(`${b.numero} ${b.nome} ${b.local} ${b.responsavel}`).includes(termo))) ?? [];
  const [naTela, verMais] = useAosPoucos(vistos);
  const quantosBaixados = dados?.bens.filter((b) => b.baixa_em).length ?? 0;
  const varias = (dados?.congregacoes.length ?? 0) > 1;
  const valor = vistos.reduce((t, b) => t + (b.valor ?? 0), 0);
  const semValor = vistos.filter((b) => b.valor === null).length;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo="Patrimônio" sobre="Os bens da igreja: o que é, onde está e em que estado." acoes={dados && <button type="button" className="botao principal" onClick={() => setAberto("novo")}><Icone nome="mais" /> Novo bem</button>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          {dados.bens.length > 0 && (
            <div className="busca-pessoas">
              <input type="search" aria-label="Buscar bem" placeholder="Buscar pelo nome, número ou lugar" value={busca} onChange={(e) => setBusca(e.target.value)} />
              <select aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}><option value="">Todas as categorias</option>{CATEGORIAS_DE_BENS.map((c) => <option key={c}>{c}</option>)}</select>
              {varias && <select aria-label="Congregação" value={lugar} onChange={(e) => setLugar(e.target.value)}><option value="">Todas as congregações</option>{dados.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
              {quantosBaixados > 0 && <select aria-label="Situação" value={baixados ? "s" : ""} onChange={(e) => setBaixados(e.target.value === "s")}><option value="">Em uso</option><option value="s">Com baixa ({quantosBaixados})</option></select>}
            </div>
          )}
          {!vistos.length ? <p className="discreto">{dados.bens.length ? "Nenhum bem encontrado." : "Nenhum bem cadastrado ainda. Comece pelos de maior valor: som, instrumentos e móveis."}</p> : (
            <>
              <dl className="numeros">
                <div><dt>{vistos.length === 1 ? "Registro" : "Registros"}</dt><dd>{vistos.length}</dd></div>
                <div><dt>Valor anotado</dt><dd>{dinheiro(valor)}</dd></div>
                {semValor > 0 && <div><dt>Sem valor anotado</dt><dd>{semValor}</dd></div>}
              </dl>
              <table className="tabela">
                <thead><tr><th>Nº</th><th>Bem</th><th>Onde está</th><th>Estado</th><th>Valor</th><th><span className="so-leitor">Ações</span></th></tr></thead>
                <tbody>
                  {naTela.map((b) => (
                    <tr key={b.id}>
                      <td data-rotulo="Nº">{b.numero}</td>
                      <td><strong>{b.quantidade > 1 && `${b.quantidade} × `}{b.nome}</strong><br /><span className="discreto miudo">{b.categoria}{b.responsavel && ` · com ${b.responsavel}`}</span></td>
                      <td>{[b.local, varias && nomeDoLugar(b.congregacao_id)].filter(Boolean).join(" · ")}</td>
                      <td>{b.baixa_em ? <>Baixa em {dataEmTexto(b.baixa_em)}: {b.baixa_motivo}</> : <span className={b.estado === "ruim" ? "etiqueta alerta" : "etiqueta"}>{ESTADOS_DO_BEM[b.estado]}</span>}</td>
                      <td data-rotulo="Valor">{b.valor === null ? "" : dinheiro(b.valor)}</td>
                      <td className="tabela-acoes"><button type="button" className="botao" aria-label={`Abrir ${b.nome}`} onClick={() => setAberto(b)}>Abrir</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {verMais}
              <div className="pessoas-acoes">
                <button type="button" className="botao" onClick={() => imprimir(baixados ? "Bens com baixa" : "Patrimônio", `${lugar ? nomeDoLugar(lugar) : varias ? "Todas as congregações" : dados.congregacoes[0]!.nome} · ${dataEmTexto(hoje())} · ${dinheiro(valor)}`, ["Nº", "Bem", "Onde está", "Estado", "Valor"], vistos.map((b) => [String(b.numero), `${b.quantidade > 1 ? `${b.quantidade} × ` : ""}${b.nome}`, [b.local, varias && nomeDoLugar(b.congregacao_id)].filter(Boolean).join(" · "), b.baixa_em ? `Baixa: ${b.baixa_motivo}` : ESTADOS_DO_BEM[b.estado], b.valor === null ? "" : dinheiro(b.valor)]))}>Imprimir</button>
                <button type="button" className="botao" onClick={() => baixarCsv("patrimonio.csv", ["Nº", "Bem", "Categoria", "Quantidade", "Estado", "Congregação", "Local", "Responsável", "Origem", "Data", "Valor", "Observação", "Baixa em", "Motivo"], vistos.map((b) => [String(b.numero), b.nome, b.categoria, String(b.quantidade), ESTADOS_DO_BEM[b.estado], nomeDoLugar(b.congregacao_id), b.local, b.responsavel, ORIGENS_DO_BEM[b.origem], b.adquirido_em ?? "", b.valor === null ? "" : numeroDePlanilha(b.valor), b.observacao, b.baixa_em ?? "", b.baixa_motivo]))}>Baixar planilha</button>
              </div>
            </>
          )}
          {aberto && <EditarBem key={aberto === "novo" ? "novo" : aberto.id} bem={aberto === "novo" ? undefined : aberto} lugares={dados.congregacoes} inicial={dados.congregacoes.find((c) => c.id === (lugar || minha))?.id ?? dados.congregacoes[0]!.id} aoFechar={() => setAberto(undefined)} aoSalvar={() => { setAberto(undefined); recarregar(); }} />}
        </>
      )}
    </main>
  );
}

function EditarBem({ bem, lugares, inicial, aoFechar, aoSalvar }: { bem?: Bem; lugares: { id: string; nome: string }[]; inicial: string; aoFechar: () => void; aoSalvar: () => void }) {
  const id = useId();
  const [b, setB] = useState<DadosDoBem>(() => (bem
    ? { congregacao_id: bem.congregacao_id, nome: bem.nome, categoria: bem.categoria, quantidade: bem.quantidade, estado: bem.estado, local: bem.local, responsavel: bem.responsavel, origem: bem.origem, adquirido_em: bem.adquirido_em, valor: bem.valor, observacao: bem.observacao }
    : { congregacao_id: inicial, nome: "", categoria: "Som e imagem", quantidade: 1, estado: "bom", local: "", responsavel: "", origem: "compra", adquirido_em: null, valor: null, observacao: "" }));
  const [valor, setValor] = useState(bem?.valor === 0 ? "0,00" : valorParaCampo(bem?.valor ?? undefined));
  const [baixando, setBaixando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [data, setData] = useState(hoje());
  const { enviando, erro, enviar } = useEnvio();
  const mudar = (m: Partial<DadosDoBem>) => setB((x) => ({ ...x, ...m }));
  const texto = (k: "nome" | "local" | "responsavel", rotulo: string, dica = "", obrigatorio = false) => <div><label htmlFor={`${id}${k}`}>{rotulo}</label><input id={`${id}${k}`} required={obrigatorio} maxLength={160} autoComplete="off" placeholder={dica} value={b[k]} onChange={(e) => mudar({ [k]: e.target.value })} /></div>;
  const lista = <K extends "categoria" | "estado" | "origem">(k: K, rotulo: string, opcoes: [string, string][]) => <div><label htmlFor={`${id}${k}`}>{rotulo}</label><select id={`${id}${k}`} value={b[k]} onChange={(e) => mudar({ [k]: e.target.value } as Partial<DadosDoBem>)}>{opcoes.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>;

  if (bem?.baixa_em) {
    return (
      <Dialogo rotulo={bem.nome} aoFechar={aoFechar}>
        <h2>Nº {bem.numero}: {bem.nome}</h2>
        <p>Teve baixa em {dataEmTexto(bem.baixa_em)}. Motivo: {bem.baixa_motivo}</p>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><Confirmar rotulo="Desfazer a baixa" pergunta="Desfazer a baixa? O bem volta para a lista em uso." aoConfirmar={() => void enviar(undefined, async () => { await api.desfazerBaixa(bem.id); aoSalvar(); })} /><button type="button" className="botao principal" onClick={aoFechar}>Fechar</button></div>
      </Dialogo>
    );
  }
  return (
    <Dialogo rotulo={bem ? bem.nome : "Novo bem"} classe="dialogo-ficha" aoFechar={aoFechar}>
      <h2>{bem ? `Nº ${bem.numero}: ${bem.nome}` : "Novo bem"}</h2>
      {baixando && bem ? (
        <form className="formulario" onSubmit={(e) => void enviar(e, async () => { await api.baixaDoBem(bem.id, motivo, data); aoSalvar(); })}>
          <p>O bem sai da lista em uso e continua no registro, com o motivo.</p>
          <div><label htmlFor={`${id}m`}>Motivo</label><input id={`${id}m`} required maxLength={300} list={`${id}ms`} autoComplete="off" value={motivo} onChange={(e) => setMotivo(e.target.value)} /><datalist id={`${id}ms`}>{["Quebrou, sem conserto", "Vendido", "Doado", "Perdido", "Furtado"].map((m) => <option key={m} value={m} />)}</datalist></div>
          <div><label htmlFor={`${id}bd`}>Dia</label><input id={`${id}bd`} type="date" required max={hoje()} value={data} onChange={(e) => setData(e.target.value)} /></div>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes"><button type="button" className="botao" onClick={() => setBaixando(false)}>Voltar</button><button className="botao perigo" disabled={enviando}>Dar baixa</button></div>
        </form>
      ) : (
        <form className="formulario" onSubmit={(e) => void enviar(e, async () => {
          const centavos = valor.trim() ? paraCentavos(valor) : null;
          if (Number.isNaN(centavos)) throw new Error("Confira o valor.");
          await api.salvarBem(bem?.id, { ...b, valor: centavos });
          aoSalvar();
        })}>
          {texto("nome", "O que é", "Ex.: Caixa de som, marca e modelo", true)}
          <div className="formulario-dupla">
            {lista("categoria", "Categoria", CATEGORIAS_DE_BENS.map((c) => [c, c]))}
            <div><label htmlFor={`${id}q`}>Quantidade</label><input id={`${id}q`} type="number" required min={1} max={100000} value={b.quantidade || ""} onChange={(e) => mudar({ quantidade: Math.trunc(Number(e.target.value)) })} /></div>
            {lista("estado", "Estado", Object.entries(ESTADOS_DO_BEM))}
            {lugares.length > 1 && <div><label htmlFor={`${id}c`}>Congregação</label><select id={`${id}c`} value={b.congregacao_id} onChange={(e) => mudar({ congregacao_id: e.target.value })}>{lugares.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select></div>}
            {texto("local", "Onde fica", "Ex.: templo, secretaria")}
            {texto("responsavel", "Com quem está", "Pode ficar em branco")}
            {lista("origem", "Como chegou", Object.entries(ORIGENS_DO_BEM))}
            <div><label htmlFor={`${id}d`}>Quando chegou</label><input id={`${id}d`} type="date" max={hoje()} value={b.adquirido_em ?? ""} onChange={(e) => mudar({ adquirido_em: e.target.value || null })} /></div>
            <div><label htmlFor={`${id}v`}>Valor total (R$)</label><CampoValor livre id={`${id}v`} valor={valor} aoMudar={setValor} /></div>
          </div>
          <div><label htmlFor={`${id}o`}>Observação</label><textarea id={`${id}o`} rows={2} maxLength={1000} placeholder="Número de série, nota fiscal, garantia" value={b.observacao} onChange={(e) => mudar({ observacao: e.target.value })} /></div>
          {!bem && <p className="discreto">Ao salvar, o bem recebe um número. Cole uma etiqueta com ele, se quiser.</p>}
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="dialogo-acoes">{bem && <button type="button" className="botao afastado" onClick={() => setBaixando(true)}>Dar baixa</button>}<button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
        </form>
      )}
    </Dialogo>
  );
}
