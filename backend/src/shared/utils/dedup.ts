import crypto from 'crypto'

export function dedupHash(
  accountId: string,
  date: string,
  description: string,
  amount: number
): string {
  const raw = `${accountId}|${date}|${description.toLowerCase().trim()}|${Math.round(amount * 100)}`
  return crypto.createHash('sha256').update(raw).digest('hex')
}
