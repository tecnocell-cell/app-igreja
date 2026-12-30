import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { acessoDe } from "./acessos";
import { api, textoDoErro, TIPOS_DE_DOCUMENTO, type Achado, type TipoDeDocumento } from "./api";
import { Dialogo, Icone } from "./componentes";
import { useConta } from "./Conta";
import { menuDe } from "./menu";

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** "lic" acha "Lição da semana"; "ma" não acha "semana". */
export const comecaPalavra = (texto: string, termo: string) => ` ${semAcento(texto)}`.includes(` ${semAcento(termo)}`);
type Icones = Parameters<typeof Icone>[0]["nome"];
const GRUPOS: Record<Achado["tipo"], { nome: string; icone: Icones; para: (a: Achado) => string }> = {
  pessoa: { nome: "Pessoas", icone: "pessoas", para: (a) => `/pessoas/${a.id}` },
  visitante: { nome: "Visitantes", icone: "visitante", para: (a) => `/visitantes?busca=${encodeURIComponent(a.titulo)}` },
  familia: { nome: "Famílias", icone: "familia", para: (a) => `/familias?busca=${encodeURIComponent(a.titulo)}` },
  documento: { nome: "Documentos", icone: "documento", para: (a) => `/documentos/imprimir?ids=${a.id}` },
  ata: { nome: "Atas", icone: "criar", para: (a) => `/atas/${a.id}` },
  bem: { nome: "Patrimônio", icone: "patrimonio", para: (a) => `/patrimonio?busca=${encodeURIComponent(a.titulo)}` },
  turma: { nome: "Turmas", icone: "presenca", para: (a) => `/ebd/turmas/${a.id}` },
  evento: { nome: "Eventos", icone: "evento", para: (a) => (a.extra === "inscricao" ? `/eventos/${a.id}` : `/calendario?dia=${a.extra}`) },
  mensagem: { nome: "Suas mensagens", icone: "lista", para: (a) => `/mensagens/${a.id}` },
  hino: { nome: "Hinos", icone: "hinos", para: (a) => `/hinos/${a.extra}/${a.id}` },
};
interface Linha { chave: string; grupo: string; icone: Icones; titulo: string; detalhe: string; para: string }

/** Uma busca para o app inteiro: as páginas do menu e o que a pessoa já pode abrir. */
export function Busca({ aoFechar }: { aoFechar: () => void }) {
  const menu = menuDe(acessoDe(useConta()));
  const ir = useNavigate();
  const [texto, setTexto] = useState("");
  const [achados, setAchados] = useState<{ de: string; lista: Achado[] }>();
  const [erro, setErro] = useState("");
  const [marcada, setMarcada] = useState(0);
  const lista = useRef<HTMLDivElement>(null);
  const termo = texto.trim();
  const curto = termo.length < 2;

  useEffect(() => {
    setMarcada(0);
    setErro("");
    if (curto) return;
    const controle = new AbortController();
    const relogio = setTimeout(() => api.buscar(termo, controle.signal).then(
      (l) => !controle.signal.aborted && setAchados({ de: termo, lista: l }),
      (e) => !controle.signal.aborted && setErro(textoDoErro(e)),
    ), 250);
    return () => { clearTimeout(relogio); controle.abort(); };
  }, [termo, curto]);

  const paginas: Linha[] = curto ? [] : menu.flatMap((g) => g.itens.filter((i) => comecaPalavra(`${i.nome} ${g.titulo}`, termo)).map((i) => ({ chave: i.para, grupo: "Páginas", icone: i.icone, titulo: i.nome, detalhe: g.titulo, para: i.para }))).slice(0, 6);
  // Enquanto a resposta nova não chega, a anterior não fica na tela como se fosse dela.
  const pronto = !curto && achados?.de === termo;
  const linhas: Linha[] = [...paginas, ...(pronto ? achados.lista : []).map((a) => {
    const g = GRUPOS[a.tipo];
    return { chave: a.tipo + a.id, grupo: g.nome, icone: g.icone, titulo: a.titulo, detalhe: a.tipo === "documento" ? `${TIPOS_DE_DOCUMENTO[a.extra as TipoDeDocumento]} · ${a.detalhe}` : a.detalhe, para: g.para(a) };
  })];
  const abrir = (l: Linha | undefined) => { if (l) { aoFechar(); void ir(l.para); } };
  function teclas(e: KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); abrir(linhas[marcada]); }
    const passo = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!passo || !linhas.length) return;
    e.preventDefault();
    const nova = (marcada + passo + linhas.length) % linhas.length;
    setMarcada(nova);
    lista.current?.querySelectorAll("[role=option]")[nova]?.scrollIntoView({ block: "nearest" });
  }
  const grupos = [...new Set(linhas.map((l) => l.grupo))];
  return (
    <Dialogo rotulo="Buscar no app" classe="busca-geral" aoFechar={aoFechar}>
      <div className="busca-geral-campo">
        <Icone nome="buscar" />
        <input
          type="search" autoFocus autoComplete="off" maxLength={80} aria-label="Buscar no app" placeholder="Nome, assunto ou página"
          role="combobox" aria-expanded={linhas.length > 0} aria-controls="busca-lista" aria-activedescendant={linhas.length ? `busca-${marcada}` : undefined}
          value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={teclas}
        />
        <button type="button" className="botao-icone" aria-label="Fechar a busca" onClick={aoFechar}><Icone nome="fechar" /></button>
      </div>
      <div className="busca-geral-lista" id="busca-lista" role="listbox" aria-label="Resultados" ref={lista}>
        {grupos.map((g) => (
          <div key={g} role="group" aria-label={g}>
            <p aria-hidden="true">{g}</p>
            {linhas.map((l, i) => l.grupo === g && (
              <button key={l.chave} type="button" id={`busca-${i}`} role="option" tabIndex={-1} aria-selected={i === marcada} onMouseMove={() => setMarcada(i)} onClick={() => abrir(l)}>
                <Icone nome={l.icone} /><span><strong>{l.titulo}</strong>{l.detalhe && <span className="discreto">{l.detalhe}</span>}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="busca-geral-nota discreto" role="status">
        {erro || (curto ? "Escreva pelo menos 2 letras. A busca mostra só o que o seu acesso já abre." : !pronto ? "Procurando…" : !linhas.length ? `Nada encontrado para “${termo}”.` : "")}
      </p>
    </Dialogo>
  );
}
