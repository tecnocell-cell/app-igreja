import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { lerRevistas } from "./acervo";
import { api, ErroApi, textoDoErro, type Revista } from "./api";
import { lerArquivo, TIPOS_ACEITOS } from "./arquivos";
import { AreaTexto, Icone } from "./componentes";
import { dataCurta, proximoDomingo, somarDias } from "./cronograma";
import { separarLicoes, type LicaoSeparada } from "./revistas";

type Escolhida = LicaoSeparada & { entra: boolean };

const MAXIMO_DA_LICAO = 100_000;
/** Um pouco abaixo do que o servidor aceita de uma vez (app.ts). */
const MAXIMO_DO_ENVIO = 900_000;
const numero = new Intl.NumberFormat("pt-BR");
const semExtensao = (nome: string) => nome.replace(/\.[^.]+$/, "").replace(/[_+]+/g, " ").trim();

/** Quando não há "Lição 1, Lição 2…", o texto inteiro vira uma lição. */
function preparar(texto: string, nome: string): Escolhida[] {
  const { abertura, licoes } = separarLicoes(texto);
  if (!licoes.length) return [{ titulo: nome.slice(0, 200), texto_aureo: "", leitura: "", texto: texto.trim(), entra: true }];
  const inicio = { titulo: "Páginas iniciais", texto_aureo: "", leitura: "", texto: abertura, entra: false };
  return [...(abertura.length > 200 ? [inicio] : []), ...licoes.map((l) => ({ ...l, entra: l.texto.length > 0 }))];
}

export function ImportarRevista() {
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const [revistas, setRevistas] = useState<Revista[]>([]);
  const [destino, setDestino] = useState(parametros.get("revista") ?? "");
  const [titulo, setTitulo] = useState("");
  const [turma, setTurma] = useState("");
  const [colado, setColado] = useState("");
  const [licoes, setLicoes] = useState<Escolhida[]>();
  const [comDatas, setComDatas] = useState(true);
  const [primeira, setPrimeira] = useState(proximoDomingo());
  const [fazendo, setFazendo] = useState<"lendo" | "salvando">();
  const [erro, setErro] = useState("");
  const arquivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controle = new AbortController();
    lerRevistas(controle.signal).then(
      (r) => !controle.signal.aborted && setRevistas(r.dados),
      () => {
        // Sem a lista, só dá para criar uma revista nova; salvar mostra o erro, se houver.
      },
    );
    return () => controle.abort();
  }, []);

  async function escolher(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErro("");
    setFazendo("lendo");
    try {
      const achadas: Escolhida[] = [];
      for (const a of arquivos) {
        try {
          achadas.push(...preparar(await lerArquivo(a), semExtensao(a.name)));
        } catch (e) {
          throw new Error(`${a.name}: ${textoDoErro(e)}`);
        }
      }
      if (!titulo && arquivos.length === 1) setTitulo(semExtensao(arquivos[0]!.name).slice(0, 200));
      setLicoes(achadas);
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setFazendo(undefined);
      // Permite escolher o mesmo arquivo de novo.
      if (arquivo.current) arquivo.current.value = "";
    }
  }

  const mudar = (i: number, campos: Partial<Escolhida>) =>
    setLicoes((lista) => lista?.map((l, n) => (n === i ? { ...l, ...campos } : l)));

  const marcadas = licoes?.filter((l) => l.entra) ?? [];
  const dataDe = (l: Escolhida) => (l.entra && comDatas && primeira ? somarDias(primeira, marcadas.indexOf(l) * 7) : null);
  const resumo = (l: Escolhida) => {
    const data = dataDe(l);
    return [data && dataCurta(data), l.leitura, l.texto ? `${numero.format(l.texto.length)} letras` : "sem texto"].filter(Boolean).join(", ");
  };
  const grande = marcadas.find((l) => l.texto.length > MAXIMO_DA_LICAO);
  const pronta = marcadas.length > 0 && marcadas.every((l) => l.titulo.trim()) && !grande && Boolean(destino || titulo.trim()) && !fazendo;

  async function salvar() {
    setErro("");
    const novas = marcadas.map((l) => ({ titulo: l.titulo, texto_aureo: l.texto_aureo, leitura: l.leitura, texto: l.texto, data: dataDe(l) }));
    if (new Blob([JSON.stringify(novas)]).size > MAXIMO_DO_ENVIO) {
      setErro("São lições demais para enviar de uma vez. Desmarque metade, salve, e depois adicione o resto à mesma revista.");
      return;
    }
    setFazendo("salvando");
    try {
      if (destino) await api.juntarLicoes(destino, novas);
      else await api.criarRevista({ titulo, turma, licoes: novas });
      await navegar("/escola", { replace: true });
    } catch (e) {
      const semResposta = e instanceof ErroApi && e.status === 0;
      setErro(
        `As lições não foram salvas. ${textoDoErro(e)}` +
          (semResposta ? " Antes de tentar de novo, veja se elas já aparecem na Escola Bíblica." : ""),
      );
      setFazendo(undefined);
    }
  }

  return (
    <>
      <header className="barra">
        <Link className="voltar" to="/escola"><Icone nome="voltar" /> Escola Bíblica</Link>
      </header>
      <main className="pagina">
        <h1>Importar revista</h1>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {!licoes ? (
          <div className="importar">
            <p>Escolha a revista que a sua classe usa. O app separa as lições, e você marca quais quer trazer.</p>
            <div>
              <input
                ref={arquivo}
                id="revista-arquivo"
                className="so-leitor"
                type="file"
                multiple
                accept={TIPOS_ACEITOS}
                disabled={Boolean(fazendo)}
                onChange={(e) => void escolher(e.target.files)}
              />
              <label className="botao" htmlFor="revista-arquivo">{fazendo === "lendo" ? "Lendo o arquivo…" : "Escolher arquivo"}</label>
              <p className="discreto">
                PDF, Word (.docx) ou texto. Pode ser a revista inteira ou um arquivo para cada lição. Só o texto é trazido, sem as
                imagens. Fotos e páginas escaneadas não podem ser lidas.
              </p>
            </div>
            <div>
              <label htmlFor="revista-texto">Ou cole o texto</label>
              <AreaTexto id="revista-texto" valor={colado} placeholder="Cole aqui uma ou mais lições" aoMudar={setColado} />
            </div>
            <div>
              <button
                type="button"
                className="botao principal"
                disabled={!/\p{L}/u.test(colado) || Boolean(fazendo)}
                onClick={() => setLicoes(preparar(colado, "Lição"))}
              >
                Separar as lições
              </button>
            </div>
            <p className="discreto">As lições ficam só na sua conta. Use as revistas que você comprou ou tem permissão para usar.</p>
          </div>
        ) : (
          <div className="importar">
            <div className="formulario">
              {revistas.length > 0 && (
                <div>
                  <label htmlFor="revista-destino">Guardar em</label>
                  <select id="revista-destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
                    <option value="">Revista nova</option>
                    {revistas.map((r) => <option key={r.id} value={r.id}>{r.titulo}</option>)}
                  </select>
                </div>
              )}
              {!destino && (
                <div className="formulario-dupla">
                  <div>
                    <label htmlFor="revista-nome">Nome da revista</label>
                    <input id="revista-nome" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} autoComplete="off" />
                  </div>
                  <div>
                    <label htmlFor="revista-classe">Classe</label>
                    <input id="revista-classe" value={turma} onChange={(e) => setTurma(e.target.value)} maxLength={100} placeholder="Adultos" autoComplete="off" />
                  </div>
                </div>
              )}
              <label className="escolha">
                <input type="checkbox" checked={comDatas} onChange={(e) => setComDatas(e.target.checked)} /> Marcar uma lição por semana
              </label>
              {comDatas && (
                <div>
                  <label htmlFor="revista-data">Data da primeira lição marcada</label>
                  <input id="revista-data" type="date" value={primeira} onChange={(e) => setPrimeira(e.target.value)} />
                </div>
              )}
            </div>
            <section>
              <h2>{licoes.length === 1 ? "1 parte encontrada" : `${licoes.length} partes encontradas`}</h2>
              <p className="discreto">Desmarque o que não quer trazer e corrija os títulos, se precisar.</p>
              <ul className="licoes-achadas">
                {licoes.map((l, i) => (
                  <li key={i}>
                    <input
                      type="checkbox"
                      checked={l.entra}
                      disabled={!l.texto}
                      onChange={(e) => mudar(i, { entra: e.target.checked })}
                      aria-label={`Trazer ${l.titulo}`}
                    />
                    <div>
                      <input value={l.titulo} onChange={(e) => mudar(i, { titulo: e.target.value })} maxLength={200} aria-label="Título da lição" />
                      <p className="discreto">{resumo(l)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            {grande && <p className="aviso" role="alert">“{grande.titulo}” é longa demais para uma lição só. Divida o texto e importe em partes.</p>}
            {!destino && !titulo.trim() && <p className="discreto">Falta o nome da revista.</p>}
            <div className="dialogo-acoes">
              <button type="button" className="botao" disabled={Boolean(fazendo)} onClick={() => setLicoes(undefined)}>Voltar</button>
              <button type="button" className="botao principal" disabled={!pronta} onClick={() => void salvar()}>
                {fazendo === "salvando" ? "Salvando…" : marcadas.length === 1 ? "Salvar 1 lição" : `Salvar ${marcadas.length} lições`}
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
