import { Router, Request, Response } from 'express'
import multer from 'multer'
import pool from '../../db/pool'
import { dedupHash } from '../../shared/utils/dedup'
import { parseNubankConta, parseNubankFatura } from './parsers/nubank.parser'
import { parseInter } from './parsers/inter.parser'
import { parsePicPay } from './parsers/picpay.parser'
import { ParsedTransaction } from './parsers/types'

const router = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } })

type BankParser = 'nubank-conta' | 'nubank-fatura' | 'inter' | 'picpay'

function runParser(parser: BankParser, buffer: Buffer) {
  const text = buffer.toString('utf-8')
  switch (parser) {
    case 'nubank-conta':   return parseNubankConta(text)
    case 'nubank-fatura':  return parseNubankFatura(text)
    case 'inter':          return parseInter(buffer)
    case 'picpay':         return parsePicPay(text)
    default: throw new Error(`Parser desconhecido: ${parser}`)
  }
}

/** Sugere categoria baseado nas regras cadastradas */
async function suggestCategory(description: string): Promise<string | null> {
  const { rows } = await pool.query(
    `SELECT cr.category_id
     FROM category_rules cr
     WHERE $1 ILIKE '%' || cr.keyword || '%'
     ORDER BY cr.priority DESC
     LIMIT 1`,
    [description.toLowerCase()]
  )
  return rows[0]?.category_id || null
}

// POST /api/import/preview — parseia sem salvar
router.post('/preview', upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'Arquivo não enviado' })
  const parser = req.body.parser as BankParser
  if (!parser) return res.status(400).json({ error: 'Campo "parser" obrigatório' })

  const { transactions, errors } = runParser(parser, req.file.buffer)
  res.json({ transactions, errors, total: transactions.length })
})

// POST /api/import/confirm — salva no banco
router.post('/confirm', upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'Arquivo não enviado' })
  const parser = req.body.parser as BankParser
  const accountId = req.body.account_id as string
  if (!parser || !accountId) {
    return res.status(400).json({ error: 'Campos "parser" e "account_id" obrigatórios' })
  }

  const { transactions, errors } = runParser(parser, req.file.buffer)

  // Cria o batch
  const { rows: [batch] } = await pool.query(
    `INSERT INTO import_batches (account_id, filename, bank_parser, total_rows)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [accountId, req.file.originalname, parser, transactions.length]
  )

  let imported = 0
  let duplicates = 0

  for (const tx of transactions) {
    // Usa external_id do banco como dedup quando disponível (mais confiável que hash calculado)
    const hash = tx.external_id
      ? `ext:${tx.external_id}`
      : dedupHash(accountId, tx.date, tx.description, tx.amount)
    const categoryId = await suggestCategory(tx.description)

    const { rowCount } = await pool.query(
      `INSERT INTO transactions
         (account_id, import_batch_id, category_id, description, amount, transaction_type, date, dedup_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (dedup_hash) DO NOTHING`,
      [accountId, batch.id, categoryId, tx.description, tx.amount, tx.transaction_type, tx.date, hash]
    )
    if (rowCount && rowCount > 0) imported++
    else duplicates++
  }

  await pool.query(
    `UPDATE import_batches SET imported_count=$1, duplicate_count=$2 WHERE id=$3`,
    [imported, duplicates, batch.id]
  )

  res.json({ batch_id: batch.id, imported, duplicates, errors })
})

// GET /api/import/batches
router.get('/batches', async (_req: Request, res: Response) => {
  const { rows } = await pool.query(
    `SELECT ib.*, a.name AS account_name
     FROM import_batches ib
     JOIN accounts a ON a.id = ib.account_id
     ORDER BY ib.imported_at DESC`
  )
  res.json(rows)
})

export default router
