/** Converte "R$ 1.234,56" ou "1.234,56" ou "-1234.56" para número */
export function parseBRL(raw: string): number {
  const cleaned = raw
    .replace(/R\$\s*/g, '')
    .replace(/\s/g, '')
    .replace(/\./g, '')   // remove separador de milhar BR
    .replace(',', '.')    // converte decimal BR
  return parseFloat(cleaned)
}

/** "dd/mm/yyyy" → "yyyy-mm-dd" */
export function parseDateBR(raw: string): string {
  const [day, month, year] = raw.split('/').map(s => s.trim())
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

/** "dd/mm/yyyy hh:mm:ss" → "yyyy-mm-dd" */
export function parseDateTimeBR(raw: string): string {
  return parseDateBR(raw.split(' ')[0])
}
