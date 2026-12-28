import { useEffect, useId, useState } from "react";
import { api, textoDoErro, type ImagemDoSite, type ImagemUsada } from "./api";
import { Dialogo, Icone } from "./componentes";
import { reduzirImagem } from "./reduzirImagem";
import { enderecoDaImagem } from "./SiteBlocos";

/** Envia uma ou várias fotos para a biblioteca do site. */
export function BotaoEnviarImagem({ principal, aoEnviar, aoErrar }: { principal?: boolean; aoEnviar: (ids: string[]) => void; aoErrar: (erro: string) => void }) {
  const [andamento, setAndamento] = useState("");
  async function enviar(arquivos: File[]) {
    const ids: string[] = [];
    aoErrar("");
    try {
      for (const [i, arquivo] of arquivos.entries()) {
        setAndamento(arquivos.length > 1 ? `Enviando ${i + 1} de ${arquivos.length}…` : "Enviando…");
        const dados = await reduzirImagem(arquivo, 1920, 880_000);
        ids.push((await api.enviarImagem(arquivo.name.replace(/\.[^.]+$/, "").slice(0, 120), dados)).id);
      }
    } catch (e) {
      aoErrar(textoDoErro(e));
    }
    setAndamento("");
    if (ids.length) aoEnviar(ids);
  }
  return (
    <label className={`botao arquivo${principal ? " principal" : ""}`}>
      <Icone nome="importar" /> {andamento || "Enviar fotos"}
      <input type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={!!andamento}
        onChange={(e) => {
          const arquivos = [...(e.target.files ?? [])];
          e.target.value = "";
          if (arquivos.length) void enviar(arquivos);
        }} />
    </label>
  );
}

/** A biblioteca numa janela, para escolher uma foto (ou várias, na galeria). */
export function EscolherImagem({ varias, aoEscolher, aoFechar }: { varias?: boolean; aoEscolher: (ids: string[]) => void; aoFechar: () => void }) {
  const [lista, setLista] = useState<ImagemDoSite[]>();
  const [erro, setErro] = useState("");
  const [marcadas, setMarcadas] = useState<string[]>([]);
  useEffect(() => {
    const controle = new AbortController();
    api.imagensDoSite(controle.signal).then(setLista, (e) => !controle.signal.aborted && setErro(textoDoErro(e)));
    return () => controle.abort();
  }, []);
  const tocar = (id: string) => {
    if (!varias) return aoEscolher([id]);
    setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  };
  return (
    <Dialogo rotulo="Escolher imagem" classe="dialogo-ficha" aoFechar={aoFechar}>
      <h2>{varias ? "Escolher fotos" : "Escolher imagem"}</h2>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="dialogo-acoes inicio"><BotaoEnviarImagem aoEnviar={(ids) => aoEscolher(varias ? [...marcadas, ...ids] : ids.slice(0, 1))} aoErrar={setErro} /></div>
      {lista?.length ? (
        <ul className="biblioteca biblioteca-escolha">
          {lista.map((i) => (
            <li key={i.id}><button type="button" aria-pressed={varias ? marcadas.includes(i.id) : undefined} aria-label={i.nome} onClick={() => tocar(i.id)}><img src={enderecoDaImagem(i.id)} alt="" loading="lazy" /></button></li>
          ))}
        </ul>
      ) : <p className="discreto">{lista ? "Nenhuma imagem ainda. Envie a primeira." : !erro && "Carregando…"}</p>}
      <div className="dialogo-acoes">
        <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
        {varias && <button type="button" className="botao principal" disabled={!marcadas.length} onClick={() => aoEscolher(marcadas)}>Usar {marcadas.length || ""} {marcadas.length === 1 ? "foto" : "fotos"}</button>}
      </div>
    </Dialogo>
  );
}

export function CampoImagem({ rotulo, valor, aoMudar }: { rotulo: string; valor: ImagemUsada | null; aoMudar: (valor: ImagemUsada | null) => void }) {
  const id = useId();
  const [aberta, setAberta] = useState(false);
  return (
    <div className="campo-imagem" role="group" aria-label={rotulo}>
      <span className="rotulo">{rotulo}</span>
      {valor && <img src={enderecoDaImagem(valor.id)} alt="" />}
      <div className="dialogo-acoes inicio">
        <button type="button" className="botao" onClick={() => setAberta(true)}><Icone nome="imagem" /> {valor ? "Trocar" : "Escolher imagem"}</button>
        {valor && <button type="button" className="botao" onClick={() => aoMudar(null)}>Tirar</button>}
      </div>
      {valor && (
        <div>
          <label htmlFor={id}>O que a imagem mostra</label>
          <input id={id} maxLength={200} value={valor.descricao} placeholder="Para quem usa leitor de tela" onChange={(e) => aoMudar({ ...valor, descricao: e.target.value })} />
        </div>
      )}
      {aberta && <EscolherImagem aoFechar={() => setAberta(false)} aoEscolher={([escolhida]) => { setAberta(false); if (escolhida) aoMudar({ id: escolhida, descricao: "" }); }} />}
    </div>
  );
}
