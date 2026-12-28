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
}

export function responseLabel(code) {
  if (code === 200) return '200 OK'
  if (code === 429) return '429 Too many requests'
  return String(code)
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
