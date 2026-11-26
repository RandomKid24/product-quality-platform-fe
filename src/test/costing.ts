// For tests only. Shapes follow the backend's schema (EstimateList, Estimate, Result, Quote).
export const inputs = {
  name: 'Shop app', client_name: 'Shah Traders', quote_date: '2026-11-26', dedicated_days: '45', client_days: '60',
  rent_monthly: '20000', ai_per_person_month: '2000', margin_percent: '50', margin_mode: 'markup', pitch_price: '', actual_price: '',
  people: [{ name: 'Asha SECRET', role: 'Developer', salary: '98765', time: '20', unit: 'days', ai: true }],
  others: [{ name: 'Hosting', amount: '5000' }],
}
export const result = (total = '120000.00', price = '180000.00') => ({
  months: '1.5', hours_per_month: '240', hours_per_day: '8', mode: 'markup',
  people: [{ name: 'Asha SECRET', role: 'Developer', salary: '98765', time: '20', unit: 'days', ai: true, rate: '411.52', hours: '160', cost: '65843.33' }],
  others: [{ name: 'Hosting', amount: '5000.00' }], ai_heads: 1,
  labour: '65843.33', rent: '30000.00', ai: '3000.00', extra: '5000.00', total, price, profit: '60000.00',
  quoted: price, quoted_profit: '60000.00', quoted_margin: '33.33', quoted_vs_price: '0.00', shown_profit: '60000.00', shown_margin: '33.33',
  has_pitch: false, has_actual: false,
})
export const estimate = { id: 3, inputs, result: result(), updated_at: '2026-11-26T10:00:00+05:30' }
export const estimateList = { results: [{ id: 3, name: 'Shop <b>app</b>', client_name: 'Shah Traders', quote_date: '2026-11-26', cost: '120000.00', price: '180000.00', profit: '60000.00', margin: '33.33', actual: null, actual_minus_quoted: null }] }
export const quote = { name: 'Shop app', client_name: 'Shah Traders', quote_date: '2026-11-26', lines: [{ label: 'Developer', qty: '160 hrs', amount: '150000.00' }, { label: '<i>Hosting</i>', qty: '', amount: '30000.00' }], price: '180000.00' }
