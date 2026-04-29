export interface ParsedTransaction {
  date: string           // yyyy-mm-dd
  description: string
  amount: number         // sempre positivo
  transaction_type: 'income' | 'expense'
}

export interface ParserResult {
  transactions: ParsedTransaction[]
  errors: string[]
}
