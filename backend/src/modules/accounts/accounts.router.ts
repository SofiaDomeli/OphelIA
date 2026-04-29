import { Router, Request, Response } from 'express'
import pool from '../../db/pool'

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
  const { rows } = await pool.query(
    'SELECT * FROM accounts WHERE is_active = true ORDER BY name'
  )
  res.json(rows)
})

router.post('/', async (req: Request, res: Response) => {
  const { name, bank, account_type, balance } = req.body
  const { rows } = await pool.query(
    `INSERT INTO accounts (name, bank, account_type, balance)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [name, bank, account_type || 'checking', balance || 0]
  )
  res.status(201).json(rows[0])
})

router.patch('/:id', async (req: Request, res: Response) => {
  const { name, balance, is_active } = req.body
  const { rows } = await pool.query(
    `UPDATE accounts SET
       name = COALESCE($1, name),
       balance = COALESCE($2, balance),
       is_active = COALESCE($3, is_active)
     WHERE id = $4 RETURNING *`,
    [name, balance, is_active, req.params.id]
  )
  if (!rows[0]) return res.status(404).json({ error: 'Account not found' })
  res.json(rows[0])
})

export default router
