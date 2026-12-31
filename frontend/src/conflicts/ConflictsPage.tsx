import { useState } from 'react'
import './conflicts.css'

const API = 'http://localhost:8000'

const sampleWorkOrders = [
  {
    work_order_id: 'water',
    department: 'Water',
    work_type: 'pipeline_replacement',
    location: { street_name: 'Velachery Main Road', geometry: null, road_segment_ids: ['RD001'] },
    schedule: { start_date: '2027-01-10', end_date: '2027-01-20' },
    status: 'planned',
  },
  {
    work_order_id: 'electricity',
    department: 'Electricity',
    work_type: 'cable_installation',
    location: { street_name: 'Velachery Main Road', geometry: null, road_segment_ids: ['RD001'] },
    schedule: { start_date: '2027-01-15', end_date: '2027-01-25' },
    status: 'planned',
  },
  {
    work_order_id: 'roads',
    department: 'Roads',
    work_type: 'road_resurfacing',
    location: { street_name: 'Velachery Main Road', geometry: null, road_segment_ids: ['RD001'] },
    schedule: { start_date: '2027-01-18', end_date: '2027-01-30' },
    status: 'planned',
  },
  {
    work_order_id: 'telecom',
    department: 'Telecom',
    work_type: 'fibre_installation',
    location: { street_name: 'Velachery Main Road', geometry: null, road_segment_ids: ['RD001'] },
    schedule: { start_date: '2027-02-02', end_date: '2027-02-08' },
    status: 'planned',
  },
]

type Conflict = {
  id: string
  road: string
  work_order_ids: string[]
  classification: string
  severity: string
  original_dates: Record<string, { start_date: string; end_date: string }>
  reason: string
}
type ScheduleRow = {
  work_order_id: string
  original_dates: { start_date: string; end_date: string }
  proposed_dates: { start_date: string; end_date: string }
  reason: string
}
type ConflictResponse = { conflicts: Conflict[]; needs_review: { work_order_id: string; reason: string }[] }
type ScheduleResponse = { status: string; schedule: ScheduleRow[]; constraints_involved?: string[]; reason?: string; cycles?: string[][] }

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await response.json().catch(() => null) as { detail?: string } | null
  if (!response.ok) {
    throw new Error(payload?.detail ?? `Request failed (${response.status})`)
  }
  if (!payload) throw new Error('The backend returned an empty or invalid response.')
  return payload as T
}

function prettyDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function ConflictsPage() {
  const [conflicts, setConflicts] = useState<Conflict[]>([])
  const [schedule, setSchedule] = useState<ScheduleResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function loadSyntheticData() {
    setLoading(true)
    setError('')
    setConflicts([])
    setSchedule(null)
    const body = { work_orders: sampleWorkOrders }
    try {
      const [conflictResult, scheduleResult] = await Promise.all([
        postJson<ConflictResponse>('/conflicts/detect', body),
        postJson<ScheduleResponse>('/schedule/optimize', body),
      ])
      setConflicts(conflictResult.conflicts)
      setSchedule(scheduleResult)
      if (conflictResult.needs_review.length) {
        setError(`Needs review: ${conflictResult.needs_review.map((item) => item.work_order_id).join(', ')}`)
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The API request failed.')
    } finally {
      setLoading(false)
    }
  }

  const names = Object.fromEntries(sampleWorkOrders.map((order) => [order.work_order_id, order.department]))

  return (
    <main className="cf-page">
      <header className="cf-header">
        <div>
          <span className="cf-eyebrow">CivicSync · coordination prototype</span>
          <h1>Conflict detection &amp; scheduling</h1>
          <p>Rule-based conflict review and constraint-driven date recommendations.</p>
        </div>
        <span className="cf-synthetic">Synthetic data · Velachery Main Road · RD001</span>
      </header>
      <section className="cf-controls">
        <div><h2>2027 demonstration work orders</h2><p>Four sample projects; no live municipal records.</p></div>
        <button type="button" onClick={loadSyntheticData} disabled={loading}>
          {loading ? 'Running both APIs…' : 'Load synthetic data'}
        </button>
      </section>
      {error && <p className="cf-error" role="alert">{error}</p>}

      <section className="cf-section">
        <h2>Detected conflicts</h2>
        {!conflicts.length && !loading && <p className="cf-empty">Load the synthetic data to see conflict results.</p>}
        {conflicts.map((conflict) => (
          <article className="cf-card" key={conflict.id}>
            <div className="cf-card-heading">
              <div><span className="cf-id">{conflict.id}</span><h3>{conflict.road}</h3></div>
              <span className={`cf-badge ${conflict.severity.toLowerCase()}`}>{conflict.severity} · {conflict.classification.replaceAll('_', ' ')}</span>
            </div>
            <p className="cf-pair">{conflict.work_order_ids.map((id) => `${names[id] ?? id} (${id})`).join(' ↔ ')}</p>
            <p>{conflict.reason}</p>
            <div className="cf-dates">
              {conflict.work_order_ids.map((id) => {
                const dates = conflict.original_dates[id]
                return <div key={id}><strong>{names[id] ?? id} · original</strong><span>{prettyDate(dates.start_date)} – {prettyDate(dates.end_date)}</span></div>
              })}
            </div>
          </article>
        ))}
      </section>

      <section className="cf-section">
        <h2>Schedule optimization</h2>
        {schedule?.status === 'infeasible' && (
          <p className="cf-error" role="status">No feasible schedule. Constraints involved: {schedule.constraints_involved?.join(', ') || 'not specified'}.</p>
        )}
        {schedule?.status === 'cyclic' && (
          <p className="cf-error" role="status">Dependency cycle prevents scheduling: {schedule.cycles?.map((cycle) => cycle.join(' → ')).join('; ')}</p>
        )}
        {schedule?.schedule.map((row) => (
          <article className="cf-card cf-schedule" key={row.work_order_id}>
            <div className="cf-schedule-title"><h3>{names[row.work_order_id] ?? row.work_order_id}</h3><span>{row.work_order_id}</span></div>
            <div className="cf-dates">
              <div><strong>Original</strong><span>{prettyDate(row.original_dates.start_date)} – {prettyDate(row.original_dates.end_date)}</span></div>
              <div><strong>Proposed</strong><span>{prettyDate(row.proposed_dates.start_date)} – {prettyDate(row.proposed_dates.end_date)}</span></div>
            </div>
            <p>{row.reason}</p>
          </article>
        ))}
      </section>
      <footer className="cf-footer">Recommendations are computed from the submitted rules and constraints; review before execution.</footer>
    </main>
  )
}
