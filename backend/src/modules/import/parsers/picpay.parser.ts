import Papa from 'papaparse'
import { parseDateBR } from '../../../shared/utils/currency'
import { ParsedTransaction, ParserResult } from './types'

/**
 * PicPay extrato de conta
 * Header: Data,Valor,Identificador,Descrição
 * Encoding: UTF-8, separador: vírgula
 * Valor com ponto decimal (ex: 500.00, -499.97)
 * Negativo = despesa, positivo = receita
 */
export function parsePicPay(csv: string): ParserResult {
  const result = Papa.parse<{
    Data: string
    Valor: string
    Identificador: string
    'Descrição': string
  }>(csv, {
    header: true,
    skipEmptyLines: true,
  })

  const transactions: ParsedTransaction[] = []
  const errors: string[] = []

  for (const [i, row] of result.data.entries()) {
    try {
      const rawDate = row.Data?.trim()
      const rawValue = row.Valor?.trim()
      const description = row['Descrição']?.trim() || ''

      if (!rawDate || !rawValue || !description) continue

      // Valor já usa ponto como decimal — parseFloat direto
      const amount = parseFloat(rawValue)
      if (isNaN(amount)) throw new Error(`Valor inválido: "${rawValue}"`)

      transactions.push({
        date: parseDateBR(rawDate),
        description,
        amount: Math.abs(amount),
        transaction_type: amount < 0 ? 'expense' : 'income',
        external_id: row.Identificador?.trim() || undefined,
      })
    } catch (e) {
      errors.push(`Linha ${i + 2}: ${(e as Error).message}`)
    }
  }

  return { transactions, errors }
}
