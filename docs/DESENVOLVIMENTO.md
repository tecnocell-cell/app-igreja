# Guia de desenvolvimento

App (PWA) para organizar mensagens em tópicos e pregar a partir do tablet ou celular.

**Situação:** as 5 fases estão prontas (mensagens e tópicos, Modo Pregação, cronômetro, Bíblia, telão, uso sem internet, agenda, slides e exportação), mais login e importação de pregações prontas.

## Rodar

```powershell
npm install
npm run dev
```

Abra http://localhost:5190 e crie sua conta. Sem configurar nada, os dados ficam num Postgres embutido (PGlite) em `api/.dados`.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | API (3400) e web (5190) com recarga automática |
| `npm test` | Testes da API (banco em memória, IA e notificações falsas), do uso sem internet, do telão, das referências bíblicas, do cronômetro e dos arquivos exportados |
| `npm run build` | Compila tudo |
| `npm start` | Serve API e app compilado em http://localhost:3400 (é aqui que o PWA é instalável) |
| `Abrir Pregador.cmd` | No Windows, com dois cliques: liga o app e abre no navegador. Fechar a janela desliga |
| `npm run senha -- pessoa@exemplo.com` | Cria uma senha nova para quem esqueceu a sua e desliga as duas etapas (com o banco embutido, feche o app antes) |

Para usar um PostgreSQL de verdade, copie `api/.env.example` para `api/.env` e preencha `DATABASE_URL`.
As migrações rodam sozinhas ao iniciar. Com `NODE_ENV=production`, `DATABASE_URL` é obrigatória.

## Arquitetura

```
api/  Express 5 + TypeScript
  migrations/       SQL puro, aplicado em ordem e registrado em _migracoes
  src/db.ts         mesma interface para PostgreSQL (pg) e PGlite
  src/esquemas.ts   validação da entrada (zod)
  src/repositorio.ts  consultas e regras de ordem dos tópicos, sempre de um só usuário
  src/contas.ts, senhas.ts, limite.ts   contas, sessões, scrypt e limite de tentativas
  src/projecao.ts, transmissao.ts   estado do telão e avisos ao vivo (Server-Sent Events)
  src/agenda.ts, lembretes.ts   compromissos e notificações (Web Push)
  src/escola.ts     revistas e lições da Escola Bíblica e o cronograma do panorama
  src/ia.ts         rascunho de slides e separação de pregações com a API da Anthropic
  src/importacao.ts   separa um texto pronto em tópicos; funciona sem IA
  src/familias.ts, documentos.ts, eventos.ts   famílias, documentos numerados e inscrição em eventos; o que entra está em esquemasSecretaria.ts
  src/visitantes.ts, oracao.ts, escalas.ts, presenca.ts   recepção, pedidos de oração, escalas e presença; o que há em comum está em lugares.ts
  src/mural.ts      avisos e agenda da igreja, por congregação e departamento
  src/site.ts       o site público: apresentação, horários, contatos, logotipo, eventos e o título para links compartilhados
  src/cms.ts        páginas, notícias e imagens do site (rascunho e publicado)
  src/siteProntas.ts    as páginas com que o site nasce
  src/esquemasSite.ts   os tipos de bloco e o que cada um aceita; nenhum aceita HTML
  src/igrejas.ts    igrejas, congregações, departamentos, convites e níveis de acesso
  src/criacao.ts    monta o rascunho feito pelo tema, com os versículos da Bíblia do app
  src/app.ts        rotas e tratamento de erros; serve web/dist
web/  React + Vite + vite-plugin-pwa
  src/Conta.tsx       entrar, criar conta, trocar senha, entrar de novo sem perder o texto
  src/salvamento.ts   salvamento automático com nova tentativa
  src/local.ts, acervo.ts   cópias no aparelho (IndexedDB) e leituras que recorrem a elas sem servidor
  src/Agenda.tsx, lembretes.ts   agenda e notificações deste aparelho
  src/EditorSlides.tsx, SlideTela.tsx   editor de slides; o mesmo desenho serve à prévia e ao telão
  src/Casca.tsx, Inicio.tsx             menu das telas principais e a tela de início
  src/CartaoMensagem.tsx                cartão com capa, usado no início e na lista
  src/TextoFormatado.tsx, silabas.ts    texto justificado do púlpito, com subtítulos e citações destacados
  src/ImportarPregacao.tsx, arquivos.ts   tela de importar e leitura de PDF, Word e texto no aparelho
  src/CriarPregacao.tsx                 pedido de rascunho pelo tema
  src/Mural.tsx                         avisos, agenda e a página de cada departamento
  src/Site.tsx, SiteBlocos.tsx, SiteTexto.tsx, site.css   o site da igreja, os blocos e a marca (logotipo e nome)
  src/temas.ts                          cores de cada tema e o ajuste de contraste
  src/PainelSite.tsx, EditorPagina.tsx, CamposDoBloco.tsx   o painel do site e o editor com prévia
  src/modelosDoSite.ts                  blocos novos e modelos de página
  src/Igreja.tsx                        a igreja: convites, aprovação, pessoas, funções, congregações e departamentos
  public/lembretes-sw.js   mostra os lembretes com o app fechado
  src/EditorMensagem.tsx, CartaoTopico.tsx, ListaMensagens.tsx
  src/ModoPregacao.tsx, cronometro.ts   tela do púlpito e tempo
  src/PainelBiblia.tsx, biblia.ts       a Bíblia, como tela e como gaveta do púlpito, e leitura de referências
  src/EstudoVersiculo.tsx, estudo.ts    estudo do versículo, original, busca por palavra
  src/TelaPanorama.tsx, cronograma.ts   o panorama em etapas, nas duas ordens, com andamento e datas
  src/Hinos.tsx, letras.ts   hinários da igreja, colar o hinário inteiro: busca, letra em estrofes e coro, e o hino no telão
  src/LicaoDaSemana.tsx, ApoioDaLicao.tsx   a lição para os alunos e o material de apoio do professor (IA)
  src/Escola.tsx, ImportarRevista.tsx, Licao.tsx, revistas.ts   Escola Bíblica: separa a revista em lições e mostra a aula
  src/referencias.ts   acha as passagens no texto da lição ("Jo 3.16", "Gn 12.1-3; 15.6")
  src/TelaMapas.tsx, MapaDoLivro.tsx, mapas.ts   Mapas da Bíblia, uma página por livro
  src/VersaoNova.tsx  aviso de versão nova, com o botão de atualizar
  src/Telao.tsx, ControleTelao.tsx      tela do projetor e o controle dela no púlpito
  src/fluxo.ts        recebe os avisos ao vivo e se reconecta sozinho
  public/biblia/      texto bíblico, um JSON por livro
  public/estudo/      outras Bíblias, original, léxico e passagens ligadas (gerados; não edite à mão)
scripts/gerar-cenarios.py               desenha os fundos de public/fundos (Python com numpy, scipy e pillow)
scripts/importar-biblia.mjs             gera public/biblia a partir do arquivo do eBible
scripts/gerar-estudo.py                 gera public/estudo (Python com numpy; as fontes estão no começo do arquivo)
```

**Tabelas:** `explicacoes` (uma por versículo, comum a todas as contas); `usuarios` 1:1 `planos_estudo`, 1:N `revistas` (1:N `licoes`), `sessoes_login`, `mensagens`, `marcacoes`, `compromissos` e `inscricoes_push` (um por aparelho); `mensagens` 1:N `topicos` e `slides` (com `ordem` única por mensagem; o slide pode apontar um tópico), 1:N `compromissos` e 1:N `sessoes_projecao` (uma ativa por usuário).

| Rota | |
| --- | --- |
| `GET /api/conta` · `POST /api/conta` | quem está conectado (público), criar conta |
| `POST /api/conta/entrar` · `POST /api/conta/sair` · `PUT /api/conta/senha` | entrar, sair, trocar senha |
| `GET /api/mensagens?busca=` · `POST /api/mensagens` | listar e criar |
| `GET · PATCH · DELETE /api/mensagens/:id` | ler (com tópicos), editar, excluir |
| `POST /api/mensagens/:id/topicos` | adicionar no fim |
| `PUT /api/mensagens/:id/topicos/ordem` | reordenar: `{ "ids": [...] }` com todos os tópicos |
| `PATCH · DELETE /api/topicos/:id` | editar, excluir |
| `GET · POST · PUT · DELETE /api/projecao` | ler, iniciar (`{ "mensagem_id" }`), mudar o que o telão mostra, encerrar |
| `GET · POST /api/explicacoes/:livro/:capitulo/:versiculo` | explicação guardada, pedir à IA |
| `GET /api/projecao/eventos` | avisos ao vivo para quem prega |
| `POST /api/telao/parear` | para quem entrou: troca o código de 6 números pelo `id` da projeção |
| `GET /api/telao/:id` · `GET /api/telao/:id/eventos` · `POST /api/telao/:id/pulso` | para quem entrou: slide atual, avisos ao vivo, sinal de vida |
| `POST /api/mensagens/importar` | cria mensagem, tópicos e slides: `{ "texto", "com_ia" }` |
| `POST /api/mensagens/criar-pelo-tema` | pede à IA um rascunho: `{ "tema", "texto", "publico", "objetivo", "minutos" }` |
| `POST /api/mensagens/:id/slides` · `PUT /api/mensagens/:id/slides/ordem` | adicionar slide, reordenar |
| `POST /api/mensagens/:id/slides/rascunho` | troca todos os slides: `{ "com_ia": true }` ou `false` |
| `PATCH · DELETE /api/slides/:id` | editar, excluir |
| `GET · POST /api/agenda` · `PUT · DELETE /api/agenda/:id` | compromissos |
| `PUT · DELETE /api/lembretes/aparelho` · `POST /api/lembretes/teste` | ligar e desligar lembretes no aparelho, enviar teste |
| `GET · POST /api/revistas` · `PATCH · DELETE /api/revistas/:id` | revistas com o resumo das lições, criar com lições, editar, excluir |
| `POST /api/revistas/:id/licoes` · `GET · PATCH · DELETE /api/licoes/:id` | juntar lições, ler com o texto, editar, excluir |
| `GET · PUT /api/plano-estudo` | cronograma e andamento do panorama |
| `GET · PATCH /api/igreja` | a igreja da pessoa, com congregações (o código só para quem aprova) e departamentos; renomear |
| `POST /api/igreja/congregacoes` · `PATCH · DELETE /api/congregacoes/:id` · `POST /api/congregacoes/:id/convite` | congregações e troca do código |
| `POST /api/igreja/departamentos` · `PATCH · DELETE /api/departamentos/:id` | departamentos |
| `GET /api/pessoas` · `PATCH · DELETE /api/pessoas/:id` | pessoas do cadastro que a pessoa cuida; aprovar, cargo, departamentos, transferir, suspender; recusar pedido |
| `GET · PUT /api/conta/ficha` · `GET /api/conta/dados` · `DELETE /api/conta` | a própria ficha (com o aceite do termo), cópia dos dados, excluir a conta (com a senha) |
| `GET /api/financas` · `GET /api/caixas/:id?mes=AAAA-MM` · `GET /api/caixas/:id/resumo` | caixas visíveis, extrato do mês, resumo dos meses aprovados |
| `GET /api/financas/consolidado?mes=AAAA-MM&congregacao=` | a soma dos caixas: o dirigente vê a dele; sem `congregacao`, a igreja toda (tesouraria geral e presidente) |
| `GET /api/financas/relatorio?de=&ate=&onde=&lugar=&lista=1` | um período (até um ano) de um caixa, de uma congregação ou da igreja toda, dentro do que a pessoa confere |
| `GET /api/caixas/:id/contribuintes` · `GET /api/financas/minhas-contribuicoes?ano=` | os nomes para o tesoureiro escolher; o que a própria pessoa contribuiu no ano |
| `POST /api/caixas/:id/lancamentos` · `/repasses` · `/contas-fixas` · `POST /api/lancamentos/:id/estorno` | só o tesoureiro do caixa |
| `POST /api/caixas/:id/fechamentos/:mes` · `/aprovacao` · `/reabertura` | o tesoureiro fecha; o dirigente aprova; reabrir pede justificativa |
| `POST /api/caixas/:id/depositos` · `/contas-a-pagar` · `PUT · DELETE /api/contas-a-pagar/:id` · `POST …/decisao` · `…/pagamento` | tesouraria: banco e dinheiro; conta lançada e paga pelo tesoureiro, aprovada pelo dirigente |
| `GET /api/lancamentos/:id/comprovante` | foto ou PDF do comprovante, para a liderança do caixa |
| `PUT /api/pessoas/:id/ficha` · `PUT /api/igreja/termo` | a secretaria corrige a ficha; o pastor presidente troca o termo |
| `POST /api/pessoas/:id/funcoes` · `DELETE /api/funcoes/:id` | dar e tirar funções (`{ "funcao", "congregacao_id", "departamento_id" }`) |
| `POST /api/igreja/presidencia` · `GET /api/igreja/auditoria` | passar a presidência; histórico de mudanças (pastor presidente) |
| `GET · POST /api/mural` · `DELETE /api/mural/:id` | avisos e eventos que a pessoa vê (`?departamento=`) e onde pode publicar; publicar, apagar |
| `GET /api/departamentos/:id` | página do departamento; as pessoas só para a liderança |
| `PUT /api/conta/nome` | mudar o próprio nome |
| `GET /api/site` · `/site/logo` · `/site/inicio` · `/site/paginas/:slug` · `/site/noticias[/:slug]` · `/site/imagens/:id` | o site da igreja, sem login |
| `/api/igreja/paginas` · `/api/igreja/imagens` · `PUT /api/igreja/aparencia` | o CMS do site (pastor presidente) |
| `PUT /api/igreja/site` · `PUT /api/igreja/logo` | editar o site e o logotipo (pastor presidente) |
| `GET /api/recursos` | se a IA está ligada e a chave pública dos lembretes |
| `GET /api/marcacoes` · `GET /api/marcacoes/:livro/:capitulo` | todos os destaques, os do capítulo |
| `PUT · DELETE /api/marcacoes/:livro/:capitulo/:versiculo` | destacar (`{ "cor": "amarelo" }`, `verde` ou `rosa`), tirar |

## Igrejas, cargos e funções

- **Igreja (sede) → congregações → pessoas.** Os departamentos são da igreja; cada pessoa participa deles na própria
  congregação. Uma igreja nunca vê nada de outra, mesmo no mesmo servidor.
- **Cargo e acesso são coisas separadas.** O cargo (Pastor, Presbítero, Diácono, Membro...) fica na ficha e não abre nada.
  O que abre são as funções, cada uma com o seu alcance (regras em `api/src/acessos.ts`, testes em `api/test/acessos.test.ts`):
  - igreja toda: **pastor presidente** (tudo: congregações, departamentos, site, nomeações, histórico), **secretaria geral**
    (cadastro de todas as congregações: aprova, transfere), **tesouraria geral** (lança na tesouraria da sede e confere todos os caixas);
  - uma congregação: **dirigente** (o pastor congregacional ou o responsável pelo templo sede: aprova entradas, nomeia a
    liderança dela, publica), **secretário** (cadastro e convites, sem aprovar), **pregador** (mensagens, slides, telão,
    Escola Bíblica e explicações por IA), **tesoureiro da congregação** (dízimos, ofertas, despesas e contas a pagar), **recepção** (visitantes e presença),
    **equipe de oração** (pedidos reservados);
  - um departamento numa congregação: **líder** (publica no departamento e vê quem participa) e **tesoureiro**.
  - Sem função, a pessoa usa a Bíblia, o panorama, o estudo, os destaques e a igreja.
- Ninguém muda o próprio cargo nem as próprias funções. Quem dirige ou tem função geral só o pastor presidente muda. A
  presidência só passa por transferência feita pelo presidente. Um dirigente por congregação; um tesoureiro por departamento
  em cada congregação. Fora do alcance, a pessoa recebe "não encontrado", como se o registro não existisse.
- Transferir de congregação tira as funções da congregação antiga. Nomeações, aprovações, cargos, transferências e
  suspensões ficam no histórico.
- **Ficha do membro** (`api/src/fichas.ts`, testes em `api/test/fichas.test.ts`): faz parte do pedido de entrada, no mesmo
  formulário que cria a conta (`TelaCadastro`, em `web/src/Conta.tsx`). O código de convite é conferido antes, em
  `POST /api/conta/convite`, e traz a congregação e o termo. A pessoa nova preenche nome completo, celular, endereço com CEP e aceita o termo de consentimento; nascimento, estado civil, conversão,
  batismo, membresia e forma de recepção são opcionais. O pedido de entrada só é aprovado com a ficha preenchida. Quem já
  foi aceito faz login e entra direto: sem a ficha, ou com o termo trocado, o início só mostra um lembrete.
- Quem vê os contatos: secretaria e dirigente da congregação (e o cadastro geral) veem tudo; o líder vê nome e celular de
  quem participa do departamento; os outros, nada. A secretaria corrige fichas, e o histórico guarda só o nome dos campos.
- **Encerrar membresia** pede o motivo (transferido, desligado, falecido, a pedido, outro): a pessoa deixa de entrar e perde as
  funções, e a ficha fica no rol. Pode ser reativada. A pessoa baixa os próprios dados e pode excluir a conta (LGPD).
- **Finanças** (`api/src/financas.ts`, testes em `api/test/financas.test.ts`): um caixa por departamento em cada
  congregação. Só o tesoureiro do caixa lança; saída exige comprovante (a foto é reduzida no aparelho, até 650 KB);
  nada se apaga, e o erro se corrige com estorno. Repasse entre caixas registra as duas pontas. O tesoureiro fecha o mês
  (em ordem, e o mês trava) e o dirigente aprova, sem ser quem fechou; reabrir pede justificativa e fica no histórico.
  Líder, dirigente, tesouraria geral e presidente conferem o extrato; o membro do departamento vê só o resumo dos meses
  aprovados. Contas fixas lembram o que falta pagar no mês. Valores em centavos, saldo calculado no servidor. Congregação
  ou departamento com lançamentos não pode ser apagado.
- **Tesouraria da igreja** (o caixa sem departamento; testes em `api/test/tesouraria.test.ts`): uma por congregação, com
  categorias próprias. Só a veem o tesoureiro da congregação, o dirigente, a tesouraria geral e o presidente; membros e
  departamentos, não. Dinheiro em mãos e banco (Pix, cartão, transferência) têm saldos separados; depósito e saque não contam
  como entrada nem saída. Conta a pagar: o tesoureiro lança, o dirigente ou o presidente aprova (nunca quem lançou), e só então
  ela é paga, com comprovante. A que repete cria a do mês seguinte no pagamento; estornar o pagamento a reabre.
- **Consolidado e prestação de contas** (`web/src/Consolidado.tsx`): a soma dos caixas no mês, da congregação (dirigente)
  ou da igreja toda (tesouraria geral e presidente). Repasse entre caixas da mesma soma não conta como entrada nem saída.
  O documento do caixa ou do consolidado sai em PDF pela janela de impressão e avisa quando ainda falta aprovação.
- **Relatórios das finanças** (`web/src/RelatoriosFinancas.tsx`, testes em `api/test/relatorios.test.ts`): resumo do mês e do
  ano comparados com o período anterior (o que está em curso, até o mesmo dia), extrato por período, por categoria, e entradas
  com ou sem as descrições. Todos imprimem e baixam em planilha (CSV). Estorno desconta; repasse de dentro da soma, depósito e
  saque não contam, a não ser no extrato só do banco ou só do dinheiro.
- **Contribuições por pessoa** (testes em `api/test/contribuicoes.test.ts`): dízimo, oferta, campanha, doação ou contribuição
  pode levar o nome de uma pessoa ativa da congregação do caixa. O nome só aparece para o tesoureiro daquele caixa, a tesouraria
  geral, o presidente e a própria pessoa (tela Minhas contribuições e cópia dos dados). Dirigente e líder conferem o valor,
  sem o nome e sem o comprovante, que o revelaria. O estorno leva o mesmo nome. Quem exclui a conta deixa o valor sem nome.
- **Menu e acesso** (`web/src/menu.ts`, testes em `web/test/menu.test.ts`): um mapa só diz quais áreas e páginas existem e quem
  pode abrir cada uma. Dele saem o menu lateral com submenus, a barra do celular e o bloqueio de quem digita o endereço. O que
  a pessoa não pode abrir não aparece. Quem protege os dados continua sendo o servidor (`api/src/acessos.ts`): ao mudar uma
  regra, mude nos dois. Os números ao lado do menu são o que espera por aquela pessoa.
- **Relatórios** do cadastro (Secretaria → Pessoas e Listas e aniversários): busca por nome, e-mail ou celular; aniversariantes do mês; rol de membros para imprimir
  ou baixar em planilha (CSV); lista de assinatura.
- **Entrada:** a primeira conta do servidor cria a igreja. As outras usam o código de convite da congregação (ou o link
  `/?convite=CÓDIGO`) e esperam a aprovação. Recusar apaga o pedido; suspender corta o acesso na hora, sem apagar nada.
- **Outra igreja no mesmo servidor:** `npm run igreja -- "Nome da igreja"` mostra um código de uso único para a administração dela.
- Quem já usava o app antes disto entra em "Minha igreja": a conta mais antiga vira o pastor presidente e as outras ficam
  como pregadores. Na migração 014, os níveis antigos viram funções: administração → presidente (a mais antiga) ou
  secretaria geral; pastor → dirigente da congregação (o mais antigo) ou secretário; líder → líder no departamento.
- As pregações, os destaques e o cronograma continuam pessoais.
- **Avisos e agenda:** o pastor presidente publica para a igreja toda, uma congregação ou um departamento em todas; o
  dirigente, na congregação dele e nos departamentos dela; o líder, no departamento dele, na congregação dele. Cada pessoa vê
  o que é da igreja, da congregação e dos departamentos dela; o dirigente vê tudo da congregação, e o presidente, tudo. Apaga quem
  publicou ou a liderança do lugar. Eventos somem da lista seis horas depois de começar.
- Cada departamento tem uma página com os avisos e a agenda dele; a lista de quem participa (só nomes) é para o presidente,
  o dirigente e o líder, cada um na sua congregação.
- **Visitantes, oração, escalas e presença** (testes em `api/test/convivencia.test.ts`; tudo é por congregação):
  - **Visitantes:** secretaria, dirigente e recepção cadastram, dizem quem cuida e anotam as conversas. Só secretaria e dirigente apagam,
    e o histórico não guarda o nome de quem foi apagado.
  - **Pedidos de oração:** o da congregação, todos dela leem; o reservado e o que chega pelo site, só dirigente, presidente e equipe de
    oração. O nome de quem pediu para não aparecer não sai do servidor, nem para o presidente. O aviso no celular não leva o texto.
  - **Escalas:** a da congregação é da secretaria e do dirigente; a do departamento, do líder. Cada pessoa confirma ou avisa que não pode, e
    quem montou fica sabendo. O lembrete sai 24 horas antes. Mudou o horário, todos confirmam de novo. Transferido ou suspenso sai das próximas.
  - **Presença:** marca-se um nome por vez, para duas pessoas poderem marcar juntas. "Quem faltou" usa as últimas quatro reuniões com lista
    marcada, e o celular só aparece para a secretaria, o dirigente e o líder.
  - **Formulários do site:** o bloco `formulario` (visitante ou oração) está nas páginas `/site/visitante` e `/site/oracao`; `?em=` escolhe a
    congregação. Pedem autorização, têm um campo escondido contra robôs e limite por endereço e por dia. Quem repete o celular não muda o
    cadastro que já existe.
- **Site da igreja (CMS):** quem abre o endereço sem entrar vê o site; ele também abre em `/site`, e a área de membros, em
  `/entrar`. Só o pastor presidente edita, no grupo "Site da igreja" do menu:
  - **Páginas e notícias** são listas de blocos (capa, texto, cartões, galeria, vídeo, PIX...). Salvar guarda o rascunho; os
    visitantes só veem o que foi publicado. A página inicial existe sempre e começa com os trechos do site antigo.
  - **Site pronto:** na primeira vez que o presidente abre o painel, `siteProntas.ts` cria as páginas padrão, uma notícia e
    cinco fotos. O que depende da igreja (liderança, contribuição, fotos) nasce como rascunho. Nada que ela já escreveu é
    trocado, e página apagada não volta sozinha; `POST /api/igreja/paginas/prontas` repõe as que faltam.
  - **Topo** (`TopoDoSite.tsx`): a faixa mostra o próximo culto e os contatos; o menu mostra até seis itens, e o resto vai para "Mais".
  - **Cabeçalho, menu e rodapé** (`PainelMoldura.tsx`) ficam em `igrejas.aparencia`. `menu` e `colunas` nulos querem dizer "monte sozinho"
    (`molduraDoSite.ts`). Cada tela envia só os seus campos, e o que ela salva vai ao ar na hora.
  - **Barra de edição** (`BarraDeEdicao.tsx`): só o presidente vê, no próprio site; leva ao editor do que está na tela.
  - **Exemplo:** `/exemplo` mostra o site de uma igreja inventada, todo preenchido, sem usar o banco (`exemploDoSite.ts`).
  - Quem só visita o site não baixa o app: o `sw.js` é registrado em `Conta.tsx`, para quem entra ou abre a tela de entrar.
  - **Aparência:** 8 temas prontos, com o Assembleia como padrão. As entradas suaves dele estão em `entradas.ts`. A igreja só escolhe o tema; `temas.ts` garante o contraste dos textos.
  - **Site pronto:** `prepararSites` (`cms.ts`) roda ao ligar o servidor e ao criar a igreja. Mudou `siteProntas.ts`? Aumente `VERSAO_DO_SITE`: só as páginas que ninguém editou são trocadas.
  - **Imagens** são reduzidas no aparelho (até 1920 px) e ficam no banco. A tela diz em que páginas cada uma aparece e leva a foto até o editor. A que está em uso não pode ser apagada.
  - **Bloco novo:** acrescente em `esquemasSite.ts`, `api.ts`, `modelosDoSite.ts`, `SiteBlocos.tsx` e `CamposDoBloco.tsx`.
  - Blocos de horários, eventos e contato somem do site enquanto não houver dados; na prévia, dizem o que falta.
- Quem liga as notificações (em Minha igreja → Avisos e agenda) recebe no aparelho cada aviso ou evento novo do seu lugar. Dirigentes e o
  presidente só recebem os de departamento quando participam dele. Quem publicou não recebe.
- O nome é pedido ao criar a conta; quem entrou antes informa no início. O e-mail de quem publica não aparece.

## Login

- Cada conta só vê as próprias mensagens e destaques; o que é de outra pessoa responde 404. Fora `/api/conta`,
  `/api/conta/entrar`, `/api/conta/sair` e `/api/saude`, toda rota responde 401 sem login.
- O login dura 90 dias sem uso e se renova quando o app é usado. Trocar a senha desconecta os outros aparelhos.
- A senha é guardada com scrypt e a sessão num cookie que a página não consegue ler; o banco guarda só o resumo do token.
- Dez senhas erradas em 15 minutos travam aquele e-mail naquele endereço. A contagem fica na memória de um processo só.
- A primeira conta criada assume o que foi feito antes de existir login e cria a igreja.
- O e-mail não é confirmado, e não há envio de e-mail. Quem esqueceu a senha pede um link à secretaria (Pessoas, Abrir, "Esqueceu a
  senha"): vale 24 horas, uma vez, e fica no histórico. Só gera quem poderia dar todas as funções que a pessoa já tem, senão um
  secretário entraria na conta de um pastor. A senha do presidente e a do dono do Púlpito só mudam no servidor, com `npm run senha`.
- O código de convite é da congregação, e não de uma pessoa. O link já o leva (`/?convite=`), e o pedido espera aprovação.

## Telão

- O computador do projetor precisa entrar com uma conta ativa, de qualquer função, e depois digitar o código de quem prega. Sem
  login, `/telao` mostra a tela de entrar. No menu, o item fica em Pregação e ensino.
- O estado fica no servidor (`sessoes_projecao`), e o telão recebe sempre o estado inteiro com um número de versão. Por isso
  uma reconexão, uma recarga ou um aviso fora de ordem não deixam o telão num slide errado.
- O telão recebe só o slide ou, sem slides, título, versículo base e frase-chave do tópico, ou o versículo projetado. Notas, observação, aplicação
  e ilustração não passam por esse caminho.
- O servidor manda um pulso a cada 15 s. Sem pulso por 35 s o telão se reconecta; sem resposta por 40 s o púlpito mostra que
  ele sumiu. Durante a queda, o último slide continua na tela.
- O código vale 12 horas desde a última mudança. Trocar de mensagem mantém o telão pareado.
- Texto editado durante a projeção aparece no telão na próxima troca de slide.
- As conexões ficam na memória de um processo só: rode uma única instância da API.

## Sem internet

- Com conexão, abrir a lista guarda no aparelho todas as mensagens, os destaques e a agenda. A Bíblia inteira (4 MB) vem
  com o app na primeira visita. Em "Conta" aparece o que está guardado.
- Sem servidor dá para abrir o app, ler, editar textos, usar o Modo Pregação e a Bíblia. O que foi editado fica no
  aparelho e é enviado sozinho quando o app estiver aberto e a conexão voltar.
- Precisam do servidor: criar, excluir e reordenar, mexer na agenda, destacar versículos, gerar slides e o telão.
- Se o mesmo campo for editado em dois aparelhos, vale o que chegar por último ao servidor.
- "Sair" apaga as cópias do aparelho. Edições que ainda não foram enviadas ficam e seguem quando a mesma conta entrar.
- Só funciona com HTTPS ou em `localhost`, porque depende do service worker, e não em `npm run dev`.

## Agenda e lembretes

- O servidor confere os lembretes a cada 30 s e envia a todos os aparelhos que os ligaram. Se ele estava desligado na hora,
  envia ao voltar, desde que o compromisso não tenha começado. Com o servidor desligado, nenhum lembrete sai.
- No iPhone e no iPad, só com o app instalado na Tela de Início. Exige HTTPS ou `localhost`.
- A notificação passa pelo serviço do navegador (Google, Apple, Mozilla ou Microsoft), com o conteúdo cifrado.
- As chaves que assinam os envios são criadas sozinhas e ficam em `configuracoes`. Apagá-las desliga todos os aparelhos.

## Slides e IA

- Um tópico com slides aparece no telão pelo primeiro deles; "Próximo slide" passa aos outros. Sem slides, nada muda.
- "Criar pelos tópicos" não usa IA. "Criar com IA" só aparece com `ANTHROPIC_API_KEY` em `api/.env`:
  crie a chave em https://platform.claude.com (o uso é cobrado à parte) e reinicie o servidor.
- O modelo é o `claude-opus-5-5`, ou o que estiver em `IA_MODELO`. Limite de 20 rascunhos por hora por conta.
- A IA recebe título, texto base e tópicos. As notas e o e-mail da conta não são enviados.
- Se um filtro de segurança barrar o pedido por engano, a Anthropic tenta outro modelo na mesma chamada (`fallbacks`).

## Exportar

Na mensagem, em "Levar para fora", toque em "Exportar". Tudo é montado no aparelho (`web/src/exportacao.ts`), funciona sem
internet e não envia nada.

- **Esboço:** impressão ou PDF, pela janela de impressão do aparelho, e Word. As notas só entram se a pessoa marcar.
- **Slides:** PowerPoint com texto editável e os fundos do telão, ou só o texto, um slide por bloco. As notas nunca entram.
- No celular abre a janela de compartilhar; no computador, baixa.

### Holyrics (planejado, não feito)

Hoje os slides podem ser levados pelos arquivos acima. Para mandar ao vivo, o [API Server](https://github.com/holyrics/API-Server)
do Holyrics aceita comandos por HTTP, com um token criado nele. O que foi levantado na documentação:

- `ShowVerse` mostra um versículo pela referência; `ShowQuickPresentation` mostra texto avulso.
- Na rede local a conexão é sem HTTPS, e o navegador impede um app em HTTPS de chamá-la. Os caminhos são o serviço do
  próprio Holyrics na internet (`api.holyrics.com.br`, com chave) chamado pela nossa API, ou um programa pequeno no
  computador do projetor.
- O token teria de ficar guardado no servidor, por conta, e nunca no aparelho.
- O ponto de encaixe é `publicar`, em `api/src/app.ts`, por onde passa toda troca do telão.

## Criar pelo tema

- Só funciona com `ANTHROPIC_API_KEY`. A pessoa informa tema ou texto bíblico, público, objetivo e tempo, e recebe uma mensagem
  com introdução, pontos, conclusão e slides. Conta no mesmo limite por hora dos slides com IA.
- A IA indica as passagens por livro, capítulo e versículo; o servidor busca o texto em `web/public/biblia` e descarta a passagem
  que não existe. O que ela escreve em volta não é conferido: a tela e as notas avisam que é um rascunho.
- O pedido fica nas notas do primeiro tópico.

## Hinos

- Os hinários são da igreja toda (`api/src/hinos.ts`, migração 021). Todos leem; cadastram e corrigem o presidente, os
  dirigentes e o operador de mídia (`cuidaDosHinos`, migração 022). O telão (`/projecao`) é de quem prepara e da mídia
  (`projeta`); a mídia não abre mensagens, cadastro nem finanças.
- O app não traz letras. A igreja cadastra hino por hino ou usa "Colar o hinário inteiro": escolhe o PDF (ou cola o texto)
  e confere antes de salvar. O arquivo é lido no aparelho (`lerLinhas`, em `arquivos.ts`, que guarda as linhas);
  `separarHinario` acha os hinos pelo número e título na mesma linha, escolhendo a sequência que sobe de um em um, para
  não confundir "2 Cristo..." (estrofe) com "2. TÍTULO". Número escrito errado no texto (um 442 no meio dos 500) é
  acertado pela ordem e aparece na conferência. Testado com um PDF da Harpa de 640 hinos: todos separados.
- O coro em MAIÚSCULAS, sem a palavra "Coro", também é reconhecido. As iniciais do autor no fim ("J.R.") saem.
- Os hinos vão ao servidor em partes de até 100 (`POST /hinarios/:id/lote`); se uma parte falha, a tela diz quantos
  ficaram salvos, e salvar de novo completa sem duplicar.
- A letra é guardada como foi colada. `web/src/letras.ts` separa as estrofes pela linha em branco, tira os números delas
  e reconhece o coro pela palavra "Coro" (ou "Refrão"), sozinha na linha ou seguida de dois-pontos. Coro escrito uma vez
  volta depois de cada estrofe no telão.
- A busca (número, título, trecho da letra, sem acento) é feita no aparelho: o hinário inteiro vem numa leitura.
- No hino, quem prega tem "Mostrar no telão". A projeção pode começar sem mensagem (`sessoes_projecao.mensagem_id` vazio);
  se a pregação já está no telão, o hino entra na mesma projeção e o projetor continua conectado. Setas e Page Up/Down
  passam as estrofes, para funcionar com passador de slides.

## Escola Bíblica: lição da semana e material de apoio

- O professor marca "Mostrar para a congregação" na revista (`revistas.compartilhada`, começa desligado). As pessoas aprovadas da
  congregação dele veem em `/licao-da-semana` só título, data, leitura e texto áureo das lições com data. O texto é da editora, e
  as notas e o apoio são do professor: `licoesDaCongregacao`, em `api/src/escola.ts`, é a única saída e não lê esses campos.
- A lição da vez é a de hoje ou a próxima. Quando a última data passa, a revista sai da página.
- "Material de apoio" (resumo, contexto, perguntas e aplicações) usa IA: só com `ANTHROPIC_API_KEY`, no mesmo limite de 20 por
  hora. Vão para a IA título, leitura, texto áureo e texto da lição; as notas não. O resultado fica em `licoes.apoio`, e
  "Escrever de novo" faz outro pedido, que também é cobrado.

## Importar pregação

- Aceita texto colado, PDF, Word (.docx) e .txt, até 80 mil letras. O arquivo é lido no aparelho; só o texto vai ao servidor.
- Com IA, o texto inteiro segue para a Anthropic, e a tela avisa antes. Ela só indica em que campo entra cada trecho numerado;
  o servidor copia o trecho original. Títulos, frases-chave e slides podem ter palavras dela.
- Uma referência com números que não estão no texto é descartada. O que não foi classificado vai para as notas, e o texto
  original fica em `mensagens.texto_original`.
- Sem IA, separa por títulos (numerados, em maiúsculas, "Introdução", "Conclusão") e por "Aplicação:" e "Ilustração:".
- Não lê fotos, páginas escaneadas, PDF com senha nem .doc antigo. Os rascunhos por hora são os mesmos dos slides com IA.

- "Ver o original" guarda o texto como veio, com "Importar de novo" para refazer a divisão numa mensagem nova.

## Visual

- Títulos em Archivo e texto em Atkinson Hyperlegible, as duas servidas pelo próprio app. Cores em variáveis no começo de `estilo.css`.
- O app segue o tema claro ou escuro do aparelho. O púlpito começa escuro, e a escolha fica em Ajustes.
- Os oito cenários são próprios, gerados por script. O véu de cada `.fundo-*` mantém pelo menos 4:1 de contraste nos textos grandes.

## Bíblia

Bíblia Livre, © 2018 Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil
(`web/public/biblia/LICENCA.txt`). O crédito aparece no fim de cada capítulo e precisa continuar lá.

Também estão no app, com os créditos em `web/public/estudo/LICENCA.txt`:

- **Nova Bíblia Viva** (Biblica® Open Nova Bíblia Viva 2007): CC BY-SA 4.0. O aviso de direitos da Biblica precisa
  continuar no app.
- **Almeida atualizada (JFAAL)**: CC BY 3.0 BR, feita pelo autor principalmente com IA a partir da Almeida de 1911. Em 49
  versículos com defeito entrou a Bíblia Livre. A leitura avisa para conferir antes de pregar, porque a comparação
  automática não pega erros de sentido.
- **Original hebraico e grego** com transliteração, número de Strong e léxico: STEP Bible, CC BY 4.0. O grego é o do Texto
  Recebido, a base da King James e da Bíblia Livre.
- **Passagens ligadas**: OpenBible.info, CC BY, as 12 mais votadas de cada versículo.

As **fichas de palavras** (`web/src/verbetes.ts`) mostram o significado acima dos versículos da busca. São textos próprios do
app: o que vem de fora da Bíblia leva marca e fonte, e o resto traz a referência. Para criar outra, acrescente um item em
`fichas`; `web/test/verbetes.test.ts` confere as referências e as fontes. `formas` junta os versículos
da palavra e do plural dela, ou de uma expressão ("reino de deus"); `tambem` só abre a ficha, sem juntar versículos.

A King James em português (BKJ Fiel 1611) é uma tradução moderna da BV Books, com direitos reservados: só entra com
autorização por escrito. Com ela, o texto vira mais uma pasta de JSON e uma opção em `leituras`, em `PainelBiblia.tsx`.

O português embaixo de cada palavra original foi calculado comparando os textos, sem revisão humana. Só aparece quando a
ligação se repete na Bíblia; nos outros casos entra, em itálico, a tradução mais comum dela, ou nada. O app não mostra inglês.

A explicação do versículo usa a mesma chave de IA dos slides e conta no mesmo limite por hora. Ela recebe o versículo, os
vizinhos e as palavras originais, e fica guardada para todas as contas. Para refazer uma, apague a linha em
`explicacoes`.

A Bíblia em português vem com o app. As outras Bíblias e o material de estudo (25 MB) fica no aparelho conforme é aberto, ou inteiro pelo
botão no fim do capítulo.

Qualquer texto pode ser o principal, com outro ao lado (`web/src/versoes.ts`). Todos seguem a numeração da Bíblia Livre, e
`scripts/importar-traducoes.mjs` acerta os capítulos que fogem dela. O telão e a busca usam o texto principal. Só entram
traduções em português de hoje: a Almeida de 1911 e a King James em inglês saíram. `scripts/corrigir-livre.mjs` corrige os erros
de digitação da fonte da Bíblia Livre; rode de novo se ela for baixada outra vez.

A "Tradução Brasileira de 1917" que circula como domínio público é a edição de 2010 da SBB (os Salmos são idênticos), que tem
direitos reservados. Por isso ficou de fora, como a NVI, a ARA e a NVT.

### Panorama

O botão "Panorama", no alto da leitura, abre a visão geral do livro (autor, data, resumo, contexto, divisão, versículos, Jesus no
livro e ideias para pregar). O menu "Panorama" tem tudo, em etapas (um livro com os seus temas, ou só temas) e em duas ordens, a da
Bíblia e a dos fatos (`etapas` e `ordens` no arquivo). O conteúdo está em `web/public/biblia/panorama.json` e pode ser editado
direto. As ilustrações são próprias, em SVG, em `web/src/figuras.tsx`, ligadas pelo `id` do quadro. `web/test/panorama.test.ts` confere se as referências existem. Foi escrito para este app com ajuda de IA, sem revisão
de um teólogo. Não copie para ele textos de e-books ou Bíblias de estudo.

### Panorama do e-book

O e-book "Panorama Bíblico" (Thiago Jeremias), comprado pela igreja, também **não vai para o repositório**. Fica em
`api/material/panorama` e o servidor entrega em `/api/panorama-pdf/`, só a quem entrou e foi aprovado. Com a pasta, o
panorama mostra o conteúdo do e-book: o topo da página de cada livro como imagem (nome, números, linha do tempo), o texto
(autor, resumo, período histórico, explicação, Jesus no livro, personagens, temas centrais) e as páginas ilustradas, que
ampliam ao tocar. Os quadros escritos para o app aparecem só nos livros em que o e-book não tem ilustração, avisando que
não são do e-book. Sem a pasta, o panorama volta ao texto próprio do app.

Como foi feito: o nome, o e-mail e os números do comprador, impressos em todas as páginas, foram tirados do PDF; as páginas
viraram imagem com o pdf.js; o texto saiu com a posição e o negrito de cada trecho, e uma conferência garante que toda
linha das partes em texto está na saída. Os scripts ficam em `api/material/panorama-ferramentas`, também fora do git.
Em outro servidor, copie as duas pastas à mão.

Com o e-book, cada etapa vira um estudo guiado (`EtapaGuiada.tsx`): passos numerados (introdução,
conheça o livro, entenda a história, ilustrações, leia na Bíblia, revise com o mapa). As referências do texto, como
"(Lv 19:2)" ou "(cap. 1–2)", viram botões que abrem a Bíblia (`referenciasDoPanorama.ts`; abreviação sem versículo não
conta, para "Os 12 apóstolos" não abrir Oseias). Quem prepara a aula pode mostrar qualquer página no telão: o conteúdo
`imagem` da projeção leva só o nome do arquivo, e o telão monta o endereço em `/api/panorama-pdf/`. No fim da etapa,
"Marcar e ir para…" segue direto para a próxima, e a tela inicial explica como estudar e destaca onde continuar.

### Mapas da Bíblia

O material foi comprado pela igreja e **não vai para o repositório**. Fica em `api/material/mapas` (ou na pasta de `PASTA_MATERIAL`):
`mapas.json` com o texto, uma figura por livro e `mapas.pdf`, o original. O servidor só entrega a quem entrou e foi aprovado, em
`/api/mapas/`. Sem a pasta, o app funciona igual, sem os mapas. Em outro servidor, copie a pasta à mão.

### Púlpito Pronto

Coleção particular de esboços, em `/pulpito`. Fica em `api/material/pulpito/pulpito.json`, **fora do repositório**, e abre só para a conta
cujo e-mail está em `PULPITO_DONO`, no `.env` do servidor. É a conta que decide, e não a função: para os outros, inclusive o presidente,
o menu não aparece e a API responde 404. Sem o arquivo ou sem o e-mail, a coleção não existe para ninguém. O aparelho guarda uma cópia
para abrir sem internet, que sai junto com a conta. "Usar este esboço" (`api/src/pulpito.ts`) cria uma mensagem comum, com o texto como
está, e anota em `mensagens.esboco` de onde ela veio. O que a pessoa marca, troca e escreve no plano, no mês
e em cada esboço fica em `pulpito_anotacoes`, uma linha por chave (`s2027-01-03`, `m2027-01`, `e0001`), e cada envio muda só os seus campos. Os testes usam texto inventado: nunca copie esboços para o repositório.

### Geografia Bíblica 3D

Biblioteca particular, em `/geografia`. Os livros foram comprados pelo dono do sistema, e a editora proíbe compartilhar: ficam em
`api/material/geografia`, **fora do repositório**, e abrem só para a conta do `PULPITO_DONO`. Para os outros, inclusive o presidente, o menu
não aparece e a API responde 404. `livros.json` tem os títulos, o número de páginas e o sumário; cada livro é uma pasta com `1.webp`, `2.webp`…,
as miniaturas `m1.webp`… e `capa.webp`. As páginas não ficam guardadas para uso sem internet. `videos.json` lista as aulas
(`videos.py` escreve o arquivo): elas tocam em `/geografia/videos` pelo YouTube, sem cópia, e os endereços também não vão para o repositório. Para somar um livro, ponha o PDF ("17 Nome.pdf")
com os outros e rode, em `api/material/geografia-ferramentas`, `node converter.mjs <pasta>` e depois `python montar.py <pasta>`,
que também copia o PDF (`NN/livro.pdf`) para o botão "Ver PDF".

### Estudo aprofundado

Cinco páginas por livro, em `/panorama/aprofundar/GEN`, com o convite no fim do mapa do livro. O texto é próprio do app e vai no
repositório: `web/public/estudo/aprofundar/{ID}.json`, com os tipos em `web/src/aprofundar.ts`. Para somar um livro, crie o
arquivo e ponha o ID em `COM_ESTUDO`. Regras do conteúdo: cada fato da Bíblia leva a referência; o versículo citado é só a
referência, e a tela busca o texto na Bíblia Livre; o que vem de fora fica numa nota marcada (Tradição, Em debate ou Fora da
Bíblia), com fonte aberta e lida. Nada de diálogo, cena ou detalhe que o texto não traz. As ilustrações são SVG
feitos por código em `web/desenhos` (`node web/desenhos/gerar.mjs`), sempre a partir da passagem. `web/test/aprofundar.test.ts` confere
as referências, as fontes e os mapas.

### Árvore genealógica de Jesus

`/panorama/genealogia` (`TelaGenealogia.tsx`, `genealogia.ts`) vai de Adão a Jesus e, a partir de Davi, em dois ramos: o de José
(Mateus 1, por Salomão) e o de Maria (Lucas 3, por Natã). O conteúdo está em `web/public/estudo/genealogia.json`, com as mesmas
regras do estudo aprofundado, e usa a mesma moldura de páginas (`FolhasDoEstudo`). Que Lucas 3 seja a família de Maria é uma
interpretação: a página 8 diz isso, e a frase não pode sair. `web/test/genealogia.test.ts` tira os nomes de Lucas 3, Mateus 1 e
1 Crônicas 3 da Bíblia do app e compara com a árvore. As páginas do e-book aparecem no fim quando o material está no servidor.

### Livro de estudos

`/panorama/livro` (`TelaLivroDeEstudos.tsx`, `livroDeEstudos.ts`) junta o e-book, os mapas e os estudos em um livro só, na ordem dos
fatos. O índice segue `ordens.fatos` do `panorama.json`; um período só abre quando entra em `CAPITULOS`, com o arquivo em
`web/public/estudo/livro/<id>.json`. As regras do texto são as do estudo aprofundado, e cada página diz de que livro são os números
entre parênteses (`livro`).

O texto e as páginas do e-book **não** ficam no repositório: os blocos `ebook` e `ebook-texto` só apontam para o material do servidor,
e somem quando ele não está lá. `web/test/livroDeEstudos.test.ts` tem a lista do que cada período precisa aproveitar, para nada se
perder na união; ao criar um capítulo, acrescente a lista dele.

## Histórico e séries

A série é um nome na mensagem (`mensagens.serie`); a ordem vem das datas na agenda. O histórico é a própria agenda: o que
passou da data conta como pregado. As regras estão em `web/src/historico.ts`. Ao marcar uma mensagem num lugar onde ela já
foi pregada, o formulário avisa.

## Antes de publicar

- Use HTTPS: instalar em tablet ou celular exige, e com `NODE_ENV=production` o login só funciona com ele.
- A primeira conta cria a igreja e fica com a presidência. Ela pede o código de instalação, mostrado no registro do servidor ao ligar (ou definido em `CODIGO_INSTALACAO`). Depois, só entra quem tem código de convite.
- Atrás de nginx ou de uma hospedagem, defina `PROXIES` (em geral `1`) para o limite de tentativas distinguir os endereços.
- Por padrão a API só escuta em `127.0.0.1`; mude com `HOST`.
- O proxy não pode segurar `/api/telao/:id/eventos` e `/api/projecao/eventos`, nem fechá-los antes de 30 s sem dados.

## Segurança da conta e do site

- **Entrada em duas etapas** (`api/src/duasEtapas.ts`, tela `/conta/seguranca`): o número de seis dígitos dos aplicativos
  autenticadores (RFC 6238), sem serviço de fora. Cada número vale uma vez. Há 8 códigos de reserva, guardados só como resumo.
  O relógio do servidor precisa estar certo.
- `POST /conta/entrar` responde **428** quando a senha está certa e falta o código. São no máximo 10 códigos por conta a cada 15 minutos.
- O link de senha nova não desliga as duas etapas. Quem perdeu o celular e os códigos pede ao pastor presidente (Pessoas);
  o próprio presidente usa `npm run senha` no servidor. Tudo fica no histórico.
- **Aparelhos conectados**: guarda só o nome ("Chrome no Windows") e as datas, sem o endereço de rede.
- **Versões do site** (`site_versoes`): cada publicação guarda uma cópia, até 30 por página. Abrir uma versão só a põe no
  editor. Imagem apagada depois sai da versão antiga.
- **Cabeçalhos** (`POLITICA`, em `api/src/app.ts`): a página só carrega o que vem do próprio servidor, mais os quadros do
  Google Maps e do YouTube. Um serviço novo de fora precisa entrar ali, senão o navegador barra.

## Velocidade

- `web/compactar.mjs` roda no fim da montagem e deixa um `.gz` ao lado de cada arquivo de texto; `api/src/compactar.ts` entrega
  essa cópia e compacta as respostas grandes da API.
- O visitante do site baixa só o site. O app (`web/src/AppComConta.tsx`) é um pedaço à parte, que vem depois do login: tela nova
  de quem entrou é importada lá, e não em `main.tsx`.
- O GitHub confere tipos, testes e montagem a cada envio (`.github/workflows/conferir.yml`).

## Cópia de segurança

No servidor, uma vez, como root: `bash /opt/app-igreja/servidor/instalar.sh`. Ele liga a cópia diária das 3h e cria dois comandos:

- `atualizar-igreja`: copia o banco, baixa a versão nova, monta e reinicia. Para no primeiro erro, sem reiniciar.
- `restaurar-igreja [arquivo]`: põe uma cópia num banco **novo** e mostra as contagens. O banco em uso não é tocado.

As cópias ficam em `/var/backups/app-igreja`: as 14 mais novas e uma por mês, por 12 meses (`copias.ts`). Cada uma é lida de volta antes
de valer (`copia.ts`). Sem cópia há mais de dois dias, o Início do presidente avisa. **Elas ficam no mesmo disco:** use a cópia do
Proxmox em outro disco ou `COPIA_EXTRA` no `.env`. O banco não inclui `api/.env` nem `api/material`: guarde os dois à parte.

### Aviso de queda

`servidor/vigiar.sh` roda **no Proxmox**, fora do container, de 5 em 5 minutos. Avisa se o app cair, se a cópia do dia falhar ou se um disco passar de 90%.
Só avisa do que viu em duas conferências seguidas, lembra uma vez por dia e avisa quando passa. Sem internet ou com o Proxmox desligado, o aviso não sai.
O aviso vai pelo ntfy.sh, num canal de nome sorteado, sem nome de pessoa nem endereço. No terminal do Proxmox:

```bash
pct pull 112 /opt/app-igreja/servidor/vigiar.sh /usr/local/sbin/vigiar-igreja --perms 755
vigiar-igreja instalar 112
vigiar-igreja testar
```

## Endereço com cadeado (HTTPS)

Com um túnel da Cloudflare já existente, acrescente ao `config.yml` dele, antes da última regra, e reinicie o `cloudflared`:

```yaml
  - hostname: igreja.exemplo.com
    service: http://ENDEREÇO-DO-APP:3400
```

Crie o endereço no DNS com `cloudflared tunnel route dns NOME-DO-TÚNEL igreja.exemplo.com`. Em `api/.env`, `PROXIES` diz quem fica na
frente: `loopback` se o túnel roda no mesmo servidor, ou o endereço do servidor do túnel. O cookie de login passa a ser só de HTTPS para
quem entra por ele, e o endereço da rede interna continua funcionando.

## Testar a Fase 5

1. **Duas telas:** inicie a projeção no celular e abra o telão no computador do projetor. Avance com um passador ou com as
   setas: num tópico com mais de um slide, avançar mostra todos antes de ir ao próximo. "F" no telão liga a tela cheia.
2. **Atalhos:** no púlpito, em Ajustes, abra "Teclado e passador de slides" e experimente cada um. O botão de tela preta do
   passador também funciona. Segurar a tecla não dispara vários avanços.
3. **Contraste:** em Ajustes, compare "Escura" e "Preta" com a luz do templo apagada.
4. **Estabilidade:** com tudo ligado, desligue o Wi-Fi do celular e depois o do computador, e religue. O cronômetro não para e
   o telão volta sozinho para o tópico certo.
5. **Exportar:** gere o PDF, o Word e o PowerPoint e abra cada um. Confira que as notas só aparecem se você marcou.

Medido neste computador, com púlpito e telão na mesma máquina: de 9 a 39 ms da tecla à troca no telão; 7 ms no servidor para
avisar 5 telas. Numa rede de verdade, soma-se o tempo do Wi-Fi.

## Testar a Bíblia

1. Em Bíblia, busque "João 3:16" e depois uma palavra, como "perdoar". Entre aspas, a busca é pela frase exata.
2. Troque o texto para "Nova Bíblia Viva" e "Com o original".
3. Toque num versículo e em "Estudar" (em telas largas, o estudo já aparece ao lado). Toque numa palavra original e numa
   passagem ligada; "Voltar a" devolve você ao versículo de onde saiu.
4. Toque em "Criar mensagem com este texto". No púlpito, abra a Bíblia e confira que o estudo também está lá.
5. No fim do capítulo, toque em "Baixar", desligue a internet e repita. A explicação por IA é a única parte que pede conexão.

## Testar a importação

1. No início, toque em "Importar pregação", cole um texto com "Introdução", "1. …", "2. …" e "Conclusão" e prepare.
2. Confira os tópicos, o aviso do que ficou em branco, as notas e "Texto original da importação", no fim da página.
3. Repita com um PDF e um Word seus. Com a chave da IA em `api/.env`, compare com "Preparar com IA".

## Testar a Fase 4

Use `npm run build` e `npm start`, em http://localhost:3400. O uso sem internet e os lembretes não funcionam em `npm run dev`.

1. **Sem internet:** abra a lista, espere uns segundos e veja em "Conta" o que está guardado. Pare o servidor e recarregue:
   as mensagens continuam lá. Edite um texto ("Salvo só neste aparelho"), feche, reabra, pregue e procure um versículo.
   Ligue o servidor de novo: em até 30 s a edição chega a ele.
2. **Agenda:** numa mensagem, toque em "Marcar data" e salve. Em "Agenda", toque em "Receber neste aparelho" e aceite: chega
   uma notificação de teste. Marque algo para daqui a 32 minutos com lembrete de 30 e feche o app: o aviso chega em 2 minutos.
3. **Slides:** numa mensagem com tópicos, toque em "Criar slides" e em "Criar pelos tópicos". Mude texto e fundo, adicione,
   mova e exclua slides. Inicie a projeção: o telão acompanha, e "Próximo slide" aparece nos tópicos que têm mais de um.
4. **IA:** ponha a chave em `api/.env`, reinicie e use "Refazer todos" e "Criar com IA".

## Testar a Fase 3

1. Numa mensagem com tópicos, toque em "Pregar", no ícone do telão e em "Iniciar projeção".
2. Em outra janela, entre com uma conta, abra http://localhost:5190/telao e digite o código. O telão mostra o título da mensagem.
3. Avance os tópicos: o telão acompanha. Abra a Bíblia num versículo e toque em "Projetar". "Mostrar tópico" volta.
4. Use "Tela preta" e troque de tópico: o telão continua preto até "Mostrar tópico".
5. Pare o servidor. O telão mantém o slide e, depois de 5 s, mostra "Reconectando…"; o púlpito continua funcionando.
   Troque de tópico e ligue o servidor: o telão vai sozinho para o tópico certo.
6. Recarregue o telão: ele volta sem pedir o código. "Encerrar projeção" o leva de volta à tela do código.

Com dois aparelhos na mesma rede Wi-Fi (só para teste em rede de confiança, porque sem HTTPS a senha passa aberta):

```powershell
npm run build
$env:HOST = "0.0.0.0"; npm start
```

Descubra o IP deste computador com `ipconfig` e abra `http://IP:3400` nos dois. O Windows pode pedir para liberar o
Node.js no firewall. Use o IP também neste computador: o QR Code repete o endereço em que o app foi aberto, e `localhost`
não serve para os outros. Sem HTTPS o app não é instalável e a tela pode apagar sozinha.

## Famílias, documentos e inscrição em eventos

- **Famílias** (`web/src/Familias.tsx`): cada pessoa fica numa só. Crianças entram pelo nome, sem conta. A família muda de
  congregação quando o último cadastrado muda, e é apagada quando não sobra ninguém com cadastro (o nome da criança não fica).
- **Documentos** (`web/src/Documentos.tsx`, `FolhaDoDocumento.tsx`): os textos prontos estão em `modelosDeDocumento.ts` e podem ser
  mudados antes de emitir. O servidor guarda o que saiu impresso e dá o número (`documentos_numeros`), que nunca se repete no ano.
  Um documento errado é cancelado, não apagado. A carteirinha usa a foto do cadastro.
  As medidas da folha são em `cqw` (largura do papel): a prévia e a impressão são o mesmo desenho. Os versículos são comparados
  com a Bíblia do app em `web/test/secretaria.test.ts`.
- **Foto do membro** (`fotosDosMembros.ts`, `FotoDoMembro.tsx`): recortada em 3 por 4 e reduzida no aparelho, fica em `fotos_membros` e
  some com a conta. Só a própria pessoa e quem cuida do cadastro dela veem; o endereço não fica guardado no app sem internet.
  Quem não tem cadastro recebe a foto na hora de imprimir, e ela não é guardada.
- **Eventos** (`web/src/Eventos.tsx`): o evento é uma publicação do mural com uma linha em `eventos_inscricao`. As vagas contam pessoas,
  não inscrições. Quando alguém desiste, quem está na espera entra sozinho (`chamarDaEspera`) e é avisado; o lembrete sai um dia antes.
  Com `no_site`, a página pública é `/site/eventos/<id>`: ela não mostra quem se inscreveu nem quantos são.

## Cadastro sem conta, Escola Bíblica, atas, patrimônio e pregações

- **Sem conta** (`CadastroSemConta.tsx`, `planilha.ts`): `usuarios.email` e `senha_hash` nulos. A secretaria confirma a autorização; `termo_aceito_em` fica nulo até a pessoa criar a conta.
  O link de senha, para quem não tem e-mail, vale 7 dias e cria a conta no mesmo cadastro. A presidência não passa para quem não tem conta.
- **Planilha**: lida no aparelho (.xlsx, .csv ou colada). O que não se entende fica em branco, com aviso. Nome que já está na congregação é pulado.
- **Turmas** (`ebd.ts`, `Ebd.tsx`): montam a secretaria, quem dirige e a função `escola`. O professor vê e faz a chamada só da turma dele. Uma aula por dia e turma.
  Quem sai continua no relatório das aulas em que esteve. Matrícula feita até 7 dias depois da aula conta desde a aula.
- **Atas** (`registros.ts`, `Atas.tsx`): rascunho salvo sozinho; ao fechar ganha número, único por congregação, e não muda. Só quem dirige reabre. Ata com número não se apaga.
- **Patrimônio**: número em sequência na igreja inteira. O bem que sai recebe baixa com motivo. A tesouraria também cuida.
- **Pregações do site** (`pregacoesDoSite.ts`): vídeo do YouTube e áudio tocam na página; outro link abre fora. A página só entra no menu quando há alguma no ar.
- **Editor do site**: função `editor_site`, da igreja inteira. Cuida do site e de mais nada.
- **Termo**: `termoNovo.ts` é só uma sugestão, oferecida em Administração, Termo. Salvar faz todos aceitarem de novo.

Testes: `api/test/registros.test.ts` e `web/test/planilha.test.ts`.

## Agenda única, busca, página da pessoa e resumo

As quatro rotas ficam em `api/src/visaoGeral.ts`. Nada ali abre dados novos: cada parte entra com a regra da página dela.

- **Agenda da igreja** (`/calendario`, `GET /api/agenda-geral?de&ate`): eventos que a pessoa vê no mural, as escalas em que ela está (menos as recusadas), as pregações dela
  e os cultos da semana. Os cultos vêm de "Horários e contatos" do site e são repetidos no aparelho (`calendario.ts`). Um evento ou uma escala com o mesmo nome e hora toma o lugar do culto.
  `/agenda` continua sendo só de quem prega: marcar, lembrete e histórico.
- **Busca** (`Busca.tsx`, `GET /api/busca?q=`): Ctrl K ou o botão no menu. Até 6 de cada tipo, sem diferença de acento. O Púlpito Pronto fica de fora de propósito.
- **Página da pessoa** (`/pessoas/:id`, `PaginaDaPessoa.tsx`): família, presença de 90 dias, turmas, escalas e documentos, para quem cuida do cadastro.
  Contribuições e pedidos de oração não entram: têm regra mais fechada. A edição continua na janela `EditarPessoa`.
- **Resumo** no Início: só pastor presidente (igreja toda) e dirigente (a congregação dele).
- **Nome do app**: `web/public/manifest.webmanifest` traz um nome neutro, e o servidor troca pelo da igreja (`manifestoCom` e `comNomeDoApp`, em `site.ts`).
  O manifesto não entra na cópia do aparelho, para o nome antigo não ficar preso.

Testes: `api/test/visaoGeral.test.ts` e `web/test/calendario.test.ts`.

## Cuidado pastoral, repetição, orçamento e ajuda

Tabelas na migração 035. Testes em `api/test/cuidado.test.ts` e `web/test/cuidadoEPlanejamento.test.ts`.

- **Lembretes** (`lembretes.ts`): a véspera de evento sem inscrição, se quem publicou deixou marcado; e, 48 horas antes, quem montou a
  escala recebe os nomes de quem não confirmou. A véspera de quem está na escala ou inscrito já existia.
- **Evento que se repete** (`web/src/repeticao.ts`): as datas são calculadas no aparelho e gravadas uma a uma, com a mesma `serie`. Até 60.
  Só a primeira data avisa as pessoas. "Apagar datas" tira algumas ou todas.
- **Dias em que não posso** (`indisponibilidades`): quem monta a escala vê antes de escolher. A pessoa não precisa dizer o motivo.
- **Visitas pastorais** (`VisitasPastorais.tsx`): só o pastor presidente e o dirigente daquela congregação.
- **Novos convertidos** (`Convertidos.tsx`): a direção, a secretaria e quem acompanha a pessoa. 14 dias sem anotação viram pendência.
- **Orçamento** (`Orcamento.tsx`, `contasDoOrcamento.ts`): por caixa e ano. A comparação usa os meses que já passaram.
- **Recibo** (`Recibo.tsx`, `extenso.ts`): de um lançamento com nome, para quem contribuiu e para quem cuida do caixa.
- **Ajuda** (`textosDeAjuda.ts`): o que está entre “ ” é nome de botão, e um teste confere que ele existe. Botão novo ou renomeado pede
  acertar o texto. Tela nova ganha uma entrada em `AJUDAS`.

## Problemas contados, chamada sem internet e listas grandes

- **Problemas** (`problemas.ts`, `Problemas.tsx`, `falhas.ts`): "Contar um problema" fica na janela da conta, na Ajuda, em Primeiros passos
  e na tela de erro. As falhas da tela e do servidor são anotadas sozinhas, sem dizer quem usava e sem e-mail, número longo ou o que vem
  depois do "?". A mesma falha soma numa linha e reabre se voltar; as automáticas somem 90 dias depois da última vez.
- **Quem vê** é a conta do e-mail em `SISTEMA_DONO`; sem ele, a do `PULPITO_DONO`; sem nenhum dos dois, o pastor presidente.
- **Presença e chamada** (`chamadas.ts`, `useLista.tsx`): cada toque entra numa fila no aparelho (banco `pregador-chamadas`) e segue
  para o servidor quando há internet. A reunião nova já nasce com o código escolhido no aparelho, e por isso o pedido repetido não cria outra.
  Na Escola Bíblica, se outra pessoa já abriu a chamada do dia, as marcas passam para ela.
- A lista precisa ter sido aberta uma vez com internet naquele aparelho. Corrigir o nome ou a data e apagar pedem internet. Ao sair da
  conta, as cópias com nomes são apagadas; a fila tem só códigos e espera a mesma conta entrar de novo.
- **Listas grandes**: o servidor manda as 60 últimas reuniões de cada lugar, e `/reunioes/todas` traz o resto. Nas telas,
  `useAosPoucos` mostra uma parte e o botão "Mostrar mais"; a busca, a planilha e a impressão usam a lista inteira.

## Testar a chamada sem internet

1. Com `npm run build` e `npm start`, entre no app e abra "Presença" e "Turmas e chamada".
2. Pare o servidor. Toque em "Marcar presença", marque algumas pessoas e recarregue a página: tudo continua lá.
3. Ligue o servidor. Em até 30 segundos aparece "Tudo salvo", sem tocar em nada.

## Testar o login

1. Crie a primeira conta, com o código de instalação que aparece no terminal: as mensagens que você já tinha aparecem nela.
2. Em outro navegador (ou janela anônima), crie outra conta: a lista começa vazia. Abrir nela o endereço de uma mensagem
   da primeira mostra "Esta mensagem não existe mais".
3. Entre com a primeira conta nos dois navegadores e, em um deles, troque a senha em "Conta". No outro, edite uma
   mensagem: o app pede para entrar de novo e depois salva o que você escreveu.
4. Feche o app, rode `npm run senha -- seu@email` e entre com a senha mostrada.

## Testar a Fase 1

1. Crie uma mensagem, preencha texto base e duração; o topo deve mostrar "Salvo".
2. Adicione três tópicos e mude a ordem pela alça e pelas setas. Recarregue: a ordem continua.
3. Pare a API, edite um campo ("Salvo só neste aparelho"), ligue a API de novo: o texto é salvo sozinho.
4. Rode `npm run build` e `npm start`, abra http://localhost:3400 no Chrome e use "Instalar" (aparece o nome da igreja).

## Testar a Fase 2

1. Numa mensagem de 1 minuto com tópicos, toque em "Pregar" e depois no tempo. Ele fica amarelo aos 30 s, laranja aos 48 s
   e vermelho piscando ao passar de 1 min.
2. Recarregue a página: o tópico e o cronômetro continuam de onde estavam.
3. Avance com o botão da direita, com as setas do teclado ou com um passador de slides. Num tópico longo, ele vira "Continuar".
4. Toque no versículo base: a Bíblia abre nele. Toque num versículo para destacar e feche com X, Esc ou tocando fora.
5. Busque "Sl 23", "1 Co 13:4-7" e "Judas 3".
