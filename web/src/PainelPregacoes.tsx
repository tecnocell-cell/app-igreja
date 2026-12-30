import { useId, useState } from "react";
import { Link } from "react-router";
import { api, type DadosDaPregacao, type PregacaoDoSite } from "./api";
import { Topo } from "./Casca";
import { Dialogo, Icone } from "./componentes";
import { useEnvio } from "./Conta";
import { arrumarLink } from "./modelosDoSite";
import { Confirmar } from "./Igreja";
import { oQueE } from "./PregacoesDoSite";
import { recarregarSite } from "./Site";
import { dataEmTexto, hoje, useDados } from "./useDados";

type NaLista = PregacaoDoSite & { no_ar: boolean };
const TIPO = { video: "Vídeo", audio: "Áudio", link: "Link para fora" };

/** As pregações do site. O vídeo fica no YouTube; aqui se põe o endereço dele. */
export function TelaPregacoesDoSite() {
  const { dados, erro, recarregar, fazer } = useDados(api.pregacoesParaEditar);
  const [aberta, setAberta] = useState<NaLista | "nova">();
  const mudou = () => { recarregar(); recarregarSite(); };
  return (
    <main className="pagina pagina-larga">
      <Topo titulo="Pregações" sobre="Os vídeos e áudios das mensagens, para quem perdeu o culto. O site mostra a página sozinho quando há alguma no ar." acoes={<>{dados?.some((p) => p.no_ar) && <Link className="botao" to="/site/pregacoes">Ver no site</Link>}<button type="button" className="botao principal" onClick={() => setAberta("nova")}><Icone nome="mais" /> Nova pregação</button></>} />
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados ? !erro && <p className="discreto">Carregando…</p> : !dados.length ? <p className="discreto">Nenhuma ainda. Cole o link do culto no YouTube e preencha o tema e o pregador.</p> : (
        <table className="tabela">
          <thead><tr><th>Pregação</th><th>Pregador</th><th>Data</th><th>Situação</th><th><span className="so-leitor">Ações</span></th></tr></thead>
          <tbody>
            {dados.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.titulo}</strong><br /><span className="discreto miudo">{[p.referencia, TIPO[oQueE(p.url)]].filter(Boolean).join(" · ")}</span></td>
                <td data-rotulo="Pregador">{p.pregador}</td>
                <td data-rotulo="Data">{dataEmTexto(p.data)}</td>
                <td>{p.no_ar ? <span className="etiqueta no-ar">No ar</span> : <span className="etiqueta">Escondida</span>}</td>
                <td className="tabela-acoes"><span className="acoes-em-linha"><Confirmar rotulo="Excluir" pergunta={`Excluir "${p.titulo}" do site? O vídeo continua onde está publicado.`} aoConfirmar={() => void fazer(() => api.excluirPregacao(p.id)).then(recarregarSite)} /><button type="button" className="botao principal" aria-label={`Editar ${p.titulo}`} onClick={() => setAberta(p)}>Editar</button></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {aberta && <EditarPregacao key={aberta === "nova" ? "nova" : aberta.id} p={aberta === "nova" ? undefined : aberta} pregadores={[...new Set(dados?.map((x) => x.pregador).filter(Boolean))]} aoFechar={() => setAberta(undefined)} aoSalvar={() => { setAberta(undefined); mudou(); }} />}
    </main>
  );
}

function EditarPregacao({ p, pregadores, aoFechar, aoSalvar }: { p?: NaLista; pregadores: string[]; aoFechar: () => void; aoSalvar: () => void }) {
  const id = useId();
  const [d, setD] = useState<DadosDaPregacao>(() => ({ titulo: p?.titulo ?? "", pregador: p?.pregador ?? "", data: p?.data ?? hoje(), referencia: p?.referencia ?? "", resumo: p?.resumo ?? "", url: p?.url ?? "", no_ar: p?.no_ar ?? true }));
  const { enviando, erro, enviar } = useEnvio();
  const mudar = (m: Partial<DadosDaPregacao>) => setD((x) => ({ ...x, ...m }));
  const url = arrumarLink(d.url);
  const canal = /youtube\.com|youtu\.be/i.test(url) && oQueE(url) !== "video";
  return (
    <Dialogo rotulo={p ? "Editar a pregação" : "Nova pregação"} aoFechar={aoFechar}>
      <h2>{p ? "Editar a pregação" : "Nova pregação"}</h2>
      <form className="formulario" onSubmit={(e) => void enviar(e, async () => { await api.salvarPregacao(p?.id, { ...d, url }); aoSalvar(); })}>
        <div>
          <label htmlFor={`${id}u`}>Link do vídeo ou do áudio</label>
          <input id={`${id}u`} required inputMode="url" maxLength={400} autoComplete="off" placeholder="https://www.youtube.com/watch?v=…" value={d.url} onChange={(e) => mudar({ url: e.target.value })} />
          {canal ? <p className="estado-erro miudo">Este é o link de um canal ou de uma lista. Abra o vídeo e copie o link dele.</p>
            : <p className="dica discreto">{url.length > 12 && oQueE(url) === "link" ? "O visitante vai abrir este link em outra janela." : "Vídeo do YouTube ou arquivo de áudio (.mp3) toca na própria página. Outros links abrem fora."}</p>}
        </div>
        <div><label htmlFor={`${id}t`}>Tema</label><input id={`${id}t`} required maxLength={160} autoComplete="off" value={d.titulo} onChange={(e) => mudar({ titulo: e.target.value })} /></div>
        <div className="formulario-dupla">
          <div><label htmlFor={`${id}p`}>Pregador</label><input id={`${id}p`} maxLength={120} list={`${id}l`} autoComplete="off" value={d.pregador} onChange={(e) => mudar({ pregador: e.target.value })} /><datalist id={`${id}l`}>{pregadores.map((n) => <option key={n} value={n} />)}</datalist></div>
          <div><label htmlFor={`${id}d`}>Dia</label><input id={`${id}d`} type="date" required max={hoje()} value={d.data} onChange={(e) => mudar({ data: e.target.value })} /></div>
        </div>
        <div><label htmlFor={`${id}r`}>Texto bíblico</label><input id={`${id}r`} maxLength={80} autoComplete="off" placeholder="Ex.: João 3:16" value={d.referencia} onChange={(e) => mudar({ referencia: e.target.value })} /></div>
        <div><label htmlFor={`${id}s`}>Resumo</label><textarea id={`${id}s`} rows={3} maxLength={600} placeholder="Pode ficar em branco" value={d.resumo} onChange={(e) => mudar({ resumo: e.target.value })} /></div>
        <label className="marcar"><input type="checkbox" checked={d.no_ar} onChange={(e) => mudar({ no_ar: e.target.checked })} /> <span>Mostrar no site</span></label>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes"><button type="button" className="botao" onClick={aoFechar}>Cancelar</button><button className="botao principal" disabled={enviando || canal}>Salvar</button></div>
      </form>
    </Dialogo>
  );
}
