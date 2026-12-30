import { createContext, use, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { BlocoDoSite, BotaoDoSite, CartaoDoSite, PaginaNaLista } from "./api";
import { Icone } from "./componentes";
import { CampoImagem, EscolherImagem } from "./ImagensSite";
import { arrumarLink, linkValido } from "./modelosDoSite";
import { enderecoDaImagem, videoDoYoutube } from "./SiteBlocos";

/* Os campos de cada tipo de bloco, no painel do editor. */

/** As páginas do site, para os botões apontarem sem ninguém digitar endereço. */
export const PaginasDoSite = createContext<PaginaNaLista[]>([]);

export function Linha({ rotulo, valor, max, dica, aoMudar, aoSair }: { rotulo: string; valor: string; max: number; dica?: string; aoMudar: (v: string) => void; aoSair?: () => void }) {
  const id = useId();
  return <div><label htmlFor={id}>{rotulo}</label><input id={id} maxLength={max} autoComplete="off" placeholder={dica} value={valor} onChange={(e) => aoMudar(e.target.value)} onBlur={aoSair} /></div>;
}
export function Texto({ rotulo, valor, max, dica, linhas = 3, aoMudar }: { rotulo: string; valor: string; max: number; dica?: string; linhas?: number; aoMudar: (v: string) => void }) {
  const id = useId();
  return <div><label htmlFor={id}>{rotulo}</label><textarea id={id} className="com-rolagem" rows={linhas} maxLength={max} placeholder={dica} value={valor} onChange={(e) => aoMudar(e.target.value)} /></div>;
}
function Escolha<T extends string>({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: T; opcoes: Record<T, string>; aoMudar: (v: T) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} value={valor} onChange={(e) => aoMudar(e.target.value as T)}>{(Object.entries(opcoes) as [T, string][]).map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}</select>
    </div>
  );
}

/** Texto com botões para negrito, subtítulo, lista e link: eles escrevem os sinais que o site entende. */
function TextoRico({ rotulo, valor, max, linhas = 6, aoMudar }: { rotulo: string; valor: string; max: number; linhas?: number; aoMudar: (v: string) => void }) {
  const id = useId();
  const campo = useRef<HTMLTextAreaElement>(null);
  function aplicar(mudar: (escolhido: string) => { texto: string; marcar: [number, number] }, linhaInteira = false) {
    const el = campo.current!;
    let [de, ate] = [el.selectionStart, el.selectionEnd];
    if (linhaInteira) {
      de = valor.lastIndexOf("\n", de - 1) + 1;
      const fim = valor.indexOf("\n", ate);
      ate = fim < 0 ? valor.length : fim;
    }
    const { texto, marcar } = mudar(valor.slice(de, ate));
    const novo = valor.slice(0, de) + texto + valor.slice(ate);
    if (novo.length > max) return;
    aoMudar(novo);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(de + marcar[0], de + marcar[1]);
    });
  }
  const linhasCom = (sinal: string) => (t: string) => {
    const texto = (t || "Texto").split("\n").map((l) => (l.startsWith(sinal) ? l.slice(sinal.length) : sinal + l)).join("\n");
    return { texto, marcar: [texto.length, texto.length] as [number, number] };
  };
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <div className="ferramentas" role="group" aria-label="Formatar">
        <button type="button" onClick={() => aplicar((t) => ({ texto: `**${t || "negrito"}**`, marcar: [2, 2 + (t || "negrito").length] }))}><b>Negrito</b></button>
        <button type="button" onClick={() => aplicar(linhasCom("## "), true)}>Subtítulo</button>
        <button type="button" onClick={() => aplicar(linhasCom("- "), true)}>Lista</button>
        <button type="button" onClick={() => aplicar((t) => { const nome = t || "texto do link"; return { texto: `[${nome}](https://)`, marcar: [nome.length + 11, nome.length + 11] }; })}>Link</button>
      </div>
      <textarea ref={campo} id={id} className="com-rolagem" rows={linhas} maxLength={max} value={valor} onChange={(e) => aoMudar(e.target.value)} />
    </div>
  );
}

const DESTINOS = { "/site": "Página inicial", "/site#cultos": "Horários dos cultos", "/site#agenda": "Agenda", "/site#contato": "Contato", "/site/noticias": "Notícias", "/site/pregacoes": "Pregações", mapa: "Como chegar (mapa)", whatsapp: "WhatsApp da igreja", "/entrar": "Área de membros" };
export function CampoLink({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const id = useId();
  const paginas = use(PaginasDoSite).filter((p) => p.tipo === "pagina");
  const daLista = valor in DESTINOS || paginas.some((p) => valor === `/site/${p.slug}`);
  const [outro, setOutro] = useState(!!valor && !daLista);
  return (
    <div className="campo-link">
      <label htmlFor={id}>Leva para</label>
      <select id={id} value={outro ? "outro" : valor} onChange={(e) => { const v = e.target.value; setOutro(v === "outro"); aoMudar(v === "outro" ? "" : v); }}>
        <option value="">Nenhum lugar</option>
        {paginas.length > 0 && <optgroup label="Páginas">{paginas.map((p) => <option key={p.id} value={`/site/${p.slug}`}>{p.titulo}{p.no_ar ? "" : " (rascunho)"}</option>)}</optgroup>}
        <optgroup label="Do site">{Object.entries(DESTINOS).map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}</optgroup>
        <option value="outro">Outro endereço…</option>
      </select>
      {outro && (
        <>
          <input aria-label="Endereço" maxLength={500} autoComplete="off" inputMode="url" placeholder="https://" value={valor} onChange={(e) => aoMudar(e.target.value)} onBlur={() => aoMudar(arrumarLink(valor))} />
          {!linkValido(valor) && <p className="estado-erro miudo">Use o endereço completo, começando com https://</p>}
        </>
      )}
    </div>
  );
}

/** Uma lista de itens iguais: botões ou cartões. */
export function Itens<T>({ nome, itens, max, novo, children, aoMudar }: { nome: string; itens: T[]; max: number; novo: T; children: (item: T, mudar: (campos: Partial<T>) => void) => ReactNode; aoMudar: (itens: T[]) => void }) {
  return (
    <div className="itens-do-bloco">
      {itens.map((item, i) => (
        <fieldset key={i} className="grupo">
          <legend>{nome} {i + 1}</legend>
          {children(item, (campos) => aoMudar(itens.map((x, j) => (j === i ? { ...x, ...campos } : x))))}
          <div className="bloco-acoes">
            {i > 0 && <button type="button" className="botao-icone" aria-label={`Subir ${nome} ${i + 1}`} onClick={() => aoMudar(itens.toSpliced(i - 1, 2, item, itens[i - 1]!))}><Icone nome="subir" /></button>}
            <button type="button" className="botao-icone" aria-label={`Tirar ${nome} ${i + 1}`} onClick={() => aoMudar(itens.filter((_, j) => j !== i))}><Icone nome="lixeira" /></button>
          </div>
        </fieldset>
      ))}
      <button type="button" className="botao" disabled={itens.length >= max} onClick={() => aoMudar([...itens, novo])}><Icone nome="mais" /> {nome}</button>
    </div>
  );
}
const Botoes = ({ botoes, max = 3, aoMudar }: { botoes: BotaoDoSite[]; max?: number; aoMudar: (b: BotaoDoSite[]) => void }) => (
  <Itens nome="Botão" itens={botoes} max={max} novo={{ texto: "", link: "" }} aoMudar={aoMudar}>
    {(b, mudar) => <><Linha rotulo="Texto" valor={b.texto} max={40} aoMudar={(texto) => mudar({ texto })} /><CampoLink valor={b.link} aoMudar={(link) => mudar({ link })} /></>}
  </Itens>
);

export function CamposDoBloco({ b, aoMudar }: { b: BlocoDoSite; aoMudar: (b: BlocoDoSite) => void }) {
  const mudar = (campos: object) => aoMudar({ ...b, ...campos } as BlocoDoSite);
  const dados = <Link to="/administracao/site/dados" target="_blank">Horários e contatos</Link>;
  return (
    <>
      <Linha rotulo="Título" valor={b.titulo} max={160} dica={b.tipo === "capa" ? "Vazio, mostra o nome da igreja. Para destacar uma palavra: *assim*" : undefined} aoMudar={(titulo) => mudar({ titulo })} />
      <Linha rotulo="Frase pequena acima do título" valor={b.rotulo} max={60} aoMudar={(rotulo) => mudar({ rotulo })} />
      <Proprios b={b} mudar={mudar} dados={dados} />
      {b.tipo !== "capa" && <Escolha rotulo="Fundo" valor={b.fundo} opcoes={{ claro: "Padrão", alternado: "Alternado", cor: "Cor da igreja" }} aoMudar={(fundo) => mudar({ fundo })} />}
    </>
  );
}

function Proprios({ b, mudar, dados }: { b: BlocoDoSite; mudar: (campos: object) => void; dados: ReactNode }) {
  switch (b.tipo) {
    case "capa": return (
      <>
        <Texto rotulo="Texto" valor={b.texto} max={600} dica="Vazio, mostra a apresentação da igreja" aoMudar={(texto) => mudar({ texto })} />
        <CampoImagem rotulo="Foto de fundo" valor={b.imagem} aoMudar={(imagem) => mudar({ imagem })} />
        <Escolha rotulo="Alinhamento" valor={b.alinhamento} opcoes={{ esquerda: "À esquerda", centro: "No centro" }} aoMudar={(alinhamento) => mudar({ alinhamento })} />
        <Botoes botoes={b.botoes} aoMudar={(botoes) => mudar({ botoes })} />
      </>
    );
    case "texto": return <TextoRico rotulo="Texto" valor={b.texto} max={20_000} linhas={12} aoMudar={(texto) => mudar({ texto })} />;
    case "formulario": return (
      <>
        <Escolha rotulo="O que a pessoa envia" valor={b.qual} opcoes={{ visitante: "Cadastro de visitante", oracao: "Pedido de oração" }} aoMudar={(qual) => mudar({ qual })} />
        <Texto rotulo="Explicação" valor={b.texto} max={600} aoMudar={(texto) => mudar({ texto })} />
        <p className="discreto">{b.qual === "visitante" ? "O que chega aparece em Secretaria, Visitantes." : "O que chega aparece em Pedidos de oração, só para o pastor e a equipe de oração."}</p>
      </>
    );
    case "imagem_texto": return (
      <>
        <TextoRico rotulo="Texto" valor={b.texto} max={5_000} aoMudar={(texto) => mudar({ texto })} />
        <CampoImagem rotulo="Imagem" valor={b.imagem} aoMudar={(imagem) => mudar({ imagem })} />
        <Escolha rotulo="Lado da imagem" valor={b.lado} opcoes={{ esquerda: "Esquerda", direita: "Direita" }} aoMudar={(lado) => mudar({ lado })} />
        <Botoes botoes={b.botoes} aoMudar={(botoes) => mudar({ botoes })} />
      </>
    );
    case "cartoes": return (
      <>
        <Texto rotulo="Introdução" valor={b.texto} max={600} aoMudar={(texto) => mudar({ texto })} />
        <Itens<CartaoDoSite> nome="Cartão" itens={b.itens} max={24} novo={{ titulo: "", texto: "", imagem: null, link: "" }} aoMudar={(itens) => mudar({ itens })}>
          {(c, um) => (
            <>
              <Linha rotulo="Título" valor={c.titulo} max={120} aoMudar={(titulo) => um({ titulo })} />
              <Texto rotulo="Texto" valor={c.texto} max={800} linhas={2} aoMudar={(texto) => um({ texto })} />
              <CampoImagem rotulo="Imagem" valor={c.imagem} aoMudar={(imagem) => um({ imagem })} />
              <CampoLink valor={c.link} aoMudar={(link) => um({ link })} />
            </>
          )}
        </Itens>
      </>
    );
    case "galeria": return <Fotos imagens={b.imagens} aoMudar={(imagens) => mudar({ imagens })} />;
    case "video": return (
      <>
        <Linha rotulo="Link do vídeo no YouTube" valor={b.url} max={300} dica="https://www.youtube.com/watch?v=…" aoMudar={(url) => mudar({ url })} aoSair={() => mudar({ url: arrumarLink(b.url) })} />
        {b.url && !videoDoYoutube(b.url) && <p className="estado-erro miudo">Este não parece o link de um vídeo do YouTube.</p>}
        <Texto rotulo="Texto" valor={b.texto} max={600} aoMudar={(texto) => mudar({ texto })} />
      </>
    );
    case "versiculo": return (
      <>
        <Texto rotulo="Versículo" valor={b.texto} max={800} aoMudar={(texto) => mudar({ texto })} />
        <Linha rotulo="Referência" valor={b.referencia} max={80} dica="João 3:16" aoMudar={(referencia) => mudar({ referencia })} />
      </>
    );
    case "horarios": return <p className="discreto miudo">Os horários vêm de {dados}.</p>;
    case "eventos": case "noticias": case "pregacoes": return (
      <>
        <Escolha rotulo="Quantos mostrar" valor={String(b.quantidade)} opcoes={Object.fromEntries([...new Set([3, 6, 9, 12, b.quantidade])].sort((x, y) => x - y).map((n) => [String(n), `Até ${n}`]))} aoMudar={(n) => mudar({ quantidade: Number(n) })} />
        {b.tipo === "pregacoes" && <p className="discreto miudo">Vêm de Site da igreja, Pregações.</p>}
        {b.tipo === "eventos" && <p className="discreto miudo">Vêm de Avisos e agenda: os eventos marcados "Mostrar no site".</p>}
      </>
    );
    case "chamada": return <><Texto rotulo="Texto" valor={b.texto} max={600} aoMudar={(texto) => mudar({ texto })} /><Botoes botoes={b.botoes} aoMudar={(botoes) => mudar({ botoes })} /></>;
    case "contato": return (
      <>
        <p className="discreto miudo">O endereço e as redes vêm de {dados}.</p>
        <label className="marcar"><input type="checkbox" checked={b.mapa} onChange={(e) => mudar({ mapa: e.target.checked })} /> <span>Mostrar o mapa (Google Maps)</span></label>
      </>
    );
    case "contribuicao": return (
      <>
        <TextoRico rotulo="Texto" valor={b.texto} max={1_000} linhas={4} aoMudar={(texto) => mudar({ texto })} />
        <Linha rotulo="Chave PIX" valor={b.chave} max={140} aoMudar={(chave) => mudar({ chave })} />
        <Linha rotulo="Em nome de" valor={b.favorecido} max={120} aoMudar={(favorecido) => mudar({ favorecido })} />
        <p className="discreto miudo">A chave fica pública no site. Confira letra por letra antes de publicar.</p>
      </>
    );
  }
}

function Fotos({ imagens, aoMudar }: { imagens: { id: string; descricao: string }[]; aoMudar: (i: { id: string; descricao: string }[]) => void }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <ul className="fotos-do-bloco">
        {imagens.map((f, i) => (
          <li key={`${f.id}-${i}`}>
            <img src={enderecoDaImagem(f.id)} alt="" />
            <input aria-label={`O que a foto ${i + 1} mostra`} maxLength={200} placeholder="Legenda" value={f.descricao} onChange={(e) => aoMudar(imagens.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))} />
            <button type="button" className="botao-icone" aria-label={`Tirar foto ${i + 1}`} onClick={() => aoMudar(imagens.filter((_, j) => j !== i))}><Icone nome="lixeira" /></button>
          </li>
        ))}
      </ul>
      <button type="button" className="botao" disabled={imagens.length >= 40} onClick={() => setAberta(true)}><Icone nome="mais" /> Fotos</button>
      {aberta && <EscolherImagem varias aoFechar={() => setAberta(false)} aoEscolher={(ids) => { setAberta(false); aoMudar([...imagens, ...ids.map((id) => ({ id, descricao: "" }))].slice(0, 40)); }} />}
    </>
  );
}
