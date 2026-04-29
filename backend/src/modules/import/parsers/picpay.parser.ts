import Papa from 'papaparse'
import { parseBRL, parseDateTimeBR } from '../../../shared/utils/currency'
import { ParsedTransaction, ParserResult } from './types'

/**
 * PicPay extrato
 * Header: Data,Tipo,Valor,Descrição,Status
 * Encoding: UTF-8, separador: vírgula
 * Importa apenas Status = "Concluído"
 */

const EXPENSE_TYPES = new Set([
  'pagamento',
  'transferência enviada',
  'saque',
  'compra',
])

export function parsePicPay(csv: string): ParserResult {
  const result = Papa.parse<{
    Data: string
    Tipo: string
    Valor: string
    'Descrição': string
    Status: string
  }>(csv, {
    header: true,
    skipEmptyLines: true,
  })

  const transactions: ParsedTransaction[] = []
  const errors: string[] = []

  for (const [i, row] of result.data.entries()) {
    try {
      const status = row.Status?.trim().toLowerCase()
      if (status !== 'concluído' && status !== 'concluido') continue

      const tipo = row.Tipo?.trim().toLowerCase() || ''
      const rawValue = row.Valor?.trim()
      const description = row['Descrição']?.trim() || row.Tipo?.trim() || ''
      const rawDate = row.Data?.trim()

      if (!rawDate || !rawValue) continue

      const amount = parseBRL(rawValue)
      if (isNaN(amount)) throw new Error(`Valor inválido: "${rawValue}"`)

      const transaction_type = EXPENSE_TYPES.has(tipo) ? 'expense' : 'income'

      transactions.push({
        date: parseDateTimeBR(rawDate),
        description,
        amount: Math.abs(amount),
        transaction_type,
      })
    } catch (e) {
      errors.push(`Linha ${i + 2}: ${(e as Error).message}`)
    }
  }

  return { transactions, errors }
}
