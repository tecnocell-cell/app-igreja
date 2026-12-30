import { podeAbrir, type Acesso } from "./menu";

/*
 * A ajuda de cada tela e os primeiros passos de cada função. O que está entre “ ” é o nome de um botão ou de um campo:
 * o teste confere que ele existe no app, para a ajuda não ficar velha.
 */
export interface Ajuda { titulo: string; passos: string[]; /** Um cuidado que vale lembrar. */ nota?: string }

const AJUDAS: Record<string, Ajuda> = {
  "/calendario": { titulo: "Agenda", passos: ["Cultos, eventos e as suas escalas aparecem juntos. Toque num dia para ver só o que tem nele.", "Os botões coloridos mostram ou escondem cada tipo.", "Quem publica pela igreja tem o botão “Novo evento”."] },
  "/mural": { titulo: "Avisos", passos: ["Aqui fica o que a igreja publicou para você.", "Quem tem permissão usa “Publicar”, escolhe para quem é e escreve. As pessoas recebem na hora.", "Num evento com data, “Lembrar todos na véspera” manda um lembrete um dia antes.", "Em “Repetir”, marque de uma vez as datas do ano, como todo primeiro domingo. Para tirar algumas, use “Apagar datas”."] },
  "/eventos": { titulo: "Eventos e inscrições", passos: ["Toque no evento para se inscrever e dizer quantas pessoas vão.", "Quem organiza cria em “Novo evento” e define vagas, prazo e valor.", "Na página do evento, marque quem pagou e quem chegou, e use “Baixar planilha” se precisar da lista fora do app."], nota: "Se as vagas acabarem, a pessoa entra na espera e é avisada quando abrir uma." },
  "/oracao": { titulo: "Pedidos de oração", passos: ["Toque em “Pedir oração”, escreva e escolha quem pode ler: a congregação ou só o pastor e a equipe de oração.", "Você pode pedir sem mostrar o nome.", "Quando Deus responder, toque em “Deus respondeu” e conte o testemunho, se quiser."] },
  "/escalas": { titulo: "Escalas", passos: ["Se você foi escalado, toque em “Confirmar” ou em “Não posso”. Quem montou fica sabendo.", "Vai viajar? Em “Marcar dias”, diga quando não pode. Quem monta a escala vê antes de escolher você.", "Quem monta usa “Montar escala” e, para a próxima semana, “Usar de novo”.", "Um dia antes, cada pessoa recebe um lembrete. Dois dias antes, quem montou recebe os nomes de quem não confirmou."] },
  "/departamentos": { titulo: "Departamentos", passos: ["Abra um departamento para ver os avisos e os eventos dele.", "Quem lidera vê também quem participa. A secretaria inclui as pessoas."] },
  "/contribuicoes": { titulo: "Minhas contribuições", passos: ["Mostra os dízimos e as ofertas que o tesoureiro lançou no seu nome.", "Escolha o ano e use “Imprimir” para ter a lista no papel ou em PDF.", "Em cada linha há um “Recibo”."], nota: "Só você, o tesoureiro daquele caixa, a tesouraria geral e o pastor presidente veem. O que foi entregue sem nome não aparece." },
  "/contribuicoes/recibo": { titulo: "Recibo", passos: ["Confira o nome, o valor e a data.", "Toque em “Imprimir” e peça a assinatura do tesoureiro. Para mandar pelo celular, escolha “Salvar como PDF” na janela de impressão."], nota: "O recibo comprova a entrega à igreja. Só quem contribuiu e quem cuida daquele caixa abrem." },
  "/convertidos": { titulo: "Novos convertidos", passos: ["Quando alguém decidir seguir a Jesus, a secretaria usa “Novo convertido” e escolhe quem vai acompanhar.", "Quem acompanha recebe um aviso, chama a pessoa e escreve cada passo em “Anotar”.", "Mude a “Etapa” quando a pessoa avançar: discipulado, batismo e membro.", "Depois de 14 dias sem nenhuma anotação, o app lembra quem acompanha."] },
  "/visitas-pastorais": { titulo: "Visitas pastorais", passos: ["Em “Marcar visita”, escolha a pessoa, o motivo e o dia. Se não souber o dia, deixe em branco.", "Depois da visita, toque em “Já visitei” e escreva o que ajuda a continuar o cuidado.", "Em “Voltar em (se quiser)”, a próxima visita já fica marcada."], nota: "Só o pastor presidente e o dirigente da congregação veem. O que foi confiado em conversa não se escreve aqui." },
  "/pessoas": { titulo: "Pessoas", passos: ["Busque pelo nome e abra para ver o cadastro, a família, a presença e as escalas.", "Quem não usa o celular entra por “Cadastrar sem conta”.", "Tem uma lista pronta? Use “Trazer de uma planilha”.", "Quando alguém sair, use “Encerrar membresia”: o histórico continua guardado."] },
  "/pessoas/pedidos": { titulo: "Pedidos e convites", passos: ["Cada congregação tem um código. Mande o link ou o “QR Code” para quem vai entrar.", "A pessoa cria a conta, preenche a ficha e o pedido aparece aqui.", "Confira o nome e aprove. Só depois disso ela entra na igreja."] },
  "/pessoas/relatorios": { titulo: "Listas e aniversários", passos: ["Escolha a lista, confira na tela e imprima ou baixe a planilha.", "A lista de aniversários ajuda a lembrar de cada um no mês."] },
  "/familias": { titulo: "Famílias", passos: ["Toque em “Nova família” e junte quem mora e caminha junto.", "Os filhos pequenos entram só com o nome e o nascimento.", "As famílias ajudam nos certificados de apresentação de crianças."] },
  "/visitantes": { titulo: "Visitantes", passos: ["No culto, use “Cadastrar visitante”, ou deixe na porta o código de “Formulário e QR Code”.", "Escolha quem cuida em “Eu cuido” e chame a pessoa ainda na mesma semana.", "Escreva cada conversa em “Anotar”.", "Se a pessoa aceitar a Jesus, toque em “Decidiu seguir a Jesus”: o acompanhamento começa com os dados já escritos."] },
  "/presenca": { titulo: "Presença", passos: ["Toque em “Marcar presença”, dê o nome do culto e marque quem veio.", "Conte também os visitantes e quem não tem cadastro.", "Quem faltou às últimas reuniões aparece para você procurar.", "Sem internet também funciona, no aparelho que já abriu esta página antes: o que foi marcado segue sozinho quando ela voltar."] },
  "/documentos": { titulo: "Documentos", passos: ["Escolha o documento: carteirinha, carta ou certificado.", "Marque as pessoas, confira na tela e imprima. Também dá para salvar em PDF.", "O número é dado sozinho. Um documento errado não se apaga: use “Cancelar documento” e faça outro."] },
  "/atas": { titulo: "Atas", passos: ["Toque em “Nova ata” e escreva a reunião. O rascunho pode ser corrigido.", "Quando estiver pronta, use “Fechar a ata”: ela ganha número e não muda mais.", "Imprima para recolher as assinaturas."] },
  "/patrimonio": { titulo: "Patrimônio", passos: ["Cadastre cada bem em “Novo bem”, com o lugar e o estado.", "O que quebrou, foi vendido ou doado sai em “Dar baixa”, com o motivo.", "Imprima a lista para conferir uma vez por ano."] },
  "/financas": { titulo: "Caixas", passos: ["Abra o seu caixa e lance cada entrada e saída no dia em que aconteceu. Guarde a foto do comprovante.", "Errou? Não se apaga: use “Estornar”, e os dois lançamentos ficam no extrato.", "No fim do mês, confira e use “Fechar o mês”. O dirigente aprova.", "Uma entrada no nome de alguém tem um “Recibo” para imprimir e assinar."] },
  "/financas/consolidado": { titulo: "Consolidado", passos: ["Soma os caixas de uma congregação ou da igreja toda, no mês escolhido.", "“Prestação de contas” abre a folha pronta para imprimir e assinar."] },
  "/financas/orcamento": { titulo: "Orçamento do ano", passos: ["Escolha o caixa e o ano e toque em “Montar o orçamento”.", "Diga quanto se espera em cada categoria, por mês ou no ano. O outro campo se ajusta sozinho.", "Durante o ano, a página mostra o previsto até agora ao lado do que aconteceu, e destaca o que passou do previsto."] },
  "/financas/contribuicoes": { titulo: "Contribuições", passos: ["Mostra quem contribuiu e quanto, no período escolhido.", "Esta lista é reservada. Não deixe aberta nem mande para outras pessoas."] },
  "/financas/relatorios": { titulo: "Relatórios", passos: ["Escolha o relatório e o período no alto. A folha aparece embaixo como vai sair no papel.", "Use “Imprimir” ou “Baixar planilha”."] },
  "/mensagens": { titulo: "Mensagens", passos: ["Toque em “Nova mensagem”, dê o título e escreva por partes: introdução, pontos e conclusão.", "O texto é salvo sozinho enquanto você escreve, e abre também sem internet no púlpito.", "Já tem o texto pronto? Use “Importar”."] },
  "/escola": { titulo: "Revistas e lições", passos: ["Importe a revista do trimestre em “Importar revista”.", "Abra a lição para estudar, anotar e preparar a aula."] },
  "/ebd": { titulo: "Turmas e chamada", passos: ["A cada domingo, toque em “Fazer a chamada” e marque quem veio.", "Quem cuida da Escola Bíblica cria as classes em “Nova turma” e escolhe o professor.", "“Relatório do trimestre” mostra a presença de todas as classes.", "Sem internet também dá para fazer a chamada, no aparelho que já abriu esta página antes."] },
  "/problemas": { titulo: "Problemas contados", passos: ["Aqui chega o que as pessoas escrevem em “Contar um problema” e as falhas que o app percebe sozinho.", "“Copiar tudo” monta um texto, sem o nome de ninguém, para mandar a quem conserta.", "Depois de consertado, toque em “Já resolvi”. Se a mesma falha voltar, ela reaparece sozinha."] },
  "/agenda": { titulo: "Minhas pregações", passos: ["Marque onde e quando você vai pregar e ligue a data à mensagem.", "O app lembra antes, no horário que você escolher.", "O que já foi pregado fica no histórico, para não repetir no mesmo lugar."] },
  "/biblia": { titulo: "Bíblia", passos: ["Escolha o livro e o capítulo. Toque num versículo para estudar.", "Na busca, escreva uma palavra ou uma passagem, como João 3.16."] },
  "/hinos": { titulo: "Hinos", passos: ["Busque pelo número, pelo título ou por um trecho da letra.", "Quem cuida do telão projeta o hino direto daqui."] },
  "/administracao/site": { titulo: "Site da igreja", passos: ["Toque em “Editar” na página que quer mudar.", "O que você escreve fica no rascunho. Só vai ao ar quando você publica.", "O alto, o rodapé, as cores e os horários têm páginas próprias no menu Site da igreja."] },
  "/administracao/congregacoes": { titulo: "Congregações", passos: ["Crie as congregações e os departamentos da igreja.", "Cada congregação tem o seu código de convite, em Pedidos e convites."] },
};

/** A ajuda da página em que a pessoa está. As páginas de dentro usam a da página mais próxima. */
export function ajudaDe(caminho: string): Ajuda | undefined {
  const achada = Object.keys(AJUDAS).filter((p) => caminho === p || caminho.startsWith(`${p}/`)).sort((a, b) => b.length - a.length)[0];
  return achada ? AJUDAS[achada] : undefined;
}
export const todasAsAjudas = () => Object.values(AJUDAS);

export interface Passo { texto: string; para?: string; nome?: string }
export interface Roteiro { id: string; titulo: string; sobre: string; pode?: (a: Acesso) => boolean; passos: Passo[] }

const ROTEIROS: Roteiro[] = [
  {
    id: "todos", titulo: "Para todos", sobre: "O que cada membro faz primeiro.", passos: [
      { texto: "Toque no seu nome, no fim do menu, e confira a ficha em “Minha ficha”." },
      { texto: "Na mesma janela, ligue as notificações deste aparelho. Sem isso, os avisos não chegam." },
      { texto: "Veja os cultos e os eventos do mês.", para: "/calendario", nome: "Agenda" },
      { texto: "Confirme se você foi escalado e marque os dias em que não pode.", para: "/escalas", nome: "Escalas" },
      { texto: "Peça oração e ore por alguém.", para: "/oracao", nome: "Pedidos de oração" },
      { texto: "Leia e estude a Palavra.", para: "/biblia", nome: "Bíblia" },
    ],
  },
  {
    id: "acompanha", titulo: "Quem acompanha novos convertidos", sobre: "Ninguém fica esquecido.", pode: (a) => a.acompanha, passos: [
      { texto: "Veja quem precisa de atenção e chame a pessoa.", para: "/convertidos", nome: "Novos convertidos" },
      { texto: "Depois de cada conversa, escreva uma linha em “Anotar”." },
    ],
  },
  {
    id: "ensino", titulo: "Quem prega ou ensina", sobre: "Preparar, apresentar e guardar.", pode: (a) => a.prepara || a.temTurmas, passos: [
      { texto: "Comece a primeira mensagem.", para: "/mensagens", nome: "Mensagens" },
      { texto: "Marque onde e quando vai pregar.", para: "/agenda", nome: "Minhas pregações" },
      { texto: "Faça a chamada da sua turma.", para: "/ebd", nome: "Turmas e chamada" },
      { texto: "Importe a revista do trimestre.", para: "/escola", nome: "Revistas e lições" },
    ],
  },
  {
    id: "recepcao", titulo: "Recepção", sobre: "Receber quem chega.", pode: (a) => a.recebe, passos: [
      { texto: "Cadastre quem visitou e escolha quem vai chamar.", para: "/visitantes", nome: "Visitantes" },
      { texto: "Marque quem veio ao culto.", para: "/presenca", nome: "Presença" },
    ],
  },
  {
    id: "secretaria", titulo: "Secretaria", sobre: "O cadastro da igreja em ordem.", pode: (a) => a.cuidaDePessoas, passos: [
      { texto: "Mande o convite e aprove os pedidos.", para: "/pessoas/pedidos", nome: "Pedidos e convites" },
      { texto: "Traga a lista de membros que já existe, ou cadastre quem não usa celular.", para: "/pessoas", nome: "Pessoas" },
      { texto: "Monte as famílias.", para: "/familias", nome: "Famílias" },
      { texto: "Faça a carteirinha de um membro para conferir o modelo.", para: "/documentos", nome: "Documentos" },
      { texto: "Escreva a próxima ata pelo app.", para: "/atas", nome: "Atas" },
    ],
  },
  {
    id: "tesouraria", titulo: "Tesouraria", sobre: "Cada valor com nome, data e comprovante.", pode: (a) => a.veNomes, passos: [
      { texto: "Abra o seu caixa e lance o saldo inicial. Depois, cada entrada e saída.", para: "/financas", nome: "Caixas" },
      { texto: "Diga quanto se espera receber e gastar no ano.", para: "/financas/orcamento", nome: "Orçamento do ano" },
      { texto: "No fim do mês, confira, feche e imprima o relatório.", para: "/financas/relatorios", nome: "Relatórios" },
      { texto: "Proteja a sua conta com a entrada em duas etapas.", para: "/conta/seguranca", nome: "Segurança da conta" },
    ],
  },
  {
    id: "direcao", titulo: "Direção da igreja", sobre: "O pastor presidente e os dirigentes.", pode: (a) => a.dirigeAlguma, passos: [
      { texto: "Dê a cada pessoa a função dela, na página da pessoa.", para: "/pessoas", nome: "Pessoas" },
      { texto: "Marque as visitas que precisam ser feitas.", para: "/visitas-pastorais", nome: "Visitas pastorais" },
      { texto: "Veja se há novos convertidos sem ninguém acompanhando.", para: "/convertidos", nome: "Novos convertidos" },
      { texto: "Aprove os meses fechados pela tesouraria.", para: "/financas", nome: "Caixas" },
      { texto: "Confira os textos e as páginas do site.", para: "/administracao/site", nome: "Páginas" },
      { texto: "Leia o termo de consentimento antes de as pessoas entrarem.", para: "/administracao/termo", nome: "Termo de consentimento" },
    ],
  },
];

/** Os roteiros desta pessoa, sem os passos que ela não pode abrir. */
export const roteirosDe = (a: Acesso) =>
  ROTEIROS.filter((r) => r.pode?.(a) ?? true).map((r) => ({ ...r, passos: r.passos.filter((p) => !p.para || podeAbrir(a, p.para)) })).filter((r) => r.passos.length);
export const todosOsRoteiros = () => ROTEIROS;
