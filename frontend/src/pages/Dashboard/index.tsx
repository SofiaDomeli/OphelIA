import { useQuery } from '@tanstack/react-query'
import { TrendingUp, TrendingDown, Wallet, ArrowRight } from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, PieChart, Pie, Legend,
} from 'recharts'
import api, { DashboardSummary, CategoryStat, CashFlowWeek } from '../../services/api'
import Money from '../../components/ui/Money'

function StatCard({ label, value, prev, type }: {
  label: string; value: number; prev?: number; type: 'income' | 'expense' | 'balance'
}) {
  const colors = { income: 'text-green-400', expense: 'text-red-400', balance: 'text-blue-400' }
  const diff = prev !== undefined ? value - prev : undefined
  return (
    <div className="card">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <Money value={value} className={`text-2xl font-bold ${colors[type]}`} />
      {diff !== undefined && (
        <p className={`text-xs mt-1 ${diff >= 0 ? 'text-green-500' : 'text-red-500'}`}>
          {diff >= 0 ? <TrendingUp size={12} className="inline mr-1" /> : <TrendingDown size={12} className="inline mr-1" />}
          <Money value={Math.abs(diff)} showSign /> vs mês anterior
        </p>
      )}
    </div>
  )
}

const WEEK_LABEL = (w: string) => {
  const d = new Date(w)
  return `${d.getDate()}/${d.getMonth() + 1}`
}

export default function Dashboard() {
  const { data: summary } = useQuery<DashboardSummary>({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => api.get('/dashboard/summary').then(r => r.data),
  })

  const { data: categories = [] } = useQuery<CategoryStat[]>({
    queryKey: ['dashboard', 'by-category'],
    queryFn: () => api.get('/dashboard/by-category').then(r => r.data),
  })

  const { data: cashFlow = [] } = useQuery<CashFlowWeek[]>({
    queryKey: ['dashboard', 'cash-flow'],
    queryFn: () => api.get('/dashboard/cash-flow').then(r => r.data),
  })

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <h2 className="text-xl font-semibold">Dashboard</h2>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Receitas" value={summary?.income ?? 0} prev={summary?.prev_income} type="income" />
        <StatCard label="Despesas" value={summary?.expense ?? 0} prev={summary?.prev_expense} type="expense" />
        <StatCard label="Saldo do mês" value={summary?.balance ?? 0} type="balance" />
      </div>

      {/* Saldo por conta */}
      {summary?.accounts && summary.accounts.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-medium text-gray-400 mb-3">Saldo por conta</h3>
          <div className="grid grid-cols-2 gap-3">
            {summary.accounts.map(a => (
              <div key={a.id} className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <Wallet size={16} className="text-brand-light" />
                  <span className="text-sm">{a.name}</span>
                </div>
                <Money value={a.balance} className="text-sm font-medium text-green-400" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {/* Cash flow semanal */}
        <div className="card">
          <h3 className="text-sm font-medium text-gray-400 mb-4">Fluxo de caixa (semanas)</h3>
          {cashFlow.length === 0 ? (
            <p className="text-sm text-gray-600 text-center py-8">Sem dados no período</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={cashFlow} barSize={18}>
                <XAxis dataKey="week" tickFormatter={WEEK_LABEL} tick={{ fontSize: 11, fill: '#9CA3AF' }} />
                <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)}
                  contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8 }}
                />
                <Bar dataKey="income" name="Receita" fill="#22C55E" radius={[4,4,0,0]} />
                <Bar dataKey="expense" name="Despesa" fill="#EF4444" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Gastos por categoria */}
        <div className="card">
          <h3 className="text-sm font-medium text-gray-400 mb-4">Gastos por categoria</h3>
          {categories.length === 0 ? (
            <p className="text-sm text-gray-600 text-center py-8">Sem dados no período</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={categories} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={80} paddingAngle={3}>
                  {categories.map((c, i) => (
                    <Cell key={i} fill={c.color || '#6B7280'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)}
                  contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8 }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#9CA3AF' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
