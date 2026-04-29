import { Router, Request, Response } from 'express'
import pool from '../../db/pool'

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
  const { rows } = await pool.query('SELECT * FROM categories ORDER BY name')
  res.json(rows)
})

router.post('/', async (req: Request, res: Response) => {
  const { name, color, icon } = req.body
  const { rows } = await pool.query(
    `INSERT INTO categories (name, color, icon)
     VALUES ($1, $2, $3) RETURNING *`,
    [name, color || '#6B7280', icon || 'tag']
  )
  res.status(201).json(rows[0])
})

router.patch('/:id', async (req: Request, res: Response) => {
  const { name, color, icon } = req.body
  const { rows } = await pool.query(
    `UPDATE categories SET
       name = COALESCE($1, name),
       color = COALESCE($2, color),
       icon = COALESCE($3, icon)
     WHERE id = $4 AND is_system = false RETURNING *`,
    [name, color, icon, req.params.id]
  )
  if (!rows[0]) return res.status(404).json({ error: 'Category not found or is system' })
  res.json(rows[0])
})

router.delete('/:id', async (req: Request, res: Response) => {
  const { rows } = await pool.query(
    `DELETE FROM categories WHERE id = $1 AND is_system = false RETURNING id`,
    [req.params.id]
  )
  if (!rows[0]) return res.status(404).json({ error: 'Category not found or is system' })
  res.status(204).send()
})

export default router
