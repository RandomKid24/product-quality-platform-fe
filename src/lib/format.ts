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

export function formatDateTime(iso: string) {
  const { date, time } = read(iso)
  return `${date}, ${time}`
}
