import { Fragment, useEffect, useState } from 'react'
import { api, sendJson } from '../api.js'
import { KIND_LABELS, formatAmount } from '../format.js'

export default function VendorPanel() {
  const [vendor, setVendor] = useState({ outage: false, documents: [] })
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [outageNote, setOutageNote] = useState(null)
  const [outageSaving, setOutageSaving] = useState(false)
  const [editing, setEditing] = useState(null)
  const [editNote, setEditNote] = useState(null)
  const [editSaving, setEditSaving] = useState(false)
  const [rateForm, setRateForm] = useState({ page: '', tries: '0' })
  const [rateNote, setRateNote] = useState(null)
  const [rateSaving, setRateSaving] = useState(false)
  const [deniedForm, setDeniedForm] = useState('')
  const [loginNote, setLoginNote] = useState(null)
  const [loginSaving, setLoginSaving] = useState(false)

  useEffect(() => {
    let active = true
    api('/api/vendor')
      .then(data => {
        if (!active) return
        setVendor(data)
        setRateForm({ page: data.rateLimitPage ?? '', tries: String(data.rateLimitTries) })
        setDeniedForm(data.deniedPage ?? '')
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

  async function toggleOutage() {
    setOutageSaving(true)
    setOutageNote({ type: 'muted', text: 'Saving...' })
    try {
      const data = await sendJson('/api/vendor/outage', 'PUT', { outage: !vendor.outage })
      setVendor(current => ({ ...current, outage: data.outage }))
      setOutageNote({ type: 'success', text: 'Saved.' })
    } catch {
      setOutageNote({ type: 'error', text: 'Could not save. Try again.' })
    } finally {
      setOutageSaving(false)
    }
  }

  // Saves the login settings; the other setting keeps its current value
  async function saveLogin(changes) {
    const next = {
      refreshRevoked: vendor.refreshRevoked,
      deniedPage: vendor.deniedPage,
      ...changes,
    }
    setLoginSaving(true)
    setLoginNote({ type: 'muted', text: 'Saving...' })
    try {
      const data = await sendJson('/api/vendor/login', 'PUT', next)
      setVendor(current => ({ ...current, refreshRevoked: data.refreshRevoked, deniedPage: data.deniedPage }))
      setDeniedForm(data.deniedPage ?? '')
      setLoginNote({ type: 'success', text: 'Saved.' })
    } catch (error) {
      setLoginNote({ type: 'error', text: `Could not save. ${error.message}` })
    } finally {
      setLoginSaving(false)
    }
  }

  function saveDeniedPage(event) {
    event.preventDefault()
    const deniedPage = deniedForm === '' ? null : Number(deniedForm)
    if (deniedPage !== null && (!Number.isInteger(deniedPage) || deniedPage < 1)) {
      setLoginNote({ type: 'error', text: 'Enter a page number of 1 or more, or leave it empty.' })
      return
    }
    saveLogin({ deniedPage })
  }

  async function saveRateLimit(event) {
    event.preventDefault()
    const page = rateForm.page === '' ? null : Number(rateForm.page)
    if (page !== null && (!Number.isInteger(page) || page < 1)) {
      setRateNote({ type: 'error', text: 'Enter a page number of 1 or more, or leave it empty.' })
      return
    }
    setRateSaving(true)
    setRateNote({ type: 'muted', text: 'Saving...' })
    try {
      const data = await sendJson('/api/vendor/rate-limit', 'PUT', { page, tries: Number(rateForm.tries) })
      setVendor(current => ({ ...current, rateLimitPage: data.page, rateLimitTries: data.tries }))
      setRateNote({ type: 'success', text: 'Saved.' })
    } catch (error) {
      setRateNote({ type: 'error', text: `Could not save. ${error.message}` })
    } finally {
      setRateSaving(false)
    }
  }

  function startEdit(doc) {
    setEditNote(null)
    setEditing({ id: doc.id, kind: doc.kind, title: doc.title, supplier: doc.supplier, amount: String(doc.amount) })
  }

  async function saveEdit(event) {
    event.preventDefault()
    setEditSaving(true)
    setEditNote({ type: 'muted', text: 'Saving...' })
    try {
      const updated = await sendJson(`/api/vendor/documents/${editing.id}`, 'PUT', {
        kind: editing.kind,
        title: editing.title,
        supplier: editing.supplier,
        amount: Number(editing.amount),
      })
      setVendor(current => ({
        ...current,
        documents: current.documents.map(doc => (doc.id === updated.id ? updated : doc)),
      }))
      setEditing(null)
      setEditNote({ type: 'success', text: 'Saved.' })
    } catch (error) {
      setEditNote({ type: 'error', text: `Could not save. ${error.message}` })
    } finally {
      setEditSaving(false)
    }
  }

  function changeEdit(field, value) {
    setEditing(current => ({ ...current, [field]: value }))
  }

  return (
    <main className="page">
      <h1>Vendor panel</h1>
      <p className="lead">Control the vendor side: switch an outage on or off, and edit the vendor documents.</p>

      {status === 'loading' && <p className="status">Loading the vendor panel...</p>}
      {status === 'error' && (
        <p className="status error">
          Could not load the vendor panel. <button className="button small secondary" type="button" onClick={retry}>Try again</button>
        </p>
      )}

      {status === 'ready' && (
        <>
          <section className="card">
            <h2>Outage</h2>
            <div className="outage-row">
              <div>
                <strong>{vendor.outage ? 'The vendor is marked as down.' : 'The vendor is up.'}</strong>
                {outageNote && <p className={`status ${outageNote.type}`}>{outageNote.text}</p>}
              </div>
              <button className="button" type="button" onClick={toggleOutage} disabled={outageSaving}>
                {vendor.outage ? 'Switch outage off' : 'Switch outage on'}
              </button>
            </div>
          </section>

          <section className="card">
            <h2>Login</h2>
            <div className="outage-row">
              <div>
                <strong>
                  {vendor.refreshRevoked ? 'The refresh token is revoked.' : 'The refresh token is active.'}
                </strong>
                <p className="muted">A revoked login makes the next run ask for a reconnect.</p>
              </div>
              <button
                className="button"
                type="button"
                onClick={() => saveLogin({ refreshRevoked: !vendor.refreshRevoked })}
                disabled={loginSaving}
              >
                {vendor.refreshRevoked ? 'Restore the login' : 'Revoke the refresh token'}
              </button>
            </div>
            <form onSubmit={saveDeniedPage}>
              <div className="edit-grid">
                <label>
                  Page this login may not see (empty for none)
                  <input
                    className="field"
                    type="number"
                    min="1"
                    value={deniedForm}
                    onChange={event => setDeniedForm(event.target.value)}
                  />
                </label>
              </div>
              <div className="actions">
                <button className="button" type="submit" disabled={loginSaving}>Save</button>
              </div>
            </form>
            {loginNote && <p className={`status ${loginNote.type}`}>{loginNote.text}</p>}
          </section>

          <section className="card">
            <h2>Too many requests</h2>
            <p className="muted">Make the vendor answer with too many requests for one page, to see how a run handles it.</p>
            <form onSubmit={saveRateLimit}>
              <div className="edit-grid">
                <label>
                  Page (empty for none)
                  <input
                    className="field"
                    type="number"
                    min="1"
                    value={rateForm.page}
                    onChange={event => setRateForm(current => ({ ...current, page: event.target.value }))}
                  />
                </label>
                <label>
                  Answers in a row
                  <select
                    className="field"
                    value={rateForm.tries}
                    onChange={event => setRateForm(current => ({ ...current, tries: event.target.value }))}
                  >
                    {[0, 1, 2, 3, 4, 5].map(count => (
                      <option key={count} value={count}>{count}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="actions">
                <button className="button" type="submit" disabled={rateSaving}>Save</button>
              </div>
            </form>
            {rateNote && <p className={`status ${rateNote.type}`}>{rateNote.text}</p>}
          </section>

          <section className="card">
            <h2>Vendor documents</h2>
            {editNote && <p className={`status ${editNote.type}`}>{editNote.text}</p>}
            {vendor.documents.length === 0 ? (
              <p className="status muted">The vendor has no documents yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Type</th>
                      <th>Supplier</th>
                      <th className="amount">Amount</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {vendor.documents.map(doc => (
                      <Fragment key={doc.id}>
                        <tr>
                          <td>{doc.title}</td>
                          <td>{KIND_LABELS[doc.kind] ?? doc.kind}</td>
                          <td>{doc.supplier}</td>
                          <td className="amount">{formatAmount(doc.amount)}</td>
                          <td>
                            <button
                              className="button small secondary"
                              type="button"
                              onClick={() => startEdit(doc)}
                              disabled={editing !== null}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                        {editing?.id === doc.id && (
                          <tr>
                            <td colSpan={5}>
                              <form onSubmit={saveEdit}>
                                <div className="edit-grid">
                                  <label>
                                    Type
                                    <select
                                      className="field"
                                      value={editing.kind}
                                      onChange={event => changeEdit('kind', event.target.value)}
                                    >
                                      {Object.entries(KIND_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                      ))}
                                    </select>
                                  </label>
                                  <label>
                                    Title
                                    <input
                                      className="field"
                                      value={editing.title}
                                      onChange={event => changeEdit('title', event.target.value)}
                                    />
                                  </label>
                                  <label>
                                    Supplier
                                    <input
                                      className="field"
                                      value={editing.supplier}
                                      onChange={event => changeEdit('supplier', event.target.value)}
                                    />
                                  </label>
                                  <label>
                                    Amount
                                    <input
                                      className="field"
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editing.amount}
                                      onChange={event => changeEdit('amount', event.target.value)}
                                    />
                                  </label>
                                </div>
                                <div className="actions">
                                  <button className="button" type="submit" disabled={editSaving}>Save</button>
                                  <button
                                    className="button secondary"
                                    type="button"
                                    onClick={() => setEditing(null)}
                                    disabled={editSaving}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </form>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}
