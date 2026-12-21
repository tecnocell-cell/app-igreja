# Proposta: cargos, acessos, cadastro de membros e finanças dos departamentos

Versão para aprovação, 18/12/2026. Nada disto foi programado ainda.

## 1. A ideia central: cargo é uma coisa, acesso é outra

Hoje o app mistura as duas coisas: os níveis membro, pregador, pastor e administração dizem ao mesmo tempo quem a pessoa é
na igreja e o que ela pode abrir. A proposta separa:

- **Cargo eclesiástico:** o que a pessoa é na igreja. Aparece na ficha e nas listas. **Não abre nada sozinho.**
  Cargos: Pastor presidente, Pastor, Evangelista, Missionário(a), Presbítero, Diácono, Diaconisa, Cooperador(a),
  Membro e Congregado. A lista é editável pela igreja.
- **Função de acesso:** o que a pessoa pode fazer e **onde** pode fazer: na igreja toda, numa congregação ou num
  departamento de uma congregação. Uma pessoa pode ter mais de uma função. Por exemplo, um presbítero pode ser líder dos
  Jovens e tesoureiro de Missões.

Assim, um diácono que é secretário da congregação recebe acesso de secretário. Um pastor que só prega recebe as
ferramentas de pregação, mas não a ficha de todos os membros.

## 2. As funções e até onde cada uma alcança

| Função | Alcance | Quem nomeia |
|---|---|---|
| **Pastor presidente** (dirigente geral) | Igreja toda: sede e todas as congregações | Só existe um. Muda apenas com a confirmação dele |
| **Secretaria geral** | Cadastro de membros da igreja toda | Pastor presidente |
| **Tesouraria geral** | Finanças de todos os departamentos e congregações, só para leitura e conferência | Pastor presidente |
| **Responsável pelo templo sede** | A congregação sede, igual a um dirigente | Pastor presidente: ele mesmo ou alguém que ele eleger |
| **Dirigente de congregação** (pastor congregacional) | Só a própria congregação | Pastor presidente |
| **Secretário de congregação** | Cadastro de membros da própria congregação | Dirigente da congregação |
| **Líder de departamento** | O departamento, só na própria congregação | Dirigente da congregação |
| **Tesoureiro de departamento** | O caixa daquele departamento naquela congregação | Dirigente da congregação |
| **Pregador / professor** | As ferramentas de preparo (mensagens, Escola, telão) | Dirigente da congregação |
| **Operador de mídia** | Hinos e louvores (cadastra e corrige) e o telão: hinos, leitura da Bíblia e estudos | Dirigente da congregação |
| **Membro** | Só o que é dele e o que foi publicado para ele | — |

Regras que valem sempre:
- Ninguém muda o próprio acesso.
- Ninguém dá uma função maior que a sua, nem fora do seu alcance. O dirigente da Vila só nomeia pessoas na Vila.
- Trocar uma pessoa de congregação é feito pelo pastor presidente ou pela secretaria geral. O dirigente de origem só pode
  pedir a troca.
- Toda nomeação e toda remoção ficam registradas: quem fez, quando e o que mudou.

## 3. O que cada um vê

Legenda: ✅ vê e altera · 👁 só vê · — não vê

| | Membro | Líder dep. | Tesoureiro dep. | Secretário cong. | Dirigente cong. | Secretaria geral | Tesouraria geral | Pastor presidente |
|---|---|---|---|---|---|---|---|---|
| A própria ficha | ✅ contatos | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Nomes dos membros da congregação | — | só do departamento | — | 👁 | 👁 | 👁 todas | — | 👁 todas |
| Celular dos membros | — | só do departamento | — | ✅ | ✅ | ✅ todas | — | ✅ todas |
| Endereço e e-mail dos membros | — | — | — | ✅ | ✅ | ✅ todas | — | ✅ todas |
| Aprovar quem chegou pelo convite | — | — | — | — | ✅ a dele | ✅ todas | — | ✅ todas |
| Avisos e agenda | da igreja, da congregação e dos departamentos dele | publica no dep. | — | — | publica na cong. | — | — | publica em todos |
| Caixa do departamento | resumo do mês (ver decisão 4) | 👁 | ✅ lança | — | 👁 e aprova o fechamento | — | 👁 todas | 👁 todas |
| Consolidado financeiro da congregação | — | — | — | — | 👁 a dele | — | 👁 todas | 👁 todas |
| Consolidado da igreja toda | — | — | — | — | — | — | 👁 | 👁 |

O que a **sede** vê: o pastor presidente, a secretaria e a tesouraria geral enxergam todas as congregações. O
responsável pelo templo sede, como dirigente, enxerga só a sede.

O que cada **congregação** vê: só o que é dela. Os avisos da igreja toda chegam a todas as congregações.

Cada **igreja** cadastrada no servidor fica totalmente separada das outras. Isso já é assim hoje.

## 4. Cadastro do membro

Fluxo:
1. O dirigente ou o secretário da congregação envia o convite. O código é da congregação dele, e ele não consegue gerar
   convite para outra.
2. A pessoa cria a conta e, **antes de qualquer outra tela**, preenche a ficha obrigatória:
   - nome completo;
   - celular, com conferência do formato;
   - e-mail, que já é o login;
   - endereço completo: CEP, rua, número, complemento, bairro, cidade e estado. O CEP pode preencher a rua sozinho, se
     você aprovar o uso de um serviço de consulta de CEP;
   - aceite do **termo de consentimento**, explicado no item 6.
3. O pedido fica pendente até o dirigente ou o secretário daquela congregação aprovar e escolher o cargo.
4. Quem já tem conta hoje é levado a completar a ficha no próximo acesso. Até completar, a pessoa não usa o app.

Dados opcionais que outros sistemas costumam ter (veja a decisão 3): data de nascimento, que permite a lista de
aniversariantes; estado civil; data de batismo; data em que se tornou membro.

A pessoa altera os próprios contatos. O cargo e a congregação só a liderança muda. Para uma membresia encerrada, a ficha
é **desativada**, não apagada. Se a pessoa pedir a exclusão dos dados, eles são apagados, como manda a LGPD.

## 5. Finanças dos departamentos

Base: o módulo financeiro do Fluxiva, com contas, categorias, lançamentos, fechamento e relatórios. A proposta deixa o
modelo mais simples e mais rígido, porque é dinheiro da igreja:

- **Um caixa por departamento em cada congregação**: Jovens da Sede, Jovens da Vila e assim por diante (veja a decisão 1).
  Cada caixa tem um **tesoureiro responsável**, nomeado pelo dirigente.
- **Lançamentos:**
  - entrada ou saída, com data, valor, categoria, forma de pagamento (dinheiro, Pix, cartão ou transferência) e descrição;
  - **comprovante**, uma foto ou um PDF, obrigatório nas saídas;
  - o registro de quem lançou e quando.
- **Categorias iniciais:**
  - entradas: ofertas, contribuições do departamento, vendas e cantinas, eventos e doações;
  - saídas: materiais, lanches, transporte, eventos, missões e repasse à tesouraria.
- **Nada se apaga:** um erro é corrigido com um **estorno**, que fica visível no extrato. No Fluxiva dá para apagar e
  editar livremente; aqui não.
- **Repasse entre caixas** (por exemplo, do departamento para a tesouraria da congregação): sai de um caixa e entra no
  outro num lançamento só, com o registro das duas pontas.
- **Fechamento mensal:**
  - o tesoureiro fecha o mês e o mês **trava**. O Fluxiva registra o fechamento, mas não trava;
  - o dirigente confere e **aprova**. São duas pessoas, como recomendam os guias de tesouraria de igreja;
  - reabrir um mês exige uma justificativa, que fica registrada.
- **Relatórios:**
  - extrato do mês com saldo anterior e saldo final;
  - resumo por categoria;
  - **prestação de contas em PDF**, para apresentar ao departamento ou ao conselho;
  - consolidado da congregação e da igreja para a sede.
- Os valores são guardados em centavos, sem arredondamento de vírgula, e todo cálculo de saldo é feito no servidor.

## 6. Segurança e LGPD

- **As regras ficam no servidor.** Esconder botões não basta: cada consulta ao banco já vem filtrada pelo alcance de
  quem pede. Quem tentar abrir um endereço de outra congregação recebe "não encontrado".
- **Testes automáticos de isolamento**: para cada função, o teste tenta ler e alterar o que não pode e confere a recusa.
  São mais de 50 combinações, rodadas em todo `npm test`, como o teste de isolamento do CenterFlow, mas automático.
- **Registro de auditoria**: quem alterou fichas, funções e lançamentos, quando, e o valor antes e depois. Só o pastor
  presidente consulta.
- **LGPD**: a lista de membros de uma igreja já revela a convicção religiosa, que é **dado sensível**. Por isso:
  - termo de consentimento no cadastro, com o texto aprovado pela igreja. A cartilha da IPB traz um modelo;
  - só quem precisa vê celular e endereço, como mostra a matriz do item 3;
  - a pessoa pode baixar os próprios dados e pedir a exclusão.
- Para o pastor presidente e a tesouraria, há a opção de, mais tarde, exigir um segundo fator: um código no celular ao
  entrar.

## 7. Ordem de construção

Cada etapa é entregue, testada e aprovada antes da seguinte:

1. **Cargos, funções e alcances**, com a matriz de visão e os testes de isolamento. É a base de tudo.
2. **Cadastro completo**: ficha obrigatória, termo, aprovação por congregação, transferência, desativação e auditoria.
3. **Finanças dos departamentos**: caixas, lançamentos, comprovantes, estorno, fechamento com aprovação e relatórios.
4. **Consolidado da sede** e o PDF de prestação de contas.

## 8. Como os acessos de hoje passam para o modelo novo

- A conta de administração atual vira **Pastor presidente**, e a presidência pode ser passada para a pessoa certa.
- O "pastor" de hoje vira **Dirigente** da congregação em que ele já está.
- O "pregador" de hoje vira **Membro com a função Pregador**.
- O "líder" de cada departamento continua líder, agora preso à congregação dele.

## 9. Decisões que ficam com você

1. **Caixa por departamento:** um caixa em cada congregação, por exemplo Jovens da Sede e Jovens da Vila (recomendado),
   ou um caixa só por departamento para a igreja toda.
2. **Fechamento do mês:** o tesoureiro fecha e o dirigente aprova (recomendado), ou só o tesoureiro.
3. **Dados opcionais da ficha:** data de nascimento, estado civil, data de batismo e data em que se tornou membro. O CPF
   não é recomendado, porque aumenta o risco sem ser necessário.
4. **Transparência:** os membros do departamento veem o resumo do caixa no fim do mês (entradas, saídas e saldo), ou só a
   liderança vê.

**Respostas de 18/12/2026:**
1. Um caixa por departamento em cada congregação.
2. O tesoureiro fecha o mês e o dirigente aprova.
3. A ficha também terá data de nascimento, estado civil, data de batismo e data de membresia, todas opcionais.
4. Os membros do departamento veem o resumo do mês; os lançamentos detalhados ficam só com a liderança.

## Fontes consultadas

- Módulo financeiro do Fluxiva (CenterFlow): `Projetos/CenterFlow/docs/FLUXO_FINANCEIRO_CENTERFLOW.md`.
- Comparativo de sistemas de gestão de igreja 2026 (SIGE e Eklesia para sede com congregações):
  https://hackceleration.com/pt/labs/melhor/sistema-de-gestao-de-igreja
- TCC da UTFPR sobre um sistema para igrejas com várias congregações:
  https://riut.utfpr.edu.br/jspui/bitstream/1/15476/3/PB_COADS_2015_2_06.pdf
- LGPD e entidades religiosas: https://www.migalhas.com.br/depeso/373964/lei-geral-de-protecao-de-dados-e-entidades-de-cunho-religioso
- Cartilha LGPD da IPB, com o modelo de termo: https://www.ipb.org.br/content/Downloads/LGPD_revisado_v1.pdf
- Serpro, sobre dados sensíveis: https://serpro.gov.br/lgpd/menu/protecao-de-dados/dados-sensiveis-lgpd
- Tesouraria e conselho fiscal: https://blog.asaas.com/tesouraria-da-igreja/ e https://www.cora.com.br/blog/contabilidade-para-igrejas/
- Caixa separado por finalidade: https://www.contabeis.com.br/forum/contabilidade/200925/contabilizacao-de-caixa-em-igreja/
