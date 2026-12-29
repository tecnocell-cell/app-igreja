import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { acessoDe } from "./acessos";
import { api, copiaAtrasada, type CaixaNaLista, type Funcao } from "./api";
import { Icone } from "./componentes";
import { useConta } from "./Conta";

interface Estado { semCopia: boolean; semEtapas: boolean; pedidos: number; caixas: CaixaNaLista[]; atualizar: () => void }
const Contexto = createContext<Estado>({ semCopia: false, semEtapas: false, pedidos: 0, caixas: [], atualizar: () => {} });
/** Quem vê dados das pessoas ou o dinheiro da igreja: o lembrete das duas etapas é só para eles. */
const SENSIVEIS = new Set<Funcao>(["presidente", "secretaria_geral", "tesouraria_geral", "secretario", "tesoureiro_congregacao", "tesoureiro"]);
export const usePendencias = () => useContext(Contexto);

/** O que espera por esta pessoa: pedidos de entrada, fechamentos e contas. Alimenta os números do menu e o Início. */
export function ComPendencias({ children }: { children: ReactNode }) {
  const conta = useConta();
  const { cuidaDePessoas, veCaixas, presidente } = acessoDe(conta);
  const caminho = useLocation().pathname;
  const [pedidos, setPedidos] = useState(0);
  const [caixas, setCaixas] = useState<CaixaNaLista[]>([]);
  const [versao, setVersao] = useState(0);
  const [semCopia, setSemCopia] = useState(false);
  useEffect(() => {
    if (presidente) api.copiaDeSeguranca().then((c) => setSemCopia(copiaAtrasada(c)), () => {});
  }, [presidente]);
  const [semEtapas, setSemEtapas] = useState(false);
  const sensivel = conta.vinculo?.funcoes.some((f) => SENSIVEIS.has(f.funcao)) ?? false;
  useEffect(() => {
    if (sensivel) api.seguranca().then((s) => setSemEtapas(!s.duas_etapas.ligada), () => {});
  }, [sensivel, versao]);
  useEffect(() => {
    const controle = new AbortController();
    // Sem conexão, os números só deixam de aparecer: a página mostra o próprio erro.
    if (cuidaDePessoas) api.pessoas(controle.signal).then((p) => setPedidos(p.filter((x) => x.situacao === "pendente").length), () => {});
    if (veCaixas) api.financas(controle.signal).then(setCaixas, () => {});
    return () => controle.abort();
  }, [cuidaDePessoas, veCaixas, caminho, versao]);
  const atualizar = useCallback(() => setVersao((v) => v + 1), []);
  return <Contexto value={{ semCopia, semEtapas, pedidos, caixas, atualizar }}>{children}</Contexto>;
}

const vencidasDo = (c: CaixaNaLista) => (c.papel === "tesoureiro" ? c.contas_vencidas : 0);
export function contar({ pedidos, caixas }: Pick<Estado, "pedidos" | "caixas">) {
  return { pedidos, financas: caixas.reduce((t, c) => t + Number(c.pode_aprovar) + c.contas_a_decidir + vencidasDo(c), 0) };
}

/** No Início: só aparece quando há algo esperando. */
export function PrecisaDeVoce() {
  const { semCopia, semEtapas, pedidos, caixas } = usePendencias();
  const linhas: { chave: string; para: string; texto: string; onde: string }[] = [];
  if (semCopia) linhas.push({ chave: "copia", para: "/administracao/igreja", texto: "Cópia de segurança atrasada", onde: "Dados da igreja" });
  if (semEtapas) linhas.push({ chave: "etapas", para: "/conta/seguranca", texto: "Proteja a sua conta com duas etapas", onde: "Segurança da conta" });
  if (pedidos) linhas.push({ chave: "pedidos", para: "/pessoas/pedidos", texto: pedidos === 1 ? "1 pedido de entrada" : `${pedidos} pedidos de entrada`, onde: "Secretaria" });
  for (const c of caixas) {
    const onde = `${c.departamento} · ${c.congregacao}`;
    if (c.pode_aprovar) linhas.push({ chave: `${c.id}f`, para: `/financas/${c.id}?mes=${c.aguardando}`, texto: "Fechamento do mês para aprovar", onde });
    if (c.contas_a_decidir) linhas.push({ chave: `${c.id}d`, para: `/financas/${c.id}?aba=contas`, texto: c.contas_a_decidir === 1 ? "1 conta a pagar para aprovar" : `${c.contas_a_decidir} contas a pagar para aprovar`, onde });
    const vencidas = vencidasDo(c);
    if (vencidas) linhas.push({ chave: `${c.id}v`, para: `/financas/${c.id}?aba=contas`, texto: vencidas === 1 ? "1 conta vencida" : `${vencidas} contas vencidas`, onde });
  }
  if (!linhas.length) return null;
  return (
    <section className="precisa" aria-label="Precisa de você">
      <h2>Precisa de você</h2>
      <ul>
        {linhas.map((l) => (
          <li key={l.chave}><Link to={l.para}><span><strong>{l.texto}</strong> <span className="discreto">{l.onde}</span></span> <Icone nome="avancar" /></Link></li>
        ))}
      </ul>
    </section>
  );
}
