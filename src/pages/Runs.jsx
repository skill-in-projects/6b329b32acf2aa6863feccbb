import { Fragment, useEffect, useState } from 'react'
import { api } from '../api.js'
import { RUN_STATUS_LABELS, formatDateTime, responseLabel, waitLabel } from '../format.js'

export default function Runs() {
  const [runs, setRuns] = useState([])
  const [quota, setQuota] = useState({ dailyQuota: 0, callsToday: 0 })
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const [syncNote, setSyncNote] = useState(null)
  const [openRunId, setOpenRunId] = useState(null)
  // Tries are loaded when a run is opened: { [runId]: { status: 'loading' | 'ready' | 'error', items: [] } }
  const [triesByRun, setTriesByRun] = useState({})

  useEffect(() => {
    let active = true
    api('/api/runs')
      .then(data => {
        if (!active) return
        setRuns(data.runs)
        setQuota({ dailyQuota: data.dailyQuota, callsToday: data.callsToday })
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

  async function loadTries(runId) {
    setTriesByRun(current => ({ ...current, [runId]: { status: 'loading', items: [] } }))
    try {
      const items = await api(`/api/runs/${runId}/tries`)
      setTriesByRun(current => ({ ...current, [runId]: { status: 'ready', items } }))
    } catch {
      setTriesByRun(current => ({ ...current, [runId]: { status: 'error', items: [] } }))
    }
  }

  function toggleTries(runId) {
    if (openRunId === runId) {
      setOpenRunId(null)
      return
    }
    setOpenRunId(runId)
    loadTries(runId)
  }

  return (
    <main className="page">
      <h1>Runs</h1>
      <p className="lead">Each sync run, with the pages synced, the calls used and how it ended.</p>

      <div className="card">
        <div className="outage-row">
          <p className="muted">
            Each run reads the vendor documents from the first page. A page the vendor answers with too many requests is tried again after 1 second, up to 3 times.
          </p>
          <button className="button" type="button" onClick={syncNow} disabled={syncing}>
            {syncing ? 'Syncing...' : 'Sync now'}
          </button>
        </div>
        {syncNote && <p className={`status ${syncNote.type}`}>{syncNote.text}</p>}
        {status === 'ready' && (
          <p className="status muted">
            Calls today: {quota.callsToday} of {quota.dailyQuota}
          </p>
        )}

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
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {runs.map(run => (
                  <Fragment key={run.id}>
                    <tr>
                      <td>{formatDateTime(run.startedAt)}</td>
                      <td>{formatDateTime(run.finishedAt)}</td>
                      <td>
                        <span className={`pill ${run.status}`}>{RUN_STATUS_LABELS[run.status] ?? run.status}</span>
                      </td>
                      <td className="amount">{run.pagesRead}</td>
                      <td className="amount">{run.callsUsed}</td>
                      <td>{run.message ?? '-'}</td>
                      <td>
                        <button className="button small secondary" type="button" onClick={() => toggleTries(run.id)}>
                          {openRunId === run.id ? 'Hide tries' : 'Show tries'}
                        </button>
                      </td>
                    </tr>
                    {openRunId === run.id && (
                      <tr>
                        <td colSpan={7}>
                          <TriesList entry={triesByRun[run.id]} dailyQuota={quota.dailyQuota} onRetry={() => loadTries(run.id)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}

function TriesList({ entry, dailyQuota, onRetry }) {
  if (!entry || entry.status === 'loading') return <p className="status">Loading tries...</p>
  if (entry.status === 'error') {
    return (
      <p className="status error">
        Could not load the tries. <button className="button small secondary" type="button" onClick={onRetry}>Try again</button>
      </p>
    )
  }
  if (entry.items.length === 0) return <p className="status muted">No tries were recorded for this run.</p>

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Page</th>
            <th>Try</th>
            <th>Response</th>
            <th>Wait before</th>
            <th>Calls today</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {entry.items.map(item => (
            <tr key={item.id}>
              <td>{item.page}</td>
              <td>{item.tryNo}</td>
              <td>
                <span className={`pill ${item.responseCode === 200 ? 'succeeded' : 'failed'}`}>{responseLabel(item.responseCode)}</span>
              </td>
              <td>{waitLabel(item.waitMs)}</td>
              <td>{item.callsToday} of {dailyQuota}</td>
              <td>{formatDateTime(item.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
