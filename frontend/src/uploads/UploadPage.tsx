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

// Sample result until the real extraction API exists. End date is left blank on purpose.
const sample: Order = {
  work_order_id: 'WTR-001',
  department: 'water',
  work_type: 'pipeline_replacement',
  street_name: 'Velachery Main Road',
  start_date: '2027-01-10',
  end_date: '',
}

export default function UploadPage() {
  const [fileName, setFileName] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState('')

  function chooseFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setSubmitted('')
    if (!/\.(pdf|xlsx|csv)$/i.test(file.name)) {
      setOrder(null)
      setMessage('Choose a PDF, XLSX or CSV file.')
      return
    }
    setMessage('')
    setFileName(file.name)
    setOrder(sample)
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
      <p>Demo mode: the file is not read yet, so the details below are sample data.</p>

      <label className="drop">
        PDF, XLSX or CSV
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
