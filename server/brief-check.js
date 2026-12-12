// Shared by the editor and server. Store only the anchors, never the original brief.
export function checkCopy(doc, brief = {}) {
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/\s+/g, ' ').trim()
    .replace(/\brp\.?\s*(?=\d)/g, 'rp')
    .replace(/(\d)\s+(?=%|juta\b|ribu\b|miliar\b|unit\b|km\b)/g, '$1')
  const lines = (doc.artboards || []).flatMap(a => (a.elemen || [])
    .filter(e => e.tipe === 'teks' && !e.hidden && e.opacity !== 0)
    .map(e => normalize(e.teks)))
  const content = lines.join('|')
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
    if (!found) missing.push(String(item))
  }
  if (brief.title && !lines.join(' ').includes(normalize(brief.title))) missing.unshift(String(brief.title))
  return missing
}

export function checkBrief(doc) {
  const brief = doc.meta?.brief
  if (!brief) return []
  const issues = []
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
