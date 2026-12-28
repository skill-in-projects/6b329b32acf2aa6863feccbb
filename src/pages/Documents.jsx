import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { KIND_LABELS, formatAmount, formatDateTime } from '../format.js'

export default function Documents() {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('')
  // The search that is actually shown; it changes on Search, on a type change and on Try again
  const [filters, setFilters] = useState({ q: '', kind: '' })
  const [documents, setDocuments] = useState([])
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (filters.q) params.set('q', filters.q)
    if (filters.kind) params.set('kind', filters.kind)

    api(`/api/documents?${params}`)
      .then(data => {
        if (!active) return
        setDocuments(data)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [filters])

  function search(event) {
    event.preventDefault()
    setStatus('loading')
    setFilters({ q: query.trim(), kind })
  }

  function changeKind(event) {
    setStatus('loading')
    setKind(event.target.value)
    setFilters({ q: query.trim(), kind: event.target.value })
  }

  return (
    <main className="page">
      <h1>Documents</h1>
      <p className="lead">The team copy of invoices, purchase orders and contracts. Search by title or supplier.</p>

      <div className="card">
        <form className="toolbar" onSubmit={search}>
          <label>
            Search
            <input
              className="field"
              type="search"
              placeholder="Title or supplier"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </label>
          <label>
            Type
            <select className="field" value={kind} onChange={changeKind}>
              <option value="">All types</option>
              {Object.entries(KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <button className="button" type="submit">Search</button>
        </form>

        {status === 'loading' && <p className="status">Loading documents...</p>}
        {status === 'error' && (
          <p className="status error">
            Could not load documents. <button className="button small secondary" type="button" onClick={() => {
                  setStatus('loading')
                  setFilters({ ...filters })
                }}>Try again</button>
          </p>
        )}
        {status === 'ready' && documents.length === 0 && (
          <p className="status muted">No documents match your search.</p>
        )}
        {status === 'ready' && documents.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Supplier</th>
                  <th className="amount">Amount</th>
                  <th>Last synced</th>
                </tr>
              </thead>
              <tbody>
                {documents.map(doc => (
                  <tr key={doc.id}>
                    <td>{doc.title}</td>
                    <td>{KIND_LABELS[doc.kind] ?? doc.kind}</td>
                    <td>{doc.supplier}</td>
                    <td className="amount">{formatAmount(doc.amount)}</td>
                    <td>{formatDateTime(doc.syncedAt)}</td>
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
