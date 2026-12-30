import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import {
  api, ESTADOS_CIVIS, FORMAS_DE_RECEPCAO, textoDoErro, type Conta, type DadosFicha, type MinhaFicha,
} from "./api";
import { Dialogo } from "./componentes";
import { useConta } from "./Conta";
import { FotoNoCadastro } from "./FotoDoMembro";
import { Marca } from "./Site";

const UFS = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN",
  "RO", "RR", "RS", "SC", "SE", "SP", "TO"];

const digitos = (v: string) => v.replace(/\D/g, "");
/** (11) 98765-4321 ou (11) 3333-4444, enquanto digita. */
export function formatarCelular(v: string) {
  const d = digitos(v).replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  const resto = d.slice(2);
  const corte = d.length === 11 ? 5 : 4;
  return `(${d.slice(0, 2)}) ${resto.length > corte ? `${resto.slice(0, corte)}-${resto.slice(corte)}` : resto}`;
}
export const formatarCep = (v: string) => {
  const d = digitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};
/** "Praça da Sé, 1, ap. 2 · Sé · São Paulo/SP · 01001-000" */
export const enderecoEmLinha = (f: DadosFicha) =>
  [[f.logradouro, f.numero, f.complemento].filter(Boolean).join(", "), f.bairro, [f.cidade, f.uf].filter(Boolean).join("/"), formatarCep(f.cep)].filter(Boolean).join(" · ");

export const VAZIA: DadosFicha = {
  nome_completo: "", celular: "", cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "",
  nascimento: null, estado_civil: null, batismo: null, membresia: null, forma_recepcao: null, conversao: null, igreja_batismo: "",
};

/** Os campos da ficha. A própria pessoa e a secretaria usam o mesmo formulário. */
export function FormularioFicha({ inicial, livre = false, email, antes, espera, termo, rodape, aoSalvar, rotulo = "Salvar" }: {
  inicial: Partial<DadosFicha> | null;
  /** Cadastro de quem não usa o app: só o nome é obrigatório. */
  livre?: boolean;
  /** Só para mostrar: o e-mail é o login e não muda aqui. */
  email?: string;
  /** Campos que vêm antes, no mesmo formulário (a conta, no cadastro). */
  antes?: ReactNode;
  /** Por que ainda não dá para enviar. */
  espera?: string;
  /** O termo, logo acima do aceite. */
  termo?: ReactNode;
  /** O texto do aceite do termo, com a caixa de marcar. Sem ele, não há aceite (a secretaria corrigindo). */
  rodape?: ReactNode;
  aoSalvar: (dados: DadosFicha) => Promise<void>;
  rotulo?: string;
}) {
  const id = useId();
  const [f, setF] = useState<DadosFicha>(() => {
    // A ficha guardada traz também as datas de aceite e de mudança, que são do servidor e não voltam no envio.
    const campos = Object.entries(inicial ?? {}).filter(([nome]) => nome in VAZIA);
    const base: DadosFicha = { ...VAZIA, ...Object.fromEntries(campos) };
    return { ...base, celular: formatarCelular(base.celular), cep: formatarCep(base.cep) };
  });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [aceite, setAceite] = useState(false);
  const campo = <K extends keyof DadosFicha>(k: K) => (v: DadosFicha[K]) => setF((x) => ({ ...x, [k]: v }));
  const texto = (k: keyof DadosFicha) => ({
    id: `${id}-${k}`,
    value: (f[k] as string | null) ?? "",
    onChange: (e: { target: { value: string } }) => campo(k)(e.target.value as never),
  });
  const data = (k: "nascimento" | "batismo" | "membresia" | "conversao") => ({
    id: `${id}-${k}`,
    type: "date",
    max: new Date().toISOString().slice(0, 10),
    value: f[k] ?? "",
    onChange: (e: { target: { value: string } }) => campo(k)(e.target.value || null),
  });

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    try {
      await aoSalvar({ ...f, celular: digitos(f.celular), cep: digitos(f.cep) });
    } catch (falha) {
      setErro(textoDoErro(falha));
    }
    setEnviando(false);
  }

  return (
    <form className="formulario ficha" onSubmit={(e) => void salvar(e)}>
      {antes}
      <fieldset>
        <legend>Dados pessoais</legend>
        <div>
          <label htmlFor={`${id}-nome_completo`}>Nome completo</label>
          <input {...texto("nome_completo")} required maxLength={150} autoComplete="name" />
        </div>
        <div className="formulario-dupla">
          <div>
            <label htmlFor={`${id}-celular`}>Celular (com DDD)</label>
            <input
              id={`${id}-celular`}
              value={f.celular}
              onChange={(e) => campo("celular")(formatarCelular(e.target.value))}
              required={!livre}
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(11) 98765-4321"
            />
          </div>
          {email !== undefined && (
            <div>
              <label htmlFor={`${id}-email`}>E-mail</label>
              <input id={`${id}-email`} value={email} readOnly />
            </div>
          )}
        </div>
      </fieldset>

      <fieldset>
        <legend>Endereço{livre && <span className="discreto"> (preencha o que souber)</span>}</legend>
        <div className="ficha-linha">
          <div>
            <label htmlFor={`${id}-cep`}>CEP</label>
            <input
              id={`${id}-cep`}
              value={f.cep}
              onChange={(e) => campo("cep")(formatarCep(e.target.value))}
              required={!livre}
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="00000-000"
            />
          </div>
          <div>
            <label htmlFor={`${id}-logradouro`}>Rua, avenida</label>
            <input {...texto("logradouro")} required={!livre} maxLength={150} autoComplete="address-line1" />
          </div>
        </div>
        <div className="ficha-linha">
          <div>
            <label htmlFor={`${id}-numero`}>Número</label>
            <input {...texto("numero")} required={!livre} maxLength={20} placeholder="ou s/n" />
          </div>
          <div>
            <label htmlFor={`${id}-complemento`}>Complemento</label>
            <input {...texto("complemento")} maxLength={80} autoComplete="address-line2" placeholder="Opcional" />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-bairro`}>Bairro</label>
          <input {...texto("bairro")} required={!livre} maxLength={80} />
        </div>
        <div className="ficha-linha cidade">
          <div>
            <label htmlFor={`${id}-cidade`}>Cidade</label>
            <input {...texto("cidade")} required={!livre} maxLength={80} autoComplete="address-level2" />
          </div>
          <div>
            <label htmlFor={`${id}-uf`}>Estado</label>
            <select id={`${id}-uf`} value={f.uf} onChange={(e) => campo("uf")(e.target.value)} required={!livre}>
              <option value="">UF</option>
              {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>Vida cristã e família <span className="discreto">(preencha o que souber)</span></legend>
        <div className="ficha-linha">
          <div>
            <label htmlFor={`${id}-nascimento`}>Nascimento</label>
            <input {...data("nascimento")} />
          </div>
          <div>
            <label htmlFor={`${id}-estado_civil`}>Estado civil</label>
            <select id={`${id}-estado_civil`} value={f.estado_civil ?? ""} onChange={(e) => campo("estado_civil")((e.target.value || null) as DadosFicha["estado_civil"])}>
              <option value="">Não informado</option>
              {Object.entries(ESTADOS_CIVIS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
        </div>
        <div className="ficha-linha">
          <div>
            <label htmlFor={`${id}-conversao`}>Conversão</label>
            <input {...data("conversao")} />
          </div>
          <div>
            <label htmlFor={`${id}-batismo`}>Batismo nas águas</label>
            <input {...data("batismo")} />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-igreja_batismo`}>Igreja onde foi batizado(a)</label>
          <input {...texto("igreja_batismo")} maxLength={150} placeholder="Se foi em outra igreja" />
        </div>
        <div className="ficha-linha">
          <div>
            <label htmlFor={`${id}-membresia`}>Membro desde</label>
            <input {...data("membresia")} />
          </div>
          <div>
            <label htmlFor={`${id}-forma_recepcao`}>Recebido(a) por</label>
            <select id={`${id}-forma_recepcao`} value={f.forma_recepcao ?? ""} onChange={(e) => campo("forma_recepcao")((e.target.value || null) as DadosFicha["forma_recepcao"])}>
              <option value="">Não informado</option>
              {Object.entries(FORMAS_DE_RECEPCAO).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
        </div>
      </fieldset>

      {espera && <p className="discreto">{espera}</p>}
      {termo}
      {rodape && (
        <label className="ficha-aceite">
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} required />
          <span>{rodape}</span>
        </label>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="dialogo-acoes">
        <button className="botao principal" disabled={enviando || !!espera || (rodape !== undefined && !aceite)}>{enviando ? "Salvando…" : rotulo}</button>
      </div>
    </form>
  );
}

export function Termo({ texto }: { texto: string }) {
  return (
    <details className="termo">
      <summary>Ler o termo de consentimento</summary>
      {texto.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
    </details>
  );
}

/** Antes de qualquer outra tela: a ficha obrigatória e o termo. Quem espera aprovação também passa por aqui. */
export const ACEITE = "Li e aceito o termo de consentimento: autorizo a igreja a guardar estes dados para o cuidado dos membros.";

/** Parte do pedido de entrada: quem já foi aceito não passa por aqui. */
export function TelaFicha({ conta, aoSair }: { conta: Conta; aoSair: () => void }) {
  const [dados, setDados] = useState<MinhaFicha>();
  const [erro, setErro] = useState("");
  useEffect(() => void api.minhaFicha().then(setDados, (e) => setErro(textoDoErro(e))), []);
  const v = conta.vinculo!;
  const renovando = dados?.ficha !== null && dados !== undefined;
  return (
    <main className="pagina entrada entrada-ficha">
      <p className="entrada-marca"><Marca nome={v.igreja.nome} /></p>
      <h1>{renovando ? "Confirme a sua ficha" : "Complete o seu cadastro"}</h1>
      <p className="discreto">
        {renovando
          ? "A igreja atualizou o termo de consentimento. Confira os seus dados e aceite o termo novo para continuar."
          : <>Para pedir a sua entrada em <strong>{v.congregacao.nome}</strong>, preencha os seus dados. Depois, o pastor aprova e o app abre. Só a liderança que precisa vê os seus contatos.</>}
      </p>
      <p>
        Você entrou como <strong>{conta.email}</strong>.{" "}
        <button type="button" className="botao-texto" onClick={aoSair}>Sair e entrar com outra conta</button>
      </p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {!dados && !erro && <p className="discreto">Carregando…</p>}
      {dados && (
        <>
          <Termo texto={dados.termo} />
          <FormularioFicha
            inicial={dados.ficha ?? { nome_completo: conta.nome }}
            email={dados.email}
            rotulo="Salvar e continuar"
            rodape={ACEITE}
            aoSalvar={async (f) => {
              await api.salvarMinhaFicha(f);
              location.reload();
            }}
          />
        </>
      )}
    </main>
  );
}

/** No início: lembra quem já usa o app de completar a ficha, sem impedir nada. */
export function AvisoFicha() {
  const conta = useConta();
  const [aberta, setAberta] = useState(false);
  if (!conta.vinculo || conta.vinculo.ficha_completa) return null;
  return (
    <div className="nota aviso-ficha">
      <p><strong>Falta completar ou confirmar a sua ficha de membro.</strong> Confira os dados e aceite o termo de consentimento.</p>
      <button type="button" className="botao" onClick={() => setAberta(true)}>Abrir a ficha</button>
      {aberta && <JanelaMinhaFicha aoFechar={() => setAberta(false)} />}
    </div>
  );
}

/** Na tela Conta: corrigir os próprios dados, baixar uma cópia e excluir a conta. */
export function JanelaMinhaFicha({ aoFechar }: { aoFechar: () => void }) {
  const [dados, setDados] = useState<MinhaFicha>();
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  // Falta a ficha, ou o termo mudou: ao salvar, a pessoa lê e aceita o termo.
  const conta = useConta();
  const [falta] = useState(!conta.vinculo?.ficha_completa);
  useEffect(() => void api.minhaFicha().then(setDados, (e) => setErro(textoDoErro(e))), []);
  return (
    <Dialogo rotulo="Minha ficha" classe="dialogo-ficha" aoFechar={aoFechar}>
      <h2>Minha ficha</h2>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {salvo && <p role="status">Ficha salva.</p>}
      {dados && <FotoNoCadastro src={dados.foto && `/api/conta/foto?v=${dados.foto}`} nome={dados.ficha?.nome_completo ?? conta.nome} aoMudar={async (nova) => { const { foto } = await api.mudarMinhaFoto(nova); setDados((d) => d && { ...d, foto }); }} />}
      {dados && falta && <Termo texto={dados.termo} />}
      {dados && (
        <FormularioFicha
          key={dados.ficha?.atualizado_em}
          // A ficha ainda não salva começa com o nome da conta, o mesmo que aparece no menu.
          inicial={dados.ficha ?? { nome_completo: conta.nome }}
          email={dados.email}
          rodape={falta ? ACEITE : undefined}
          aoSalvar={async (f) => {
            await api.salvarMinhaFicha(f);
            if (falta) location.reload();
            setSalvo(true);
          }}
        />
      )}
      {dados && !falta && <Termo texto={dados.termo} />}
      <section className="meus-dados">
        <h3>Seus dados</h3>
        <p className="discreto">Você pode baixar uma cópia de tudo o que a igreja guarda sobre você, ou excluir a sua conta.</p>
        <div className="dialogo-acoes">
          <a className="botao" href="/api/conta/dados" download="meus-dados.json">Baixar meus dados</a>
          <button type="button" className="botao perigo" onClick={() => setExcluindo(true)}>Excluir minha conta</button>
          <button type="button" className="botao" onClick={aoFechar}>Fechar</button>
        </div>
      </section>
      {excluindo && <ExcluirConta aoFechar={() => setExcluindo(false)} />}
    </Dialogo>
  );
}

function ExcluirConta({ aoFechar }: { aoFechar: () => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  return (
    <Dialogo rotulo="Excluir minha conta" aoFechar={aoFechar}>
      <h2>Excluir minha conta</h2>
      <p>
        Isto apaga a sua conta, a sua ficha, as suas mensagens e os seus destaques. Não tem volta. Os avisos que você publicou continuam,
        sem o seu nome.
      </p>
      <form
        className="formulario"
        onSubmit={async (e) => {
          e.preventDefault();
          setEnviando(true);
          try {
            await api.excluirConta(senha);
            location.assign("/");
          } catch (falha) {
            setErro(textoDoErro(falha));
            setEnviando(false);
          }
        }}
      >
        <div>
          <label htmlFor="excluir-senha">Sua senha, para confirmar</label>
          <input id="excluir-senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao perigo" disabled={enviando || !senha}>Excluir para sempre</button>
        </div>
      </form>
    </Dialogo>
  );
}
