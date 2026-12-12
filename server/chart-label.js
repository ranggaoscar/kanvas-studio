// Shared by the chart preview, editable layers and exports.
export function formatChartValue(value, unit = '', locale) {
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value ?? '')
  const u = String(unit || '').trim().replace(/\s+/g,' ')
  const idr = /^(?:rp\.?|idr)(?:\s*(jt|juta|rb|ribu|miliar|milyar|triliun))?$/i.exec(u)
  const digits = n.toLocaleString(idr ? 'id-ID' : locale || 'en-US',{ maximumFractionDigits: 2 })
  if (idr) return digits.replace(/^(-?)/,'$1Rp') + (idr[1] ? ' '+idr[1].toLowerCase() : '')
  if (/^[$€£¥]$/.test(u)) return u + digits
  if (!u || /^[%‰°]|^[kKMBx×]$/.test(u)) return digits + u
  return digits + ' ' + u
}
