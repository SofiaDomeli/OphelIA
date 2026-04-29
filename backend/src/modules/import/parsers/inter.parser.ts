import Papa from 'papaparse'
import iconv from 'iconv-lite'
import { parseBRL, parseDateBR } from '../../../shared/utils/currency'
import { ParsedTransaction, ParserResult } from './types'

/**
 * Inter extrato de conta
 * Header: Data Lançamento;Histórico;Descrição;Valor;Saldo
 * Encoding: ISO-8859-1 (Latin1), separador: ponto-e-vírgula
 * Valor negativo = despesa
 */
export function parseInter(buffer: Buffer): ParserResult {
  const csv = iconv.decode(buffer, 'latin1')

  // Inter inclui linhas de cabeçalho antes do header real — pula até encontrar "Data Lançamento"
  const lines = csv.split('\n')
  const headerIndex = lines.findIndex(l => l.includes('Data Lan'))
  const cleanCsv = headerIndex >= 0 ? lines.slice(headerIndex).join('\n') : csv

  const result = Papa.parse<{
    'Data Lançamento': string
    'Histórico': string
    'Descrição': string
    'Valor': string
    'Saldo': string
  }>(cleanCsv, {
    header: true,
    delimiter: ';',
    skipEmptyLines: true,
  })

  const transactions: ParsedTransaction[] = []
  const errors: string[] = []

  for (const [i, row] of result.data.entries()) {
    try {
      const rawDate = row['Data Lançamento']?.trim()
      const rawValue = row['Valor']?.trim()
      const description = (row['Descrição'] || row['Histórico'] || '').trim()

      if (!rawDate || !rawValue || !description) continue

      const amount = parseBRL(rawValue)
      if (isNaN(amount)) throw new Error(`Valor inválido: "${rawValue}"`)

      transactions.push({
        date: parseDateBR(rawDate),
        description,
        amount: Math.abs(amount),
        transaction_type: amount < 0 ? 'expense' : 'income',
      })
    } catch (e) {
      errors.push(`Linha ${i + 2}: ${(e as Error).message}`)
    }
  }

  return { transactions, errors }
}
