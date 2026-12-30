export function localDate() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function shiftMonth(month, step) {
  const date = new Date(month + '-01T00:00:00Z')
  date.setUTCMonth(date.getUTCMonth() + step)
  return date.toISOString().slice(0, 7)
}

export function formatDate(date, showDay = true) {
  return new Date(date).toLocaleDateString('en-GB', {
    day: showDay ? 'numeric' : undefined,
    month: showDay ? 'short' : 'long',
    year: 'numeric', timeZone: 'UTC',
  })
}

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
export const money = paise => currency.format(paise / 100)

export async function request(method = 'GET', id = '', data) {
  let response
  try {
    response = await fetch('/api/expenses' + (id ? '/' + id : ''), {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(data),
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }
  if (response.status === 204) return
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) throw new Error(result?.message || 'Server unavailable. Please try again.')
  return result
}

export function exportCsv(rows, period) {
  const lines = rows.map(({ title, category, date, amountPaise }) => {
    const safeTitle = /^[=+@-]/.test(title) ? "'" + title : title
    return ['"' + safeTitle.replaceAll('"', '""') + '"', category, date, (amountPaise / 100).toFixed(2)].join(',')
  })
  const csv = ['Description,Category,Date,Amount (INR)', ...lines].join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = 'expoman-' + period + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
