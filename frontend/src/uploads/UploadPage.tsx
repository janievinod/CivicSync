import { useState } from 'react'
import type { ChangeEvent } from 'react'

const fields = [
  { key: 'work_order_id', label: 'Work order number', type: 'text' },
  { key: 'department', label: 'Department', type: 'text' },
  { key: 'work_type', label: 'Work type', type: 'text' },
  { key: 'street_name', label: 'Location', type: 'text' },
  { key: 'start_date', label: 'Start date', type: 'date' },
  { key: 'end_date', label: 'End date', type: 'date' },
] as const

type Order = Record<(typeof fields)[number]['key'], string>

const API = 'http://localhost:8000/work-orders/upload'

export default function UploadPage() {
  const [fileName, setFileName] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState('')

  async function chooseFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setSubmitted('')
    setOrder(null)
    setMessage('Reading the file...')
    const body = new FormData()
    body.append('file', file)
    try {
      const response = await fetch(API, { method: 'POST', body })
      const data = await response.json()
      if (!response.ok) {
        setMessage(data.detail ?? 'The file could not be read.')
        return
      }
      setFileName(file.name)
      setOrder(data)
      setMessage('')
    } catch {
      setMessage('Cannot reach the backend. Check that it is running.')
    }
  }

  function submit() {
    if (!order) return
    if (fields.some((f) => !order[f.key].trim())) {
      setMessage('Fill in the highlighted fields before submitting.')
      return
    }
    if (order.end_date < order.start_date) {
      setMessage('End date cannot be before the start date.')
      return
    }
    const { street_name, start_date, end_date, work_order_id, department, work_type } = order
    const record = {
      work_order_id,
      department,
      work_type,
      location: { street_name, geometry: null, road_segment_ids: [] },
      schedule: { start_date, end_date },
      status: 'submitted',
      source_document: fileName,
    }
    setMessage('')
    setSubmitted(JSON.stringify(record, null, 2))
  }

  return (
    <main>
      <h1>Upload a work order</h1>
      <p>Reads one work order from a PDF, CSV or XLSX file. Scanned pages are not supported yet.</p>

      <label className="drop">
        PDF, CSV or XLSX
        <input type="file" accept=".pdf,.xlsx,.csv" onChange={chooseFile} />
      </label>

      {order && (
        <section>
          <h2>Check the details</h2>
          {fields.map((f) => (
            <label key={f.key} className={order[f.key].trim() ? 'field' : 'field missing'}>
              {f.label}
              <input
                type={f.type}
                value={order[f.key]}
                onChange={(e) => {
                  setOrder({ ...order, [f.key]: e.target.value })
                  setSubmitted('')
                }}
              />
              {!order[f.key].trim() && <small>Missing. Please fill this in.</small>}
            </label>
          ))}
          <button onClick={submit}>Submit work order</button>
        </section>
      )}

      {message && <p role="alert">{message}</p>}
      {submitted && (
        <section>
          <h2>Work order ready (not saved yet)</h2>
          <pre>{submitted}</pre>
        </section>
      )}
    </main>
  )
}
