// Dates read like "14 Oct 2026", with the day taken in India time.
const parts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
})

function read(iso: string) {
  const found = Object.fromEntries(parts.formatToParts(new Date(iso)).map((p) => [p.type, p.value]))
  return {
    date: `${found.day} ${found.month} ${found.year}`,
    time: `${found.hour}:${found.minute} ${found.dayPeriod!.toLowerCase()}`,
  }
}

export const formatDate = (iso: string) => read(iso).date
export const formatTime = (iso: string) => read(iso).time

export function formatDateTime(iso: string) {
  const { date, time } = read(iso)
  return `${date}, ${time}`
}

/** Money arrives as text such as "125000.00". Grouped the Indian way as text: it is never turned into a number. */
export function formatMoney(text: string) {
  const [, sign, whole, rest] = /^(-?)(\d+)(.*)$/.exec(text) ?? []
  if (!whole) return text
  return `${sign}₹${groupWhole(whole)}${rest}`
}

/** "200000" as "2,00,000": the last three digits, then pairs. */
function groupWhole(whole: string) {
  const head = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')
  return `${head && `${head},`}${whole.slice(-3)}`
}

/** An amount being typed, with its commas put right. Anything that is not a plain amount is left alone. */
export function groupAmount(text: string) {
  const [, whole, rest] = /^(\d+)(\.\d*)?$/.exec(text.replaceAll(',', '')) ?? []
  return whole ? groupWhole(whole) + (rest ?? '') : text
}

/** Puts the commas into an amount box as the person types, keeping the cursor after the same digit. */
export function groupAmountInput(input: HTMLInputElement) {
  const text = groupAmount(input.value)
  if (text === input.value) return
  let digits = input.value.slice(0, input.selectionStart ?? input.value.length).replaceAll(',', '').length
  let at = 0
  while (digits > 0 && at < text.length) if (text[at++] !== ',') digits--
  input.value = text
  input.setSelectionRange(at, at)
}

/** Pay in its own currency. Rupees are grouped the Indian way; other currencies show their code and the text as sent. */
export const formatPay = (text: string, currency = 'INR') => (currency === 'INR' ? formatMoney(text) : `${currency} ${text}`)

/** The value a date and time field needs, in India time (always +5:30). The server reads it back as India time. */
export const toIndiaInput = (iso: string) => new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 16)

/** The India dates of the last `n` days, oldest first, ending on the day of `now`. */
export const lastDays = (n: number, now = Date.now()) =>
  Array.from({ length: n }, (_, i) => formatDate(new Date(now - (n - 1 - i) * 86_400_000).toISOString()))

/** Whole minutes as "2h 15m". */
export const formatMinutes = (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m` : `${minutes}m`)

/** Today in India as "2026-11-27". */
export const todayInIndia = (now = Date.now()) => toIndiaInput(new Date(now).toISOString()).slice(0, 10)

/** A calendar date moved by whole days, such as "2026-12-01" back one. */
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10)
