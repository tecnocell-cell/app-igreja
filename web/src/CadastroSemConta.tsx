import { useId, useMemo, useState } from "react";
import { api, CARGOS, ErroApi, textoDoErro, type Cargo, type DadosFicha } from "./api";
import { Dialogo, Icone } from "./componentes";
import { useEnvio } from "./Conta";
import { FormularioFicha, VAZIA } from "./Ficha";
import { CAMPOS_DA_LISTA, lerPlanilha, lerTabela, paraCadastros, reconhecer, type CampoDaLista } from "./planilha";

/* Quem não usa o app também entra no cadastro: a secretaria digita, ou traz a lista pronta de uma planilha. */

interface Lugar { id: string; nome: string }
const CARGOS_DE_CADASTRO = CARGOS.filter((c) => c !== "Pastor presidente");

function EscolherLugar({ lugares, valor, aoMudar }: { lugares: Lugar[]; valor: string; aoMudar: (v: string) => void }) {
  const id = useId();
  if (lugares.length < 2) return null;
  return <div><label htmlFor={id}>Congregação</label><select id={id} value={valor} onChange={(e) => aoMudar(e.target.value)}>{lugares.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select></div>;
}

export function CadastrarPessoa({ lugares, minha, aoFechar, aoCadastrar }: { lugares: Lugar[]; minha: string; aoFechar: () => void; aoCadastrar: (id: string) => void }) {
  const id = useId();
  const [lugar, setLugar] = useState(lugares.find((l) => l.id === minha)?.id ?? lugares[0]!.id);
  const [cargo, setCargo] = useState<Cargo>("Membro");
  const [repetida, setRepetida] = useState<DadosFicha>();
  async function salvar(ficha: DadosFicha, repetido = false) {
    try {
      aoCadastrar((await api.cadastrarPessoa({ congregacao_id: lugar, cargo, ficha, repetido })).id);
    } catch (e) {
      if (!repetido && e instanceof ErroApi && e.status === 409) setRepetida(ficha);
      throw e;
    }
  }
  return (
    <Dialogo rotulo="Cadastrar sem conta" classe="dialogo-ficha" aoFechar={aoFechar}>
      <h2>Cadastrar quem não usa o app</h2>
      <p className="discreto">Para idosos, crianças e quem não tem celular ou e-mail. Quem usa o app se cadastra sozinho, com o código de convite.</p>
      <FormularioFicha
        livre
        inicial={null}
        rotulo="Cadastrar"
        antes={(
          <div className="formulario-dupla">
            <EscolherLugar lugares={lugares} valor={lugar} aoMudar={setLugar} />
            <div><label htmlFor={`${id}c`}>Cargo</label><select id={`${id}c`} value={cargo} onChange={(e) => setCargo(e.target.value as Cargo)}>{CARGOS_DE_CADASTRO.map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
        )}
        rodape="A pessoa autorizou a igreja a guardar estes dados. No caso de criança, o pai, a mãe ou o responsável autorizou."
        aoSalvar={(ficha) => { setRepetida(undefined); return salvar(ficha); }}
      />
      {repetida && (
        <div className="aviso">
          <p>Se for outra pessoa com o mesmo nome, pode cadastrar assim mesmo.</p>
          <button type="button" className="botao" onClick={() => void salvar(repetida, true).catch((e) => alert(textoDoErro(e)))}>É outra pessoa: cadastrar</button>
        </div>
      )}
    </Dialogo>
  );
}

const EXEMPLO = "Nome\tCelular\tNascimento\tBairro";

export function ImportarPessoas({ lugares, minha, aoFechar, aoImportar }: { lugares: Lugar[]; minha: string; aoFechar: () => void; aoImportar: () => void }) {
  const id = useId();
  const [lugar, setLugar] = useState(lugares.find((l) => l.id === minha)?.id ?? lugares[0]!.id);
  const [linhas, setLinhas] = useState<string[][]>();
  const [colunas, setColunas] = useState<(CampoDaLista | "")[]>([]);
  const [comTitulo, setComTitulo] = useState(true);
  const [ddd, setDdd] = useState("");
  const [autorizado, setAutorizado] = useState(false);
  const [feito, setFeito] = useState<{ novos: number; pulados: string[] }>();
  const { enviando, erro, enviar } = useEnvio();
  const lidas = useMemo(() => (linhas ? paraCadastros(linhas, colunas, comTitulo, VAZIA, ddd) : []), [linhas, colunas, comTitulo, ddd]);
  const prontas = lidas.flatMap((l) => l.pessoa ?? []);
  const comAviso = lidas.filter((l) => l.avisos.length);

  function receber(tabela: string[][]) {
    if (!tabela.length) throw new Error("Não achei nenhuma linha. Confira a planilha.");
    if (tabela.length > 2001) throw new Error("São mais de 2.000 linhas. Traga em partes.");
    const r = reconhecer(tabela);
    setLinhas(tabela);
    setColunas(r.colunas);
    setComTitulo(r.comTitulo);
  }
  async function importar() {
    const soma = { novos: 0, pulados: [] as string[] };
    // Em partes: numa conexão fraca, uma lista grande de uma vez passaria do prazo. O que já entrou é pulado se repetir.
    for (let i = 0; i < prontas.length; i += 200) {
      const r = await api.importarPessoas(lugar, prontas.slice(i, i + 200));
      soma.novos += r.novos;
      soma.pulados.push(...r.pulados);
    }
    setFeito(soma);
    aoImportar();
  }

  if (feito) {
    return (
      <Dialogo rotulo="Lista trazida" aoFechar={aoFechar}>
        <h2>{feito.novos === 1 ? "1 pessoa cadastrada" : `${feito.novos} pessoas cadastradas`}</h2>
        {feito.pulados.length > 0 && <><p>Estas já estavam na congregação, com o mesmo nome, e não foram repetidas:</p><p className="discreto">{feito.pulados.join(", ")}</p></>}
        <p className="discreto">Quem for usar o app recebe um link: abra a pessoa e toque em “Gerar link para criar a conta”.</p>
        <div className="dialogo-acoes"><button type="button" className="botao principal" onClick={aoFechar}>Fechar</button></div>
      </Dialogo>
    );
  }
  return (
    <Dialogo rotulo="Trazer de uma planilha" classe="dialogo-ficha janela-larga" aoFechar={aoFechar}>
      <h2>Trazer de uma planilha</h2>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!linhas ? (
        <div className="formulario">
          <p>Cada linha é uma pessoa. Só o nome com sobrenome é obrigatório. Se a primeira linha tiver os títulos das colunas, o app reconhece sozinho.</p>
          <div className="pessoas-acoes">
            <label className="botao principal"><Icone nome="importar" /> Escolher a planilha
              <input className="so-leitor" type="file" accept=".xlsx,.csv,.txt,.tsv" onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ""; if (a) void enviar(undefined, async () => receber(await lerPlanilha(a))); }} />
            </label>
          </div>
          <div>
            <label htmlFor={`${id}t`}>Ou copie as células no Excel e cole aqui</label>
            <textarea id={`${id}t`} className="com-rolagem" rows={5} placeholder={EXEMPLO} onPaste={(e) => { e.preventDefault(); const t = e.clipboardData.getData("text"); void enviar(undefined, async () => receber(lerTabela(t))); }} onChange={(e) => { const t = e.target.value; if (t.includes("\n")) void enviar(undefined, async () => receber(lerTabela(t))); }} />
          </div>
        </div>
      ) : (
        <form className="formulario" onSubmit={(e) => void enviar(e, importar)}>
          <p>Confira o que é cada coluna. As que ficarem em “Não trazer” são ignoradas.</p>
          <div className="planilha-previa" tabIndex={0} role="region" aria-label="Colunas da planilha">
            <table>
              <thead>
                <tr>{colunas.map((c, i) => (
                  <th key={i}>
                    <select aria-label={`Coluna ${i + 1}: ${linhas[0]?.[i] ?? ""}`} value={c} onChange={(e) => { const v = e.target.value as CampoDaLista | ""; setColunas((l) => l.map((x, j) => (j === i ? v : x === v ? "" : x))); }}>
                      <option value="">Não trazer</option>
                      {Object.entries(CAMPOS_DA_LISTA).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                    </select>
                  </th>
                ))}</tr>
              </thead>
              <tbody>{linhas.slice(0, 5).map((l, n) => <tr key={n} className={comTitulo && !n ? "titulos" : undefined}>{colunas.map((_, i) => <td key={i}>{l[i]}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <label className="marcar"><input type="checkbox" checked={comTitulo} onChange={(e) => setComTitulo(e.target.checked)} /> <span>A primeira linha é de títulos</span></label>
          <div className="formulario-dupla">
            <EscolherLugar lugares={lugares} valor={lugar} aoMudar={setLugar} />
            {colunas.includes("celular") && <div><label htmlFor={`${id}d`}>DDD de quem está sem DDD</label><input id={`${id}d`} inputMode="numeric" maxLength={2} placeholder="Opcional" value={ddd} onChange={(e) => setDdd(e.target.value.replace(/\D/g, ""))} /></div>}
          </div>
          <p role="status"><strong>{prontas.length === 1 ? "1 pessoa pronta" : `${prontas.length} pessoas prontas`}</strong>{lidas.length > prontas.length && `, ${lidas.length - prontas.length} de fora`}.</p>
          {comAviso.length > 0 && (
            <details className="avisos-planilha">
              <summary>{comAviso.length === 1 ? "1 linha para conferir" : `${comAviso.length} linhas para conferir`}</summary>
              <ul>{comAviso.slice(0, 100).map((l) => <li key={l.linha}>Linha {l.linha}{l.nome && `, ${l.nome}`}: {l.avisos.join("; ")}{l.pessoa ? "" : ". Fica de fora"}.</li>)}</ul>
              {comAviso.length > 100 && <p className="discreto">E mais {comAviso.length - 100}.</p>}
            </details>
          )}
          <label className="marcar"><input type="checkbox" required checked={autorizado} onChange={(e) => setAutorizado(e.target.checked)} /> <span>Estas pessoas autorizaram a igreja a guardar os seus dados. No caso de criança, o responsável autorizou.</span></label>
          <div className="dialogo-acoes">
            <button type="button" className="botao" onClick={() => setLinhas(undefined)}>Escolher outra</button>
            <button className="botao principal" disabled={enviando || !prontas.length}>{enviando ? "Cadastrando…" : `Cadastrar ${prontas.length}`}</button>
          </div>
        </form>
      )}
    </Dialogo>
  );
}
