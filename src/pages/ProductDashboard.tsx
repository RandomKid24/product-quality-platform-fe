import { useProductDashboard, type ProductDashboard as Data } from '@/api/dashboards'
import { useMeta, type Option } from '@/api/tickets'
import { AreaChart } from '@/components/ui/area-chart'
import { BarList } from '@/components/ui/bar-list'
import { KpiStrip } from '@/components/ui/kpi-strip'
import { ActivityList, shortDay, words } from '@/dashboards/ActivityList'
import { formatDate } from '@/lib/format'
import { Loaded, Panel } from '@/profile/Panel'
import { ProductFrame } from '@/products/ProductFrame'

const named = (options: Option[] | undefined, value: string) => options?.find((o) => o.value === value)?.label ?? words(value)

/** The server sends severities by the alphabet; show them worst first, as meta lists them. */
const rank = (options: Option[] | undefined, value: string) => options?.findIndex((o) => o.value === value) ?? 0

function Bars({ id, title, rows, empty }: { id: string; title: string; rows: { label: string; value: number }[]; empty: string }) {
  return (
    <Panel id={id} title={title}>
      {rows.some((r) => r.value > 0) ? <BarList items={rows} /> : <p className="text-sm text-muted-foreground">{empty}</p>}
    </Panel>
  )
}

function Chart({ id, title, name, points, empty }: { id: string; title: string; name: string; points: { date: string; value: number }[]; empty: string }) {
  return (
    <Panel id={id} title={title}>
      {points.some((p) => p.value > 0)
        // A curve would dip below zero between quiet and busy days.
        ? <AreaChart smooth={false} series={[{ name, data: points.map((p) => p.value) }]} labels={points.map((p) => shortDay(p.date, formatDate))} />
        : <p className="text-sm text-muted-foreground">{empty}</p>}
    </Panel>
  )
}

function Figures({ data: d }: { data: Data }) {
  const meta = useMeta().data
  const scores = d.csat_by_day.flatMap((day) => (day.avg === null ? [] : [{ date: day.date, value: day.avg }]))
  return (
    <div className="grid gap-3">
      <KpiStrip items={[
        { label: 'Open errors', value: d.open_errors, hint: `${d.total_errors} in total, ${d.resolved_errors} resolved` },
        { label: 'Open tickets', value: d.open_tickets, hint: `${d.total_tickets} in total` },
        { label: 'Survey answers', value: d.total_responses, hint: `${d.survey_count} ${d.survey_count === 1 ? 'survey' : 'surveys'}` },
        { label: 'Average score', value: d.avg_score === null ? 'None yet' : d.avg_score.toFixed(1) },
      ]} />
      <div className="grid items-start gap-3 md:grid-cols-2">
        <Chart id="errors-day" title="Errors each day, last 30 days" name="Errors" points={d.errors_by_day.map((p) => ({ date: p.date, value: p.count }))} empty="No errors in the last 30 days." />
        <Chart id="burndown" title="Open tickets, last 30 days" name="Open tickets" points={d.ticket_burndown.map((p) => ({ date: p.date, value: p.open }))} empty="No open tickets in the last 30 days." />
        <Bars id="severity" title="Errors by severity" empty="No errors yet." rows={[...d.errors_by_severity].sort((a, b) => rank(meta?.error_severities, a.severity) - rank(meta?.error_severities, b.severity)).map((r) => ({ label: named(meta?.error_severities, r.severity), value: r.count }))} />
        <Bars id="error-status" title="Errors by status" empty="No errors yet." rows={d.error_status_breakdown.map((r) => ({ label: named(meta?.error_statuses, r.status), value: r.count }))} />
        <Bars id="ticket-status" title="Tickets by status" empty="No tickets yet." rows={d.tickets_by_status.map((r) => ({ label: named(meta?.ticket_statuses, r.status), value: r.count }))} />
        {scores.length > 1
          ? <Chart id="scores" title="Survey score by day" name="Average score" points={scores} empty="No scores yet." />
          : (
            <Panel id="scores" title="Survey score by day">
              <p className="text-sm text-muted-foreground">{scores[0] ? `Only one day has scores so far: ${scores[0].value.toFixed(1)} on ${formatDate(scores[0].date)}.` : 'No scores yet.'}</p>
            </Panel>
          )}
      </div>
      <Panel id="recent" title="Recent activity">
        <ActivityList rows={d.recent_activity} label="Recent activity" empty="Nothing has happened on this product yet." />
      </Panel>
    </div>
  )
}

function Dashboard({ id }: { id: number }) {
  const dashboard = useProductDashboard(id)
  return <Loaded query={dashboard} what="the dashboard">{(data) => <Figures data={data} />}</Loaded>
}

export function ProductDashboard() {
  return <ProductFrame>{(product) => <Dashboard id={product.id} />}</ProductFrame>
}
