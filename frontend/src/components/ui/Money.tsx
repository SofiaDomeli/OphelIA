interface Props {
  value: number
  className?: string
  showSign?: boolean
}

export default function Money({ value, className = '', showSign = false }: Props) {
  const formatted = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)

  const sign = showSign && value > 0 ? '+' : ''
  return <span className={className}>{sign}{formatted}</span>
}
