import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { RUN_STATUS_LABELS, formatDateTime } from '../format.js'

export default function Runs() {
  const [runs, setRuns] = useState([])
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    api('/api/runs')
      .then(data => {
        if (!active) return
        setRuns(data)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [attempt])

  function retry() {
    setStatus('loading')
    setAttempt(attempt + 1)
  }

  return (
    <main className="page">
      <h1>Runs</h1>
      <p className="lead">Each night sync run, with the pages read, the calls used and how it ended.</p>

      <div className="card">
        {status === 'loading' && <p className="status">Loading runs...</p>}
        {status === 'error' && (
          <p className="status error">
            Could not load runs. <button className="button small secondary" type="button" onClick={retry}>Try again</button>
          </p>
        )}
        {status === 'ready' && runs.length === 0 && (
          <p className="status muted">No runs yet.</p>
        )}
        {status === 'ready' && runs.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Started</th>
                  <th>Finished</th>
                  <th>Status</th>
                  <th className="amount">Pages</th>
                  <th className="amount">Calls used</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {runs.map(run => (
                  <tr key={run.id}>
                    <td>{formatDateTime(run.startedAt)}</td>
                    <td>{formatDateTime(run.finishedAt)}</td>
                    <td>
                      <span className={`pill ${run.status}`}>{RUN_STATUS_LABELS[run.status] ?? run.status}</span>
                    </td>
                    <td className="amount">{run.pagesRead}</td>
                    <td className="amount">{run.callsUsed}</td>
                    <td>{run.message ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}
