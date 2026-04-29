import { Router, Request, Response } from 'express'
import pool from '../../db/pool'

const router = Router()

// GET /api/transactions?account_id=&category_id=&type=&from=&to=&q=&page=&limit=
router.get('/', async (req: Request, res: Response) => {
  const {
    account_id, category_id, type, from, to, q,
    page = '1', limit = '50',
  } = req.query as Record<string, string>

  const conditions = ['t.deleted_at IS NULL']
  const params: unknown[] = []
  let p = 1

  if (account_id) { conditions.push(`t.account_id = $${p++}`); params.push(account_id) }
  if (category_id) { conditions.push(`t.category_id = $${p++}`); params.push(category_id) }
  if (type) { conditions.push(`t.transaction_type = $${p++}`); params.push(type) }
  if (from) { conditions.push(`t.date >= $${p++}`); params.push(from) }
  if (to) { conditions.push(`t.date <= $${p++}`); params.push(to) }
  if (q) { conditions.push(`t.description ILIKE $${p++}`); params.push(`%${q}%`) }

  const where = conditions.join(' AND ')
  const offset = (parseInt(page) - 1) * parseInt(limit)

  const [{ rows }, { rows: countRows }] = await Promise.all([
    pool.query(
      `SELECT t.*, a.name AS account_name, c.name AS category_name, c.color AS category_color
       FROM transactions t
       JOIN accounts a ON a.id = t.account_id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE ${where}
       ORDER BY t.date DESC, t.created_at DESC
       LIMIT $${p++} OFFSET $${p++}`,
      [...params, parseInt(limit), offset]
    ),
    pool.query(
      `SELECT COUNT(*) FROM transactions t WHERE ${where}`,
      params
    ),
  ])

  res.json({
    data: rows,
    total: parseInt(countRows[0].count),
    page: parseInt(page),
    limit: parseInt(limit),
  })
})

// POST /api/transactions (manual)
router.post('/', async (req: Request, res: Response) => {
  const { account_id, category_id, description, amount, transaction_type, date, notes } = req.body
  const { rows } = await pool.query(
    `INSERT INTO transactions (account_id, category_id, description, amount, transaction_type, date, notes, is_manual)
     VALUES ($1, $2, $3, $4, $5, $6, $7, true) RETURNING *`,
    [account_id, category_id || null, description, amount, transaction_type, date, notes || null]
  )
  res.status(201).json(rows[0])
})

// PATCH /api/transactions/:id
router.patch('/:id', async (req: Request, res: Response) => {
  const { category_id, notes, apply_to_similar } = req.body

  const { rows } = await pool.query(
    `UPDATE transactions
     SET category_id = COALESCE($1, category_id),
         notes = COALESCE($2, notes),
         category_override = CASE WHEN $1 IS NOT NULL THEN true ELSE category_override END
     WHERE id = $3 AND deleted_at IS NULL RETURNING *`,
    [category_id || null, notes, req.params.id]
  )
  if (!rows[0]) return res.status(404).json({ error: 'Transaction not found' })

  // Aplica a mesma categoria em transações com descrição idêntica
  if (apply_to_similar && category_id) {
    await pool.query(
      `UPDATE transactions
       SET category_id = $1, category_override = false
       WHERE description ILIKE $2 AND deleted_at IS NULL AND category_override = false AND id != $3`,
      [category_id, rows[0].description, req.params.id]
    )
  }

  res.json(rows[0])
})

// DELETE /api/transactions/:id (soft delete)
router.delete('/:id', async (req: Request, res: Response) => {
  const { rows } = await pool.query(
    `UPDATE transactions SET deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
    [req.params.id]
  )
  if (!rows[0]) return res.status(404).json({ error: 'Transaction not found' })
  res.status(204).send()
})

export default router
