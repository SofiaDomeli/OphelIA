import { ParserResult } from './types'

/**
 * PicPay não exporta extrato em CSV — apenas PDF.
 * Este parser existe como placeholder para quando/se o PicPay
 * disponibilizar exportação CSV no futuro.
 */
export function parsePicPay(_csv: string): ParserResult {
  return {
    transactions: [],
    errors: ['PicPay não exporta CSV de extrato. Use o PDF para consulta manual.'],
  }
}
