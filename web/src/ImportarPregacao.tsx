import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { api, ErroApi, textoDoErro, type Topico } from "./api";
import { lerArquivo, TIPOS_ACEITOS } from "./arquivos";
import { AreaTexto, Icone } from "./componentes";

const MAXIMO = 80_000;
const numero = new Intl.NumberFormat("pt-BR");

export function ImportarPregacao() {
  const navegar = useNavigate();
  const [texto, setTexto] = useState<string>((useLocation().state as { texto?: string } | null)?.texto ?? "");
  const [temIa, setTemIa] = useState<boolean>();
  const [fazendo, setFazendo] = useState<"lendo" | "ia" | "separando">();
  const [erro, setErro] = useState("");
  const [semServidor, setSemServidor] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const naTela = useRef(true);

  useEffect(() => {
    naTela.current = true;
    api.recursos().then(
      (r) => setTemIa(r.ia),
      (e) => setSemServidor(e instanceof ErroApi && e.status === 0),
    );
    return () => void (naTela.current = false);
  }, []);

  async function escolher(escolhido: File | undefined) {
    if (!escolhido) return;
    setErro("");
    setFazendo("lendo");
    try {
      setTexto(await lerArquivo(escolhido));
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setFazendo(undefined);
      // Permite escolher o mesmo arquivo de novo.
      if (arquivo.current) arquivo.current.value = "";
    }
  }

  async function importar(comIa: boolean) {
    setErro("");
    setFazendo(comIa ? "ia" : "separando");
    try {
      const nova = await api.importar(texto, comIa);
      if (naTela.current) await navegar(`/mensagens/${nova.id}`, { replace: true, state: { importada: comIa ? "ia" : "texto" } });
    } catch (e) {
      const semResposta = e instanceof ErroApi && e.status === 0;
      setErro(
        `A pregação não foi importada. ${textoDoErro(e)}` +
          (semResposta ? " Antes de tentar de novo, veja se ela já aparece na lista de mensagens." : ""),
      );
      setFazendo(undefined);
    }
  }

  const sobra = texto.length - MAXIMO;
  const pronto = /\p{L}/u.test(texto) && sobra <= 0 && !fazendo;

  return (
    <>
      <header className="barra">
        <Link className="voltar" to="/mensagens">
          <Icone nome="voltar" /> Mensagens
        </Link>
      </header>
      <main className="pagina">
        <h1>Importar pregação</h1>
        {semServidor && (
          <p className="aviso" role="alert">
            O app está aberto pela cópia deste aparelho, sem falar com o servidor, e assim não dá para importar. Se o Pregador roda neste
            computador, abra o “Abrir Pregador” e deixe a janela dele aberta. Depois recarregue esta página.
          </p>
        )}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {fazendo === "ia" || fazendo === "separando" ? (
          <p className="criando" role="status">
            {fazendo === "ia"
              ? "A IA está lendo a pregação e separando os tópicos. Pode levar alguns minutos se o texto for longo. Deixe esta tela aberta."
              : "Separando os tópicos…"}
          </p>
        ) : (
          <div className="importar">
            <p>Cole a pregação ou escolha um arquivo. O app separa os tópicos e prepara os slides, e você revisa antes de pregar.</p>
            <div>
              <input
                ref={arquivo}
                id="arquivo"
                className="so-leitor"
                type="file"
                accept={TIPOS_ACEITOS}
                disabled={Boolean(fazendo)}
                onChange={(e) => void escolher(e.target.files?.[0])}
              />
              <label className="botao" htmlFor="arquivo">{fazendo === "lendo" ? "Lendo o arquivo…" : "Escolher arquivo"}</label>
              <p className="discreto">PDF, Word (.docx) ou texto.</p>
            </div>
            <div>
              <label htmlFor="pregacao">Texto da pregação</label>
              <AreaTexto id="pregacao" valor={texto} placeholder="Cole aqui" aoMudar={setTexto} />
              {sobra > 0 && (
                <p className="aviso" role="alert">
                  O texto passou do limite em {numero.format(sobra)} letras. Importe em duas partes.
                </p>
              )}
            </div>
            <div className="opcoes-rascunho">
              {temIa && (
                <div>
                  <button type="button" className="botao principal" disabled={!pronto} onClick={() => void importar(true)}>Preparar com IA</button>
                  <p className="discreto">
                    O texto inteiro é enviado à Anthropic, a empresa da IA. Tire antes nomes e casos particulares. A IA escolhe onde
                    cada trecho entra, sem mudar o que você escreveu, e sugere frases-chave e slides.
                  </p>
                </div>
              )}
              <div>
                <button type="button" className={temIa ? "botao" : "botao principal"} disabled={!pronto} onClick={() => void importar(false)}>
                  {temIa ? "Separar sem IA" : "Preparar pregação"}
                </button>
                <p className="discreto">
                  Separa pelos títulos do texto, como “Introdução” e “1. Primeiro ponto”, e reconhece linhas que começam com
                  “Aplicação:” e “Ilustração:”.
                </p>
              </div>
              {temIa === false && <p className="discreto">A IA não está ligada neste servidor.</p>}
            </div>
          </div>
        )}
      </main>
    </>
  );
}

const PARTES = [
  ["versiculo_base", "versículo"],
  ["frase_chave", "frase-chave"],
  ["aplicacao", "aplicação"],
  ["ilustracao", "ilustração"],
] as const;

/** O que conferir logo depois de importar. O que não estava no texto fica em branco, e é dito aqui. */
export function ResumoDaImportacao({ origem, topicos, aoFechar }: {
  origem: "ia" | "texto" | "tema";
  topicos: Topico[];
  aoFechar: () => void;
}) {
  const faltas = PARTES.map(([campo, nome]) => ({ nome, total: topicos.filter((t) => !t[campo].trim()).length })).filter((f) => f.total);
  return (
    <section className="nota resumo-importacao" role="status">
      <div>
        <strong>{origem === "tema" ? "Rascunho criado" : "Pregação importada"} em {topicos.length === 1 ? "1 tópico" : `${topicos.length} tópicos`}</strong>
        {origem === "tema" ? (
          <p>
            A IA escreveu este texto e pode errar. Os versículos com aspas no começo e no fim de cada tópico vêm da Bíblia do app;
            confira o resto, ore e mude o que quiser antes de pregar.
          </p>
        ) : (
          <p>
            {origem === "ia"
              ? "O texto dos campos é o seu. Títulos, frases-chave e slides podem ter palavras da IA: confira antes de pregar."
              : "Confira se a divisão ficou como você queria."}{" "}
            O que não coube em nenhum campo está nas notas, e o original, no fim desta página. Confira também a duração.
          </p>
        )}
        {faltas.length > 0 && (
          <p>Ficaram em branco: {faltas.map((f) => `${f.nome} em ${f.total}`).join(", ")}.</p>
        )}
      </div>
      <button type="button" className="botao" onClick={aoFechar}>Entendi</button>
    </section>
  );
}
