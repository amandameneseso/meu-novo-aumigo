# Caramelos Carentes

Plataforma de adoção de animais: quem quer doar cadastra o pet com fotos, e quem quer adotar encontra pets, envia solicitações de adoção e acompanha o andamento por notificações.

## Funcionalidades

- Cadastro, edição e exclusão de pets, com upload de fotos
- Busca de pets com filtros e recomendações a partir das preferências do usuário
- Solicitações de adoção: o dono aceita ou rejeita; ao aceitar uma, o pet fica indisponível e as outras solicitações pendentes são encerradas
- Notificações (marcar como lida, marcar todas, excluir)
- Perfil público do usuário; o contato só aparece quando faz sentido (dono de pets ou envolvido numa solicitação)
- Exclusão de conta, que apaga os dados no Convex e o login no Clerk

## Tecnologias

- [Next.js 16](https://nextjs.org) (App Router) + React 19, em JavaScript
- [Convex](https://convex.dev): banco de dados e funções de backend
- [Clerk](https://clerk.com): login e cadastro
- [UploadThing](https://uploadthing.com): upload das fotos dos pets
- Tailwind CSS 4 + [shadcn/ui](https://ui.shadcn.com)

## Estrutura

```
app/                 páginas (App Router)
  (auth)/            login e cadastro (Clerk)
  (dashboard)/       área logada (/dashboard/...)
  api/uploadthing/   rota de upload
components/          componentes React (ui/ = shadcn)
convex/              backend: schema e funções
  lib/auth.js        checagens de login e de dono do registro
providers/           provider do Convex integrado ao Clerk
proxy.js             middleware do Clerk (rotas protegidas)
```

## Como rodar localmente

Pré-requisitos: Node.js 20+ e contas no Convex, no Clerk e no UploadThing.

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Inicie o Convex (deixe rodando num terminal):

   ```bash
   npx convex dev
   ```

   Na primeira vez ele pede login e para escolher (ou criar) o projeto, e já
   grava `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL` e
   `NEXT_PUBLIC_CONVEX_SITE_URL` no `.env.local`. Enquanto estiver rodando, ele
   publica no deployment de desenvolvimento cada alteração feita em `convex/`.

3. Complete o `.env.local` e configure o Convex (veja
   [Variáveis de ambiente](#variáveis-de-ambiente)).

4. Em outro terminal, inicie o Next:

   ```bash
   npm run dev
   ```

   Acesse http://localhost:3000.

### Scripts

| Comando         | O que faz                                    |
| --------------- | -------------------------------------------- |
| `npm run dev`   | servidor de desenvolvimento                  |
| `npm run build` | build de produção                            |
| `npm run start` | serve o build de produção                    |
| `npm run lint`  | ESLint                                       |
| `npm test`      | testes do backend (convex-test, em memória)  |

## Variáveis de ambiente

### No `.env.local` (Next.js)

O arquivo `.env.local` não vai para o Git. Ele precisa ter:

| Variável                            | Onde conseguir                                                  |
| ----------------------------------- | --------------------------------------------------------------- |
| `CONVEX_DEPLOYMENT`                 | gerada pelo `npx convex dev`                                    |
| `NEXT_PUBLIC_CONVEX_URL`            | gerada pelo `npx convex dev`                                    |
| `NEXT_PUBLIC_CONVEX_SITE_URL`       | gerada pelo `npx convex dev`                                    |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk Dashboard → API Keys                                      |
| `CLERK_SECRET_KEY`                  | Clerk Dashboard → API Keys (secreta)                            |
| `UPLOADTHING_TOKEN`                 | UploadThing Dashboard → API Keys (secreta)                      |

### No Convex

As funções do Convex não leem o `.env.local`. As variáveis abaixo precisam
ser definidas no próprio deployment:

| Variável                  | Valor                                                                  |
| ------------------------- | ---------------------------------------------------------------------- |
| `CLERK_JWT_ISSUER_DOMAIN` | Frontend API URL do Clerk, ex.: `https://seu-app.clerk.accounts.dev` |
| `UPLOADTHING_TOKEN`       | O mesmo token do `.env.local`. Usado para apagar do UploadThing as fotos de pets excluídos ou removidas (`convex/files.js`). Sem ele, as fotos ficam guardadas. |

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://seu-app.clerk.accounts.dev
# lê o token do .env.local sem mostrá-lo na tela
npx convex env set UPLOADTHING_TOKEN "$(grep '^UPLOADTHING_TOKEN=' .env.local | cut -d= -f2- | tr -d '\r"'"'")"
```

No Clerk, ative a integração com o Convex (Clerk Dashboard → Integrations →
Convex), para que o token de login seja aceito pelo Convex
(`convex/auth.config.js`).

## Deploy (Vercel)

Produção e desenvolvimento usam deployments do Convex separados.

- **Build Command** na Vercel: `npx convex deploy --cmd 'npm run build'`
- **Variáveis na Vercel (Production):** `CONVEX_DEPLOY_KEY` (Convex Dashboard →
  Settings → Deploy Keys, deployment de produção),
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` e `UPLOADTHING_TOKEN`.
  Não defina `NEXT_PUBLIC_CONVEX_URL` nem `CONVEX_DEPLOYMENT` na Vercel: o
  `convex deploy` define a URL de produção durante o build.
- No deployment de **produção** do Convex, defina também o
  `CLERK_JWT_ISSUER_DOMAIN` e o `UPLOADTHING_TOKEN` (o mesmo da Vercel):

  ```bash
  npx convex env set CLERK_JWT_ISSUER_DOMAIN https://seu-app.clerk.accounts.dev --prod
  npx convex env set UPLOADTHING_TOKEN "$(grep '^UPLOADTHING_TOKEN=' .env.local | cut -d= -f2- | tr -d '\r"'"'")" --prod
  ```