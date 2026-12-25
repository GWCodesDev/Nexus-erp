# Nexus ERP

Sistema de vendas, estoque e financeiro para pequenas empresas. Quando uma venda é registrada, o estoque baixa e o valor entra no financeiro.

**[Abrir o sistema](https://nexus-erp-frontend-pi.vercel.app)**: a conta de visitante já vem preenchida, é só entrar. O servidor é gratuito e pode levar cerca de um minuto para acordar. Todos os dados são fictícios.

![Painel com faturamento, clientes, vendas e receita dos últimos 30 dias](docs/painel.jpg)

## O que dá para fazer

- Registrar vendas com vários produtos, desconto e forma de pagamento.
- Cadastrar clientes e produtos.
- Acompanhar o financeiro e exportar relatórios em CSV.
- Separar o acesso por função: o visitante cadastra e vende, mas não edita nem apaga.

![Tela de nova venda](docs/vendas.jpg)

Feito com React, TypeScript, Express, Prisma e PostgreSQL. O login usa JWT com refresh token.

## Arquitetura

- `frontend`: SPA React + Vite + React Router + TanStack Query.
- `backend`: API Express organizada em rotas, serviços, middlewares e validações Zod.
- `PostgreSQL`: persistência acessada pelo Prisma.
- `nginx`: serve o frontend Docker e encaminha `/api/*` para a API.
- A venda é transacional e baixa o estoque de forma condicional para evitar estoque negativo em concorrência.

## Desenvolvimento local

1. Copie `.env.example` para `.env` na raiz.
2. Copie `frontend/.env.example` para `frontend/.env`.
3. Execute `npm install` na raiz.
4. Suba o banco: `docker compose up -d postgres`.
5. Gere o Prisma: `npm run prisma:generate -w backend`.
6. Execute a migration: `npm run prisma:migrate -w backend -- --name init`.
7. Execute o seed: `npm run prisma:seed -w backend`.
8. Execute `npm run dev`.

Frontend de desenvolvimento: `http://localhost:5173`.
API: `http://localhost:3333`.
Health check: `http://localhost:3333/api/health`.

## Docker

Para subir tudo de uma vez:

```bash
docker compose up --build -d
```

Frontend: `http://localhost:8080`.
API: `http://localhost:3333`.

O container da API executa as migrations automaticamente. No Compose local, `RUN_SEED=true` executa também o seed idempotente, que cria a conta de visitante e o administrador.

Conta de visitante, já preenchida na tela de login:

- E-mail: `visitante@nexuserp.com`
- Senha: `visitante123`

Ela é pública de propósito: vê o painel, o financeiro e os relatórios, cadastra e vende, mas não edita, não apaga e não vê a lista de usuários. Use apenas dados fictícios.

O administrador só é criado quando `ADMIN_PASSWORD` está definida. As credenciais do `docker-compose.yml` servem apenas para uso local.

### Trocar a senha do administrador em produção

1. Defina `ADMIN_EMAIL` e uma `ADMIN_PASSWORD` nova nas variáveis do servidor.
2. Coloque `RUN_SEED=true` e reinicie a API uma vez. A senha é trocada e as sessões antigas são encerradas.
3. Volte `RUN_SEED` para `false`.

## Variáveis de ambiente

Backend:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `FRONTEND_URL`
- `CORS_ORIGINS` — origens separadas por vírgula
- `PORT`
- `RUN_SEED` — somente para inicialização controlada
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — somente quando o seed for executado
- `DEMO_EMAIL` / `DEMO_PASSWORD` — opcionais, mudam a conta de visitante (mude também em `frontend/src/pages/Login.tsx`)

Frontend em desenvolvimento:

- `VITE_API_URL=http://localhost:3333/api`

No build Docker, o padrão é `VITE_API_URL=/api`, usando o proxy do nginx e evitando dependência de `localhost` dentro do bundle.

## Qualidade

```bash
npm run lint
npm run test
npm run build
```

Antes de deployar, confirme que as variáveis de produção foram configuradas e que o frontend usa a URL pública da API ou o proxy `/api`.

## Endpoints principais

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/me`
- `GET|POST|PATCH|DELETE /api/customers`
- `GET|POST|PATCH|DELETE /api/products`
- `GET|POST /api/sales`
- `GET /api/financial`
- `GET /api/dashboard`
- `GET /api/reports/:type?format=csv`

## Autor

Gabriel William · [Portfólio](https://gwcodes.com.br) · [LinkedIn](https://www.linkedin.com/in/gabriel-william7/)
