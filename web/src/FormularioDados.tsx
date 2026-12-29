import { useId, useState, type FormEvent } from "react";
import { api, textoDoErro, type DadosSite, type Horario, type Site } from "./api";
import { Icone } from "./componentes";
import { reduzirImagem } from "./reduzirImagem";
import { Emblema, recarregarSite } from "./Site";

const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

/** O logotipo vale para o site e para o app. É salvo assim que a imagem é escolhida. */
export function CampoLogo({ site }: { site: Site }) {
  const [logo, setLogo] = useState(false);
  const [erro, setErro] = useState("");
  async function trocarLogo(arquivo: File | null | undefined) {
    if (!arquivo) return;
    setLogo(true);
    setErro("");
    try {
      await api.salvarLogo(await reduzirImagem(arquivo, 512, 250_000));
      recarregarSite();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setLogo(false);
    }
  }

  return (
    <fieldset className="grupo">
      <legend>Logotipo</legend>
      <div className="logo-atual">
        <Emblema site={site} nome={site.nome} />
        <div className="dialogo-acoes inicio">
          <label className="botao arquivo">
            {logo ? "Enviando…" : site.logo ? "Trocar imagem" : "Enviar imagem"}
            <input type="file" accept="image/png,image/jpeg,image/webp" disabled={logo} onChange={(e) => void trocarLogo(e.target.files?.[0])} />
          </label>
          {site.logo && (
            <button type="button" className="botao" disabled={logo} onClick={() => void api.salvarLogo(null).then(recarregarSite, (e) => setErro(textoDoErro(e)))}>
              Tirar
            </button>
          )}
        </div>
      </div>
      <p className="discreto miudo">Sem imagem, aparecem as iniciais do nome. Trocar já muda o site. O nome da igreja muda em Administração, Dados da igreja.</p>
      {erro && <p className="estado-erro" role="alert">{erro}</p>}
    </fieldset>
  );
}

/** Logotipo, apresentação, horários e contatos: valem para todas as páginas e temas. */
export function FormularioDados({ site }: { site: Site }) {
  const id = useId();
  const [dados, setDados] = useState<DadosSite>(() => ({
    apresentacao: site.apresentacao,
    horarios: site.horarios,
    endereco: site.endereco,
    whatsapp: site.whatsapp,
    instagram: site.instagram,
    youtube: site.youtube,
    facebook: site.facebook,
    email: site.email,
  }));
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const mudar = (campo: keyof DadosSite) => (e: { target: { value: string } }) => setDados({ ...dados, [campo]: e.target.value });
  const mudarHorario = (i: number, h: Partial<Horario>) =>
    setDados({ ...dados, horarios: dados.horarios.map((x, j) => (j === i ? { ...x, ...h } : x)) });

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    setErro("");
    setSalvo(false);
    try {
      await api.salvarSite(dados);
      recarregarSite();
      setSalvo(true);
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
      <form className="formulario formulario-site" onChange={() => setSalvo(false)} onSubmit={(e) => void salvar(e)}>
        <CampoLogo site={site} />

        <div>
          <label htmlFor={`${id}-apresentacao`}>Apresentação</label>
          <textarea id={`${id}-apresentacao`} rows={4} maxLength={2000} value={dados.apresentacao} onChange={mudar("apresentacao")}
            placeholder="Quem somos, em duas ou três frases." />
        </div>

        <fieldset className="grupo">
          <legend>Horários dos cultos</legend>
          <datalist id={`${id}-dias`}>{DIAS.map((d) => <option key={d} value={d} />)}</datalist>
          {dados.horarios.map((h, i) => (
            <div key={i} className="linha-horario">
              <div>
                <label htmlFor={`${id}-dia-${i}`}>Dia</label>
                <input id={`${id}-dia-${i}`} list={`${id}-dias`} required maxLength={40} value={h.dia} onChange={(e) => mudarHorario(i, { dia: e.target.value })} />
              </div>
              <div>
                <label htmlFor={`${id}-hora-${i}`}>Hora</label>
                <input id={`${id}-hora-${i}`} type="time" required value={h.hora} onChange={(e) => mudarHorario(i, { hora: e.target.value })} />
              </div>
              <div>
                <label htmlFor={`${id}-culto-${i}`}>Culto</label>
                <input id={`${id}-culto-${i}`} maxLength={80} placeholder="Culto da família" value={h.nome} onChange={(e) => mudarHorario(i, { nome: e.target.value })} />
              </div>
              <button type="button" className="botao-icone" aria-label={`Tirar o horário ${i + 1}`}
                onClick={() => setDados({ ...dados, horarios: dados.horarios.filter((_, j) => j !== i) })}>
                <Icone nome="lixeira" />
              </button>
            </div>
          ))}
          <button type="button" className="botao" disabled={dados.horarios.length >= 20}
            onClick={() => setDados({ ...dados, horarios: [...dados.horarios, { dia: "Domingo", hora: "19:00", nome: "" }] })}>
            <Icone nome="mais" /> Adicionar horário
          </button>
        </fieldset>

        <fieldset className="grupo">
          <legend>Contato</legend>
          <div>
            <label htmlFor={`${id}-endereco`}>Endereço</label>
            <input id={`${id}-endereco`} maxLength={300} autoComplete="off" value={dados.endereco} onChange={mudar("endereco")}
              placeholder="Rua, número, bairro, cidade" />
          </div>
          <div className="formulario-dupla">
            <div>
              <label htmlFor={`${id}-whatsapp`}>WhatsApp</label>
              <input id={`${id}-whatsapp`} type="tel" maxLength={25} value={dados.whatsapp} onChange={mudar("whatsapp")} placeholder="(11) 90000-0000" />
            </div>
            <div>
              <label htmlFor={`${id}-email`}>E-mail</label>
              <input id={`${id}-email`} type="email" maxLength={200} value={dados.email} onChange={mudar("email")} />
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-instagram`}>Instagram</label>
            <input id={`${id}-instagram`} maxLength={300} value={dados.instagram} onChange={mudar("instagram")} placeholder="@suaigreja" />
          </div>
          <div>
            <label htmlFor={`${id}-youtube`}>YouTube</label>
            <input id={`${id}-youtube`} type="url" maxLength={300} value={dados.youtube} onChange={mudar("youtube")} placeholder="https://www.youtube.com/@suaigreja" />
          </div>
          <div>
            <label htmlFor={`${id}-facebook`}>Facebook</label>
            <input id={`${id}-facebook`} type="url" maxLength={300} value={dados.facebook} onChange={mudar("facebook")} placeholder="https://www.facebook.com/suaigreja" />
          </div>
        </fieldset>

        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="dialogo-acoes inicio">
          <button className="botao principal" disabled={enviando}>{enviando ? "Salvando…" : "Salvar"}</button>
          {salvo && <p className="discreto" role="status">Salvo. Já está no site.</p>}
        </div>
      </form>
  );
}
