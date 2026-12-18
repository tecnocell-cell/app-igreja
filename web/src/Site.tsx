import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api, textoDoErro, type DadosSite, type Horario, type Site } from "./api";
import { Secao } from "./Casca";
import { Dialogo, Icone } from "./componentes";

/* O site da igreja: a página que visitantes veem e a marca (logotipo e nome) usada em todo o app. */

let atual: Site | undefined;
let pedido: Promise<void> | undefined;
const ouvintes = new Set<() => void>();

function buscar() {
  pedido ??= api.site().then(
    (s) => {
      atual = s;
      ouvintes.forEach((avisar) => avisar());
    },
    () => {
      // Sem rede ou sem igreja ainda: tenta de novo na próxima tela que pedir.
      pedido = undefined;
    },
  );
}

/** Busca de novo: depois de entrar (a igreja pode ser outra) ou de editar o site. */
export function recarregarSite() {
  pedido = undefined;
  buscar();
}

/** O nome da igreja na aba do navegador e na tela de apps abertos. */
export function useTituloDaIgreja(prefixo = "") {
  const site = useSite();
  useEffect(() => {
    if (site) document.title = prefixo ? `${prefixo} · ${site.nome}` : site.nome;
  }, [site, prefixo]);
}

export function useSite() {
  const [, setVersao] = useState(0);
  useEffect(() => {
    const avisar = () => setVersao((n) => n + 1);
    ouvintes.add(avisar);
    buscar();
    return () => void ouvintes.delete(avisar);
  }, []);
  return atual;
}

const PEQUENAS = new Set(["de", "da", "do", "das", "dos", "e", "em", "a", "o"]);
/** As duas últimas palavras dizem qual é a igreja: "Igreja Batista Central" vira BC. */
const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter((p) => p && !PEQUENAS.has(p.toLowerCase()))
    .slice(-2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

/** O logotipo da igreja ou, sem ele, as iniciais do nome. */
export function Emblema({ site, nome }: { site?: Site; nome: string }) {
  if (site?.logo) return <img className="emblema" src={`/api/site/logo?v=${site.logo}`} alt="" />;
  return <span className="emblema emblema-letras" aria-hidden="true">{iniciais(nome)}</span>;
}

/** Logotipo e nome da igreja, para o topo das telas. `nome` vale enquanto o site não chega. */
export function Marca({ nome, className }: { nome?: string; className?: string }) {
  const site = useSite();
  const texto = site?.nome ?? nome ?? "";
  return (
    <span className={`marca ${className ?? ""}`}>
      <Emblema site={site} nome={texto} />
      <span className="marca-nome">{texto}</span>
    </span>
  );
}

const hora = (h: string) => h.replace(/^0(\d)/, "$1").replace(/:00$/, "h").replace(":", "h");
const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric" });
const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" });
const diaPorExtenso = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const horaDoEvento = (d: Date) => hora(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
const linkMapa = (endereco: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
function linkWhatsapp(numero: string) {
  const digitos = numero.replace(/\D/g, "");
  return `https://wa.me/${digitos.length <= 11 ? `55${digitos}` : digitos}`;
}

/** A página pública: apresentação, cultos, agenda e contato. Cada parte só aparece quando tem conteúdo. */
export function SiteIgreja() {
  const site = useSite();
  useTituloDaIgreja();
  if (!site) {
    return (
      <main className="pagina vazio">
        <p className="discreto">Carregando…</p>
        <Link className="botao" to="/entrar">Área de membros</Link>
      </main>
    );
  }

  const { nome, apresentacao, horarios, eventos, endereco, whatsapp, instagram, youtube, facebook, email } = site;
  const redes = [
    whatsapp && { href: linkWhatsapp(whatsapp), icone: "conversa", nome: "WhatsApp", texto: whatsapp },
    instagram && { href: instagram, icone: "camera", nome: "Instagram", texto: instagram.replace(/^https:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "") },
    youtube && { href: youtube, icone: "video", nome: "YouTube", texto: "Cultos e mensagens" },
    facebook && { href: facebook, icone: "facebook", nome: "Facebook", texto: "Página da igreja" },
    email && { href: `mailto:${email}`, icone: "email", nome: "E-mail", texto: email },
  ].filter(Boolean) as { href: string; icone: "conversa" | "camera" | "video" | "facebook" | "email"; nome: string; texto: string }[];
  const temContato = Boolean(endereco || redes.length);

  return (
    <div className="site">
      <header className="site-topo">
        <a className="site-marca" href="#inicio"><Marca /></a>
        <nav aria-label="Seções do site">
          {horarios.length > 0 && <a href="#cultos">Cultos</a>}
          {eventos.length > 0 && <a href="#agenda">Agenda</a>}
          {temContato && <a href="#contato">Contato</a>}
        </nav>
        <Link className="botao site-entrar" to="/entrar"><Icone nome="entrar" /> Área de membros</Link>
      </header>

      <main>
        <section id="inicio" className="site-capa">
          <div className="site-largura">
            <p className="site-rotulo">Seja bem-vindo</p>
            <h1>{nome}</h1>
            {apresentacao && <p className="site-apresentacao">{apresentacao}</p>}
            <div className="site-acoes">
              {horarios.length > 0 && <a className="botao ouro" href="#cultos">Horários dos cultos</a>}
              {endereco && <a className="botao claro" href={linkMapa(endereco)} target="_blank" rel="noopener noreferrer"><Icone nome="local" /> Como chegar</a>}
            </div>
          </div>
        </section>

        {horarios.length > 0 && (
          <section id="cultos" className="site-secao">
            <div className="site-largura">
              <p className="site-rotulo">Venha nos visitar</p>
              <h2>Horários dos cultos</h2>
              <ul className="site-horarios">
                {horarios.map((h, i) => (
                  <li key={i}>
                    <span className="site-dia">{h.dia}</span>
                    <strong>{hora(h.hora)}</strong>
                    {h.nome && <span className="discreto">{h.nome}</span>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {eventos.length > 0 && (
          <section id="agenda" className="site-secao site-secao-alternada">
            <div className="site-largura">
              <p className="site-rotulo">Programe-se</p>
              <h2>Próximos eventos</h2>
              <ul className="site-eventos">
                {eventos.map((e, i) => {
                  const d = new Date(e.inicio);
                  return (
                    <li key={i}>
                      <p className="site-data" aria-hidden="true"><strong>{dia.format(d)}</strong>{mes.format(d).replace(".", "")}</p>
                      <div>
                        <h3>{e.titulo}</h3>
                        <p className="site-quando">
                          <span className="site-quando-dia">{diaPorExtenso.format(d)}</span>, {horaDoEvento(d)}
                          {[e.local, e.onde].filter(Boolean).map((x) => ` · ${x}`)}
                        </p>
                        {e.texto && <p className="site-texto">{e.texto}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}

        {temContato && (
          <section id="contato" className="site-secao">
            <div className="site-largura">
              <p className="site-rotulo">Fale conosco</p>
              <h2>Contato</h2>
              <ul className="site-contatos">
                {endereco && (
                  <li>
                    <a href={linkMapa(endereco)} target="_blank" rel="noopener noreferrer">
                      <Icone nome="local" />
                      <span><strong>Endereço</strong><span>{endereco}</span></span>
                    </a>
                  </li>
                )}
                {redes.map((r) => (
                  <li key={r.nome}>
                    <a href={r.href} target="_blank" rel="noopener noreferrer">
                      <Icone nome={r.icone} />
                      <span><strong>{r.nome}</strong><span>{r.texto}</span></span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>

      <footer className="site-rodape">
        <div className="site-largura">
          <Marca />
          <p>© {new Date().getFullYear()} {nome}</p>
          <Link to="/entrar">Área de membros</Link>
        </div>
      </footer>
    </div>
  );
}

/** Na tela da igreja, só para a administração. */
export function SecaoSite() {
  const site = useSite();
  const [editando, setEditando] = useState(false);
  return (
    <Secao titulo="Site da igreja">
      <p className="discreto">
        É a primeira página para quem abre o endereço do app sem entrar: apresentação, horários, agenda e contatos. Para um evento
        aparecer lá, marque "Mostrar no site" ao publicar.
      </p>
      <div className="dialogo-acoes inicio">
        <Link className="botao" to="/site">Ver o site</Link>
        <button type="button" className="botao principal" disabled={!site} onClick={() => setEditando(true)}>Editar o site</button>
      </div>
      {editando && site && <EditarSite site={site} aoFechar={() => setEditando(false)} />}
    </Secao>
  );
}

const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

/** Reduz no aparelho para até 512 px: o logotipo fica leve e cabe no envio. */
async function reduzirImagem(arquivo: File) {
  const imagem = await createImageBitmap(arquivo).catch(() => {
    throw new Error("Não consegui abrir esta imagem. Use PNG, JPG ou WebP.");
  });
  const escala = Math.min(1, 512 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext("2d")!.drawImage(imagem, 0, 0, tela.width, tela.height);
  // O Safari não gera WebP; aí vai PNG (mantém o fundo transparente) ou, se pesar demais, JPG.
  for (const [tipo, qualidade] of [["image/webp", 0.9], ["image/png", undefined], ["image/jpeg", 0.85]] as const) {
    const url = tela.toDataURL(tipo, qualidade);
    const base64 = url.slice(url.indexOf(",") + 1);
    if (url.startsWith(`data:${tipo}`) && base64.length <= 250_000) return base64;
  }
  throw new Error("A imagem ficou grande demais. Tente outra.");
}

function EditarSite({ site, aoFechar }: { site: Site; aoFechar: () => void }) {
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
  const [logo, setLogo] = useState(false);
  const mudar = (campo: keyof DadosSite) => (e: { target: { value: string } }) => setDados({ ...dados, [campo]: e.target.value });
  const mudarHorario = (i: number, h: Partial<Horario>) =>
    setDados({ ...dados, horarios: dados.horarios.map((x, j) => (j === i ? { ...x, ...h } : x)) });

  async function trocarLogo(arquivo: File | null | undefined) {
    if (!arquivo) return;
    setLogo(true);
    setErro("");
    try {
      await api.salvarLogo(await reduzirImagem(arquivo));
      recarregarSite();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setLogo(false);
    }
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    setErro("");
    try {
      await api.salvarSite(dados);
      recarregarSite();
      aoFechar();
    } catch (e) {
      setErro(textoDoErro(e));
      setEnviando(false);
    }
  }

  return (
    <Dialogo rotulo="Editar o site" classe="dialogo-largo" aoFechar={aoFechar}>
      <h2>Editar o site</h2>
      <form className="formulario" onSubmit={(e) => void salvar(e)}>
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
          <p className="discreto miudo">Sem imagem, aparecem as iniciais do nome. O nome da igreja muda em "Nome da igreja", mais abaixo na tela.</p>
        </fieldset>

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
        <div className="dialogo-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Cancelar</button>
          <button className="botao principal" disabled={enviando}>Salvar</button>
        </div>
      </form>
    </Dialogo>
  );
}
