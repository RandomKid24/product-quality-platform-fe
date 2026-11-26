// For tests only. Shapes follow the backend's schema (SurveyList, SurveyDetail, Hub).
const nps = {
  id: 4, name: 'Q4 <b>NPS</b>', description: 'How are we doing?', survey_type: 'nps', status: 'active',
  product: { id: 1, name: 'Aurora Mobile' }, created_by: { id: 1, name: 'Asha K' }, created_at: '2026-11-01T10:00:00+05:30',
  response_count: 60, public_url: 'https://api.example.com/feedback/respond/4/',
}
const draft = { ...nps, id: 5, name: 'Support check', survey_type: 'csat', status: 'draft', created_by: null, response_count: 0, public_url: null, description: '' }
export const surveyList = { results: [nps, draft], count: 2, page: 1, pages: 1 }
export const noSurveys = { results: [], count: 0, page: 1, pages: 1 }
export const surveyDetail = {
  survey: nps, average: 7.4, nps: -12,
  distribution: Array.from({ length: 11 }, (_, score) => ({ score, count: score === 9 ? 40 : score === 3 ? 20 : 0 })),
  responses: [
    { id: 2, score: 3, score_label: 'Detractor', comment: '<img src=x onerror=alert(1)>\nSecond line', contact_name: 'Ravi', contact_email: 'ravi@example.com', created_at: '2026-11-20T09:00:00+05:30' },
    { id: 1, score: 9, score_label: 'Promoter', comment: '', contact_name: '', contact_email: '', created_at: '2026-11-19T09:00:00+05:30' },
  ],
}
export const emptyDetail = { survey: draft, average: null, nps: null, distribution: [1, 2, 3, 4, 5].map((score) => ({ score, count: 0 })), responses: [] }
export const hub = {
  products: [
    { product: { id: 1, name: 'Aurora Mobile' }, survey_count: 2, response_count: 60, average: 7.4 },
    { product: { id: 2, name: 'Billing' }, survey_count: 0, response_count: 0, average: null },
  ],
  total_responses: 60, average: 7.4, active_surveys: [nps],
  sentiment: [{ product: { id: 1, name: 'Aurora Mobile' }, records: [{ date: '2026-11-20', score: -0.4, source: 'survey' }, { date: '2026-11-10', score: 0.6, source: 'manual' }] }],
}
export const noHub = { products: [], total_responses: 0, average: null, active_surveys: [], sentiment: [] }
