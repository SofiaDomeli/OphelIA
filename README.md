# Finance Hub

App de finanças pessoais self-hosted. Importa extratos do Nubank, Inter e PicPay, categoriza automaticamente e mostra um dashboard de gastos.

## Requisitos

- [Docker](https://docs.docker.com/get-docker/) + Docker Compose
- Node.js 20+ (só para desenvolvimento local sem Docker)

## Rodando com Docker (recomendado)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Banco: localhost:5432

As migrations e seeds rodam automaticamente na primeira vez.

## Desenvolvimento local (sem Docker)

### Backend

```bash
cd backend
npm install
cp ../.env.example .env   # ajuste DATABASE_URL se necessário
npm run migrate
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Importando extratos

| Banco | Como exportar | Parser a usar |
|---|---|---|
| Nubank (conta) | App → Extrato → Exportar CSV | `nubank-conta` |
| Nubank (fatura) | App → Cartão → Fatura → Exportar CSV | `nubank-fatura` |
| Inter | App → Extrato → Exportar CSV | `inter` |
| PicPay | App → Perfil → Extrato → Exportar | `picpay` |

## Estrutura

```
finance-hub/
├── backend/        Node.js + TypeScript + Express + PostgreSQL
├── frontend/       React + TypeScript + Vite + Tailwind + Recharts
└── docker-compose.yml
```

## MVP — o que está implementado

- Importação de CSV com preview antes de confirmar
- Deduplicação automática (reimportar o mesmo arquivo é seguro)
- Categorização automática por palavras-chave
- Listagem de transações com filtros e edição de categoria
- Dashboard: receita vs despesa, saldo por conta, cash flow semanal, gastos por categoria
- Histórico de imports

## Fase 2 (planejado)

- Faturas de cartão agrupadas por mês
- Objetivos financeiros com acompanhamento
- Receitas recorrentes vs realizadas
- Patrimônio líquido histórico
