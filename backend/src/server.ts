import express from 'express'
import cors from 'cors'
import { errorHandler } from './shared/middleware/errorHandler'
import accountsRouter from './modules/accounts/accounts.router'
import categoriesRouter from './modules/categories/categories.router'
import transactionsRouter from './modules/transactions/transactions.router'
import importRouter from './modules/import/import.router'
import dashboardRouter from './modules/dashboard/dashboard.router'

const app = express()

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json())

app.use('/api/accounts', accountsRouter)
app.use('/api/categories', categoriesRouter)
app.use('/api/transactions', transactionsRouter)
app.use('/api/import', importRouter)
app.use('/api/dashboard', dashboardRouter)

app.get('/health', (_req, res) => res.json({ ok: true }))

app.use(errorHandler)

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Backend rodando em http://localhost:${PORT}`))
