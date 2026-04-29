export interface ParsedTransaction {
  date: string           // yyyy-mm-dd
  description: string
  amount: number         // sempre positivo
  transaction_type: 'income' | 'expense'
  external_id?: string   // ID único do banco (ex: UUID do PicPay) — usado no dedup quando disponível
}

export interface ParserResult {
  transactions: ParsedTransaction[]
  errors: string[]
}
