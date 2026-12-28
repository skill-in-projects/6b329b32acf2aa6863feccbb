export const KIND_LABELS = {
  invoice: 'Invoice',
  purchase_order: 'Purchase order',
  contract: 'Contract',
}

export const RUN_STATUS_LABELS = {
  running: 'Running',
  succeeded: 'Completed',
  failed: 'Failed',
  stopped: 'Stopped',
  partial: 'Partly done',
}

export function responseLabel(item) {
  if (item.refreshResult === 'refreshed') return 'Token refreshed'
  if (item.refreshResult === 'refused') return 'Refresh refused'
  if (item.responseCode === 200) return '200 OK'
  if (item.responseCode === 429) return '429 Too many requests'
  if (item.responseCode === 401) return '401 Not authorised'
  return String(item.responseCode)
}

export function responseClass(item) {
  if (item.refreshResult === 'refreshed') return 'running'
  if (item.responseCode === 200) return 'succeeded'
  return 'failed'
}

export function waitLabel(waitMs) {
  return waitMs > 0 ? `${waitMs / 1000} s` : 'None'
}

export function formatAmount(amount) {
  return Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString()
}
