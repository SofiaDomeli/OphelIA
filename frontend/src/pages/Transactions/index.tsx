import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2, X, Check } from 'lucide-react'
import api, { Transaction, Category, Account } from '../../services/api'
import Money from '../../components/ui/Money'

function formatDate(d: string) {
  const [y, m, day] = d.split('-')
  return `${day}/${m}/${y}`
}

export default function Transactions() {
  const qc = useQueryClient()
  const [filters, setFilters] = useState({ q: '', type: '', account_id: '', from: '', to: '', page: 1 })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editCategory, setEditCategory] = useState('')
  const [applyToSimilar, setApplyToSimilar] = useState(false)

  const params = Object.fromEntries(
    Object.entries({ ...filters, limit: 50 }).filter(([, v]) => v !== '' && v !== 0)
  )

  const { data, isLoading } = useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => api.get<{ data: Transaction[]; total: number }>('/transactions', { params }).then(r => r.data),
  })

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  })

  const { data: accounts = [] } = useQuery<Account[]>({
    queryKey: ['accounts'],
    queryFn: () => api.get('/accounts').then(r => r.data),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: object }) =>
      api.patch(`/transactions/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transactions'] }); setEditingId(null) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/transactions/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['transactions'] }),
  })

  const setFilter = (key: string, val: string) =>
    setFilters(f => ({ ...f, [key]: val, page: 1 }))

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-4">
      <h2 className="text-xl font-semibold">Transações</h2>

      {/* Filtros */}
      <div className="card flex flex-wrap gap-3">
        <input
          className="input w-48"
          placeholder="Buscar..."
          value={filters.q}
          onChange={e => setFilter('q', e.target.value)}
        />
        <select className="input w-36" value={filters.type} onChange={e => setFilter('type', e.target.value)}>
          <option value="">Todos</option>
          <option value="income">Receitas</option>
          <option value="expense">Despesas</option>
        </select>
        <select className="input w-40" value={filters.account_id} onChange={e => setFilter('account_id', e.target.value)}>
          <option value="">Todas contas</option>
          {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <input type="date" className="input w-36" value={filters.from} onChange={e => setFilter('from', e.target.value)} />
        <input type="date" className="input w-36" value={filters.to} onChange={e => setFilter('to', e.target.value)} />
      </div>

      {/* Tabela */}
      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <p className="text-center text-gray-500 py-12">Carregando...</p>
        ) : !data?.data.length ? (
          <p className="text-center text-gray-600 py-12">Nenhuma transação encontrada</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500">
                <th className="text-left px-4 py-3">Data</th>
                <th className="text-left px-4 py-3">Descrição</th>
                <th className="text-left px-4 py-3">Conta</th>
                <th className="text-left px-4 py-3">Categoria</th>
                <th className="text-right px-4 py-3">Valor</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.data.map(tx => (
                <tr key={tx.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-4 py-3 text-gray-400">{formatDate(tx.date)}</td>
                  <td className="px-4 py-3 max-w-xs truncate">{tx.description}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{tx.account_name}</td>
                  <td className="px-4 py-3">
                    {editingId === tx.id ? (
                      <div className="flex items-center gap-2">
                        <select
                          className="input py-1 text-xs w-36"
                          value={editCategory}
                          onChange={e => setEditCategory(e.target.value)}
                        >
                          <option value="">Sem categoria</option>
                          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <label className="flex items-center gap-1 text-xs text-gray-400 whitespace-nowrap">
                          <input type="checkbox" checked={applyToSimilar} onChange={e => setApplyToSimilar(e.target.checked)} />
                          similares
                        </label>
                        <button onClick={() => updateMutation.mutate({ id: tx.id, body: { category_id: editCategory || null, apply_to_similar: applyToSimilar } })}>
                          <Check size={14} className="text-green-400" />
                        </button>
                        <button onClick={() => setEditingId(null)}>
                          <X size={14} className="text-gray-500" />
                        </button>
                      </div>
                    ) : (
                      <span
                        className="badge cursor-pointer"
                        style={{ background: (tx.category_color || '#374151') + '33', color: tx.category_color || '#9CA3AF' }}
                        onClick={() => { setEditingId(tx.id); setEditCategory(tx.category_id || '') }}
                      >
                        {tx.category_name || 'Sem categoria'}
                      </span>
                    )}
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${tx.transaction_type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                    <Money value={tx.amount} showSign={tx.transaction_type === 'income'} />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => { if (confirm('Excluir esta transação?')) deleteMutation.mutate(tx.id) }}
                      className="text-gray-600 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800 text-sm text-gray-500">
            <span>{data.total} transações</span>
            <div className="flex gap-2">
              <button
                className="btn-ghost py-1 px-2 text-xs"
                disabled={filters.page === 1}
                onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
              >Anterior</button>
              <span>Página {filters.page}</span>
              <button
                className="btn-ghost py-1 px-2 text-xs"
                disabled={filters.page * 50 >= data.total}
                onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
              >Próxima</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
