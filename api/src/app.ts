import express, { type ErrorRequestHandler, type Express, type Request, type Response } from "express";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ZodError } from "zod";
import { criarAgenda } from "./agenda.js";
import { nomeDoAparelho } from "./aparelhos.js";
import { arquivosCompactados, jsonCompactado } from "./compactar.js";
import { criarContas, DIAS_DE_SESSAO, type Conta } from "./contas.js";
import { ultimaCopia } from "./copias.js";
import type { Db } from "./db.js";
import { ErroHttp } from "./erros.js";
import { avisoDaEscala, avisoDeRecusa, criarEscalas } from "./escalas.js";
import * as convivencia from "./esquemasConvivencia.js";
import { criarHinos } from "./hinos.js";
import { criarEscola, licoesDaCongregacao } from "./escola.js";
import * as esquemas from "./esquemas.js";
import { criarExplicacoes } from "./explicacoes.js";
import { acessoDe } from "./acessos.js";
import { lerFicha, salvarPropria, termoDe } from "./fichas.js";
import { criarEbd } from "./ebd.js";
import * as registros from "./esquemasRegistros.js";
import { criarPregacoes, lerPregacoes } from "./pregacoesDoSite.js";
import { criarRegistros } from "./registros.js";
import { criarVisaoGeral } from "./visaoGeral.js";
import { lerFoto, salvarFoto, versaoDaFoto } from "./fotosDosMembros.js";
import { criarAdministracao } from "./igrejas.js";
import { criarMural, notificacaoDe } from "./mural.js";
import { criarConvertidos, criarVisitasPastorais, cuidadoComAPessoa, pendenciasDoCuidado } from "./cuidado.js";
import * as cuidado from "./esquemasCuidado.js";
import { criarFinancas } from "./financas.js";
import { criarCms, lerImagem, lerNoticias, lerPagina, prepararSites } from "./cms.js";
import * as esquemasSite from "./esquemasSite.js";
import { cuidaDoSite, comCabecalho, comNomeDoApp, manifestoCom, nomeDaIgreja, igrejaDoSite, lerLogo, lerSite, salvarLogo, salvarSite, soAdmin, tipoDaImagem } from "./site.js";
import { slidesDosTopicos, type Criador, type Apoiador, type Explicador, type GeradorDeSlides, type Importador } from "./ia.js";
import { dividir, montar, separarSemIa } from "./importacao.js";
import type { Aviso, Lembretes } from "./lembretes.js";
import { equipeDe } from "./lugares.js";
import { criarOracao, pedidoChegou } from "./oracao.js";
import { criarPresenca } from "./presenca.js";
import * as problemas from "./problemas.js";
import { criarDocumentos } from "./documentos.js";
import * as secretaria from "./esquemasSecretaria.js";
import { criarEventos, eventoDoSite, inscreverPeloSite } from "./eventos.js";
import { criarFamilias } from "./familias.js";
import { congregacoesDoSite, criarVisitantes, visitanteChegou } from "./visitantes.js";
import { Limite } from "./limite.js";
import { criarProjecoes, paraControle, paraTelao } from "./projecao.js";
import { abrirGeografia } from "./geografia.js";
import { abrirPulpito, mensagemDoEsboco } from "./pulpito.js";
import { criarRepositorio, lerImagemDoSlide } from "./repositorio.js";
import { escrever, Transmissao } from "./transmissao.js";

export interface Opcoes {
  pastaWeb?: string;
  /** Material comprado, que não vai para o repositório. Só abre para quem entrou. */
  pastaMaterial?: string;
  /** E-mail da conta que abre as coleções particulares (material/pulpito e material/geografia). */
  donoDoPulpito?: string;
  /** E-mail de quem cuida do sistema: só essa conta vê os problemas contados. Sem ele, vê o pastor presidente. */
  donoDoSistema?: string;
  /** O que a primeira conta, a da presidência, precisa informar. */
  codigoDeInstalacao?: string;
  /** Só envia o cookie de login por HTTPS. Sem isto, vale o jeito como a pessoa abriu o app. */
  cookieSeguro?: boolean;
  /** Quem fica na frente da API: quantos proxies, ou os endereços deles ("loopback"). */
  proxies?: number | string;
  /** Onde ficam as cópias de segurança. Sem ela, o app não fala de cópias. */
  pastaCopias?: string;
  /** Sem ele, os slides só podem ser criados a partir dos tópicos. */
  gerarComIa?: GeradorDeSlides;
  /** Sem ele, a pregação importada é separada só pela forma do texto. */
  importarComIa?: Importador;
  /** Sem ele, não há rascunho de pregação a partir do tema. */
  criarComIa?: Criador;
  explicarComIa?: Explicador;
  /** Sem ele, a lição fica sem material de apoio novo. */
  apoiarComIa?: Apoiador;
  /** Pasta com os textos da Bíblia, de onde sai o material da explicação. */
  pastaBiblia?: string;
  lembretes?: Lembretes;
}

const COOKIE = "pregador_sessao";
const QUINZE_MINUTOS = 15 * 60_000;

/**
 * O que a página pode carregar: tudo do próprio servidor, mais o mapa do Google e os vídeos do YouTube, em quadros.
 * Um texto malicioso que escapasse para dentro de uma tela não teria como rodar nada nem mandar dados para fora.
 */
const POLITICA = [
  "default-src 'self'",
  // O leitor de PDF usa WebAssembly para algumas imagens.
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  // O áudio das pregações fica no endereço em que a igreja publicou.
  "media-src 'self' blob: https:",
  "frame-src https://www.google.com https://www.youtube-nocookie.com",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const tokenDe = (req: Request) =>
  req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`))?.[1];

export function criarApp(db: Db, opcoes: Opcoes = {}): Express {
  const { pastaWeb, pastaMaterial, donoDoPulpito, donoDoSistema, codigoDeInstalacao, cookieSeguro = false, proxies = 0, pastaCopias, gerarComIa, importarComIa, criarComIa, explicarComIa, apoiarComIa, pastaBiblia, lembretes } = opcoes;
  const contas = criarContas(db, codigoDeInstalacao);
  // Por e-mail e endereço: errar a senha de alguém de longe não tranca a pessoa no aparelho dela.
  const limiteConta = new Limite(10, QUINZE_MINUTOS);
  const limiteEndereco = new Limite(60, QUINZE_MINUTOS);
  // Por conta: quem já sabe a senha não pode ir testando números, nem trocando de endereço.
  const limiteEtapa = new Limite(10, QUINZE_MINUTOS);
  const limiteConvite = new Limite(60, QUINZE_MINUTOS);

  // Seis dígitos são fáceis de testar um a um; este limite torna a busca inviável. Acertar não zera a
  // contagem, senão bastaria intercalar um código próprio.
  const limiteCodigo = new Limite(30, QUINZE_MINUTOS);

  // No dia do culto, todos os celulares saem pelo mesmo endereço do Wi-Fi da igreja: o limite precisa caber isso.
  const limiteFormulario = new Limite(60, QUINZE_MINUTOS);

  // Cada rascunho custa dinheiro a quem mantém o sistema.
  const limiteIa = new Limite(20, 60 * 60_000);
  const limiteTeste = new Limite(5, QUINZE_MINUTOS);
  const limiteProblema = new Limite(10, QUINZE_MINUTOS);
  const limiteFalha = new Limite(30, QUINZE_MINUTOS);

  const explicacoes = criarExplicacoes(db, pastaBiblia, explicarComIa);
  const projecoes = criarProjecoes(db);
  type Projecao = NonNullable<Awaited<ReturnType<typeof projecoes.porId>>>;
  const controleDe = (p: Projecao) => paraControle(p, transmissao.telas(p.id));
  const publicar = (p: Projecao) => {
    transmissao.enviar(p.id, "telao", "slide", paraTelao(p));
    transmissao.enviar(p.id, "controle", "controle", controleDe(p));
  };
  const transmissao: Transmissao = new Transmissao((id) =>
    transmissao.enviar(id, "controle", "telas", { telas: transmissao.telas(id) }),
  );

  const pulpito = abrirPulpito(pastaMaterial, donoDoPulpito);
  const geografia = abrirGeografia(pastaMaterial, donoDoPulpito);
  /** Só a conta do dono fica sabendo que as coleções existem. */
  const paraTela = (conta: Conta) => ({
    ...conta,
    ...(pulpito?.ehDono(conta) && { pulpito: pulpito.versao }),
    ...(geografia?.ehDono(conta) && { geografia: true }),
    ...(veProblemas(conta) && { problemas: true }),
  });
  const dono = donoDoSistema?.trim().toLowerCase();
  const presidente = (conta: Conta) => conta.vinculo?.situacao === "ativo" && conta.vinculo.funcoes.some((f) => f.funcao === "presidente");
  const veProblemas = (conta: Conta) => (dono ? conta.email.trim().toLowerCase() === dono : presidente(conta));

  const contaDe = (res: Response) => res.locals.conta as Conta;
  const repoDe = (res: Response) => criarRepositorio(db, contaDe(res).id);
  const muralDe = (res: Response) => {
    const { id, vinculo } = contaDe(res);
    return criarMural(db, { id, vinculo: vinculo! });
  };
  const financasDe = (res: Response) => {
    const { id, vinculo } = contaDe(res);
    return criarFinancas(db, { id, vinculo: vinculo! });
  };
  const igrejaDe = (res: Response) => {
    const { id, vinculo } = contaDe(res);
    return criarAdministracao(db, { id, vinculo: vinculo! });
  };

  const aparelhoDe = (req: Request) => nomeDoAparelho(req.get("User-Agent"));
  const opcoesCookie = { httpOnly: true, sameSite: "lax", path: "/" } as const;
  const enviarCookie = (res: Response, token: string) =>
    res.cookie(COOKIE, token, { ...opcoesCookie, secure: cookieSeguro || res.req.secure, maxAge: DIAS_DE_SESSAO * 24 * 60 * 60_000 });

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", proxies);
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": POLITICA,
      "Referrer-Policy": "same-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "Cross-Origin-Opener-Policy": "same-origin",
      // Só quando a pessoa já chegou pelo endereço com cadeado: dali em diante o navegador não aceita mais o sem.
      ...(req.secure && { "Strict-Transport-Security": "max-age=31536000" }),
    });
    next();
  });

  const api = express.Router();
  api.use(jsonCompactado);
  // Uma revista inteira vai de uma vez. Abaixo de 1 MB, que é o limite comum dos proxies.
  api.use("/revistas", express.json({ limit: "950kb" }));
  // O lançamento leva junto a foto do recibo.
  api.use(["/caixas", "/contas-a-pagar"], express.json({ limit: "950kb" }));
  api.use(["/igreja/imagens", "/mensagens/:id/imagens", "/pessoas/importar"], express.json({ limit: "950kb" }));
  api.use(express.json({ limit: "256kb" }));
  api.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  // Junto com o cookie SameSite, impede que outro site altere dados usando o login de quem o visita.
  api.use((req, _res, next) => {
    const origem = req.get("Sec-Fetch-Site");
    const soLeitura = req.method === "GET" || req.method === "HEAD";
    next(!soLeitura && origem && origem !== "same-origin" ? new ErroHttp(403, "Origem não permitida") : undefined);
  });

  api.get("/saude", async (_req, res) => {
    await db.query("SELECT 1");
    res.json({ ok: true });
  });

  // Público: é por aqui que o app descobre se mostra a tela de entrar.
  api.get("/conta", async (req, res) => {
    const token = tokenDe(req);
    const sessao = token ? await contas.daSessao(token) : undefined;
    if (sessao?.renovada) enviarCookie(res, token!);
    res.json({ conta: sessao ? paraTela(sessao.conta) : null, ...(await contas.situacao()) });
  });
  // Público: o site da igreja. Quem entrou vê o da sua igreja; visitantes, o da primeira deste servidor.
  const contaDaVisita = async (req: Request) => {
    const token = tokenDe(req);
    return (token ? await contas.daSessao(token) : undefined)?.conta;
  };
  const igrejaDaVisita = async (req: Request) => (await contaDaVisita(req))?.vinculo?.igreja.id;
  api.get("/site", async (req, res) => {
    const conta = await contaDaVisita(req);
    const site = await lerSite(db, conta?.vinculo?.igreja.id);
    if (!site) throw new ErroHttp(404, "Este servidor ainda não tem igreja.");
    const { id: _, ...publico } = site;
    res.json({ ...publico, edita: cuidaDoSite(conta?.vinculo), conta: conta?.nome ?? null });
  });
  api.get("/site/inicio", async (req, res) => {
    res.json(await lerPagina(db, await igrejaDoSite(db, await igrejaDaVisita(req)), "inicio", ""));
  });
  api.get("/site/noticias", async (req, res) => {
    res.json(await lerNoticias(db, await igrejaDoSite(db, await igrejaDaVisita(req))));
  });
  for (const [rota, tipo] of [["paginas", "pagina"], ["noticias", "noticia"]] as const) {
    api.get(`/site/${rota}/:slug`, async (req, res) => {
      const pagina = await lerPagina(db, await igrejaDoSite(db, await igrejaDaVisita(req)), tipo, String(req.params.slug));
      if (!pagina) throw new ErroHttp(404, "Página não encontrada.");
      res.json(pagina);
    });
  }
  api.get("/site/pregacoes", async (req, res) => {
    res.json(await lerPregacoes(db, await igrejaDoSite(db, await igrejaDaVisita(req))));
  });
  api.get("/fotos/:id", async (req, res) => {
    const foto = await lerImagemDoSlide(db, esquemas.id.parse(req.params.id));
    if (!foto) throw new ErroHttp(404, "Imagem não encontrada.");
    res.set({ "Content-Type": foto.tipo, "Cache-Control": "private, max-age=31536000, immutable" }).send(foto.dados);
  });
  api.get("/site/imagens/:id", async (req, res) => {
    const imagem = await lerImagem(db, esquemas.id.parse(req.params.id));
    if (!imagem) throw new ErroHttp(404, "Imagem não encontrada.");
    // Uma imagem nunca muda: trocar é enviar outra, com outro endereço.
    res.set({ "Content-Type": imagem.tipo, "Cache-Control": "public, max-age=31536000, immutable" }).send(imagem.dados);
  });
  api.get("/site/logo", async (req, res) => {
    const logo = await lerLogo(db, await igrejaDaVisita(req));
    if (!logo) throw new ErroHttp(404, "Sem logotipo.");
    // O endereço leva a versão (?v=), então pode ficar guardado; "private" porque varia com quem entrou.
    res.set({ "Content-Type": logo.tipo, "Cache-Control": "private, max-age=604800" }).send(logo.dados);
  });

  api.get("/site/congregacoes", async (req, res) => {
    res.json(await congregacoesDoSite(db, await igrejaDoSite(db, await igrejaDaVisita(req))));
  });
  // Os formulários do site. A resposta é sempre a mesma: não conta se a pessoa já estava no cadastro.
  api.post("/site/visitantes", async (req, res) => {
    const dados = convivencia.visitanteDoSite.parse(req.body);
    limiteFormulario.contar(req.ip ?? "");
    const igreja = await igrejaDoSite(db, await igrejaDaVisita(req));
    const chegou = dados.empresa ? undefined : await visitanteChegou(db, igreja, dados);
    res.status(201).json({ ok: true });
    if (chegou?.novo) {
      void avisar(() => equipeDe(db, igreja, chegou.congregacao.id, ["dirigente", "secretario", "recepcao"]), { titulo: "Novo visitante", corpo: `Preencheu o formulário do site · ${chegou.congregacao.nome}`, url: "/visitantes" });
    }
  });
  api.post("/site/oracoes", async (req, res) => {
    const dados = convivencia.pedidoDoSite.parse(req.body);
    limiteFormulario.contar(req.ip ?? "");
    const igreja = await igrejaDoSite(db, await igrejaDaVisita(req));
    const congregacao = dados.empresa ? undefined : await pedidoChegou(db, igreja, dados);
    res.status(201).json({ ok: true });
    if (congregacao) avisarDoPedido(igreja, congregacao);
  });

  api.get("/site/eventos/:id", async (req, res) => {
    const evento = await eventoDoSite(db, await igrejaDoSite(db, await igrejaDaVisita(req)), esquemas.id.parse(req.params.id));
    if (!evento) throw new ErroHttp(404, "Evento não encontrado.");
    res.json(evento);
  });
  api.post("/site/eventos/:id/inscricoes", async (req, res) => {
    const id = esquemas.id.parse(req.params.id);
    const dados = secretaria.inscricaoDoSite.parse(req.body);
    limiteFormulario.contar(req.ip ?? "");
    const igreja = await igrejaDoSite(db, await igrejaDaVisita(req));
    res.status(201).json({ situacao: dados.empresa ? "confirmada" : await inscreverPeloSite(db, igreja, id, dados) });
  });

  api.post("/conta", async (req, res) => {
    const dados = esquemas.novaConta.parse(req.body);
    limiteEndereco.contar(req.ip ?? "");
    const { conta, token } = await contas.criar(dados, aparelhoDe(req));
    // Igreja nova: o site já fica pronto. Se falhar, a conta vale do mesmo jeito, e o painel cria depois.
    if (pastaWeb && dados.igreja) await prepararSites(db, pastaWeb).catch((erro: Error) => console.error("Site pronto:", erro.message));
    enviarCookie(res, token);
    res.status(201).json(paraTela(conta));
  });
  // Público: o código diz em que congregação a pessoa vai entrar e mostra o termo, antes de criar a conta.
  api.post("/conta/convite", async (req, res) => {
    const { codigo } = esquemas.convite.parse(req.body);
    limiteConvite.contar(req.ip ?? "");
    res.json(await contas.convite(codigo));
  });
  api.post("/conta/entrar", async (req, res) => {
    const dados = esquemas.entrada.parse(req.body);
    const chave = `${req.ip} ${dados.email}`;
    limiteEndereco.contar(req.ip ?? "");
    limiteConta.contar(chave);
    const { conta, token } = await contas.entrar(dados, aparelhoDe(req), (id) => limiteEtapa.contar(id));
    limiteConta.zerar(chave);
    limiteEtapa.zerar(conta.id);
    enviarCookie(res, token);
    res.json(paraTela(conta));
  });
  // Público: quem esqueceu a senha abre o link que a secretaria gerou.
  api.post("/conta/link-de-senha", async (req, res) => {
    const { codigo } = esquemas.linkDeSenha.parse(req.body);
    limiteConvite.contar(req.ip ?? "");
    res.json(await contas.donoDoLink(codigo));
  });
  api.post("/conta/senha-pelo-link", async (req, res) => {
    const { codigo, senha, email } = esquemas.senhaPeloLink.parse(req.body);
    limiteConvite.contar(req.ip ?? "");
    const { conta, token } = await contas.senhaPeloLink(codigo, senha, aparelhoDe(req), email);
    // Com duas etapas, quem entra é a tela de entrar. A conta que estava aberta neste aparelho sai do mesmo jeito.
    if (token) enviarCookie(res, token);
    else res.clearCookie(COOKIE, opcoesCookie);
    res.json(paraTela(conta));
  });
  api.post("/conta/sair", async (req, res) => {
    const token = tokenDe(req);
    if (token) await contas.sair(token);
    res.clearCookie(COOKIE, opcoesCookie).status(204).end();
  });

  // Daqui para baixo, só com login.
  api.use(async (req, res, next) => {
    const token = tokenDe(req);
    const sessao = token ? await contas.daSessao(token) : undefined;
    if (!sessao) throw new ErroHttp(401, "Entre na sua conta para continuar.");
    if (sessao.renovada) enviarCookie(res, token!);
    res.locals.conta = sessao.conta;
    next();
  });

  // Quem ainda espera a aprovação também pode ter um problema para contar.
  api.post("/problemas", async (req, res) => {
    const dados = problemas.relato.parse(req.body);
    const { id, nome, vinculo } = contaDe(res);
    if (!vinculo) throw new ErroHttp(404, "Conta sem igreja.");
    limiteProblema.contar(id);
    await problemas.contarProblema(db, { id, igreja: vinculo.igreja.id }, dados, aparelhoDe(req));
    res.status(201).json({ ok: true });
    void avisar(async () => (await db.query<{ id: string }>(
      dono ? "SELECT id FROM usuarios WHERE lower(email) = $1" : "SELECT usuario_id AS id FROM funcoes WHERE funcao = 'presidente' AND igreja_id = $1", [dono ?? vinculo.igreja.id],
    )).map((u) => u.id).filter((u) => u !== id), { titulo: "Contaram um problema", corpo: `${nome || "Alguém"}: ${dados.texto.slice(0, 120)}`, url: "/problemas" });
  });
  /** O app manda sozinho quando uma tela falha. Não se guarda quem estava usando. */
  api.post("/problemas/falhas", async (req, res) => {
    const dados = problemas.falha.parse(req.body);
    const { id, vinculo } = contaDe(res);
    limiteFalha.contar(id);
    await problemas.anotarFalha(db, { origem: "tela", igreja: vinculo?.igreja.id ?? null, aparelho: aparelhoDe(req), ...dados });
    res.status(204).end();
  });
  const problemasDe = (res: Response) => {
    const conta = contaDe(res);
    if (!veProblemas(conta)) throw new ErroHttp(404, "Não encontrado");
    return problemas.criarProblemas(db, dono ? null : conta.vinculo!.igreja.id);
  };
  api.get("/problemas", async (_req, res) => void res.json(await problemasDe(res).listar()));
  api.patch("/problemas/:id", async (req, res) => {
    await problemasDe(res).resolver(esquemas.id.parse(req.params.id), problemas.situacao.parse(req.body).resolvido);
    res.status(204).end();
  });

  api.put("/conta/senha", async (req, res) => {
    const { atual, nova } = esquemas.trocaSenha.parse(req.body);
    const { id } = contaDe(res);
    limiteConta.contar(id);
    await contas.trocarSenha(id, atual, nova, tokenDe(req)!);
    limiteConta.zerar(id);
    res.status(204).end();
  });

  // A segurança da própria conta: aparelhos conectados e entrada em duas etapas.
  api.get("/conta/seguranca", async (req, res) => {
    const { id } = contaDe(res);
    const [aparelhos, duasEtapas] = await Promise.all([contas.aparelhos(id, tokenDe(req)!), contas.duasEtapas(id)]);
    res.json({ aparelhos, duas_etapas: duasEtapas });
  });
  api.delete("/conta/aparelhos", async (req, res) => {
    await contas.desconectar(contaDe(res).id, tokenDe(req)!, null);
    res.status(204).end();
  });
  api.delete("/conta/aparelhos/:id", async (req, res) => {
    await contas.desconectar(contaDe(res).id, tokenDe(req)!, esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.post("/conta/duas-etapas", async (req, res) => {
    const { senha } = esquemas.soSenha.parse(req.body);
    const { id, email, vinculo } = contaDe(res);
    limiteConta.contar(id);
    const segredo = await contas.prepararDuasEtapas(id, senha);
    limiteConta.zerar(id);
    // O endereço que os aplicativos autenticadores leem no QR Code.
    const emissor = encodeURIComponent((vinculo?.igreja.nome ?? "Igreja").replaceAll(":", " "));
    res.json({ segredo, endereco: `otpauth://totp/${emissor}:${encodeURIComponent(email)}?secret=${segredo}&issuer=${emissor}` });
  });
  api.post("/conta/duas-etapas/ligar", async (req, res) => {
    const { codigo } = esquemas.soCodigo.parse(req.body);
    limiteEtapa.contar(contaDe(res).id);
    res.json({ reservas: await contas.ligarDuasEtapas(contaDe(res).id, codigo) });
    limiteEtapa.zerar(contaDe(res).id);
  });
  api.post("/conta/duas-etapas/desligar", async (req, res) => {
    const { senha } = esquemas.soSenha.parse(req.body);
    limiteConta.contar(contaDe(res).id);
    await contas.desligarDuasEtapas(contaDe(res).id, senha);
    limiteConta.zerar(contaDe(res).id);
    res.status(204).end();
  });

  api.put("/conta/nome", async (req, res) => {
    await contas.mudarNome(contaDe(res).id, esquemas.nomePessoa.parse(req.body).nome);
    res.status(204).end();
  });

  // A ficha faz parte do pedido de entrada. Quem já foi aceito usa o app e completa a ficha quando puder.
  const vinculoDaConta = (res: Response) => {
    const { vinculo } = contaDe(res);
    if (!vinculo) throw new ErroHttp(404, "Conta sem igreja.");
    return vinculo;
  };
  api.get("/conta/ficha", async (_req, res) => {
    const { igreja } = vinculoDaConta(res);
    const termo = await termoDe(db, igreja.id);
    res.json({ ficha: await lerFicha(db, contaDe(res).id), termo: termo.texto, termo_em: termo.em, email: contaDe(res).email, foto: await versaoDaFoto(db, contaDe(res).id) });
  });
  /** Só quem pode ver chega aqui; o navegador pergunta de novo a cada vez, para valer se o acesso mudar. */
  const enviarFoto = async (res: Response, id: string) => {
    const foto = await lerFoto(db, id);
    if (!foto) throw new ErroHttp(404, "Sem foto.");
    res.set({ "Content-Type": foto.tipo, "Cache-Control": "private, no-cache" }).send(foto.dados);
  };
  api.get("/conta/foto", async (_req, res) => enviarFoto(res, contaDe(res).id));
  api.put("/conta/foto", async (req, res) => {
    if (vinculoDaConta(res).situacao === "desativado") throw new ErroHttp(403, "A sua membresia foi encerrada.");
    res.json(await salvarFoto(db, contaDe(res).id, esquemas.logo.parse(req.body).dados));
  });
  api.put("/conta/ficha", async (req, res) => {
    const vinculo = vinculoDaConta(res);
    if (vinculo.situacao === "desativado") throw new ErroHttp(403, "A sua membresia foi encerrada.");
    const { termo: _, ...dados } = esquemas.fichaPropria.parse(req.body);
    await salvarPropria(db, contaDe(res).id, dados);
    // Quem ainda não tinha nome para a igreja passa a aparecer pelo nome completo.
    if (!contaDe(res).nome) await contas.mudarNome(contaDe(res).id, dados.nome_completo.slice(0, 100));
    res.status(204).end();
  });
  /** Uma cópia de tudo o que a igreja guarda sobre a pessoa (LGPD). */
  api.get("/conta/dados", async (_req, res) => {
    const { id, email, nome } = contaDe(res);
    const vinculo = vinculoDaConta(res);
    const publicacoes = await db.query(
      "SELECT tipo, titulo, texto, inicio, local, criado_em FROM publicacoes WHERE autor_id = $1 ORDER BY criado_em",
      [id],
    );
    res
      .set("Content-Disposition", 'attachment; filename="meus-dados.json"')
      .json({
        gerado_em: new Date().toISOString(),
        conta: { email, nome },
        igreja: vinculo.igreja.nome,
        congregacao: vinculo.congregacao.nome,
        cargo: vinculo.cargo,
        situacao: vinculo.situacao,
        funcoes: vinculo.funcoes.map((f) => ({ funcao: f.funcao, congregacao: f.congregacao?.nome ?? null, departamento: f.departamento?.nome ?? null })),
        departamentos: vinculo.departamentos.map((d) => d.nome),
        ficha: await lerFicha(db, id),
        foto: await lerFoto(db, id).then((f) => f && `data:${f.tipo};base64,${f.dados.toString("base64")}`) ?? null,
        publicacoes,
        contribuicoes: await financasDe(res).todasAsMinhasContribuicoes(),
        pedidos_de_oracao: await db.query("SELECT texto, quem_ve, anonimo, situacao, testemunho, criado_em FROM pedidos_oracao WHERE autor_id = $1 ORDER BY criado_em", [id]),
        escalas: await db.query("SELECT e.titulo, e.inicio, p.tarefa, p.resposta, p.motivo FROM escala_pessoas p JOIN escalas e ON e.id = p.escala_id WHERE p.usuario_id = $1 ORDER BY e.inicio", [id]),
        presencas: await db.query("SELECT r.titulo, to_char(r.data, 'YYYY-MM-DD') AS data FROM reuniao_presentes p JOIN reunioes r ON r.id = p.reuniao_id WHERE p.usuario_id = $1 ORDER BY r.data", [id]),
        familia: await db.query("SELECT f.nome, f.observacao, p.parentesco FROM familia_pessoas p JOIN familias f ON f.id = p.familia_id WHERE p.usuario_id = $1", [id]),
        documentos: await db.query("SELECT tipo, numero, ano, nome, to_char(data, 'YYYY-MM-DD') AS data, conteudo, cancelado_em FROM documentos WHERE usuario_id = $1 ORDER BY criado_em", [id]),
        escola_biblica: await db.query("SELECT t.nome AS turma, to_char(x.data, 'YYYY-MM-DD') AS data, x.licao FROM ebd_alunos a JOIN ebd_turmas t ON t.id = a.turma_id LEFT JOIN ebd_presencas p ON p.aluno_id = a.id LEFT JOIN ebd_aulas x ON x.id = p.aula_id WHERE a.usuario_id = $1 ORDER BY x.data", [id]),
        ...await cuidadoComAPessoa(db, id),
        problemas_contados: await db.query("SELECT texto, tela, aparelho, primeira_em AS em FROM problemas WHERE usuario_id = $1 ORDER BY primeira_em", [id]),
        inscricoes: await db.query("SELECT p.titulo, p.inicio, i.pessoas, i.observacao, i.situacao, i.pago, i.presente FROM inscricoes i JOIN publicacoes p ON p.id = i.publicacao_id WHERE i.usuario_id = $1 ORDER BY p.inicio", [id]),
      });
  });
  api.delete("/conta", async (req, res) => {
    await contas.excluir(contaDe(res).id, esquemas.exclusao.parse(req.body).senha);
    res.clearCookie(COOKIE, opcoesCookie).status(204).end();
  });

  // Quem espera aprovação ou foi suspenso só mexe na própria conta. As ferramentas de preparo
  // ficam para pregadores e professores; a Bíblia, o panorama e os destaques são de todos.
  const DE_PREGADOR = /^\/(mensagens|topicos|slides|agenda|revistas|licoes)(\/|$)/;
  api.use((req, res, next) => {
    const { vinculo } = contaDe(res);
    if (vinculo?.situacao !== "ativo") {
      throw new ErroHttp(403, vinculo?.situacao === "bloqueado"
        ? "Seu acesso está suspenso. Fale com o pastor da sua congregação."
        : vinculo?.situacao === "desativado"
          ? "Sua membresia foi encerrada. Fale com a secretaria da igreja."
          : "Seu cadastro ainda espera a aprovação do pastor da sua congregação.");
    }
    const prepara = DE_PREGADOR.test(req.path) || (req.method === "POST" && req.path.startsWith("/explicacoes/"));
    if (prepara && !acessoDe(contaDe(res).id, vinculo).prepara) throw new ErroHttp(403, "Esta parte é para pregadores e professores.");
    // O telão também é do operador de mídia; a projeção só abre as mensagens da própria pessoa.
    if (/^\/projecao(\/|$)/.test(req.path) && !acessoDe(contaDe(res).id, vinculo).projeta) throw new ErroHttp(403, "O telão é para quem prega e para a mídia.");
    next();
  });

  if (pastaMaterial) {
    const material = (pasta: string) => express.static(path.join(pastaMaterial, pasta), { index: false, redirect: false, setHeaders: (res) => void res.setHeader("Cache-Control", "private, no-cache") });
    api.use("/mapas", material("mapas"));
    api.use("/panorama-pdf", material("panorama"));
  }

  if (geografia) {
    api.use("/geografia", (_req, res, next) => {
      if (!geografia.ehDono(contaDe(res))) throw new ErroHttp(404, "Rota não encontrada");
      next();
      // "no-cache": o aparelho pergunta sempre, e quem entrar depois com outra conta recebe 404, e não a cópia.
    }, express.static(geografia.pasta, { index: false, redirect: false, setHeaders: (res) => void res.setHeader("Cache-Control", "private, no-cache") }));
  }

  api.use("/pulpito", (_req, res, next) => {
    if (!pulpito?.ehDono(contaDe(res))) throw new ErroHttp(404, "Rota não encontrada");
    next();
  });
  api.get("/pulpito", (req, res) => {
    // Sem cópia no navegador: a que vale é a do app, que sai do aparelho junto com a conta.
    res.set({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store", Vary: "Accept-Encoding" });
    if (req.acceptsEncodings("gzip")) res.set("Content-Encoding", "gzip").end(pulpito!.comprimido);
    else res.end(pulpito!.texto);
  });
  api.get("/pulpito/usados", async (_req, res) => void res.json(await repoDe(res).esbocosUsados()));
  api.get("/pulpito/anotacoes", async (_req, res) => void res.json(await repoDe(res).anotacoesDoPulpito()));
  api.patch("/pulpito/anotacoes/:chave", async (req, res) => {
    const campos = esquemas.anotacaoDoPulpito.parse(req.body);
    for (const n of [campos.culto, campos.celula, campos.ebd]) if (n && !pulpito!.porNumero.has(n)) throw new ErroHttp(404, "Esboço não encontrado.");
    res.json(await repoDe(res).anotarNoPulpito(esquemas.chaveDeAnotacao.parse(req.params.chave), campos));
  });
  api.post("/pulpito/:n/usar", async (req, res) => {
    const { id, vinculo } = contaDe(res);
    if (!acessoDe(id, vinculo!).prepara) throw new ErroHttp(403, "Esta parte é para pregadores e professores.");
    const esboco = pulpito!.porNumero.get(esquemas.numeroDoEsboco.parse(req.params.n));
    if (!esboco) throw new ErroHttp(404, "Esboço não encontrado.");
    const { mensagem, slides } = mensagemDoEsboco(esboco);
    res.status(201).json(await repoDe(res).importarMensagem(mensagem, slides, ""));
  });

  // O telão é de quem já entrou, com qualquer função: o código dá acesso ao identificador da projeção, que só serve para ver os slides.
  const projecaoPublica = async (req: Request) => {
    const projecao = await projecoes.porId(esquemas.id.parse(req.params.id));
    if (!projecao) throw new ErroHttp(404, "A projeção terminou.");
    return projecao;
  };
  api.post("/telao/parear", async (req, res) => {
    const { codigo } = esquemas.codigoProjecao.parse(req.body);
    limiteCodigo.contar(req.ip ?? "");
    const projecao = await projecoes.porCodigo(codigo);
    if (!projecao) throw new ErroHttp(404, "Código não encontrado. Confira no aparelho de quem prega.");
    res.json({ id: projecao.id });
  });
  api.get("/telao/:id", async (req, res) => {
    res.json(paraTelao(await projecaoPublica(req)));
  });
  api.get("/telao/:id/eventos", async (req, res) => {
    const aparelho = esquemas.aparelho.parse(req.query.aparelho);
    const { id } = await projecaoPublica(req);
    transmissao.abrir(id, "telao", aparelho, req, res);
    // Lido depois de abrir: uma mudança no meio do caminho chega pelo canal, e a versão decide qual vale.
    const atual = await projecoes.porId(id);
    if (atual) escrever(res, "slide", paraTelao(atual));
    else transmissao.encerrar(id);
  });
  api.post("/telao/:id/pulso", (req, res) => {
    const viu = transmissao.visto(esquemas.id.parse(req.params.id), esquemas.aparelho.parse(req.query.aparelho));
    res.status(viu ? 204 : 410).end();
  });

  api.get("/mural", async (req, res) => {
    const departamento = req.query.departamento === undefined ? undefined : esquemas.id.parse(req.query.departamento);
    const mural = muralDe(res);
    res.json({ publicacoes: await mural.listar(departamento), escopos: await mural.escopos() });
  });
  api.post("/mural", async (req, res) => {
    const nova = await muralDe(res).publicar(esquemas.novaPublicacao.parse(req.body));
    res.status(201).json(nova);
    // Depois de responder: quem publicou não espera a entrega a cada aparelho.
    if (lembretes) void notificar(lembretes, nova.id);
  });
  api.delete("/mural/:id", async (req, res) => {
    await muralDe(res).apagar(esquemas.id.parse(req.params.id), req.query.serie === "1");
    res.status(204).end();
  });
  api.get("/departamentos/:id", async (req, res) => {
    res.json(await muralDe(res).departamento(esquemas.id.parse(req.params.id)));
  });

  // ── Visitantes, oração, escalas e presença ──
  const quemDe = (res: Response) => {
    const { id, vinculo } = contaDe(res);
    return { id, vinculo: vinculo! };
  };
  const idDe = (req: Request, nome = "id") => esquemas.id.parse(req.params[nome]);
  const visitantesDe = (res: Response) => criarVisitantes(db, quemDe(res));
  api.get("/visitantes", async (_req, res) => void res.json(await visitantesDe(res).listar()));
  api.post("/visitantes", async (req, res) => void res.status(201).json(await visitantesDe(res).criar(convivencia.novoVisitante.parse(req.body))));
  api.patch("/visitantes/:id", async (req, res) => {
    await visitantesDe(res).editar(idDe(req), convivencia.edicaoVisitante.parse(req.body));
    res.status(204).end();
  });
  api.delete("/visitantes/:id", async (req, res) => {
    await visitantesDe(res).excluir(idDe(req));
    res.status(204).end();
  });
  api.post("/visitantes/:id/visitas", async (req, res) => {
    await visitantesDe(res).voltou(idDe(req), convivencia.novaVisita.parse(req.body).data);
    res.status(204).end();
  });
  api.get("/visitantes/:id/contatos", async (req, res) => void res.json(await visitantesDe(res).contatos(idDe(req))));
  api.post("/visitantes/:id/contatos", async (req, res) => {
    await visitantesDe(res).novoContato(idDe(req), convivencia.novoContato.parse(req.body).texto);
    res.status(204).end();
  });

  const oracaoDe = (res: Response) => criarOracao(db, quemDe(res));
  api.get("/oracoes", async (_req, res) => void res.json(await oracaoDe(res).listar()));
  api.post("/oracoes", async (req, res) => {
    const pedido = convivencia.novoPedido.parse(req.body);
    res.status(201).json(await oracaoDe(res).pedir(pedido));
    const { id, vinculo } = quemDe(res);
    avisarDoPedido(vinculo.igreja.id, vinculo.congregacao, id);
  });
  for (const sim of [true, false]) {
    api[sim ? "put" : "delete"]("/oracoes/:id/orando", async (req, res) => {
      await oracaoDe(res).orar(idDe(req), sim);
      res.status(204).end();
    });
  }
  api.patch("/oracoes/:id", async (req, res) => {
    await oracaoDe(res).mudar(idDe(req), convivencia.mudancaDoPedido.parse(req.body));
    res.status(204).end();
  });
  api.delete("/oracoes/:id", async (req, res) => {
    await oracaoDe(res).excluir(idDe(req));
    res.status(204).end();
  });

  const escalasDe = (res: Response) => criarEscalas(db, quemDe(res));
  const lugarDe = (req: Request) => {
    const { congregacao, departamento } = convivencia.lugar.parse(req.query);
    return [congregacao, departamento ?? null] as const;
  };
  api.get("/escalas", async (req, res) => {
    const escalas = escalasDe(res);
    res.json({ escalas: await escalas.listar(req.query.passadas === "1"), lugares: await escalas.lugares() });
  });
  api.get("/escalas/meus-dias", async (_req, res) => void res.json(await escalasDe(res).meusDias()));
  api.post("/escalas/meus-dias", async (req, res) => {
    await escalasDe(res).marcarDias(cuidado.indisponivel.parse(req.body));
    res.status(204).end();
  });
  api.delete("/escalas/meus-dias/:id", async (req, res) => {
    await escalasDe(res).desmarcarDias(idDe(req));
    res.status(204).end();
  });
  api.get("/escalas/pessoas", async (req, res) => void res.json(await escalasDe(res).pessoas(...lugarDe(req))));
  api.post("/escalas", async (req, res) => {
    const { avisar: para, ...feita } = await escalasDe(res).criar(convivencia.escala.parse(req.body));
    res.status(201).json(feita);
    void avisar(async () => para, () => avisoDaEscala(db, feita.id));
  });
  api.put("/escalas/:id", async (req, res) => {
    const { avisar: para, ...feita } = await escalasDe(res).editar(idDe(req), convivencia.escala.parse(req.body));
    res.json(feita);
    void avisar(async () => para, () => avisoDaEscala(db, feita.id));
  });
  api.delete("/escalas/:id", async (req, res) => {
    await escalasDe(res).excluir(idDe(req));
    res.status(204).end();
  });
  api.put("/escalas/:id/resposta", async (req, res) => {
    const { aceita, motivo } = convivencia.respostaDaEscala.parse(req.body);
    await escalasDe(res).responder(idDe(req), aceita, motivo);
    res.status(204).end();
    if (aceita || !lembretes) return;
    const recusa = await avisoDeRecusa(db, idDe(req), contaDe(res).id).catch(() => undefined);
    if (recusa) void avisar(async () => [recusa.para], recusa.aviso);
  });

  // As visitas pastorais e o caminho do novo convertido.
  const pastoraisDe = (res: Response) => criarVisitasPastorais(db, quemDe(res));
  api.get("/visitas-pastorais", async (_req, res) => void res.json(await pastoraisDe(res).listar()));
  api.get("/visitas-pastorais/pessoas", async (req, res) => void res.json(await pastoraisDe(res).pessoas(registros.congregacao.parse(req.query).congregacao)));
  api.post("/visitas-pastorais", async (req, res) => void res.status(201).json(await pastoraisDe(res).criar(cuidado.visitaPastoral.parse(req.body))));
  api.put("/visitas-pastorais/:id", async (req, res) => {
    await pastoraisDe(res).editar(idDe(req), cuidado.edicaoDaVisita.parse(req.body));
    res.status(204).end();
  });
  api.delete("/visitas-pastorais/:id", async (req, res) => {
    await pastoraisDe(res).excluir(idDe(req));
    res.status(204).end();
  });
  const convertidosDe = (res: Response) => criarConvertidos(db, quemDe(res));
  /** Sem o nome: o aviso aparece na tela bloqueada do celular. */
  const avisarResponsavel = (pessoa: string | null) =>
    void avisar(async () => (pessoa ? [pessoa] : []), { titulo: "Você vai acompanhar um novo convertido", corpo: "Abra para ver quem é e anotar as conversas.", url: "/convertidos" });
  api.get("/convertidos", async (_req, res) => void res.json(await convertidosDe(res).listar()));
  api.get("/convertidos/pessoas", async (req, res) => void res.json(await convertidosDe(res).pessoas(registros.congregacao.parse(req.query).congregacao)));
  api.post("/convertidos", async (req, res) => {
    const { avisar: para, ...feito } = await convertidosDe(res).criar(cuidado.novoConvertido.parse(req.body));
    res.status(201).json(feito);
    avisarResponsavel(para);
  });
  api.patch("/convertidos/:id", async (req, res) => {
    const { avisar: para } = await convertidosDe(res).editar(idDe(req), cuidado.edicaoDoConvertido.parse(req.body));
    res.status(204).end();
    avisarResponsavel(para);
  });
  api.delete("/convertidos/:id", async (req, res) => {
    await convertidosDe(res).excluir(idDe(req));
    res.status(204).end();
  });
  api.get("/convertidos/:id/passos", async (req, res) => void res.json(await convertidosDe(res).passos(idDe(req))));
  api.post("/convertidos/:id/passos", async (req, res) => {
    await convertidosDe(res).novoPasso(idDe(req), convivencia.novoContato.parse(req.body).texto);
    res.status(204).end();
  });

  // As turmas da Escola Bíblica e a chamada.
  const ebdDe = (res: Response) => criarEbd(db, quemDe(res));
  api.get("/ebd", async (_req, res) => void res.json(await ebdDe(res).listar()));
  api.get("/ebd/pessoas", async (req, res) => void res.json(await ebdDe(res).pessoas(registros.congregacao.parse(req.query).congregacao)));
  api.get("/ebd/relatorio", async (req, res) => void res.json(await ebdDe(res).relatorio(registros.periodo.parse(req.query))));
  api.post("/ebd/turmas", async (req, res) => void res.status(201).json(await ebdDe(res).criar(registros.turma.parse(req.body))));
  api.get("/ebd/turmas/:id", async (req, res) => void res.json(await ebdDe(res).abrir(idDe(req))));
  api.put("/ebd/turmas/:id", async (req, res) => {
    await ebdDe(res).editar(idDe(req), registros.turma.parse(req.body));
    res.status(204).end();
  });
  api.delete("/ebd/turmas/:id", async (req, res) => {
    await ebdDe(res).excluir(idDe(req));
    res.status(204).end();
  });
  api.post("/ebd/turmas/:id/alunos", async (req, res) => {
    await ebdDe(res).matricular(idDe(req), registros.novosAlunos.parse(req.body));
    res.status(204).end();
  });
  api.delete("/ebd/alunos/:id", async (req, res) => {
    await ebdDe(res).tirarAluno(idDe(req));
    res.status(204).end();
  });
  api.post("/ebd/turmas/:id/aulas", async (req, res) => void res.status(201).json(await ebdDe(res).novaAula(idDe(req), registros.novaAula.parse(req.body))));
  api.get("/ebd/aulas/:id", async (req, res) => void res.json(await ebdDe(res).abrirAula(idDe(req))));
  api.patch("/ebd/aulas/:id", async (req, res) => {
    await ebdDe(res).editarAula(idDe(req), registros.edicaoAula.parse(req.body));
    res.status(204).end();
  });
  api.delete("/ebd/aulas/:id", async (req, res) => {
    await ebdDe(res).excluirAula(idDe(req));
    res.status(204).end();
  });
  for (const veio of [true, false]) {
    api[veio ? "put" : "delete"]("/ebd/aulas/:id/presentes/:aluno", async (req, res) => {
      await ebdDe(res).marcar(idDe(req), idDe(req, "aluno"), veio);
      res.status(204).end();
    });
  }

  // A agenda única, a busca, a história da pessoa e o resumo de quem dirige.
  const visaoGeralDe = (res: Response) => criarVisaoGeral(db, quemDe(res));
  api.get("/agenda-geral", async (req, res) => void res.json(await visaoGeralDe(res).agenda(registros.intervalo.parse(req.query))));
  api.get("/busca", async (req, res) => void res.json(await visaoGeralDe(res).buscar(registros.busca.parse(req.query).q)));
  api.get("/resumo", async (_req, res) => void res.json(await visaoGeralDe(res).resumo()));
  api.get("/pessoas/:id/historia", async (req, res) => void res.json(await visaoGeralDe(res).historia(idDe(req))));

  // O livro de atas e o patrimônio.
  const registrosDe = (res: Response) => criarRegistros(db, quemDe(res));
  api.get("/atas", async (_req, res) => void res.json(await registrosDe(res).atas.listar()));
  api.post("/atas", async (req, res) => void res.status(201).json(await registrosDe(res).atas.criar(registros.ata.parse(req.body))));
  api.get("/atas/:id", async (req, res) => void res.json(await registrosDe(res).atas.abrir(idDe(req))));
  api.put("/atas/:id", async (req, res) => {
    await registrosDe(res).atas.salvar(idDe(req), registros.ata.parse(req.body));
    res.status(204).end();
  });
  api.delete("/atas/:id", async (req, res) => {
    await registrosDe(res).atas.excluir(idDe(req));
    res.status(204).end();
  });
  api.post("/atas/:id/fechar", async (req, res) => {
    await registrosDe(res).atas.fechar(idDe(req), registros.fechamentoDaAta.parse(req.body).numero);
    res.status(204).end();
  });
  api.post("/atas/:id/reabrir", async (req, res) => {
    await registrosDe(res).atas.reabrir(idDe(req));
    res.status(204).end();
  });
  api.get("/patrimonio", async (_req, res) => void res.json(await registrosDe(res).patrimonio.listar()));
  api.post("/patrimonio", async (req, res) => void res.status(201).json(await registrosDe(res).patrimonio.criar(registros.bem.parse(req.body))));
  api.put("/patrimonio/:id", async (req, res) => {
    await registrosDe(res).patrimonio.editar(idDe(req), registros.bem.parse(req.body));
    res.status(204).end();
  });
  api.post("/patrimonio/:id/baixa", async (req, res) => {
    await registrosDe(res).patrimonio.darBaixa(idDe(req), registros.baixaDoBem.parse(req.body));
    res.status(204).end();
  });
  api.delete("/patrimonio/:id/baixa", async (req, res) => {
    await registrosDe(res).patrimonio.desfazerBaixa(idDe(req));
    res.status(204).end();
  });

  const presencaDe = (res: Response) => criarPresenca(db, quemDe(res));
  api.get("/reunioes", async (_req, res) => void res.json(await presencaDe(res).listar()));
  api.get("/reunioes/todas", async (req, res) => void res.json(await presencaDe(res).todasDe(...lugarDe(req))));
  api.get("/reunioes/ausentes", async (req, res) => void res.json(await presencaDe(res).ausentes(...lugarDe(req))));
  api.post("/reunioes", async (req, res) => void res.status(201).json(await presencaDe(res).criar(convivencia.novaReuniao.parse(req.body))));
  api.get("/reunioes/pessoas", async (req, res) => void res.json(await presencaDe(res).pessoas(...lugarDe(req))));
  api.get("/reunioes/:id", async (req, res) => void res.json(await presencaDe(res).abrir(idDe(req))));
  api.patch("/reunioes/:id", async (req, res) => {
    await presencaDe(res).editar(idDe(req), convivencia.edicaoReuniao.parse(req.body));
    res.status(204).end();
  });
  api.delete("/reunioes/:id", async (req, res) => {
    await presencaDe(res).excluir(idDe(req));
    res.status(204).end();
  });
  for (const veio of [true, false]) {
    api[veio ? "put" : "delete"]("/reunioes/:id/presentes/:usuario", async (req, res) => {
      await presencaDe(res).marcar(idDe(req), idDe(req, "usuario"), veio);
      res.status(204).end();
    });
  }

  // ── Famílias, documentos e eventos ──
  const familiasDe = (res: Response) => criarFamilias(db, quemDe(res));
  api.get("/familias", async (_req, res) => void res.json(await familiasDe(res).listar()));
  api.post("/familias", async (req, res) => void res.status(201).json(await familiasDe(res).salvar(null, secretaria.familia.parse(req.body))));
  api.put("/familias/:id", async (req, res) => void res.json(await familiasDe(res).salvar(idDe(req), secretaria.familia.parse(req.body))));
  api.delete("/familias/:id", async (req, res) => {
    await familiasDe(res).excluir(idDe(req));
    res.status(204).end();
  });

  const documentosDe = (res: Response) => criarDocumentos(db, quemDe(res));
  api.get("/documentos", async (_req, res) => void res.json(await documentosDe(res).listar()));
  api.get("/documentos/folhas", async (req, res) => void res.json(await documentosDe(res).folhas(secretaria.idsDeDocumentos.parse(req.query.ids))));
  api.post("/documentos", async (req, res) => void res.status(201).json(await documentosDe(res).emitir(secretaria.novosDocumentos.parse(req.body))));
  api.post("/documentos/:id/cancelamento", async (req, res) => {
    await documentosDe(res).cancelar(idDe(req), secretaria.cancelamento.parse(req.body).motivo);
    res.status(204).end();
  });

  const eventosDe = (res: Response) => criarEventos(db, quemDe(res));
  api.get("/eventos", async (_req, res) => void res.json(await eventosDe(res).listar()));
  api.get("/eventos/:id", async (req, res) => void res.json(await eventosDe(res).abrir(idDe(req))));
  api.put("/eventos/:id", async (req, res) => {
    await eventosDe(res).configurar(idDe(req), esquemas.inscricaoDoEvento.parse(req.body));
    res.status(204).end();
  });
  api.post("/eventos/:id/inscricoes", async (req, res) => void res.status(201).json(await eventosDe(res).inscrever(idDe(req), secretaria.minhaInscricao.parse(req.body))));
  api.post("/eventos/:id/inscritos", async (req, res) => void res.status(201).json(await eventosDe(res).inscreverOutro(idDe(req), secretaria.inscricaoDeOutro.parse(req.body))));
  api.patch("/inscricoes/:id", async (req, res) => {
    await eventosDe(res).mudar(idDe(req), secretaria.edicaoInscricao.parse(req.body));
    res.status(204).end();
  });
  api.delete("/inscricoes/:id", async (req, res) => {
    await eventosDe(res).cancelar(idDe(req));
    res.status(204).end();
  });

  /** Os números do menu: visitantes ainda sem contato, pedidos reservados por quem ninguém ora ainda e escalas sem resposta. */
  api.get("/pendencias", async (_req, res) => {
    const { id, vinculo } = quemDe(res);
    const pode = acessoDe(id, vinculo);
    const congregacoes = (await congregacoesDoSite(db, vinculo.igreja.id)).map((c) => c.id);
    const [n] = await db.query<{ visitantes: number; oracoes: number; escalas: number }>(
      `SELECT (SELECT count(*)::int FROM visitantes WHERE congregacao_id = ANY($2::uuid[]) AND situacao = 'novo') AS visitantes,
              (SELECT count(*)::int FROM pedidos_oracao p WHERE p.congregacao_id = ANY($3::uuid[]) AND p.quem_ve = 'equipe' AND p.situacao = 'aberto'
                 AND p.autor_id IS DISTINCT FROM $1::uuid AND NOT EXISTS (SELECT 1 FROM pedidos_orando o WHERE o.pedido_id = p.id)) AS oracoes,
              (SELECT count(DISTINCT e.id)::int FROM escala_pessoas p JOIN escalas e ON e.id = p.escala_id
                WHERE p.usuario_id = $1 AND p.resposta = 'pendente' AND e.inicio > now()) AS escalas`,
      [id, congregacoes.filter(pode.recebe), congregacoes.filter(pode.cuidaDaOracao)],
    );
    const conta = contaDe(res);
    res.json({ ...n, ...await pendenciasDoCuidado(db, { id, vinculo }, congregacoes), problemas: veProblemas(conta) ? await problemasDe(res).abertos() : 0 });
  });

  api.get("/financas", async (_req, res) => {
    res.json(await financasDe(res).listar());
  });
  api.get("/financas/consolidado", async (req, res) => {
    const congregacao = req.query.congregacao === undefined ? null : esquemas.id.parse(req.query.congregacao);
    res.json(await financasDe(res).consolidado(esquemas.mes.parse(req.query.mes), congregacao));
  });
  api.get("/financas/minhas-contribuicoes", async (req, res) => {
    res.json(await financasDe(res).minhasContribuicoes(esquemas.ano.parse(req.query.ano)));
  });
  api.get("/lancamentos/:id/recibo", async (req, res) => void res.json(await financasDe(res).recibo(idDe(req))));
  api.get("/caixas/:id/orcamento", async (req, res) => {
    res.json(await financasDe(res).orcamento(idDe(req), Number(esquemas.ano.parse(req.query.ano))));
  });
  api.put("/caixas/:id/orcamento", async (req, res) => {
    await financasDe(res).salvarOrcamento(idDe(req), Number(esquemas.ano.parse(req.query.ano)), cuidado.orcamento.parse(req.body).itens);
    res.status(204).end();
  });
  api.get("/caixas/:id/contribuintes", async (req, res) => {
    res.json(await financasDe(res).contribuintes(esquemas.id.parse(req.params.id)));
  });
  api.get("/financas/relatorio", async (req, res) => {
    const { lista, ...p } = esquemas.relatorio.parse(req.query);
    res.json(await financasDe(res).relatorio({ ...p, lista: lista === "1" }));
  });
  api.get("/caixas/:id", async (req, res) => {
    res.json(await financasDe(res).mes(esquemas.id.parse(req.params.id), esquemas.mes.parse(req.query.mes)));
  });
  api.get("/caixas/:id/resumo", async (req, res) => {
    res.json(await financasDe(res).resumo(esquemas.id.parse(req.params.id)));
  });
  api.post("/caixas/:id/lancamentos", async (req, res) => {
    res.status(201).json(await financasDe(res).lancar(esquemas.id.parse(req.params.id), esquemas.lancamento.parse(req.body)));
  });
  api.post("/caixas/:id/repasses", async (req, res) => {
    await financasDe(res).repassar(esquemas.id.parse(req.params.id), esquemas.repasse.parse(req.body));
    res.status(204).end();
  });
  api.post("/caixas/:id/fechamentos/:mes", async (req, res) => {
    await financasDe(res).fechar(esquemas.id.parse(req.params.id), esquemas.mes.parse(req.params.mes));
    res.status(204).end();
  });
  api.post("/caixas/:id/fechamentos/:mes/aprovacao", async (req, res) => {
    await financasDe(res).aprovar(esquemas.id.parse(req.params.id), esquemas.mes.parse(req.params.mes));
    res.status(204).end();
  });
  api.post("/caixas/:id/fechamentos/:mes/reabertura", async (req, res) => {
    const { justificativa } = esquemas.reabertura.parse(req.body);
    await financasDe(res).reabrir(esquemas.id.parse(req.params.id), esquemas.mes.parse(req.params.mes), justificativa);
    res.status(204).end();
  });
  api.post("/caixas/:id/contas-fixas", async (req, res) => {
    res.status(201).json(await financasDe(res).novaContaFixa(esquemas.id.parse(req.params.id), esquemas.contaFixa.parse(req.body)));
  });
  api.post("/caixas/:id/depositos", async (req, res) => {
    await financasDe(res).depositar(esquemas.id.parse(req.params.id), esquemas.deposito.parse(req.body));
    res.status(204).end();
  });
  api.post("/caixas/:id/contas-a-pagar", async (req, res) => {
    res.status(201).json(await financasDe(res).novaConta(esquemas.id.parse(req.params.id), esquemas.contaAPagar.parse(req.body)));
  });
  api.put("/contas-a-pagar/:id", async (req, res) => {
    await financasDe(res).editarConta(esquemas.id.parse(req.params.id), esquemas.contaAPagar.parse(req.body));
    res.status(204).end();
  });
  api.delete("/contas-a-pagar/:id", async (req, res) => {
    await financasDe(res).cancelarConta(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.post("/contas-a-pagar/:id/decisao", async (req, res) => {
    const { aprovada, motivo } = esquemas.decisaoDaConta.parse(req.body);
    await financasDe(res).decidirConta(esquemas.id.parse(req.params.id), aprovada, motivo);
    res.status(204).end();
  });
  api.post("/contas-a-pagar/:id/pagamento", async (req, res) => {
    res.status(201).json(await financasDe(res).pagarConta(esquemas.id.parse(req.params.id), esquemas.pagamento.parse(req.body)));
  });
  api.delete("/contas-fixas/:id", async (req, res) => {
    await financasDe(res).encerrarContaFixa(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.post("/lancamentos/:id/estorno", async (req, res) => {
    await financasDe(res).estornar(esquemas.id.parse(req.params.id), esquemas.estorno.parse(req.body).motivo);
    res.status(204).end();
  });
  api.get("/lancamentos/:id/comprovante", async (req, res) => {
    const { dados, tipo } = await financasDe(res).comprovante(esquemas.id.parse(req.params.id));
    // Um PDF ou uma imagem enviada por alguém: aberta isolada, sem rodar nada no endereço do app.
    res.set({ "Content-Type": tipo, "Content-Security-Policy": "sandbox", "Content-Disposition": "inline" }).send(dados);
  });
  api.put("/igreja/site", async (req, res) => {
    await salvarSite(db, contaDe(res).vinculo, esquemas.site.parse(req.body));
    res.status(204).end();
  });
  // O CMS do site: páginas, notícias, imagens e aparência.
  const cmsDe = (res: Response) => criarCms(db, soAdmin(contaDe(res).vinculo), pastaWeb, contaDe(res).id);
  api.get("/igreja/paginas", async (_req, res) => void res.json(await cmsDe(res).listar()));
  api.post("/igreja/paginas", async (req, res) => void res.status(201).json(await cmsDe(res).criar(esquemasSite.novaPagina.parse(req.body))));
  api.put("/igreja/paginas/ordem", async (req, res) => {
    await cmsDe(res).ordenar(esquemasSite.ordemPaginas.parse(req.body).ids);
    res.status(204).end();
  });
  api.post("/igreja/paginas/prontas", async (_req, res) => {
    await cmsDe(res).criarProntas();
    res.status(204).end();
  });
  api.get("/igreja/paginas/:id", async (req, res) => void res.json(await cmsDe(res).abrir(esquemas.id.parse(req.params.id))));
  api.put("/igreja/paginas/:id", async (req, res) => {
    res.json(await cmsDe(res).salvar(esquemas.id.parse(req.params.id), esquemasSite.edicaoPagina.parse(req.body)));
  });
  api.post("/igreja/paginas/:id/tirar-do-ar", async (req, res) => {
    await cmsDe(res).tirarDoAr(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.get("/igreja/paginas/:id/versoes", async (req, res) => void res.json(await cmsDe(res).versoes(esquemas.id.parse(req.params.id))));
  api.get("/igreja/paginas/:id/versoes/:versao", async (req, res) => {
    res.json(await cmsDe(res).versao(esquemas.id.parse(req.params.id), esquemas.id.parse(req.params.versao)));
  });
  api.delete("/igreja/paginas/:id", async (req, res) => {
    await cmsDe(res).excluir(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  const pregacoesDe = (res: Response) => criarPregacoes(db, soAdmin(contaDe(res).vinculo));
  api.get("/igreja/pregacoes", async (_req, res) => void res.json(await pregacoesDe(res).listar()));
  api.post("/igreja/pregacoes", async (req, res) => void res.status(201).json(await pregacoesDe(res).criar(registros.pregacaoDoSite.parse(req.body))));
  api.put("/igreja/pregacoes/:id", async (req, res) => {
    await pregacoesDe(res).editar(idDe(req), registros.pregacaoDoSite.parse(req.body));
    res.status(204).end();
  });
  api.delete("/igreja/pregacoes/:id", async (req, res) => {
    await pregacoesDe(res).excluir(idDe(req));
    res.status(204).end();
  });
  api.put("/igreja/aparencia", async (req, res) => {
    await cmsDe(res).salvarAparencia(esquemasSite.mudancaDeAparencia.parse(req.body));
    res.status(204).end();
  });
  api.get("/igreja/imagens", async (_req, res) => void res.json(await cmsDe(res).imagens()));
  api.post("/igreja/imagens", async (req, res) => {
    const cms = cmsDe(res);
    const { nome, dados } = esquemasSite.novaImagem.parse(req.body);
    const arquivo = Buffer.from(dados, "base64");
    const tipo = tipoDaImagem(arquivo);
    if (!tipo) throw new ErroHttp(400, "Use uma imagem PNG, JPG ou WebP.");
    res.status(201).json(await cms.novaImagem(nome, arquivo, tipo));
  });
  api.put("/igreja/imagens/:id", async (req, res) => {
    await cmsDe(res).renomearImagem(esquemas.id.parse(req.params.id), esquemasSite.nomeDaImagem.parse(req.body).nome);
    res.status(204).end();
  });
  api.delete("/igreja/imagens/:id", async (req, res) => {
    await cmsDe(res).excluirImagem(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.put("/igreja/logo", async (req, res) => {
    await salvarLogo(db, contaDe(res).vinculo, esquemas.logo.parse(req.body).dados);
    res.status(204).end();
  });
  api.get("/igreja", async (_req, res) => {
    res.json(await igrejaDe(res).ver());
  });
  api.patch("/igreja", async (req, res) => {
    await igrejaDe(res).renomear(esquemas.nome.parse(req.body).nome);
    res.status(204).end();
  });
  api.post("/igreja/congregacoes", async (req, res) => {
    res.status(201).json(await igrejaDe(res).novaCongregacao(esquemas.nome.parse(req.body).nome));
  });
  api.patch("/congregacoes/:id", async (req, res) => {
    await igrejaDe(res).renomearCongregacao(esquemas.id.parse(req.params.id), esquemas.nome.parse(req.body).nome);
    res.status(204).end();
  });
  api.post("/congregacoes/:id/convite", async (req, res) => {
    res.json(await igrejaDe(res).novoConvite(esquemas.id.parse(req.params.id)));
  });
  api.delete("/congregacoes/:id", async (req, res) => {
    await igrejaDe(res).excluirCongregacao(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.post("/igreja/departamentos", async (req, res) => {
    res.status(201).json(await igrejaDe(res).novoDepartamento(esquemas.nome.parse(req.body).nome));
  });
  api.patch("/departamentos/:id", async (req, res) => {
    await igrejaDe(res).renomearDepartamento(esquemas.id.parse(req.params.id), esquemas.nome.parse(req.body).nome);
    res.status(204).end();
  });
  api.delete("/departamentos/:id", async (req, res) => {
    await igrejaDe(res).excluirDepartamento(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.get("/pessoas", async (_req, res) => {
    res.json(await igrejaDe(res).pessoas());
  });
  api.patch("/pessoas/:id", async (req, res) => {
    await igrejaDe(res).editarPessoa(esquemas.id.parse(req.params.id), esquemas.edicaoPessoa.parse(req.body));
    res.status(204).end();
  });
  api.post("/pessoas", async (req, res) => {
    const { autorizado: _, ...dados } = esquemas.novoCadastro.parse(req.body);
    res.status(201).json(await igrejaDe(res).cadastrar(dados));
  });
  api.post("/pessoas/importar", async (req, res) => {
    const { autorizado: _, ...dados } = esquemas.importacaoDePessoas.parse(req.body);
    res.json(await igrejaDe(res).importar(dados));
  });
  api.delete("/pessoas/:id/cadastro", async (req, res) => {
    await igrejaDe(res).excluirCadastro(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.put("/pessoas/:id/ficha", async (req, res) => {
    const id = esquemas.id.parse(req.params.id);
    const igreja = igrejaDe(res);
    await igreja.editarFicha(id, ((await igreja.temConta(id)) ? esquemas.fichaDeOutro : esquemas.fichaSemConta).parse(req.body));
    res.status(204).end();
  });
  api.get("/pessoas/:id/foto", async (req, res) => {
    const id = esquemas.id.parse(req.params.id);
    await igrejaDe(res).podeVerFoto(id);
    await enviarFoto(res, id);
  });
  api.put("/pessoas/:id/foto", async (req, res) => {
    res.json(await igrejaDe(res).mudarFoto(esquemas.id.parse(req.params.id), esquemas.logo.parse(req.body).dados));
  });
  api.post("/pessoas/:id/link-de-senha", async (req, res) => {
    res.status(201).json(await igrejaDe(res).linkDeSenha(esquemas.id.parse(req.params.id), donoDoPulpito));
  });
  api.delete("/pessoas/:id/duas-etapas", async (req, res) => {
    await igrejaDe(res).desligarDuasEtapas(esquemas.id.parse(req.params.id), donoDoPulpito);
    res.status(204).end();
  });
  api.get("/igreja/copia", async (_req, res) => {
    const { id, vinculo } = contaDe(res);
    if (!acessoDe(id, vinculo!).presidente) throw new ErroHttp(403, "Só o pastor presidente vê isto.");
    res.json({ automatica: !!pastaCopias, ultima: pastaCopias ? await ultimaCopia(pastaCopias) : null });
  });
  api.put("/igreja/termo", async (req, res) => {
    await igrejaDe(res).salvarTermo(esquemas.termo.parse(req.body).texto);
    res.status(204).end();
  });
  api.post("/pessoas/:id/funcoes", async (req, res) => {
    await igrejaDe(res).nomear(esquemas.id.parse(req.params.id), esquemas.novaFuncao.parse(req.body));
    res.status(204).end();
  });
  api.delete("/funcoes/:id", async (req, res) => {
    await igrejaDe(res).retirarFuncao(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.post("/igreja/presidencia", async (req, res) => {
    await igrejaDe(res).passarPresidencia(esquemas.presidencia.parse(req.body).usuario_id);
    res.status(204).end();
  });
  api.get("/igreja/auditoria", async (_req, res) => {
    res.json(await igrejaDe(res).auditoria());
  });
  api.delete("/pessoas/:id", async (req, res) => {
    await igrejaDe(res).recusar(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });

  api.get("/mensagens", async (req, res) => {
    res.json(await repoDe(res).listarMensagens(esquemas.busca.parse(req.query.busca)));
  });
  api.post("/mensagens", async (req, res) => {
    res.status(201).json(await repoDe(res).criarMensagem(esquemas.novaMensagem.parse(req.body)));
  });
  /** Transforma uma pregação pronta em mensagem, com tópicos e slides. */
  api.post("/mensagens/importar", async (req, res) => {
    const { texto, com_ia } = esquemas.pedidoImportacao.parse(req.body);
    if (com_ia && !importarComIa) throw new ErroHttp(503, "A IA não está configurada neste servidor.");
    if (com_ia) limiteIa.contar(contaDe(res).id);
    const semIa = () => {
      const trechos = dividir(texto);
      const mensagem = montar(separarSemIa(trechos), trechos);
      return { mensagem, slides: slidesDosTopicos(mensagem) };
    };
    const { mensagem, slides } = com_ia ? await importarComIa!(texto) : semIa();
    // O PostgreSQL não guarda o caractere nulo, que alguns PDFs trazem.
    res.status(201).json(await repoDe(res).importarMensagem(mensagem, slides, texto.replace(/\0/g, "").trim()));
  });
  /** Cria um rascunho de pregação, com tópicos e slides, a partir do tema ou do texto bíblico. */
  api.post("/mensagens/criar-pelo-tema", async (req, res) => {
    const pedido = esquemas.pedidoCriacao.parse(req.body);
    if (!criarComIa) throw new ErroHttp(503, "A IA não está configurada neste servidor.");
    limiteIa.contar(contaDe(res).id);
    const { mensagem, slides } = await criarComIa(pedido);
    res.status(201).json(await repoDe(res).importarMensagem(mensagem, slides, ""));
  });
  api.get("/mensagens/:id", async (req, res) => {
    res.json(await repoDe(res).obterMensagem(esquemas.id.parse(req.params.id)));
  });
  api.patch("/mensagens/:id", async (req, res) => {
    res.json(await repoDe(res).editarMensagem(esquemas.id.parse(req.params.id), esquemas.edicaoMensagem.parse(req.body)));
  });
  api.delete("/mensagens/:id", async (req, res) => {
    const id = esquemas.id.parse(req.params.id);
    const projecao = await projecoes.doUsuario(contaDe(res).id);
    await repoDe(res).excluirMensagem(id);
    if (projecao?.mensagem_id === id) transmissao.encerrar(projecao.id);
    res.status(204).end();
  });

  api.post("/mensagens/:id/topicos", async (req, res) => {
    const campos = esquemas.novoTopico.parse(req.body ?? {});
    res.status(201).json(await repoDe(res).criarTopico(esquemas.id.parse(req.params.id), campos));
  });
  api.put("/mensagens/:id/topicos/ordem", async (req, res) => {
    const { ids } = esquemas.ordemTopicos.parse(req.body);
    res.json(await repoDe(res).reordenarTopicos(esquemas.id.parse(req.params.id), ids));
  });
  api.post("/mensagens/:id/imagens", async (req, res) => {
    const arquivo = Buffer.from(esquemas.imagemDoSlide.parse(req.body).dados, "base64");
    const tipo = tipoDaImagem(arquivo);
    if (!tipo) throw new ErroHttp(400, "Use uma imagem PNG, JPG ou WebP.");
    res.status(201).json(await repoDe(res).novaImagem(esquemas.id.parse(req.params.id), arquivo, tipo));
  });
  api.post("/mensagens/:id/slides", async (req, res) => {
    const campos = esquemas.novoSlide.parse(req.body ?? {});
    res.status(201).json(await repoDe(res).criarSlide(esquemas.id.parse(req.params.id), campos));
  });
  api.put("/mensagens/:id/slides/ordem", async (req, res) => {
    const { ids } = esquemas.ordemTopicos.parse(req.body);
    res.json(await repoDe(res).reordenarSlides(esquemas.id.parse(req.params.id), ids));
  });
  /** Cria os slides a partir dos tópicos, com ou sem IA, no lugar dos que existirem. */
  api.post("/mensagens/:id/slides/rascunho", async (req, res) => {
    const { com_ia } = esquemas.pedidoRascunho.parse(req.body);
    const repo = repoDe(res);
    const mensagem = await repo.obterMensagem(esquemas.id.parse(req.params.id));
    if (!mensagem.topicos.length) throw new ErroHttp(409, "Adicione tópicos à mensagem antes de criar os slides.");
    if (com_ia && !gerarComIa) throw new ErroHttp(503, "A IA não está configurada neste servidor.");
    if (com_ia) limiteIa.contar(contaDe(res).id);
    const novos = com_ia ? await gerarComIa!(mensagem) : slidesDosTopicos(mensagem);
    res.json(await repo.substituirSlides(mensagem.id, novos));
  });
  api.patch("/slides/:id", async (req, res) => {
    res.json(await repoDe(res).editarSlide(esquemas.id.parse(req.params.id), esquemas.edicaoSlide.parse(req.body)));
  });
  api.delete("/slides/:id", async (req, res) => {
    await repoDe(res).excluirSlide(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.patch("/topicos/:id", async (req, res) => {
    res.json(await repoDe(res).editarTopico(esquemas.id.parse(req.params.id), esquemas.edicaoTopico.parse(req.body)));
  });
  api.delete("/topicos/:id", async (req, res) => {
    await repoDe(res).excluirTopico(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });

  /** O que este servidor tem configurado. */
  api.get("/recursos", (_req, res) => {
    res.json({ ia: gerarComIa !== undefined, chave_push: lembretes?.chavePublica ?? null });
  });

  const agendaDe = (res: Response) => criarAgenda(db, contaDe(res).id);
  api.get("/agenda", async (_req, res) => {
    res.json(await agendaDe(res).listar());
  });
  api.post("/agenda", async (req, res) => {
    res.status(201).json(await agendaDe(res).criar(esquemas.compromisso.parse(req.body)));
  });
  api.put("/agenda/:id", async (req, res) => {
    res.json(await agendaDe(res).editar(esquemas.id.parse(req.params.id), esquemas.compromisso.parse(req.body)));
  });
  api.delete("/agenda/:id", async (req, res) => {
    await agendaDe(res).excluir(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });

  const hinosDe = (res: Response) => {
    const { id, vinculo } = contaDe(res);
    return criarHinos(db, { id, vinculo: vinculo! });
  };
  api.get("/hinarios", async (_req, res) => {
    const hinos = hinosDe(res);
    res.json({ hinarios: await hinos.listar(), pode_editar: hinos.podeEditar });
  });
  api.post("/hinarios", async (req, res) => {
    res.status(201).json(await hinosDe(res).criarHinario(esquemas.hinario.parse(req.body).nome));
  });
  api.get("/hinarios/:id", async (req, res) => {
    res.json(await hinosDe(res).obter(esquemas.id.parse(req.params.id)));
  });
  api.patch("/hinarios/:id", async (req, res) => {
    await hinosDe(res).renomear(esquemas.id.parse(req.params.id), esquemas.hinario.parse(req.body).nome);
    res.status(204).end();
  });
  api.delete("/hinarios/:id", async (req, res) => {
    await hinosDe(res).excluirHinario(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.post("/hinarios/:id/hinos", async (req, res) => {
    res.status(201).json(await hinosDe(res).criarHino(esquemas.id.parse(req.params.id), esquemas.novoHino.parse(req.body)));
  });
  api.post("/hinarios/:id/lote", async (req, res) => {
    const { hinos, substituir } = esquemas.loteDeHinos.parse(req.body);
    res.json(await hinosDe(res).juntar(esquemas.id.parse(req.params.id), hinos, substituir));
  });
  api.patch("/hinos/:id", async (req, res) => {
    res.json(await hinosDe(res).editarHino(esquemas.id.parse(req.params.id), esquemas.edicaoHino.parse(req.body)));
  });
  api.delete("/hinos/:id", async (req, res) => {
    await hinosDe(res).excluirHino(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });

  const escolaDe = (res: Response) => criarEscola(db, contaDe(res).id);
  api.get("/revistas", async (_req, res) => {
    res.json(await escolaDe(res).listar());
  });
  api.post("/revistas", async (req, res) => {
    const { licoes, ...campos } = esquemas.novaRevista.parse(req.body);
    res.status(201).json(await escolaDe(res).criar(campos, licoes));
  });
  api.post("/revistas/:id/licoes", async (req, res) => {
    const { licoes } = esquemas.novasLicoes.parse(req.body);
    res.status(201).json(await escolaDe(res).juntar(esquemas.id.parse(req.params.id), licoes));
  });
  api.patch("/revistas/:id", async (req, res) => {
    res.json(await escolaDe(res).editar(esquemas.id.parse(req.params.id), esquemas.edicaoRevista.parse(req.body)));
  });
  api.delete("/revistas/:id", async (req, res) => {
    await escolaDe(res).excluir(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });
  api.get("/licoes/:id", async (req, res) => {
    res.json(await escolaDe(res).obter(esquemas.id.parse(req.params.id)));
  });
  /** O professor pede o material de apoio da aula. Um pedido por lição de cada vez: cada um é cobrado. */
  const apoiosEmAndamento = new Set<string>();
  api.post("/licoes/:id/apoio", async (req, res) => {
    const id = esquemas.id.parse(req.params.id);
    const escola = escolaDe(res);
    await escola.obter(id);
    if (!apoiarComIa) throw new ErroHttp(503, "A IA não está configurada neste servidor.");
    if (apoiosEmAndamento.has(id)) throw new ErroHttp(409, "O material desta lição já está sendo escrito. Espere um pouco e abra a lição de novo.");
    limiteIa.contar(contaDe(res).id);
    apoiosEmAndamento.add(id);
    try {
      res.json(await escola.escreverApoio(id, apoiarComIa));
    } finally {
      apoiosEmAndamento.delete(id);
    }
  });
  /** Para os alunos: qualquer pessoa aprovada, só da própria congregação. */
  api.get("/licoes-da-semana", async (_req, res) => {
    res.json(await licoesDaCongregacao(db, contaDe(res).vinculo!.congregacao.id));
  });
  api.patch("/licoes/:id", async (req, res) => {
    res.json(await escolaDe(res).editarLicao(esquemas.id.parse(req.params.id), esquemas.edicaoLicao.parse(req.body)));
  });
  api.delete("/licoes/:id", async (req, res) => {
    await escolaDe(res).excluirLicao(esquemas.id.parse(req.params.id));
    res.status(204).end();
  });

  api.get("/plano-estudo", async (_req, res) => {
    res.json(await escolaDe(res).plano());
  });
  api.put("/plano-estudo", async (req, res) => {
    await escolaDe(res).guardarPlano(esquemas.planoEstudo.parse(req.body));
    res.status(204).end();
  });

  /** Avisa depois de responder: quem fez a mudança não espera a entrega a cada aparelho. */
  async function avisar(para: () => Promise<string[]>, aviso: Aviso | (() => Promise<Aviso | undefined>)) {
    if (!lembretes) return;
    try {
      const pessoas = await para();
      const pronto = pessoas.length ? (typeof aviso === "function" ? await aviso() : aviso) : undefined;
      if (pronto) for (const pessoa of pessoas) await lembretes.avisar(pessoa, pronto);
    } catch (erro) {
      console.error("Notificação:", (erro as Error).message);
    }
  }
  /** O aviso não leva o texto: ele aparece na tela bloqueada do celular, e um pedido pode ser íntimo. */
  function avisarDoPedido(igreja: string, congregacao: { id: string; nome: string }, menos?: string) {
    void avisar(() => equipeDe(db, igreja, congregacao.id, ["dirigente", "intercessao"], menos), { titulo: "Novo pedido de oração", corpo: congregacao.nome, url: "/oracao" });
  }

  async function notificar(lembretes: Lembretes, id: string) {
    try {
      const n = await notificacaoDe(db, id);
      for (const usuario of n?.para ?? []) await lembretes.avisar(usuario, n!.aviso);
    } catch (erro) {
      console.error("Notificação do mural:", (erro as Error).message);
    }
  }

  const exigirLembretes = () => {
    if (!lembretes) throw new ErroHttp(503, "Os lembretes não estão configurados neste servidor.");
    return lembretes;
  };
  api.put("/lembretes/aparelho", async (req, res) => {
    await exigirLembretes().inscrever(contaDe(res).id, esquemas.inscricaoPush.parse(req.body));
    res.status(204).end();
  });
  api.delete("/lembretes/aparelho", async (req, res) => {
    await exigirLembretes().desinscrever(contaDe(res).id, esquemas.saidaPush.parse(req.body).endpoint);
    res.status(204).end();
  });
  api.post("/lembretes/teste", async (_req, res) => {
    const { id } = contaDe(res);
    limiteTeste.contar(id);
    const aviso = { titulo: "Notificações ativadas", corpo: "É assim que o app vai avisar você.", url: "/" };
    const { enviados } = await exigirLembretes().avisar(id, aviso);
    if (!enviados) throw new ErroHttp(502, "O serviço de notificações não aceitou o teste. Tente de novo.");
    res.status(204).end();
  });

  api.get("/projecao", async (_req, res) => {
    const projecao = await projecoes.doUsuario(contaDe(res).id);
    res.json(projecao ? controleDe(projecao) : null);
  });
  api.post("/projecao", async (req, res) => {
    const { mensagem_id } = esquemas.inicioProjecao.parse(req.body);
    const projecao = await projecoes.iniciar(contaDe(res).id, mensagem_id);
    publicar(projecao);
    res.json(controleDe(projecao));
  });
  api.put("/projecao", async (req, res) => {
    const projecao = await projecoes.mostrar(contaDe(res).id, esquemas.estadoProjecao.parse(req.body));
    publicar(projecao);
    res.json(controleDe(projecao));
  });
  api.delete("/projecao", async (_req, res) => {
    const id = await projecoes.encerrar(contaDe(res).id);
    if (id) transmissao.encerrar(id);
    res.status(204).end();
  });
  api.get("/projecao/eventos", async (req, res) => {
    const aparelho = esquemas.aparelho.parse(req.query.aparelho);
    const usuarioId = contaDe(res).id;
    const projecao = await projecoes.doUsuario(usuarioId);
    if (!projecao) throw new ErroHttp(404, "A projeção terminou.");
    transmissao.abrir(projecao.id, "controle", aparelho, req, res);
    const atual = await projecoes.doUsuario(usuarioId);
    if (atual) escrever(res, "controle", controleDe(atual));
    else transmissao.encerrar(projecao.id);
  });

  api.get("/explicacoes/:livro/:capitulo/:versiculo", async (req, res) => {
    const { livro, capitulo, versiculo } = esquemas.versiculoBiblia.parse(req.params);
    const explicacao = (await explicacoes.guardada(livro, capitulo, versiculo)) ?? null;
    // Cada explicação custa dinheiro: quem pede são os pregadores e professores.
    const pode_gerar = explicacoes.disponivel && acessoDe(contaDe(res).id, contaDe(res).vinculo!).prepara;
    res.json({ explicacao, pode_gerar });
  });
  api.post("/explicacoes/:livro/:capitulo/:versiculo", async (req, res) => {
    const { livro, capitulo, versiculo } = esquemas.versiculoBiblia.parse(req.params);
    res.json(await explicacoes.obter(livro, capitulo, versiculo, () => limiteIa.contar(contaDe(res).id)));
  });

  api.get("/marcacoes", async (_req, res) => {
    res.json(await repoDe(res).todasAsMarcacoes());
  });
  api.get("/marcacoes/:livro/:capitulo", async (req, res) => {
    const { livro, capitulo } = esquemas.capituloBiblia.parse(req.params);
    res.json(await repoDe(res).marcacoesDoCapitulo(livro, capitulo));
  });
  api.put("/marcacoes/:livro/:capitulo/:versiculo", async (req, res) => {
    const { livro, capitulo, versiculo } = esquemas.versiculoBiblia.parse(req.params);
    await repoDe(res).marcar(livro, capitulo, versiculo, esquemas.corMarcacao.parse(req.body).cor);
    res.status(204).end();
  });
  api.delete("/marcacoes/:livro/:capitulo/:versiculo", async (req, res) => {
    const { livro, capitulo, versiculo } = esquemas.versiculoBiblia.parse(req.params);
    await repoDe(res).desmarcar(livro, capitulo, versiculo);
    res.status(204).end();
  });

  api.use((_req, _res, next) => next(new ErroHttp(404, "Rota não encontrada")));

  const tratarErro: ErrorRequestHandler = (erro, req, res, next) => {
    // Com o fluxo ao vivo já aberto não dá para responder; o Express derruba a conexão e o aparelho reconecta.
    if (res.headersSent) return next(erro);
    if (erro instanceof ZodError) {
      const [primeiro] = erro.issues;
      res.status(400).json({ erro: primeiro?.message ?? "Dados inválidos", campos: erro.issues.map((i) => i.path.join(".")) });
    } else if (erro instanceof ErroHttp) {
      res.status(erro.status).json({ erro: erro.message });
    } else if (typeof erro?.status === "number" && erro.status < 500) {
      // Erros do próprio Express: JSON malformado, corpo grande demais.
      res.status(erro.status).json({ erro: "Requisição inválida" });
    } else {
      console.error(erro);
      const e = erro as Partial<Error> | undefined;
      const igreja = (res.locals.conta as Conta | undefined)?.vinculo?.igreja.id ?? null;
      void problemas.anotarFalha(db, { origem: "servidor", igreja, texto: e?.message || String(erro), tela: `${req.method} ${req.originalUrl}`, aparelho: aparelhoDe(req), detalhe: e?.stack ?? "" });
      res.status(500).json({ erro: "Erro interno. Tente novamente." });
    }
  };
  api.use(tratarErro);
  app.use("/api", api);

  if (pastaWeb && existsSync(pastaWeb)) {
    // Só os arquivos com hash no nome podem ficar em cache; index.html e sw.js precisam ser revalidados.
    // O app instalado no celular leva o nome da igreja, e não o do programa.
    app.get("/manifest.webmanifest", async (req, res) => {
      const texto = await readFile(path.join(pastaWeb, "manifest.webmanifest"), "utf8");
      res.set("Cache-Control", "no-cache").type("application/manifest+json").send(manifestoCom(texto, await nomeDaIgreja(db, await igrejaDaVisita(req))));
    });
    app.use(arquivosCompactados(pastaWeb));
    app.use("/assets", express.static(path.join(pastaWeb, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    // As páginas do site saem com o título e o resumo no HTML. O resto do app usa o index.html como está.
    app.get(["/", "/site", "/site/{*resto}"], async (req, res) => {
      const igreja = await igrejaDaVisita(req);
      const html = comNomeDoApp(await readFile(path.join(pastaWeb, "index.html"), "utf8"), await nomeDaIgreja(db, igreja));
      res.set("Cache-Control", "no-cache").type("html");
      const site = await lerSite(db, igreja);
      if (!site) return void res.send(html);
      const [, , a = "", b = ""] = req.path.split("/");
      const lista = (a === "noticias" || a === "pregacoes") && !b;
      const pagina = lista ? undefined : await (a === "" ? lerPagina(db, site.id, "inicio", "") : a === "noticias" ? lerPagina(db, site.id, "noticia", b) : lerPagina(db, site.id, "pagina", a));
      // A página de inscrição de um evento: "/site/eventos/<id>".
      const evento = a === "eventos" && esquemas.id.safeParse(b).success ? await eventoDoSite(db, site.id, b) : undefined;
      if (!lista && !pagina && !evento) res.status(404);
      const capa = pagina?.capa ?? pagina?.blocos.flatMap((x) => (x.tipo === "capa" && x.imagem ? [x.imagem] : []))[0];
      const nome = evento ? evento.titulo : lista ? (a === "noticias" ? "Notícias" : "Pregações") : pagina && pagina.tipo !== "inicio" ? pagina.titulo : "";
      res.send(comCabecalho(html, {
        titulo: nome ? `${nome} · ${site.nome}` : site.nome,
        resumo: evento?.texto || pagina?.resumo || site.apresentacao,
        imagem: capa ? `${req.protocol}://${req.host}/api/site/imagens/${capa.id}` : site.logo ? `${req.protocol}://${req.host}/api/site/logo?v=${site.logo}` : undefined,
      }));
    });
    // A igreja do exemplo é inventada: não pode aparecer nas buscas.
    app.use("/exemplo", (_req, res, next) => {
      res.set("X-Robots-Tag", "noindex");
      next();
    });
    // Sem redirect: /biblia é uma tela do app e também o nome da pasta com os livros.
    app.use(express.static(pastaWeb, { redirect: false, setHeaders: (res) => void res.setHeader("Cache-Control", "no-cache") }));
    app.get("/{*rota}", async (req, res) => {
      const html = await readFile(path.join(pastaWeb, "index.html"), "utf8");
      res.set("Cache-Control", "no-cache").type("html").send(comNomeDoApp(html, await nomeDaIgreja(db, await igrejaDaVisita(req))));
    });
  }
  return app;
}
