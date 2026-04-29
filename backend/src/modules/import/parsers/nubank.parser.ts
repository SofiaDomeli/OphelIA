import Papa from 'papaparse'
import { ParsedTransaction, ParserResult } from './types'

/**
 * Nubank extrato de conta corrente
 * Header: Date,Title,Amount
 * Encoding: UTF-8, separador: vírgula
 * Amount negativo = despesa
 */
export function parseNubankConta(csv: string): ParserResult {
  const result = Papa.parse<{ Date: string; Title: string; Amount: string }>(csv, {
    header: true,
    skipEmptyLines: true,
  })

  const transactions: ParsedTransaction[] = []
  const errors: string[] = []

  for (const [i, row] of result.data.entries()) {
    try {
      const amount = parseFloat(row.Amount)
      if (isNaN(amount)) throw new Error(`Amount inválido: "${row.Amount}"`)

      transactions.push({
        date: row.Date.trim(),
        description: row.Title.trim(),
        amount: Math.abs(amount),
        transaction_type: amount < 0 ? 'expense' : 'income',
      })
    } catch (e) {
      errors.push(`Linha ${i + 2}: ${(e as Error).message}`)
    }
  }

  return { transactions, errors }
}

/**
 * Nubank fatura do cartão de crédito
 * Header: date,title,amount
 * Encoding: UTF-8, separador: vírgula
 * Todos os lançamentos são despesas
 */
export function parseNubankFatura(csv: string): ParserResult {
  const result = Papa.parse<{ date: string; title: string; amount: string }>(csv, {
    header: true,
    skipEmptyLines: true,
  })

  const transactions: ParsedTransaction[] = []
  const errors: string[] = []

  for (const [i, row] of result.data.entries()) {
    try {
      const amount = parseFloat(row.amount)
      if (isNaN(amount)) throw new Error(`Amount inválido: "${row.amount}"`)

      transactions.push({
        date: row.date.trim(),
        description: row.title.trim(),
        amount: Math.abs(amount),
        transaction_type: 'expense',
      })
    } catch (e) {
      errors.push(`Linha ${i + 2}: ${(e as Error).message}`)
    }
  }

  return { transactions, errors }
}
