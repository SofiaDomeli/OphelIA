import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export default api

// --- Types ---
export interface Account {
  id: string; name: string; bank: string; account_type: string; balance: number; is_active: boolean
}

export interface Category {
  id: string; name: string; color: string; icon: string; is_system: boolean
}

export interface Transaction {
  id: string; account_id: string; category_id: string | null; description: string
  amount: number; transaction_type: 'income' | 'expense'; date: string
  account_name: string; category_name: string | null; category_color: string | null
  is_manual: boolean; notes: string | null
}

export interface ImportBatch {
  id: string; account_id: string; filename: string; bank_parser: string
  imported_count: number; duplicate_count: number; total_rows: number
  imported_at: string; account_name: string
}

export interface DashboardSummary {
  period: string; income: number; expense: number; balance: number
  prev_income: number; prev_expense: number
  accounts: Account[]
}

export interface CategoryStat { category: string; color: string; total: number }
export interface CashFlowWeek { week: string; income: number; expense: number }
