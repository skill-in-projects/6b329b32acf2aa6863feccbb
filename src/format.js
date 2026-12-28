export const KIND_LABELS = {
  invoice: 'Invoice',
  purchase_order: 'Purchase order',
  contract: 'Contract',
}

export const RUN_STATUS_LABELS = {
  running: 'Running',
  succeeded: 'Succeeded',
  failed: 'Failed',
  stopped: 'Stopped',
}

export function formatAmount(amount) {
  return Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString()
}
