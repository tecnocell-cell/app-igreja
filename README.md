# App Igreja

Sistema de gestão ministerial: um aplicativo para a igreja toda, que funciona no computador, no tablet e no celular.
Cada pessoa entra com a sua conta e vê só o que a função dela permite.

> Em desenvolvimento. Dentro do app, o nome provisório ainda é **Pregador**.

## O que faz

| Área | Recursos |
| --- | --- |
| **Estudo** | Bíblia em português, com comparação de traduções, palavras originais e passagens ligadas; panorama bíblico com cronograma |
| **Pregação e ensino** | Mensagens em tópicos, modo de pregação com cronômetro, slides, telão, agenda e Escola Bíblica |
| **Minha igreja** | Avisos e agenda, departamentos, notificações e as próprias contribuições |
| **Secretaria** | Cadastro de membros, pedidos de entrada, convites, aniversariantes e listas |
| **Finanças** | Caixa por departamento, tesouraria, contas a pagar, fechamento com aprovação, relatórios e prestação de contas |
| **Site da igreja** | CMS do site público: páginas montadas com blocos, cabeçalho, menu com submenus e rodapé editáveis, notícias, imagens, 8 temas prontos, horários e contatos |
| **Administração** | Congregações, termo de consentimento e histórico de mudanças |

## Acesso por função

Presidente, dirigente, secretaria, tesouraria, líder, pregador e membro têm menus e permissões diferentes. As regras são
conferidas no servidor (`api/src/acessos.ts`) e repetidas no menu (`web/src/menu.ts`). O nome de quem contribui só aparece
para a tesouraria responsável, o presidente e a própria pessoa.

## Tecnologia

- **API:** Node.js 24, Express 5 e TypeScript
- **Banco:** PostgreSQL; para desenvolver, um banco embutido (PGlite) que não precisa instalar
- **Web:** React 19 e Vite, instalável como aplicativo (PWA) e com uso sem internet

## Começar

Precisa do [Node.js 24](https://nodejs.org).

```bash
git clone https://github.com/tecnocell-cell/app-igreja.git
cd app-igreja
npm install
npm run build
npm start
```

Abra http://localhost:3400. A primeira conta cria a igreja e fica com a presidência. Ela pede o
**código de instalação**, que o app mostra no terminal ao ligar enquanto não houver contas. Num servidor com systemd:

```bash
journalctl -u app-igreja -n 20 --no-pager
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Desenvolvimento, com recarga automática, em http://localhost:5190 |
| `npm test` | Testes |
| `npm run typecheck` | Confere os tipos |
| `npm run build` | Compila a API e a web |
| `npm start` | Serve o app compilado |

No Windows, `Abrir Pregador.cmd` liga o app com dois cliques.

## Colocar no servidor

Copie `api/.env.example` para `api/.env` e preencha. O mínimo para produção:

```ini
NODE_ENV=production
API_PORT=3400
HOST=127.0.0.1
PROXIES=1
DATABASE_URL=postgres://usuario:senha@localhost:5432/banco
```

O app precisa ficar atrás de **HTTPS**: sem isso, o login em produção, as notificações e a instalação no celular não
funcionam. As migrações do banco rodam sozinhas ao iniciar. A primeira conta só é criada com o código de instalação.

Para a cópia de segurança diária e os comandos de atualizar e restaurar, veja
[Cópia de segurança](docs/DESENVOLVIMENTO.md#cópia-de-segurança).

**Nunca envie para o repositório** o arquivo `.env`, a pasta `api/.dados` nem cópias do banco: eles têm senhas e dados de membros.

## Documentação

- [Guia de desenvolvimento](docs/DESENVOLVIMENTO.md): arquitetura, regras de cada área e roteiros de teste
- [Proposta de acessos, cadastro e finanças](docs/PROPOSTA_ACESSOS_CADASTRO_FINANCAS.md)

## Licenças

O código ainda não tem licença de uso aberta: todos os direitos reservados.

Os textos bíblicos e o material de estudo são de terceiros, com licenças próprias e créditos obrigatórios. Veja
[Bíblia Livre](web/public/biblia/LICENCA.txt), [traduções e material de estudo](web/public/estudo/LICENCA.txt) e
[gravuras](web/public/gravuras/FONTES.md).
