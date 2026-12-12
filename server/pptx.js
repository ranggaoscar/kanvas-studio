// Zero-dependency editable PowerPoint (.pptx / OOXML PresentationML) exporter for Kanvas Studio (P1).
// Exports every artboard as a native editable PowerPoint slide: real text boxes, shapes,
// linear gradients, vector paths (including arcs for donut charts & Lucide icons), embedded images,
// and optional presenter speaker notes — using only Node.js built-in zlib.
import { buildZip } from './zip.js'
export { buildZip } from './zip.js'
import { existsSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { normalisasi } from './ops.js'
import { resolveLayout } from './layout.js'
import { resolveDocTokens } from './tokens.js'
import { expandChartsInDoc } from './dataviz.js'
import { jalur } from './ruang.js'
import { pptxEntries } from './pptx-core.js'

// ---------- Resolve local/data-url image buffer safely ----------
function resolveImageBytes(src) {
  const s = String(src || '')
  const m = s.match(/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,(.+)$/i)
  if (m) {
    const ext = m[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg')
    return { ext, buf: Buffer.from(m[2], 'base64') }
  }
  if (/^https?:/i.test(s) || !s) return null
  try {
    const abs = jalur(s)
    const ext = extname(abs).toLowerCase().slice(1).replace('jpeg', 'jpg')
    if (!['png', 'jpg', 'gif', 'webp', 'svg'].includes(ext) || !existsSync(abs)) return null
    return { ext, buf: readFileSync(abs) }
  } catch {
    return null
  }
}

export function exportDocToPptx(docInput, { artboard } = {}) {
  const doc = expandChartsInDoc(normalisasi(resolveDocTokens(docInput)))
  resolveLayout(doc)
  return buildZip(pptxEntries(doc, resolveImageBytes, artboard))
}
