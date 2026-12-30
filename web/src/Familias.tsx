import { useCallback, useId, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { api, PARENTESCOS, type Familia, type Familias, type Parentesco } from "./api";
import { Secao, Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useConta, useEnvio } from "./Conta";
import { formatarCelular } from "./Ficha";
import { baixarCsv, Confirmar } from "./Igreja";
import { useAosPoucos } from "./useAosPoucos";
import { dataEmTexto, hoje, useDados } from "./useDados";
import { useBusca } from "./useBusca";

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Anos completos no dia. */
export function idade(nascimento: string, dia = hoje()) {
  return Number(dia.slice(0, 4)) - Number(nascimento.slice(0, 4)) - (dia.slice(5) < nascimento.slice(5) ? 1 : 0);
}
export const idadeEmTexto = (nascimento: string, dia = hoje()) => {
  const n = idade(nascimento, dia);
  return n < 1 ? "menos de 1 ano" : n === 1 ? "1 ano" : `${n} anos`;
};
/** "Ana Paula Souza Lima" → "Família Lima". */
export function nomeDaFamilia(nome: string) {
  const partes = nome.trim().split(/\s+/).filter((p) => !/^(jr|junior|júnior|filho|neto|sobrinho)\.?$/i.test(p));
  return partes.length > 1 ? `Família ${partes.at(-1)}` : "";
}

export function TelaFamilias() {
  const { dados, erro, recarregar } = useDados(api.familias);
  const [parametros, setParametros] = useSearchParams();
  const [aberta, setAberta] = useState<string>();
  const [montando, setMontando] = useState(false);
  const [busca, setBusca] = useBusca();
  const [onde, setOnde] = useState("");
  // Veio do cadastro de uma pessoa: abre a família dela ou começa uma com ela.
  const pedida = parametros.get("pessoa");
  const daPessoa = pedida ? dados?.membros.find((m) => m.id === pedida) : undefined;
  const familia = dados?.familias.find((f) => f.id === (aberta ?? daPessoa?.familia_id));
  const criando = montando || (!!daPessoa && !daPessoa.familia_id);
  const fechar = () => { setAberta(undefined); setMontando(false); if (pedida) setParametros({}, { replace: true }); };
  const varias = (dados?.congregacoes.length ?? 0) > 1;
  const termo = semAcento(busca.trim());
  const vistas = dados?.familias.filter((f) => (!onde || f.congregacao_id === onde) && (!termo || semAcento([f.nome, ...f.pessoas.map((p) => p.nome)].join(" ")).includes(termo))) ?? [];
  const [naTela, verMais] = useAosPoucos(vistas);
  const nomeDe = (id: string) => dados?.congregacoes.find((c) => c.id === id)?.nome ?? "";
  const criancas = dados?.familias.flatMap((f) => f.pessoas).filter((p) => p.nascimento && idade(p.nascimento) < 12).length ?? 0;
  return (
    <main className="pagina pagina-larga igreja">
      <Topo titulo="Famílias" sobre="Quem mora e caminha junto: casais, filhos e parentes." acoes={dados && <button type="button" className="botao principal" onClick={() => setMontando(true)}><Icone nome="mais" /> Nova família</button>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : (
        <>
          <dl className="numeros">
            <div><dt>Famílias</dt><dd>{dados.familias.length}</dd></div>
            <div><dt>Crianças até 11 anos</dt><dd>{criancas}</dd></div>
            <div><dt>Membros ainda sem família</dt><dd>{dados.membros.filter((m) => !m.familia_id).length}</dd></div>
          </dl>
          {!dados.familias.length ? <p>Nenhuma família ainda. Comece por um casal: escolha os dois e escreva o nome dos filhos.</p> : (
            <>
              <div className="busca-pessoas">
                <input type="search" aria-label="Buscar família" placeholder="Buscar pelo nome da família ou de alguém" value={busca} onChange={(e) => setBusca(e.target.value)} />
                {varias && <select aria-label="Congregação" value={onde} onChange={(e) => setOnde(e.target.value)}><option value="">Todas as congregações</option>{dados.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
              </div>
              {!vistas.length ? <p className="discreto">Nenhuma família encontrada.</p> : (
                <ul className="familias">
                  {naTela.map((f) => (
                    <li key={f.id}>
                      <button type="button" onClick={() => setAberta(f.id)}>
                        <strong>{f.nome}</strong>
                        {varias && <span className="discreto miudo">{nomeDe(f.congregacao_id)}</span>}
                        <span>{f.pessoas.map((p) => p.nome.split(/\s+/)[0]).join(", ")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {verMais}
              {vistas.length > 0 && <div className="pessoas-acoes"><button type="button" className="botao" onClick={() => baixarCsv("familias.csv", ["Família", "Nome", "Parentesco", "Nascimento", "Celular", "Congregação"], vistas.flatMap((f) => f.pessoas.map((p) => [f.nome, p.nome, PARENTESCOS[p.parentesco], p.nascimento ?? "", formatarCelular(p.celular), nomeDe(f.congregacao_id)])))}>Baixar planilha</button></div>}
            </>
          )}
          {familia && <JanelaDaFamilia key={familia.id} f={familia} dados={dados} aoFechar={fechar} recarregar={recarregar} />}
          {criando && !familia && <FormularioDaFamilia dados={dados} comeca={daPessoa?.id} aoFechar={fechar} aoSalvar={(id) => { fechar(); setAberta(id); recarregar(); }} />}
        </>
      )}
    </main>
  );
}

function JanelaDaFamilia({ f, dados, aoFechar, recarregar }: { f: Familia; dados: Familias; aoFechar: () => void; recarregar: () => void }) {
  const [mudando, setMudando] = useState(false);
  const [falha, setFalha] = useState("");
  const excluir = useCallback(() => void api.excluirFamilia(f.id).then(() => { aoFechar(); recarregar(); }, (e: Error) => setFalha(e.message)), [f.id, aoFechar, recarregar]);
  if (mudando) return <FormularioDaFamilia dados={dados} familia={f} aoFechar={() => setMudando(false)} aoSalvar={() => { setMudando(false); recarregar(); }} />;
  return (
    <Dialogo rotulo={f.nome} classe="janela-larga" aoFechar={aoFechar}>
      <div className="janela-topo">
        <div><h2>{f.nome}</h2><p className="discreto">{dados.congregacoes.find((c) => c.id === f.congregacao_id)?.nome} · {f.pessoas.length === 1 ? "1 pessoa" : `${f.pessoas.length} pessoas`}</p></div>
        <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}><Icone nome="fechar" /></button>
      </div>
      {falha && <p className="aviso" role="alert">{falha}</p>}
      <ul className="pessoas">
        {f.pessoas.map((p, i) => (
          <li key={i}>
            <div>
              <strong>{p.nome}</strong>
              <span className="discreto">{[PARENTESCOS[p.parentesco], p.nascimento && !p.falecido && `${idadeEmTexto(p.nascimento)}, nasceu em ${dataEmTexto(p.nascimento)}`].filter(Boolean).join(" · ")}</span>
            </div>
            {p.falecido ? <span className="etiqueta">Falecido(a)</span> : p.situacao === "desativado" ? <span className="etiqueta">Saiu da igreja</span> : !p.usuario_id && <span className="etiqueta">Sem cadastro no app</span>}
            {p.celular && !p.falecido && <a className="botao" href={`https://wa.me/55${p.celular}`} target="_blank" rel="noreferrer" aria-label={`Chamar ${p.nome} no WhatsApp`}>WhatsApp</a>}
          </li>
        ))}
      </ul>
      {f.observacao && <Secao titulo="Observação"><p className="mural-texto">{f.observacao}</p></Secao>}
      <div className="dialogo-acoes afastadas">
        <Confirmar rotulo="Desfazer a família" pergunta={`Desfazer “${f.nome}”? O cadastro das pessoas continua; os nomes sem cadastro são apagados.`} aoConfirmar={excluir} />
        <button type="button" className="botao principal" onClick={() => setMudando(true)}>Mudar</button>
      </div>
    </Dialogo>
  );
}

const FORA = "fora";
interface Linha { chave: number; quem: string; nome: string; nascimento: string; parentesco: Parentesco }
let chaves = 0;
const linha = (m: Partial<Linha> = {}): Linha => ({ chave: ++chaves, quem: "", nome: "", nascimento: "", parentesco: "filho", ...m });

function FormularioDaFamilia({ dados, familia, comeca, aoFechar, aoSalvar }: { dados: Familias; familia?: Familia; comeca?: string; aoFechar: () => void; aoSalvar: (id: string) => void }) {
  const id = useId();
  const minha = useConta().vinculo!.congregacao.id;
  const primeiro = dados.membros.find((m) => m.id === comeca);
  const [congregacao, setCongregacao] = useState(familia?.congregacao_id ?? primeiro?.congregacao_id ?? (dados.congregacoes.some((c) => c.id === minha) ? minha : dados.congregacoes[0]!.id));
  // Até alguém escrever, o nome acompanha o sobrenome do responsável.
  const [nome, setNome] = useState<string | undefined>(familia?.nome);
  const [observacao, setObservacao] = useState(familia?.observacao ?? "");
  const [linhas, setLinhas] = useState<Linha[]>(() => familia
    ? familia.pessoas.map((p) => linha({ quem: p.usuario_id ?? FORA, nome: p.usuario_id ? "" : p.nome, nascimento: p.usuario_id ? "" : p.nascimento ?? "", parentesco: p.parentesco }))
    : [linha({ parentesco: "responsavel", quem: primeiro?.id ?? "" }), linha({ parentesco: "conjuge" })]);
  const { enviando, erro, enviar } = useEnvio();
  const mudar = (chave: number, m: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.chave === chave ? { ...x, ...m } : x)));
  const daFamilia = useMemo(() => familia?.pessoas.flatMap((p) => (p.usuario_id ? [{ id: p.usuario_id, nome: p.nome }] : [])) ?? [], [familia]);
  const livres = dados.membros.filter((m) => m.congregacao_id === congregacao && !m.familia_id);
  const opcoes = [...daFamilia, ...livres].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const chefe = linhas[0];
  const sugerido = chefe ? nomeDaFamilia(chefe.quem === FORA ? chefe.nome : opcoes.find((o) => o.id === chefe.quem)?.nome ?? "") : "";
  const titulo = familia ? "Mudar a família" : "Nova família";
  return (
    <Dialogo rotulo={titulo} classe="janela-larga" aoFechar={aoFechar}>
      <h2>{titulo}</h2>
      <form className="formulario" onSubmit={(e) => enviar(e, async () => aoSalvar((await api.salvarFamilia(familia?.id, {
        congregacao_id: congregacao, nome: nome ?? sugerido, observacao,
        pessoas: linhas.map((l) => ({ usuario_id: l.quem === FORA ? null : l.quem, nome: l.quem === FORA ? l.nome : "", nascimento: l.quem === FORA && l.nascimento ? l.nascimento : null, parentesco: l.parentesco })),
      })).id))}>
        {dados.congregacoes.length > 1 && (
          <div><label htmlFor={`${id}c`}>Congregação</label><select id={`${id}c`} value={congregacao} onChange={(e) => { setCongregacao(e.target.value); setLinhas((l) => l.map((x) => (x.quem === FORA || daFamilia.some((p) => p.id === x.quem) ? x : { ...x, quem: "" }))); }}>{dados.congregacoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
        )}
        <fieldset className="escala-linhas">
          <legend>Quem faz parte</legend>
          {linhas.map((l, i) => (
            <div key={l.chave} className="familia-linha">
              <select aria-label={`Parentesco ${i + 1}`} value={l.parentesco} onChange={(e) => mudar(l.chave, { parentesco: e.target.value as Parentesco })}>{Object.entries(PARENTESCOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              <select aria-label={`Pessoa ${i + 1}`} required value={l.quem} onChange={(e) => mudar(l.chave, { quem: e.target.value })}>
                <option value="">Escolha a pessoa</option>
                <option value={FORA}>Criança ou alguém sem cadastro</option>
                {opcoes.filter((o) => o.id === l.quem || !linhas.some((x) => x.quem === o.id)).map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
              </select>
              <button type="button" className="botao-icone" aria-label={`Tirar a linha ${i + 1}`} disabled={linhas.length === 1} onClick={() => setLinhas((x) => x.filter((y) => y.chave !== l.chave))}><Icone nome="fechar" /></button>
              {l.quem === FORA && (
                <div className="familia-fora">
                  <div><label htmlFor={`${id}n${l.chave}`}>Nome completo</label><input id={`${id}n${l.chave}`} required maxLength={120} autoComplete="off" value={l.nome} onChange={(e) => mudar(l.chave, { nome: e.target.value })} /></div>
                  <div><label htmlFor={`${id}d${l.chave}`}>Nascimento</label><input id={`${id}d${l.chave}`} type="date" max={hoje()} value={l.nascimento} onChange={(e) => mudar(l.chave, { nascimento: e.target.value })} /></div>
                </div>
              )}
            </div>
          ))}
          <button type="button" className="botao" disabled={linhas.length >= 30} onClick={() => setLinhas((l) => [...l, linha()])}><Icone nome="mais" /> Outra pessoa</button>
        </fieldset>
        <p className="discreto">Escreva o nome de crianças só com a autorização do pai, da mãe ou do responsável. Quem já está em outra família não aparece na lista.</p>
        <div><label htmlFor={`${id}f`}>Nome da família</label><input id={`${id}f`} required maxLength={120} autoComplete="off" placeholder="Ex.: Família Silva" value={nome ?? sugerido} onChange={(e) => setNome(e.target.value)} /></div>
        <div><label htmlFor={`${id}o`}>Observação (só a secretaria vê)</label><textarea id={`${id}o`} className="com-rolagem" rows={2} maxLength={1000} value={observacao} onChange={(e) => setObservacao(e.target.value)} /></div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}
