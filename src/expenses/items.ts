/**
 * Several costs kept in one expense: the expense's amount is their total, and its note lists them,
 * such as "700 - Petrol ~ 400 - Dinner". The server has one amount and one note, and knows nothing of the list.
 */
export interface Item { amount: string; what: string }

const PLAIN = /^(\d{1,8})(?:\.(\d{1,2}))?$/

/** Whole paise, so adding up never touches a decimal. null when the text is not a plain amount. */
export function toPaise(text: string) {
  const [, whole, part = ''] = PLAIN.exec(text.replaceAll(',', '').trim()) ?? []
  return whole ? Number(whole + part.padEnd(2, '0')) : null
}

/** The total as "1100.00". Rows without a readable amount are left out. */
export function totalOf(items: Item[]) {
  const digits = String(items.reduce((sum, item) => sum + (toPaise(item.amount) ?? 0), 0)).padStart(3, '0')
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`
}

/** One row is an ordinary expense, sent as typed. */
export const joinItems = (items: Item[]) =>
  items.length === 1
    ? { amount: items[0]!.amount, note: items[0]!.what }
    : { amount: totalOf(items), note: items.map((item) => `${item.amount} - ${item.what}`).join(' ~ ') }

/** The rows behind an expense. A note that is not a list adding up to the amount is one row, exactly as written. */
export function splitItems(amount: string, note: string): Item[] {
  const items = note.split(' ~ ').map((part) => {
    const [, cost = '', what = ''] = /^([\d,.]+) - (.+)$/.exec(part) ?? []
    return { amount: cost, what }
  })
  const isList = items.length > 1 && items.every((item) => toPaise(item.amount) !== null) && toPaise(totalOf(items)) === toPaise(amount)
  return isList ? items : [{ amount, what: note }]
}
