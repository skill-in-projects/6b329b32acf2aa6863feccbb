import { useEffect, useState } from 'react'
import { api, sendJson } from '../api.js'
import { formatDateTime } from '../format.js'

const SWITCHES = [
  { key: 'brokenA', label: 'Broken build A', hint: 'A 429 on the last page counts as "no more pages".' },
  { key: 'brokenB', label: 'Broken build B', hint: 'Retries every 100 ms, up to 10 times, ignoring Retry-After.' },
  { key: 'brokenC', label: 'Broken build C', hint: 'Adds a new copy of each document instead of updating it.' },
]

export default function FailureLab() {
  const [state, setState] = useState(null)
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [running, setRunning] = useState(null)
  const [note, setNote] = useState(null)

  useEffect(() => {
    let active = true
    api('/api/lab')
      .then(data => {
        if (!active) return
        setState(data)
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

  async function toggleSwitch(key) {
    const next = { ...state.switches, [key]: !state.switches[key] }
    setState({ ...state, switches: next })
    try {
      await sendJson('/api/lab/switches', 'PUT', next)
      setNote({ type: 'muted', text: 'Switches saved. Run the scenarios again to see the change.' })
    } catch {
      setNote({ type: 'error', text: 'Could not save the switches. Try again.' })
      setAttempt(current => current + 1)
    }
  }

  // Runs the scenarios one after another, so each request stays short
  async function runScenarios(numbers) {
    const label = numbers.length === 1 ? `scenario ${numbers[0]}` : 'all six scenarios'
    setNote({ type: 'muted', text: `Running ${label}...` })
    try {
      for (const number of numbers) {
        setRunning(number)
        const result = await api(`/api/lab/scenarios/${number}/run`, { method: 'POST' })
        setState(current => ({ ...current, recent: [result, ...current.recent] }))
      }
      setNote({ type: 'success', text: `Finished ${label}.` })
    } catch (error) {
      setNote({ type: 'error', text: error.message || 'A scenario could not run. Try again.' })
    } finally {
      setRunning(null)
    }
  }

  if (status === 'loading') return <main className="page"><p className="status">Loading the Failure Lab...</p></main>
  if (status === 'error' || !state) {
    return (
      <main className="page">
        <p className="status error">
          Could not load the Failure Lab. <button className="button small secondary" type="button" onClick={retry}>Try again</button>
        </p>
      </main>
    )
  }

  const busy = running !== null

  return (
    <main className="page">
      <h1>Failure Lab</h1>
      <p className="lead">
        Each scenario runs the sync job against a scripted vendor. It passes only when every document from the vendor&apos;s list is in the copy exactly once.
      </p>

      <section className="card">
        <h2>Broken build switches</h2>
        <p className="muted">Turn one on to swap a faulty version of the sync job in, then run the scenarios to see whether the tests notice.</p>
        {SWITCHES.map(sw => (
          <label key={sw.key} className="switch-row">
            <input
              type="checkbox"
              checked={state.switches[sw.key]}
              disabled={busy}
              onChange={() => toggleSwitch(sw.key)}
            />
            <span>
              <strong>{sw.label}</strong> <span className="muted">{sw.hint}</span>
            </span>
          </label>
        ))}
        {note && <p className={`status ${note.type}`}>{note.text}</p>}
      </section>

      <section className="card">
        <div className="outage-row">
          <h2>Scenarios</h2>
          <button className="button" type="button" onClick={() => runScenarios(state.scenarios.map(s => s.number))} disabled={busy}>
            {busy ? 'Running...' : 'Run all six'}
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Latest result</th>
                <th>Details</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {state.scenarios.map(scenario => {
                const latest = state.recent.find(r => r.scenario === scenario.number && r.switches === switchLabel(state.switches))
                  ?? state.recent.find(r => r.scenario === scenario.number)
                return (
                  <tr key={scenario.number}>
                    <td>
                      <strong>{scenario.number}. {scenario.name}</strong>
                      <div className="muted">{scenario.description}</div>
                    </td>
                    <td>
                      {running === scenario.number && <span className="pill">Running</span>}
                      {running !== scenario.number && latest && (
                        <span className={`pill ${latest.passed ? 'succeeded' : 'failed'}`}>{latest.passed ? 'Pass' : 'Fail'}</span>
                      )}
                      {running !== scenario.number && !latest && <span className="muted">Not run yet</span>}
                      {latest && <div className="muted">Switches: {latest.switches}</div>}
                    </td>
                    <td>
                      {latest ? (
                        <>
                          <div>{latest.docsPresent} of {latest.docsExpected} documents there, {latest.missing} missing, {latest.duplicates} extra copies.</div>
                          <div className="muted">Calls used: {latest.callsUsed} of {latest.callBudget} (for information, not part of the pass rule).</div>
                          <div className="muted">{formatDateTime(latest.createdAt)}</div>
                        </>
                      ) : '-'}
                    </td>
                    <td>
                      <button className="button small secondary" type="button" onClick={() => runScenarios([scenario.number])} disabled={busy}>
                        Run
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

function switchLabel(switches) {
  const names = []
  if (switches.brokenA) names.push('A')
  if (switches.brokenB) names.push('B')
  if (switches.brokenC) names.push('C')
  return names.length === 0 ? 'none' : names.join(', ')
}
