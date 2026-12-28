import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { RUN_STATUS_LABELS, formatDateTime } from '../format.js'

export default function Runs() {
  const [runs, setRuns] = useState([])
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const [syncNote, setSyncNote] = useState(null)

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

  async function syncNow() {
    setSyncing(true)
    setSyncNote({ type: 'muted', text: 'Syncing... this takes a few seconds.' })
    try {
      const run = await api('/api/runs/sync', { method: 'POST' })
      setSyncNote({ type: run.status === 'succeeded' ? 'success' : 'error', text: run.message })
      setAttempt(current => current + 1)
    } catch (error) {
      setSyncNote({ type: 'error', text: error.message || 'Could not start the sync. Try again.' })
    } finally {
      setSyncing(false)
    }
  }

  return (
    <main className="page">
      <h1>Runs</h1>
      <p className="lead">Each night sync run, with the pages read, the calls used and how it ended.</p>

      <div className="card">
        <div className="outage-row">
          <p className="muted">Each run reads the vendor documents from the first page and copies them into the team copy.</p>
          <button className="button" type="button" onClick={syncNow} disabled={syncing}>
            {syncing ? 'Syncing...' : 'Sync now'}
          </button>
        </div>
        {syncNote && <p className={`status ${syncNote.type}`}>{syncNote.text}</p>}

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
