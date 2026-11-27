import { formatMoney, formatPay } from '@/lib/format'

/** A figure the server added up across people, with no symbol: it may mix currencies. */
export const formatTotal = (text: string) => formatMoney(text).replace('₹', '')

/** With the currency only when every row is paid in the same one. */
export function totalPay(text: string, rows: { currency: string }[]) {
  const [first] = rows
  return first && rows.every((row) => row.currency === first.currency) ? formatPay(text, first.currency) : formatTotal(text)
}

export const MIXED = 'Totals add all currencies together, as on the website.'
