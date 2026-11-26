// For tests only. Shapes follow the backend's schema (LeadBoard, LeadDetail, SubmissionList).
export const lead = {
  id: 11, full_name: 'Meera <i>Shah</i>', email: 'meera@example.com', phone: '98200 00000', company_name: 'Shah Traders', industry: 'Retail', need: 'Billing',
  details: '<script>window.__x=1</script>\nWe need a billing app.', is_submission: false, status: 'estimation', quoted_amount: null as string | null, won_amount: null as string | null,
  product: null as { id: number; name: string } | null, converted_at: null as string | null, created_at: '2026-11-20T09:00:00+05:30',
}
export const won = { ...lead, id: 12, full_name: 'Won Client', status: 'won', won_amount: '12500000.50' }
export const project = { ...won, id: 13, full_name: 'Already Project', product: { id: 4, name: 'Shah app' }, converted_at: '2026-11-21T09:00:00+05:30' }
export const submission = { ...lead, id: 14, full_name: 'Form Person', is_submission: true, status: 'generated' }
const column = (value: string, label: string, count: number, total: string | null = null) => ({ value, label, count, total })
export const board = {
  columns: [column('generated', 'Lead generated', 0), column('req_gathering', 'Requirement gathering', 0), column('estimation', 'Estimation', 1),
    column('quote_sent', 'Quotation sent', 0, '0.00'), column('won', 'Won', 2, '25000001.00'), column('lost', 'Lost', 0)],
  leads: [lead, won, project],
}
export const noBoard = { columns: board.columns.map((c) => ({ ...c, count: 0, total: c.total === null ? null : '0.00' })), leads: [] }
const logKinds = [{ value: 'note', label: 'Note' }, { value: 'call', label: 'Call' }]
export const detail = (item = lead) => ({
  lead: item, log_kinds: logKinds,
  logs: [
    { id: 2, kind: 'status', title: '', text: 'They asked for a price', from_status: 'req_gathering', to_status: 'estimation', amount: null, author: { id: 1, name: 'Asha K' }, created_at: '2026-11-21T09:00:00+05:30' },
    { id: 1, kind: 'call', title: 'First call', text: '<b>keen</b>', from_status: '', to_status: '', amount: null, author: null, created_at: '2026-11-20T10:00:00+05:30' },
  ],
})
export const HOOK = 'https://api.example.com/api/v1/leads/SECRET-TOKEN/'
export const website = { results: [submission, lead], webhook_url: HOOK, count: 2, page: 1, pages: 1 }
