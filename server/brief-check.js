// Shared by the editor and server. Store only the anchors, never the original brief.
export function hasBrokenCopy(text) {
  return /\[object\s+(?:Object|Array)\]/i.test(String(text ?? ''))
}

const moneyScales = {rb:1e3,ribu:1e3,jt:1e6,juta:1e6,miliar:1e9,milyar:1e9,triliun:1e12}
const moneyTokens = /(?:\b(?:rp|idr)\.?\s*)?\d+(?:[.,]\d+)*(?:\s*(?:triliun|miliar|milyar|juta|ribu|jt|rb)\b)?/gi

function rupiah(raw, scale=1) {
  const match = raw.toLowerCase().replace(/\s/g,'').match(/^(?:rp\.?|idr)?(\d+(?:[.,]\d+)*)([a-z]*)$/)
  if (!match) return null
  const digits=match[1], factor=moneyScales[match[2]] || scale
  const n = /^\d{1,3}([.,]\d{3})+$/.test(digits) ? Number(digits.replace(/[.,]/g,'')) : Number(digits.replace(',','.'))
  const amount = Math.round(n*factor)
  return Number.isSafeInteger(amount) ? amount : null
}

// A bare 98 is only a valid shorthand for 98,000,000 when a scale is
// present on the same page, e.g. "Penjualan (Rp juta)" or "Juta rupiah".
function monetaryLabels(pages) {
  const result=new Set()
  for (const lines of pages) {
    const scales=new Set()
    for (const line of lines) {
      for (const m of line.matchAll(/(?:\brp\s*|\bidr\s*|\b(?:dalam|skala)\s+|\()(juta|jt|ribu|rb|miliar|milyar|triliun)\b|\b(juta|jt|ribu|rb|miliar|milyar|triliun)\s*(?:rupiah|rp|idr)\b/g))
        scales.add(moneyScales[m[1]||m[2]])
    }
    for (const line of lines) for (const m of line.matchAll(moneyTokens)) {
      const raw=m[0]
      if (/\d[:./-]$/.test(line.slice(0,m.index)) || /^(?:\s*%|[:/]\d)/.test(line.slice(m.index+raw.length))) continue
      if (/[a-z]/.test(raw) || /^\d{1,3}(?:[.,]\d{3})+$/.test(raw)) result.add(rupiah(raw))
      else if (scales.size===1 && !/\w/.test(line[m.index-1]||'')) result.add(rupiah(raw,[...scales][0]))
    }
  }
  return result
}

export function checkCopy(doc, brief = {}) {
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/(\d):(?=\d{2}\b)/g,'$1.').replace(/(\d)\s*[-–—]\s*(?=\d)/g,'$1–')
    .replace(/\s+/g, ' ').trim()
    .replace(/\brp\.?\s*(?=\d)/g, 'rp')
    .replace(/(\d)\s+(?=%|juta\b|ribu\b|miliar\b|unit\b|km\b)/g, '$1')
  const pages = (doc.artboards || []).map(a => (a.elemen || [])
    .filter(e => e.tipe === 'teks' && !e.hidden && !e.sembunyi && e.opacity !== 0)
    .map(e => normalize(e.teks)))
  const lines=pages.flat()
  const content = lines.join('|')
  let amounts
  const missing = []
  for (const item of Array.isArray(brief.facts) ? brief.facts.slice(0,32) : []) {
    const fact = normalize(item)
    if (!fact) continue
    let at = -1, found = false
    while ((at = content.indexOf(fact, at + 1)) >= 0) {
      const left = content.slice(Math.max(0, at - 2), at)
      const right = content.slice(at + fact.length, at + fact.length + 2)
      if (!/\d[.,:]?$/.test(left) && !/^[.,:]?\d/.test(right)) { found = true; break }
    }
    if (!found) {
      const amount=rupiah(fact)
      if (amount !== null && (amount >= 1e5 || /^rp/.test(fact))) {
        amounts ??= monetaryLabels(pages)
        if (amounts.has(amount)) continue
      }
      missing.push(String(item))
    }
  }
  if (brief.title && !lines.join(' ').includes(normalize(brief.title))) missing.unshift(String(brief.title))
  return missing
}

export function checkBrief(doc) {
  const brief = doc.meta?.brief
  const issues = []
  for (const [i,page] of (doc.artboards||[]).entries()) {
    if (page.elemen?.some(e=>e.tipe==='teks'&&!e.sembunyi&&hasBrokenCopy(e.teks))) issues.push('Teks rusak di halaman '+(i+1)+'. Periksa sebelum ekspor.')
  }
  if (!brief) return issues
  for (const warning of Array.isArray(brief.unitWarnings) ? brief.unitWarnings.slice(0,32) : []) {
    const page = doc.artboards[Number(/^Slide (\d+) /.exec(warning)?.[1])-1]
    if (page && !page.elemen.some(e => e.tipe === 'teks' &&
      /(?:\b(?:juta|ribu|miliar|rupiah|idr|persen|usd|unit|kg)\b|%|\brp\s*\d)/i.test(e.teks))) issues.push(String(warning))
  }
  if (Number.isInteger(brief.pages) && brief.pages !== doc.artboards.length)
    issues.push('Jumlah halaman ' + doc.artboards.length + ' dari ' + brief.pages + ' yang diminta.')
  const missing = checkCopy(doc, brief)
  if (missing.length) issues.push('Cek materi yang belum cocok: ' + missing.join(', ') + '.')
  return issues
}
