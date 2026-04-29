import { Router, Request, Response } from 'express'
import pool from '../../db/pool'

const router = Router()

// Resumo do mês: receita, despesa, saldo por conta
router.get('/summary', async (req: Request, res: Response) => {
  const { month } = req.query as { month?: string }
  // month = "YYYY-MM", default = mês atual
  const period = month || new Date().toISOString().slice(0, 7)
  const [year, mon] = period.split('-')

  const [incomeRes, expenseRes, prevRes, accountsRes] = await Promise.all([
    pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions
       WHERE transaction_type = 'income' AND deleted_at IS NULL
         AND date_trunc('month', date) = $1`,
      [`${year}-${mon}-01`]
    ),
    pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions
       WHERE transaction_type = 'expense' AND deleted_at IS NULL
         AND date_trunc('month', date) = $1`,
      [`${year}-${mon}-01`]
    ),
    pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN transaction_type='income' THEN amount END), 0) AS income,
         COALESCE(SUM(CASE WHEN transaction_type='expense' THEN amount END), 0) AS expense
       FROM transactions
       WHERE deleted_at IS NULL
         AND date_trunc('month', date) = (date_trunc('month', $1::date) - INTERVAL '1 month')`,
      [`${year}-${mon}-01`]
    ),
    pool.query(`SELECT id, name, bank, balance FROM accounts WHERE is_active = true`),
  ])

  res.json({
    period,
    income: parseFloat(incomeRes.rows[0].total),
    expense: parseFloat(expenseRes.rows[0].total),
    balance: parseFloat(incomeRes.rows[0].total) - parseFloat(expenseRes.rows[0].total),
    prev_income: parseFloat(prevRes.rows[0].income),
    prev_expense: parseFloat(prevRes.rows[0].expense),
    accounts: accountsRes.rows,
  })
})

// Gastos por categoria no período
router.get('/by-category', async (req: Request, res: Response) => {
  const { from, to } = req.query as { from?: string; to?: string }
  const now = new Date()
  const start = from || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const end = to || now.toISOString().slice(0, 10)

  const { rows } = await pool.query(
    `SELECT
       c.name AS category,
       c.color,
       COALESCE(SUM(t.amount), 0) AS total
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.transaction_type = 'expense'
       AND t.deleted_at IS NULL
       AND t.date BETWEEN $1 AND $2
     GROUP BY c.name, c.color
     ORDER BY total DESC
     LIMIT 10`,
    [start, end]
  )
  res.json(rows)
})

// Cash flow semanal do mês
router.get('/cash-flow', async (req: Request, res: Response) => {
  const { month } = req.query as { month?: string }
  const period = month || new Date().toISOString().slice(0, 7)

  const { rows } = await pool.query(
    `SELECT
       date_trunc('week', date)::date AS week,
       COALESCE(SUM(CASE WHEN transaction_type='income' THEN amount END), 0) AS income,
       COALESCE(SUM(CASE WHEN transaction_type='expense' THEN amount END), 0) AS expense
     FROM transactions
     WHERE deleted_at IS NULL
       AND to_char(date, 'YYYY-MM') = $1
     GROUP BY week
     ORDER BY week`,
    [period]
  )
  res.json(rows)
})

// Patrimônio líquido
router.get('/net-worth', async (_req: Request, res: Response) => {
  const { rows } = await pool.query(
    `SELECT COALESCE(SUM(balance), 0) AS net_worth
     FROM accounts
     WHERE is_active = true AND account_type IN ('checking', 'savings')`
  )
  res.json({ net_worth: parseFloat(rows[0].net_worth) })
})

export default router
