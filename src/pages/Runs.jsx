import { Fragment, useEffect, useState } from 'react'
import { api } from '../api.js'
import { RUN_STATUS_LABELS, formatDateTime, responseClass, responseLabel, waitLabel } from '../format.js'

export default function Runs() {
  const [runs, setRuns] = useState([])
  const [quota, setQuota] = useState({ dailyQuota: 0, callsToday: 0 })
  const [connection, setConnection] = useState(null)
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const [syncNote, setSyncNote] = useState(null)
  const [reconnecting, setReconnecting] = useState(false)
  const [connectionNote, setConnectionNote] = useState(null)
  const [openRunId, setOpenRunId] = useState(null)
  // Tries are loaded when a run is opened: { [runId]: { status: 'loading' | 'ready' | 'error', items: [] } }
  const [triesByRun, setTriesByRun] = useState({})

  useEffect(() => {
    let active = true
    Promise.all([api('/api/runs'), api('/api/connection')])
      .then(([runsData, connectionData]) => {
        if (!active) return
        setRuns(runsData.runs)
        setQuota({ dailyQuota: runsData.dailyQuota, callsToday: runsData.callsToday })
        setConnection(connectionData)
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

  async function reconnect() {
    setReconnecting(true)
    setConnectionNote({ type: 'muted', text: 'Reconnecting...' })
    try {
      const data = await api('/api/connection/reconnect', { method: 'POST' })
      setConnection(data)
      setConnectionNote({ type: 'success', text: 'Reconnected. You can sync now.' })
    } catch {
      setConnectionNote({ type: 'error', text: 'Could not reconnect. Try again.' })
    } finally {
      setReconnecting(false)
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

      {status === 'ready' && connection?.refreshRevoked && (
        <div className="banner" role="alert">
          <div>
            <strong>Reconnect required</strong>
            The vendor no longer accepts this login. Reconnect, then sync again.
          </div>
          <button className="button" type="button" onClick={reconnect} disabled={reconnecting}>
            {reconnecting ? 'Reconnecting...' : 'Reconnect'}
          </button>
        </div>
      )}

      {status === 'ready' && connection && (
        <ConnectionCard
          connection={connection}
          onReconnect={reconnect}
          reconnecting={reconnecting}
          note={connectionNote}
        />
      )}

      <div className="card">
        <div className="outage-row">
          <p className="muted">
            A run reads the vendor documents from the first page, or continues from the last saved page of a run that stopped. A page the vendor answers with too many requests is tried again after 1, 2 and then 4 seconds, up to 3 times.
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

function ConnectionCard({ connection, onReconnect, reconnecting, note }) {
  const [now, setNow] = useState(() => Date.now())
  const expiresAt = connection.accessExpiresAt ? new Date(connection.accessExpiresAt).getTime() : null

  // A local clock for the countdown only: it does not ask the server for anything
  useEffect(() => {
    if (!expiresAt) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [expiresAt])

  let expiryText = 'No access token yet.'
  if (expiresAt && expiresAt > now) {
    expiryText = `Access token expires in ${Math.ceil((expiresAt - now) / 1000)} s.`
  } else if (expiresAt) {
    expiryText = 'Access token expired. It is refreshed on the next page that needs it.'
  }

  return (
    <section className="card">
      <h2>Connection</h2>
      <p>{expiryText}</p>
      <p className="muted">Refreshes in the latest run: {connection.refreshesLastRun}</p>
      {connection.refreshRevoked && (
        <div className="actions">
          <button className="button small" type="button" onClick={onReconnect} disabled={reconnecting}>
            {reconnecting ? 'Reconnecting...' : 'Reconnect'}
          </button>
        </div>
      )}
      {note && <p className={`status ${note.type}`}>{note.text}</p>}
    </section>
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
            <th>Error code</th>
            <th>Wait before</th>
            <th>Calls today</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {entry.items.map(item => (
            <tr key={item.id}>
              <td>{item.page}</td>
              <td>{item.refreshResult ? '-' : item.tryNo}</td>
              <td>
                <span className={`pill ${responseClass(item)}`}>{responseLabel(item)}</span>
              </td>
              <td>{item.errorCode ?? '-'}</td>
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
