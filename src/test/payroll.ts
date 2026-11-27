import { dev } from './attendance'

export const run = { id: 4, period_start: '2026-10-27', period_end: '2026-11-26', label: 'November 2026', working_days: 22, is_locked: false, generated_at: '2026-11-27T04:00:00Z', total_gross: '125000.50', total_deduction: '1500.00' }
export const slip = {
  id: 9, user: dev, run, currency: 'INR', daily_rate: '1666.67', half_day_value: '833.33', working_days: 22, paid_leave_days: '1.00', unpaid_leave_days: '0.50',
  payable_days: '29.00', late_half_days: '1.00', late_penalty: '100.00', deduction: '1500.00', reimbursement: '250.00', gross: '48483.33',
  reimbursements: [{ what: 'Tea', date: '02 Nov 2026', amount: 'INR 250' }],
  calc: { monthly: '50000.00', cycle_days: 31, paid_days: '31', joined_on: null, late_days: '0.50', late_count: '1.00', earned: '48333.33', cash: '100.00', back: '250.00', uncapped: null,
    events: [{ date: '2026-11-03', day_label: 'Tue 3 Nov', rule: 'More than 90 min late costs half a day', band: 'half_day', amount: '0', currency: 'INR', reason: 'Checked in at 12:00 pm.' }] },
}
export const detail = { run, payslips: [{ ...slip, stale: true, gross_now: '49000.00' }], stale_count: 1 }
export const cycles = [{ month: '2026-11', label: 'November 2026', range: '27 Oct to 26 Nov', start: '2026-10-27', end: '2026-11-26', status: 'Created' }]
export const preview = {
  month: '2026-11', period_start: '2026-10-27', period_end: '2026-11-26', working_days: 22, run_id: 4, run_locked: false, cycles, total_gross: '48483.33', total_deduction: '1500.00', total_repaid: '250.00',
  rows: [{ person: dev, currency: 'INR', daily_rate: '1666.67', working_days: 22, pay_days: 31, joined_on: null, paid_leave_days: '1.00', unpaid_leave_days: '0.50', payable_days: '29.00', late_half_days: '1.00', late_penalty: '100.00', deduction: '1500.00', reimbursement: '250.00', gross: '48483.33' }],
}
export const rate = { id: 2, monthly_salary: '50000.00', daily_rate: '0.00', currency: 'INR', effective_from: '2026-04-01', is_on_payroll: true, notes: 'Joined' }
export const salaries = { cycle_start: '2026-11-27', cycle_end: '2026-12-26', working_days: 21, cycle_days: 30, cycle_gross: '50000.00', rows: [
  { person: dev, role: 'developer', profile: rate, history: [rate], estimate: { daily_rate: '1666.67', deduction: '0.00', gross: '50000.00' } },
] }
