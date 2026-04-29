import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, CheckCircle, AlertCircle, Info } from 'lucide-react'
import api, { Account, ImportBatch } from '../../services/api'
import Money from '../../components/ui/Money'

const PARSERS = [
  { value: 'nubank-conta', label: 'Nubank — Conta corrente' },
  { value: 'nubank-fatura', label: 'Nubank — Fatura do cartão' },
  { value: 'inter', label: 'Inter — Extrato' },
]

const PICPAY_NOTE = 'PicPay só exporta extrato em PDF — não suporta importação por CSV.'

interface PreviewResult {
  transactions: { date: string; description: string; amount: number; transaction_type: string }[]
  errors: string[]
  total: number
}

export default function Import() {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [parser, setParser] = useState('nubank-conta')
  const [accountId, setAccountId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [result, setResult] = useState<{ imported: number; duplicates: number } | null>(null)

  const { data: accounts = [] } = useQuery<Account[]>({
    queryKey: ['accounts'],
    queryFn: () => api.get('/accounts').then(r => r.data),
  })

  const { data: batches = [] } = useQuery<ImportBatch[]>({
    queryKey: ['batches'],
    queryFn: () => api.get('/import/batches').then(r => r.data),
  })

  const previewMutation = useMutation({
    mutationFn: (fd: FormData) => api.post<PreviewResult>('/import/preview', fd),
    onSuccess: r => setPreview(r.data),
  })

  const confirmMutation = useMutation({
    mutationFn: (fd: FormData) => api.post('/import/confirm', fd),
    onSuccess: r => {
      setResult(r.data)
      setPreview(null)
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      qc.invalidateQueries({ queryKey: ['batches'] })
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  function buildForm() {
    const fd = new FormData()
    if (file) fd.append('file', file)
    fd.append('parser', parser)
    fd.append('account_id', accountId)
    return fd
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <h2 className="text-xl font-semibold">Importar Extrato</h2>

      <div className="grid grid-cols-2 gap-6">
        {/* Form */}
        <div className="card space-y-4">
          <h3 className="font-medium">Novo import</h3>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Banco / tipo</label>
            <select className="input" value={parser} onChange={e => { setParser(e.target.value); setPreview(null); setResult(null) }}>
              {PARSERS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Conta destino</label>
            <select className="input" value={accountId} onChange={e => setAccountId(e.target.value)}>
              <option value="">Selecione a conta</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Arquivo CSV</label>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="input py-1.5 text-xs cursor-pointer file:mr-3 file:py-1 file:px-2 file:rounded file:border-0 file:bg-brand/20 file:text-brand-light file:text-xs"
              onChange={e => { setFile(e.target.files?.[0] || null); setPreview(null); setResult(null) }}
            />
          </div>

          <button
            className="btn-primary w-full flex items-center justify-center gap-2"
            disabled={!file || !accountId || previewMutation.isPending}
            onClick={() => previewMutation.mutate(buildForm())}
          >
            <Upload size={16} />
            {previewMutation.isPending ? 'Processando...' : 'Pré-visualizar'}
          </button>

          {result && (
            <div className="bg-green-900/20 border border-green-800 rounded-lg p-3 flex items-start gap-2">
              <CheckCircle size={16} className="text-green-400 mt-0.5" />
              <div className="text-sm">
                <p className="text-green-400 font-medium">Import concluído!</p>
                <p className="text-gray-400">{result.imported} importadas · {result.duplicates} duplicatas ignoradas</p>
              </div>
            </div>
          )}

          <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-3 flex items-start gap-2">
            <Info size={14} className="text-blue-400 mt-0.5 shrink-0" />
            <p className="text-xs text-gray-400">{PICPAY_NOTE}</p>
          </div>
        </div>

        {/* Preview */}
        {preview && (
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Preview — {preview.total} transações</h3>
              <button
                className="btn-primary text-sm flex items-center gap-2"
                disabled={confirmMutation.isPending}
                onClick={() => confirmMutation.mutate(buildForm())}
              >
                <CheckCircle size={14} />
                {confirmMutation.isPending ? 'Importando...' : 'Confirmar import'}
              </button>
            </div>

            {preview.errors.length > 0 && (
              <div className="bg-yellow-900/20 border border-yellow-800 rounded-lg p-3">
                <p className="text-yellow-400 text-xs font-medium mb-1">Avisos ({preview.errors.length})</p>
                {preview.errors.slice(0, 3).map((e, i) => (
                  <p key={i} className="text-xs text-gray-400">{e}</p>
                ))}
              </div>
            )}

            <div className="max-h-96 overflow-y-auto space-y-1">
              {preview.transactions.slice(0, 50).map((tx, i) => (
                <div key={i} className="flex items-center justify-between bg-gray-800/50 rounded px-3 py-2 text-sm">
                  <div>
                    <p className="truncate max-w-xs">{tx.description}</p>
                    <p className="text-xs text-gray-500">{tx.date}</p>
                  </div>
                  <Money
                    value={tx.amount}
                    className={tx.transaction_type === 'income' ? 'text-green-400 text-sm font-medium' : 'text-red-400 text-sm font-medium'}
                  />
                </div>
              ))}
              {preview.transactions.length > 50 && (
                <p className="text-xs text-gray-600 text-center pt-1">+ {preview.transactions.length - 50} mais</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Histórico */}
      <div className="card">
        <h3 className="font-medium mb-3">Histórico de imports</h3>
        {batches.length === 0 ? (
          <p className="text-sm text-gray-600 text-center py-6">Nenhum import realizado ainda</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500 text-xs">
                <th className="text-left px-2 py-2">Data</th>
                <th className="text-left px-2 py-2">Arquivo</th>
                <th className="text-left px-2 py-2">Conta</th>
                <th className="text-left px-2 py-2">Parser</th>
                <th className="text-right px-2 py-2">Importadas</th>
                <th className="text-right px-2 py-2">Duplicatas</th>
              </tr>
            </thead>
            <tbody>
              {batches.map(b => (
                <tr key={b.id} className="border-b border-gray-800/50 hover:bg-gray-800/20">
                  <td className="px-2 py-2 text-gray-400 text-xs">{new Date(b.imported_at).toLocaleString('pt-BR')}</td>
                  <td className="px-2 py-2 max-w-xs truncate text-xs">{b.filename}</td>
                  <td className="px-2 py-2 text-xs">{b.account_name}</td>
                  <td className="px-2 py-2 text-xs text-gray-400">{b.bank_parser}</td>
                  <td className="px-2 py-2 text-right text-green-400">{b.imported_count}</td>
                  <td className="px-2 py-2 text-right text-gray-500">{b.duplicate_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
