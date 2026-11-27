// For tests only. Shapes follow the backend's schema (Ledger, Expense, ExpenseDetail).
const ann = { id: 1, name: 'Ann Lee' }
const dev = { id: 2, name: 'Dev Rao' }

export const expense = {
  id: 4, amount: '1234567.50', date: '2026-11-20', category: 'trip', category_other: '', label: 'Trip', note: '<b>Cab</b> to the client', paid_by: dev,
  to_salary: false, repaid_on: null, on_payslip: false, comment_count: 1,
}
export const frozen = { ...expense, id: 5, on_payslip: true, to_salary: true }
export const ledger = {
  month: '2026-12', period_label: 'December 2026 (27 Nov to 26 Dec)', results: [expense, frozen], count: 230, limited: true, total: '2469135.00',
  by_person: [{ person: dev, total: '2469135.00', can_add: true }, { person: ann, total: '0.00', can_add: false }],
  by_category: [{ name: 'Trip', total: '2469135.00' }],
  to_pay: [{ month: '2026-11', label: 'November 2026', count: 2, total: '80.00' }],
  months: [{ month: '2026-12', label: 'December 2026' }, { month: '2026-11', label: 'November 2026' }],
  people: [ann, dev],
}
export const emptyLedger = { ...ledger, results: [], count: 0, limited: false, total: '0.00', by_person: [], by_category: [], to_pay: [] }
export const detail = {
  expense,
  comments: [
    { id: 11, author: ann, body: '<img src=x>', created_at: '2026-11-21T10:00:00+05:30', can_delete: true },
    { id: 12, author: null, body: 'Old note', created_at: '2026-11-21T11:00:00+05:30', can_delete: false },
  ],
}
