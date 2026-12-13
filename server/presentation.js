// Presentation & Business/Admin Report Engine for Kanvas Studio.
// Builds cohesive, non-monotonous multi-slide presentations and structured A4 Business/Admin
// Reports (cover, KPI + chart, paginated zebra-striped tables, conclusions/actions) — powered by
// Design Intelligence, Brand Kit, native Data Visualization, and editable PPTX/PDF export.
import { PRESET, normalisasi } from './ops.js'
import { buildArtDirection, scaleSystem, DOCUMENT_PRESETS, DIRECTIONS, DECK_THEMES, DECK_SHADOWS, themeForLens } from './design-intelligence.js'
import { buildDataVizElement, tonalSeries, ensureInkContrast } from './dataviz.js'
import { resolveLayout, layoutTeksServer } from './layout.js'
import { analyzeTabularData, parseTabularNumber } from './xlsx.js'
import { TOKEN_PRESETS, mergeTokens } from './tokens.js'
import { printMark, printTheme, soundWaves } from './illustration.js'
import { ART_PALETTES, subjectArt, artPlate } from './art-series.js'
import { deckSubject, deckPlate } from './deck-art.js'
import { composePhotoCover } from './photo-composition.js'
import { normalizeDirection } from './deck-direction.js'
import { projectMark } from './project-art.js'
import { pageDrawing, drawSubject } from './slide-art.js'
export { sketchHint, readSketch } from './slide-art.js'
import { proofDeck } from './deck-proof.js'
export { proposeRepairs, improvedProof } from './deck-proof.js'
export { projectDirection, directionHint } from './deck-direction.js'
export { coverVariant } from './photo-frame.js'
import {
  slideText, narrativePage, statementPage, metricPage, sequencePage, printItems,
  featureStudy, fitTableRows, schedulePanel, projectOpening, projectSpread, projectChart, projectClose, illustratedPage
} from './deck-layout.js'
import { hasBrokenCopy } from './brief-check.js'

export { analyzeTabularData }

export const REPORT_RULES = {
  dimensions: DOCUMENT_PRESETS['admin-report'].dimensions,
  margins: DOCUMENT_PRESETS['admin-report'].margins,
  maxRowsFirstPage: DOCUMENT_PRESETS['admin-report'].pagination.maxTableRowsFirstPage,
  maxRowsContinuation: DOCUMENT_PRESETS['admin-report'].pagination.maxTableRowsContinuation,
  rowHeightPx: DOCUMENT_PRESETS['admin-report'].pagination.rowHeightPx,
  minFontPx: 13
}

function flatten(list, parentId = null, out = [], seq = { n: 0 }, pfx = '') {
  for (const item of list) {
    const { anak, ...rest } = item
    const id = rest.id || `${pfx ? pfx + '_' : ''}${rest.tipe === 'grup' ? 'g' : 'e'}${++seq.n}`
    const el = { ...rest, id, ...(parentId ? { induk: parentId } : {}) }
    if (el.tipe === 'teks' && el.w == null && el.lebar == null) el.lebar = 'isi'
    el.x ??= 0; el.y ??= 0
    out.push(el)
    if (Array.isArray(anak)) flatten(anak, id, out, seq, pfx)
  }
  return out
}

function hexRgb(c) {
  let s = String(c || '').trim().replace(/^#/, '')
  if (s.length === 3) s = [...s].map(x => x + x).join('')
  if (!/^[0-9a-f]{6}$/i.test(s)) return null
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16))
}

function contrastInk(bgHex) {
  const rgb = hexRgb(bgHex)
  if (!rgb) return '#FFFFFF'
  const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const lum = 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])
  const whiteContrast = 1.05 / (lum + 0.05)
  const darkContrast = (lum + 0.05) / 0.0594
  return darkContrast > whiteContrast ? '#0F172A' : '#FFFFFF'
}

export function paginateTableRows(rows = [], { firstPageMax = REPORT_RULES.maxRowsFirstPage, nextPageMax = REPORT_RULES.maxRowsContinuation } = {}) {
  const safe = Array.isArray(rows) ? rows : []
  if (!safe.length) return [[]]
  const cap1 = Math.max(1, Number(firstPageMax) || REPORT_RULES.maxRowsFirstPage)
  const capN = Math.max(1, Number(nextPageMax) || REPORT_RULES.maxRowsContinuation)
  if (safe.length <= cap1) return [safe]
  const chunks = [safe.slice(0, cap1)]
  for (let i = cap1; i < safe.length; i += capN) chunks.push(safe.slice(i, i + capN))
  return chunks
}

function railElements(pfx, { W, H, mx, my, deckTitle, slideNum, total, palette, mono, rule }) {
  return [
    { id: `${pfx}_rf`, tipe: 'kotak', x: mx, y: H - my - 34, w: W - mx * 2, h: 1, fill: rule, radius: 0 },
    { id: `${pfx}_rt`, tipe: 'teks', x: mx, y: H - my - 22, w: Math.round((W - mx * 2) * 0.7), teks: deckTitle, font: mono, ukuran: 20, tebal: 600, kapital: true, spasi: 1.5, warna: palette.muted, lh: 1.2 },
    { id: `${pfx}_rn`, tipe: 'teks', x: W - mx - 180, y: H - my - 22, w: 180, teks: `${String(slideNum).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, font: mono, ukuran: 20, tebal: 700, warna: palette.muted, rata: 'kanan', lh: 1.2 }
  ]
}

function reportHeaderRail(pfx, { mx, cw, docTitle, section, palette, mono, accent, rule }) {
  const leftW = Math.round(cw * 0.62), rightW = cw - leftW - 16
  return [
    { id: `${pfx}_ht`, tipe: 'teks', x: mx, y: 56, w: leftW, teks: docTitle, font: mono, ukuran: 13, tebal: 600, kapital: true, spasi: 1.4, warna: palette.muted, lh: 1.2 },
    { id: `${pfx}_hs`, tipe: 'teks', x: mx + leftW + 16, y: 56, w: rightW, teks: section, font: mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.4, warna: accent, rata: 'kanan', lh: 1.2 },
    { id: `${pfx}_hr`, tipe: 'kotak', x: mx, y: 88, w: cw, h: 1, fill: rule, radius: 0 }
  ]
}

function reportFooterRail(pfx, { mx, cw, footerLabel, pageNum, total, palette, mono, rule }) {
  const leftW = Math.round(cw * 0.70), rightW = cw - leftW - 16
  return [
    { id: `${pfx}_fr`, tipe: 'kotak', x: mx, y: 1046, w: cw, h: 1, fill: rule, radius: 0 },
    { id: `${pfx}_fl`, tipe: 'teks', x: mx, y: 1058, w: leftW, teks: footerLabel, font: mono, ukuran: 13, tebal: 500, kapital: true, spasi: 1.2, warna: palette.muted, lh: 1.2 },
    { id: `${pfx}_fn`, tipe: 'teks', x: mx + leftW + 16, y: 1058, w: rightW, teks: `PAGE ${String(pageNum).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, font: mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.2, warna: palette.muted, rata: 'kanan', lh: 1.2 }
  ]
}

const SIGNED_VARIANCE_RE = /^[+-]\s*(?:Rp\.?\s*|\$|€)?\d[\d.,]*\s*(?:%|jt|rb|m|k|bps)?$/i
const POSITIVE_INK = '#047857'
const NEGATIVE_INK = '#B91C1C'

function relLum(rgb) {
  const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])
}

function isDarkHex(c) {
  const rgb = hexRgb(c)
  return rgb ? relLum(rgb) < 0.3 : false
}

// Adjusts accent/semantic ink along its hue when needed so small text always passes WCAG AA (>= 4.7:1)
function ensureTextContrast(fgHex, bgHex, minRatio = 4.7) {
  const fg = hexRgb(fgHex), bg = hexRgb(bgHex)
  if (!fg || !bg) return fgHex
  const bgL = relLum(bg)
  const ratio = rgb => { const l = relLum(rgb); return (Math.max(l, bgL) + 0.05) / (Math.min(l, bgL) + 0.05) }
  if (ratio(fg) >= minRatio) return fgHex
  const target = bgL < 0.35 ? [255, 255, 255] : [12, 16, 24]
  for (let step = 1; step <= 24; step++) {
    const t = step / 24
    const mix = fg.map((v, i) => Math.round(v + (target[i] - v) * t))
    if (ratio(mix) >= minRatio) return '#' + mix.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()
  }
  return bgL < 0.35 ? '#F8FAFC' : '#0F172A'
}

// 60-30-10 tonal editorial chart palette: 1 decisive accent + disciplined slate neutrals
function editorialChartPalette(palette, accent) {
  const dark = isDarkHex(palette.bg)
  return dark
    ? [accent, '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#E2E8F0']
    : [accent, palette.text || '#0F172A', '#475569', '#64748B', '#94A3B8', '#CBD5E1']
}

function varianceColor(rawText, { isVarianceCol = false, palette, accent } = {}) {
  const s = String(rawText ?? '').trim()
  if (!s) return null
  const isSigned = SIGNED_VARIANCE_RE.test(s)
  if (!isSigned && !isVarianceCol) return null
  const dark = isDarkHex(palette?.bg || '#FFFFFF')
  if (s.startsWith('+')) return dark ? '#34D399' : POSITIVE_INK
  if (s.startsWith('-') || /^\(.*\)$/.test(s)) return dark ? '#F87171' : NEGATIVE_INK
  if (isVarianceCol) {
    const p = parseTabularNumber(s)
    if (p && p.value > 0) return dark ? '#34D399' : POSITIVE_INK
    if (p && p.value < 0) return dark ? '#F87171' : NEGATIVE_INK
  }
  return null
}

function buildReportTable(pfx, { x, y, w, columns = [], rows = [], totalRow = null, summaryRow = null, rightAlignFrom = 1, numericCols = null, palette, fonts, accent, rule }) {
  const cols = Array.isArray(columns) && columns.length ? columns : ['Item', 'Value']
  const n = cols.length
  const padX = n >= 6 ? 10 : 14, innerW = w - padX * 2
  const firstRatio = n === 2 ? 0.58 : n === 3 ? 0.42 : n === 4 ? 0.34 : n === 5 ? 0.28 : 0.24
  const firstW = Math.round(innerW * firstRatio)
  const restW = n > 1 ? Math.floor((innerW - firstW) / (n - 1)) : innerW
  const colWidths = cols.map((_, ci) => ci === 0 ? firstW : (ci === n - 1 ? innerW - firstW - restW * (n - 2) : restW))
  const headerBg = palette.text
  const headerInk = contrastInk(headerBg)
  const zebraBg = palette.surface === palette.bg ? '#F4F6F9' : palette.surface
  const numSet = Array.isArray(numericCols) ? new Set(numericCols) : null
  const isRightCol = ci => (numSet ? numSet.has(ci) : ci >= rightAlignFrom)
  const varColSet = new Set(cols.map((c, ci) => /(varians|variance|growth|pertumbuhan|selisih|delta|change|yoy|mom)/i.test(String(c)) ? ci : -1).filter(i => i >= 0))
  const cellFontSize = n >= 6 ? 13 : 14

  const tableRows = [{
    id: `${pfx}_th`, tipe: 'grup', nama: 'Table Header', lebar: 'isi', tinggi: 'peluk', fill: headerBg, radius: 6,
    tata: { arah: 'baris', jarak: 0, padding: [12, padX, 12, padX], rata: 'tengah' },
    anak: cols.map((c, ci) => ({
      tipe: 'teks', nama: `H${ci + 1}`, w: colWidths[ci], teks: String(c),
      font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 0.7, warna: headerInk,
      rata: isRightCol(ci) ? 'kanan' : 'kiri', lh: 1.2
    }))
  }]

  rows.forEach((row, ri) => {
    const cells = Array.isArray(row) ? row : cols.map(c => row?.[c] ?? '')
    tableRows.push({
      id: `${pfx}_r${ri + 1}`, tipe: 'grup', nama: `Row ${ri + 1}`, lebar: 'isi', tinggi: 'peluk',
      fill: ri % 2 === 1 ? zebraBg : palette.bg, radius: 0,
      garis: { tebal: 1, warna: rule },
      tata: { arah: 'baris', jarak: 0, padding: [11, padX, 11, padX], rata: 'tengah' },
      anak: cols.map((_, ci) => {
        const rawTxt = String(cells[ci] ?? '')
        const isMoney = isRightCol(ci) && /\b(?:Rp|IDR|rupiah)\b/i.test(cols[ci]) && /^[1-9]\d{3,14}$/.test(rawTxt)
        const formatted = isMoney ? Number(rawTxt).toLocaleString('id-ID') : rawTxt
        const vColor = ci > 0 ? varianceColor(rawTxt, { isVarianceCol: varColSet.has(ci), palette, accent }) : null
        return {
          tipe: 'teks', nama: `R${ri + 1}C${ci + 1}`, w: colWidths[ci], teks: formatted,
          ...(isMoney ? { nominalRp: Number(rawTxt) } : {}),
          font: isRightCol(ci) ? fonts.mono : fonts.body, ukuran: cellFontSize,
          tebal: ci === 0 || vColor ? 600 : 500,
          warna: vColor || palette.text, rata: isRightCol(ci) ? 'kanan' : 'kiri', lh: 1.25
        }
      })
    })
  })

  // Explicit totalRow keeps nama 'Total Row' for round-trip compatibility;
  // auto-generated summaryRow renders identically as 'Summary Total' without mutating raw exported rows.
  const activeTotal = (Array.isArray(totalRow) && totalRow.length) ? { row: totalRow, nama: 'Total Row' }
    : (Array.isArray(summaryRow) && summaryRow.length) ? { row: summaryRow, nama: 'Summary Total' } : null

  if (activeTotal) {
    const totalAccentInk = ensureTextContrast(accent, zebraBg, 4.7)
    tableRows.push({ id: `${pfx}_tsep`, tipe: 'kotak', lebar: 'isi', h: 2, fill: palette.text, radius: 0 })
    tableRows.push({
      id: `${pfx}_tot`, tipe: 'grup', nama: activeTotal.nama, lebar: 'isi', tinggi: 'peluk',
      fill: zebraBg, radius: 6,
      tata: { arah: 'baris', jarak: 0, padding: [12, padX, 12, padX], rata: 'tengah' },
      anak: cols.map((_, ci) => {
        const rawTxt = String(activeTotal.row[ci] ?? '')
        const vColor = ci > 0 ? varianceColor(rawTxt, { isVarianceCol: varColSet.has(ci), palette, accent }) : null
        return {
          tipe: 'teks', nama: `T${ci + 1}`, w: colWidths[ci], teks: rawTxt,
          font: isRightCol(ci) ? fonts.mono : fonts.body, ukuran: cellFontSize, tebal: 700,
          warna: vColor || (ci === n - 1 ? totalAccentInk : palette.text), rata: isRightCol(ci) ? 'kanan' : 'kiri', lh: 1.25
        }
      })
    })
  }

  return {
    id: `${pfx}_tbl`, tipe: 'grup', nama: 'Data Table', x, y, w, tinggi: 'peluk', fill: null,
    tata: { arah: 'kolom', jarak: 0, padding: 0, rata: 'regang' },
    anak: tableRows
  }
}

function buildInsightCards(pfx, { insights = [], x, y, w, arah = 'kolom', palette, fonts, accent, rule }) {
  const dark = isDarkHex(palette.surface || palette.bg)
  const accentOnSurf = ensureTextContrast(accent, palette.surface || palette.bg, 4.7)
  const posOnSurf = ensureTextContrast(dark ? '#34D399' : POSITIVE_INK, palette.surface || palette.bg, 4.7)
  const negOnSurf = ensureTextContrast(dark ? '#F87171' : NEGATIVE_INK, palette.surface || palette.bg, 4.7)
  const toneColor = tone => tone === 'positive' ? posOnSurf
    : tone === 'negative' ? negOnSurf
    : tone === 'accent' ? accentOnSurf : palette.text
  const cards = insights.slice(0, 3).map((ins, ii) => {
    const tCol = toneColor(ins.tone)
    const isHeroCard = ii === 0
    return {
      id: `${pfx}_ins${ii + 1}`, tipe: 'grup', nama: `Insight ${ii + 1}`,
      lebar: 'isi', tinggi: 'peluk',
      fill: palette.surface, radius: 8,
      garis: { tebal: isHeroCard ? 1.5 : 1, warna: isHeroCard ? accent : rule },
      tata: { arah: 'kolom', jarak: 6, padding: [14, 16, 14, 16], rata: 'regang' },
      anak: [
        { tipe: 'teks', teks: String(ins.tag || `INSIGHT ${ii + 1}`), font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.1, warna: tCol, lh: 1.15 },
        { tipe: 'teks', teks: String(ins.title || ''), font: fonts.display, ukuran: arah === 'kolom' ? 19 : 20, tebal: 700, warna: palette.text, lh: 1.15 },
        ...(ins.value ? [{ tipe: 'teks', teks: String(ins.value), font: fonts.mono, ukuran: 14, tebal: 700, warna: tCol, lh: 1.2 }] : []),
        ...(ins.detail ? [{ tipe: 'teks', teks: String(ins.detail), font: fonts.body, ukuran: 13, tebal: 400, warna: palette.muted, lh: 1.35 }] : [])
      ]
    }
  })
  return {
    id: `${pfx}_ins_grp`, tipe: 'grup', nama: 'Insight Highlights',
    x, y, w, tinggi: 'peluk', fill: null,
    tata: { arah, jarak: 16, padding: 0, rata: 'regang' },
    anak: cards
  }
}

export function reportPeriod(sheets, title) {
  const quarters = new Set(), years = new Set()
  for (const raw of [title, ...sheets.map(s => s.name)]) {
    const text = String(raw || '').replace(/[_-]/g, ' ')
    for (const [, q, year] of text.matchAll(/\b(?:Q|kuartal|triwulan)\s*([1-4])\b(?:\s+((?:19|20)\d{2})\b)?/gi)) {
      quarters.add('Q' + q)
      if (year) years.add(year)
    }
  }
  if (quarters.size !== 1 || years.size > 1) return 'Belum ditentukan'
  return [...quarters, ...years].join(' ')
}

export function buildReportFromSheets(sheets = [], {
  judul = 'Executive Business Report',
  subtitle = '',
  organization = 'Operations & Analytics',
  period = '',
  author = '',
  date = '',
  docId = '',
  confidentiality = 'INTERNAL',
  style = 'corporate-premium',
  brand = null,
  upload = false
} = {}) {
  const validSheets = (Array.isArray(sheets) ? sheets : []).filter(s => Array.isArray(s?.headers) && s.headers.length)
  if (!validSheets.length) throw new Error('Tidak ada data untuk membuat laporan.')

  const analyses = validSheets.map(s => ({ sheet: s, profile: analyzeTabularData(s) }))
  const lead = analyses.find(a => a.profile.chart) || analyses[0]
  const totalRows = validSheets.reduce((n, s) => n + (s.rowCount ?? s.rows?.length ?? 0), 0)

  const pages = []

  // Page 1: Dynamic Editorial Cover with Hero KPI snapshot
  pages.push({
    type: 'cover',
    name: 'Cover',
    eyebrow: organization,
    heading: judul,
    body: subtitle || (lead.profile.chart
      ? `${lead.profile.headline}. Ringkasan eksekutif otomatis dari ${validSheets.length} lembar data (${totalRows} baris).`
      : `Laporan terstruktur dari ${validSheets.length} lembar data (${totalRows} baris).`),
    highlights: lead.profile.kpis.slice(0, 3),
    period: period || date || reportPeriod(validSheets, judul),
    author: author || organization,
    docId: docId || 'KANVAS · A4'
  })

  // Page 2+: Visual Insight (KPI + Native Editable Chart + Auto Insights) & Characterful Data Table per sheet
  let secIdx = 1
  for (const { sheet, profile } of analyses) {
    if (profile.chart) {
      pages.push({
        type: 'visual-insight',
        name: `Insight · ${sheet.name}`.slice(0, 48),
        section: `${String(secIdx++).padStart(2, '0')} / VISUAL INSIGHT`,
        heading: profile.headline,
        subtitle: `Analisis otomatis lembar "${sheet.name}" (${profile.stats.count} entri · ${profile.primaryMetric?.header || 'metrik utama'})`,
        metrics: profile.kpis.slice(0, 3),
        chart: profile.chart,
        insights: profile.insights
      })
    }
    const cols = sheet.headers.slice(0, 8)
    const previewRows = (sheet.rows || []).slice(0, 20).map(r => (Array.isArray(r) ? r : cols.map(c => r?.[c] ?? '')).slice(0, 8))
    const numericCols = profile.numericColIndices.filter(i => i < cols.length)
    const summaryRow = profile.summaryRow ? profile.summaryRow.slice(0, cols.length) : null
    pages.push({
      type: 'data-table',
      name: `Data · ${sheet.name}`.slice(0, 48),
      section: `${String(secIdx++).padStart(2, '0')} / DATA TABLE`,
      heading: sheet.name,
      subtitle: `${Math.min(20, previewRows.length)} dari ${sheet.rowCount ?? previewRows.length} baris · ${cols.length} kolom`,
      table: {
        columns: cols,
        rows: previewRows,
        summaryRow: profile.primaryMetric && previewRows.length >= 2 ? summaryRow : null,
        numericCols: numericCols.length ? numericCols : undefined
      },
      footnote: upload
        ? `Draft menampilkan ${Math.min(20, previewRows.length)} dari ${sheet.rowCount ?? previewRows.length} baris dan ${cols.length} dari ${sheet.headers.length} kolom.`
        : `Draft preview: ${previewRows.length} of ${sheet.rowCount ?? previewRows.length} rows; first ${cols.length} columns.`
    })
  }

  return buildAdminReportDoc({ judul, subtitle, organization, period, author, date, docId, confidentiality, pages, style, brand })
}

export function buildAdminReportDoc({
  judul = 'Executive Business Report',
  subtitle = '',
  organization = 'Operations & Finance',
  period = '',
  author = '',
  date = '',
  docId = '',
  confidentiality = 'INTERNAL',
  pages = [],
  sheets = null,
  style = 'corporate-premium',
  brand = null
} = {}) {
  if ((!Array.isArray(pages) || !pages.length) && Array.isArray(sheets) && sheets.length) {
    return buildReportFromSheets(sheets, { judul, subtitle, organization, period, author, date, docId, confidentiality, style, brand })
  }
  if (!Array.isArray(pages) || !pages.length) {
    throw new Error('Admin report requires a non-empty "pages" array.')
  }
  const W = REPORT_RULES.dimensions.w, H = REPORT_RULES.dimensions.h
  const mx = REPORT_RULES.margins.x, cw = REPORT_RULES.margins.contentW
  const effectiveStyle = DIRECTIONS[style] ? style : 'corporate-premium'
  const ad = buildArtDirection({ brief: `${judul} ${subtitle} admin report`, style: effectiveStyle, format: 'a4', w: W, h: H, brand })
  const basePal = ad.palette
  // Respect Brand Kit & chosen aesthetic lens; ensure clean contrast on light corporate default
  const palette = brand?.colors
    ? basePal
    : effectiveStyle === 'corporate-premium'
      ? { ...basePal, bg: '#FFFFFF', surface: '#F4F6F9', text: '#0F172A', muted: '#475569', accent: basePal.accent || '#0B5D56', rule: '#DCE3EC' }
      : { ...basePal, rule: basePal.rule || '#DCE3EC' }
  const fonts = ad.fonts[0]
  const accent = palette.accent || '#0B5D56'
  const accentInkBg = ensureTextContrast(accent, palette.bg, 4.7)
  const accentInkSurf = ensureTextContrast(accent, palette.surface || palette.bg, 4.7)
  const rule = palette.rule || '#DCE3EC'
  const logoSrc = brand?.logos?.[0]?.src || null
  const chartPalette = editorialChartPalette(palette, accent)

  // Pre-expand paginated data-table pages & optional raw sheet pages so Page XX / NN numbering is exact
  const expanded = []
  for (const rawPg of pages) {
    let pg = rawPg
    if (pg?.sheet && !pg.chart && !pg.table) {
      const prof = analyzeTabularData(pg.sheet)
      pg = {
        ...pg,
        type: prof.chart ? 'visual-insight' : 'data-table',
        heading: pg.heading || prof.headline,
        metrics: pg.metrics || prof.kpis,
        chart: prof.chart,
        insights: pg.insights || prof.insights
      }
    }
    const rawType = String(pg.type || 'notes-summary').toLowerCase()
    const isTable = rawType === 'data-table' || rawType === 'table'
    const tbl = pg.table || (pg.columns ? { columns: pg.columns, rows: pg.rows, totalRow: pg.totalRow, summaryRow: pg.summaryRow, rightAlignFrom: pg.rightAlignFrom, numericCols: pg.numericCols } : null)
    if (isTable && tbl && Array.isArray(tbl.rows) && tbl.rows.length > (pg.maxRowsFirstPage || REPORT_RULES.maxRowsFirstPage)) {
      const chunks = paginateTableRows(tbl.rows, {
        firstPageMax: pg.maxRowsFirstPage || REPORT_RULES.maxRowsFirstPage,
        nextPageMax: pg.maxRowsContinuation || REPORT_RULES.maxRowsContinuation
      })
      chunks.forEach((chunk, ci) => {
        const isLast = ci === chunks.length - 1
        expanded.push({
          ...pg,
          type: 'data-table',
          isContinuation: ci > 0,
          heading: ci > 0 ? `${pg.heading || 'Data Breakdown'} (cont.)` : (pg.heading || 'Data Breakdown'),
          table: { ...tbl, rows: chunk, totalRow: isLast ? tbl.totalRow : null, summaryRow: isLast ? tbl.summaryRow : null },
          footnote: isLast ? pg.footnote : `Continued on next page (${chunk.length} rows shown).`
        })
      })
    } else {
      expanded.push({ ...pg, type: rawType, ...(tbl ? { table: tbl } : {}) })
    }
  }

  const total = expanded.length
  const footerLabel = [organization, confidentiality].filter(Boolean).join('  ·  ')
  const artboards = []

  expanded.forEach((pg, idx) => {
    const pfx = `p${idx + 1}`
    const type = pg.type
    const els = []

    if (type === 'cover' || type === 'report-cover') {
      // Dynamic editorial signal stripes (top masthead bar + architectural left bleed edge)
      els.push({ id: `${pfx}_topband`, tipe: 'kotak', x: 0, y: 0, w: W, h: 8, fill: accent, radius: 0 })
      els.push({ id: `${pfx}_rail`, tipe: 'kotak', x: 0, y: 8, w: 14, h: H - 8, fill: accent, radius: 0 })
      if (logoSrc) els.push({ id: `${pfx}_logo`, tipe: 'gambar', x: mx, y: 48, w: 48, h: 48, src: logoSrc, fit: 'contain' })
      els.push({ id: `${pfx}_org`, tipe: 'teks', x: logoSrc ? mx + 64 : mx, y: 56, w: Math.round(cw * 0.58), teks: String(pg.eyebrow || organization), font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 2, warna: accentInkBg, lh: 1.2 })
      if (pg.period || period) {
        els.push({ id: `${pfx}_per`, tipe: 'teks', x: mx + Math.round(cw * 0.64), y: 56, w: Math.round(cw * 0.36), teks: String(pg.period || period), font: fonts.mono, ukuran: 13, tebal: 600, kapital: true, spasi: 1.4, warna: palette.muted, rata: 'kanan', lh: 1.2 })
      }
      els.push({ id: `${pfx}_hrule`, tipe: 'kotak', x: mx, y: 96, w: cw, h: 1, fill: rule, radius: 0 })

      // Auto-layout editorial title & lead deck (prevents collision on long titles)
      els.push({
        id: `${pfx}_hero`, tipe: 'grup', nama: 'Cover Headline', x: mx, y: 128, w: cw, tinggi: 'peluk', fill: null,
        tata: { arah: 'kolom', jarak: 16, padding: 0, rata: 'regang' },
        anak: [
          { id: `${pfx}_bar`, tipe: 'kotak', lebar: 'tetap', w: 64, h: 5, fill: accent, radius: 0 },
          { id: `${pfx}_t`, tipe: 'teks', teks: String(pg.heading || judul), font: fonts.display, ukuran: 46, tebal: 700, warna: palette.text, lh: 1.06, spasi: -1.2 },
          ...(pg.body || subtitle ? [{ id: `${pfx}_sub`, tipe: 'teks', teks: String(pg.body || subtitle), font: fonts.body, ukuran: 17, tebal: 400, warna: palette.muted, lh: 1.48 }] : [])
        ]
      })

      // Dynamic Hero KPI Feature Block (asymmetric magazine bento: dark ink Hero KPI + stacked cards)
      const highlights = Array.isArray(pg.highlights || pg.metrics) ? (pg.highlights || pg.metrics).slice(0, 3) : []
      if (highlights.length >= 2) {
        const heroInk = contrastInk(palette.text)
        const heroMuted = isDarkHex(palette.text) ? '#CBD5E1' : '#475569'
        const leftW = Math.round(cw * 0.58)
        const rightW = cw - leftW - 16
        const hero = highlights[0]
        const heroValStr = String(hero.value || '')
        const rest = highlights.slice(1, 3)
        els.push({
          id: `${pfx}_snap`, tipe: 'grup', nama: 'Executive Snapshot', x: mx, y: 440, w: cw, tinggi: 'peluk', fill: null,
          tata: { arah: 'baris', jarak: 16, padding: 0, rata: 'regang' },
          anak: [
            {
              id: `${pfx}_hkpi`, tipe: 'grup', nama: 'Hero KPI Block', w: leftW, tinggi: 'peluk',
              fill: palette.text, radius: 10,
              tata: { arah: 'kolom', jarak: 14, padding: [28, 28, 28, 28], rata: 'regang' },
              anak: [
                { tipe: 'kotak', lebar: 'tetap', w: 48, h: 4, fill: accent, radius: 0 },
                { tipe: 'teks', teks: String(hero.label || 'PRIMARY METRIC'), font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.5, warna: heroMuted, lh: 1.2 },
                { tipe: 'teks', teks: heroValStr, font: fonts.display, ukuran: heroValStr.length > 10 ? 38 : 46, tebal: 700, warna: heroInk, lh: 1.04, spasi: -1 },
                ...(hero.detail ? [{ tipe: 'teks', teks: String(hero.detail), font: fonts.body, ukuran: 14, tebal: 500, warna: heroMuted, lh: 1.35 }] : [])
              ]
            },
            {
              id: `${pfx}_skpi`, tipe: 'grup', nama: 'Supporting KPIs', w: rightW, tinggi: 'peluk', fill: null,
              tata: { arah: 'kolom', jarak: 16, padding: 0, rata: 'regang' },
              anak: rest.map((m, mi) => {
                const vStr = String(m.value || '')
                return {
                  tipe: 'grup', nama: `Highlight ${mi + 2}`, lebar: 'isi', tinggi: 'peluk',
                  fill: palette.surface, radius: 10, garis: { tebal: 1, warna: rule },
                  tata: { arah: 'kolom', jarak: 6, padding: [18, 20, 18, 20], rata: 'regang' },
                  anak: [
                    { tipe: 'teks', teks: String(m.label || ''), font: fonts.mono, ukuran: 13, tebal: 600, kapital: true, spasi: 1.1, warna: palette.muted, lh: 1.2 },
                    { tipe: 'teks', teks: vStr, font: fonts.display, ukuran: vStr.length > 10 ? 24 : 28, tebal: 700, warna: m.tone === 'positive' ? ensureTextContrast(POSITIVE_INK, palette.surface, 4.7) : m.tone === 'negative' ? ensureTextContrast(NEGATIVE_INK, palette.surface, 4.7) : palette.text, lh: 1.08 },
                    ...(m.detail ? [{ tipe: 'teks', teks: String(m.detail), font: fonts.body, ukuran: 13, tebal: 500, warna: palette.muted, lh: 1.3 }] : [])
                  ]
                }
              })
            }
          ]
        })
      } else if (highlights.length === 1) {
        const hero = highlights[0], heroInk = contrastInk(palette.text), heroMuted = isDarkHex(palette.text) ? '#CBD5E1' : '#475569'
        els.push({
          id: `${pfx}_snap`, tipe: 'grup', nama: 'Hero KPI Block', x: mx, y: 464, w: cw, tinggi: 'peluk',
          fill: palette.text, radius: 10,
          tata: { arah: 'kolom', jarak: 12, padding: [28, 32, 28, 32], rata: 'regang' },
          anak: [
            { tipe: 'kotak', w: 56, h: 4, fill: accent, radius: 0 },
            { tipe: 'teks', teks: String(hero.label || ''), font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.5, warna: heroMuted, lh: 1.2 },
            { tipe: 'teks', teks: String(hero.value || ''), font: fonts.display, ukuran: 52, tebal: 700, warna: heroInk, lh: 1.04 },
            ...(hero.detail ? [{ tipe: 'teks', teks: String(hero.detail), font: fonts.body, ukuran: 14, tebal: 500, warna: heroMuted, lh: 1.35 }] : [])
          ]
        })
      } else {
        const heroInk = contrastInk(palette.text), heroMuted = isDarkHex(palette.text) ? '#CBD5E1' : '#475569'
        els.push({
          id: `${pfx}_band`, tipe: 'grup', nama: 'Editorial Feature Band', x: mx, y: 480, w: cw, tinggi: 'peluk',
          fill: palette.text, radius: 10,
          tata: { arah: 'kolom', jarak: 12, padding: [28, 32, 28, 32], rata: 'regang' },
          anak: [
            { tipe: 'kotak', w: 56, h: 4, fill: accent, radius: 0 },
            { tipe: 'teks', teks: 'EXECUTIVE BRIEFING', font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.8, warna: heroMuted, lh: 1.2 },
            { tipe: 'teks', teks: String(pg.period || period || organization), font: fonts.display, ukuran: 34, tebal: 700, warna: heroInk, lh: 1.12 }
          ]
        })
      }

      els.push({ id: `${pfx}_mrule`, tipe: 'kotak', x: mx, y: 952, w: cw, h: 1, fill: rule, radius: 0 })
      const metaItems = [
        { k: 'PREPARED BY', v: pg.author || author || organization },
        { k: 'REPORT PERIOD', v: pg.period || period || pg.date || date || 'Belum ditentukan' },
        { k: 'DOCUMENT ID', v: pg.docId || docId || `${confidentiality} · A4` }
      ]
      els.push({
        id: `${pfx}_meta`, tipe: 'grup', nama: 'Cover Metadata', x: mx, y: 976, w: cw, tinggi: 'peluk', fill: null,
        tata: { arah: 'baris', jarak: 16, padding: 0, rata: 'awal' },
        anak: metaItems.map(mi => ({
          tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 4, padding: 0, rata: 'regang' },
          anak: [
            { tipe: 'teks', teks: mi.k, font: fonts.mono, ukuran: 13, tebal: 600, kapital: true, spasi: 1.2, warna: palette.muted, lh: 1.2 },
            { tipe: 'teks', teks: String(mi.v), font: fonts.body, ukuran: 14, tebal: 600, warna: palette.text, lh: 1.3 }
          ]
        }))
      })
    } else if (type === 'visual-insight' || type === 'kpi-summary' || type === 'kpi-chart' || type === 'stats' || type === 'chart') {
      els.push(...reportHeaderRail(pfx, { mx, cw, docTitle: judul, section: pg.section || '01 / KPI SUMMARY', palette, mono: fonts.mono, accent: accentInkBg, rule }))
      els.push({
        id: `${pfx}_hdr`, tipe: 'grup', nama: 'Page Heading', x: mx, y: 112, w: cw, tinggi: 'peluk', fill: null,
        tata: { arah: 'kolom', jarak: 8, padding: 0, rata: 'regang' },
        anak: [
          { id: `${pfx}_hd`, tipe: 'teks', teks: String(pg.heading || 'Executive KPI Summary'), font: fonts.display, ukuran: 26, tebal: 700, warna: palette.text, lh: 1.15, spasi: -0.5 },
          ...(pg.subtitle ? [{ id: `${pfx}_sub`, tipe: 'teks', teks: String(pg.subtitle), font: fonts.body, ukuran: 14, tebal: 400, warna: palette.muted, lh: 1.35 }] : [])
        ]
      })
      const metrics = Array.isArray(pg.metrics) ? pg.metrics.slice(0, 4) : []
      let nextY = pg.subtitle ? 224 : 200
      if (metrics.length) {
        const dark = isDarkHex(palette.surface || palette.bg)
        const maxValLen = Math.max(1, ...metrics.map(m => String(m.value || '').length))
        const kpiValSz = metrics.length >= 4 || maxValLen > 10 ? 22 : maxValLen > 8 ? 26 : 30
        els.push({
          id: `${pfx}_kpis`, tipe: 'grup', nama: 'KPI Row', x: mx, y: nextY, w: cw, tinggi: 'peluk', fill: null,
          tata: { arah: 'baris', jarak: 16, padding: 0, rata: 'regang' },
          anak: metrics.map((m, mi) => {
            const valCol = m.tone === 'positive' ? ensureTextContrast(dark ? '#34D399' : POSITIVE_INK, palette.surface, 4.7)
              : m.tone === 'negative' ? ensureTextContrast(dark ? '#F87171' : NEGATIVE_INK, palette.surface, 4.7)
              : mi === 0 ? accentInkSurf : palette.text
            return {
              tipe: 'grup', nama: `KPI ${mi + 1}`, lebar: 'isi', tinggi: 'peluk',
              fill: palette.surface, radius: 8, garis: { tebal: mi === 0 ? 1.5 : 1, warna: mi === 0 ? accent : rule },
              tata: { arah: 'kolom', jarak: 6, padding: [16, 16, 16, 16], rata: 'regang' },
              anak: [
                { tipe: 'teks', teks: String(m.label || ''), font: fonts.mono, ukuran: 13, tebal: 600, kapital: true, spasi: 0.9, warna: palette.muted, lh: 1.15 },
                { tipe: 'teks', teks: String(m.value || ''), font: fonts.display, ukuran: kpiValSz, tebal: 700, warna: valCol, lh: 1.08 },
                ...(m.detail ? [{ tipe: 'teks', teks: String(m.detail), font: fonts.mono, ukuran: 13, tebal: 600, warna: palette.muted, lh: 1.25 }] : [])
              ]
            }
          })
        })
        nextY += 144
      }

      const insights = Array.isArray(pg.insights) && pg.insights.length ? pg.insights.slice(0, 3) : null
      const vizTheme = {
        bg: palette.bg, surface: palette.surface, text: palette.text, muted: palette.muted, rule, accent,
        palette: chartPalette,
        displayFont: fonts.display, bodyFont: fonts.body, monoFont: fonts.mono, ...(pg.chart?.theme || {})
      }

      if (pg.chart && insights) {
        const isDonut = String(pg.chart.type || '').toLowerCase() === 'donut'
        if (isDonut) {
          // 60% full-width Donut + Legend above 3 crisp horizontal insight cards
          const chartH = 344
          els.push(buildDataVizElement({ showCard: true, ...pg.chart, theme: vizTheme, x: mx, y: nextY, w: cw, h: chartH }, { abBg: palette.bg, brand }))
          els.push(buildInsightCards(pfx, { insights, x: mx, y: nextY + chartH + 24, w: cw, arah: 'baris', palette, fonts, accent, rule }))
          nextY += chartH + 24 + 176
        } else {
          // Editorial Split Layout: 62% Native Editable Chart + 38% Stacked Auto Insight Cards
          const chartW = Math.round(cw * 0.62)
          const railW = cw - chartW - 16
          const splitH = Math.min(480, Math.max(360, 1000 - nextY))
          els.push(buildDataVizElement({ showCard: true, ...pg.chart, theme: vizTheme, x: mx, y: nextY, w: chartW, h: splitH }, { abBg: palette.bg, brand }))
          els.push(buildInsightCards(pfx, { insights, x: mx + chartW + 16, y: nextY, w: railW, arah: 'kolom', palette, fonts, accent, rule }))
          nextY += splitH + 24
        }
      } else if (pg.chart) {
        const chartH = pg.bullets?.length || pg.body ? 360 : 480
        els.push(buildDataVizElement({ showCard: true, ...pg.chart, theme: vizTheme, x: mx, y: nextY, w: cw, h: chartH }, { abBg: palette.bg, brand }))
        nextY += chartH + 24
      } else if (insights) {
        els.push(buildInsightCards(pfx, { insights, x: mx, y: nextY, w: cw, arah: 'kolom', palette, fonts, accent, rule }))
        nextY += 360
      }

      const notes = Array.isArray(pg.bullets) ? pg.bullets.slice(0, 3) : []
      if ((pg.body || notes.length) && nextY <= 864) {
        const noteKids = [{ tipe: 'teks', teks: String(pg.takeawayTitle || 'EXECUTIVE TAKEAWAYS'), font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.5, warna: accentInkSurf, lh: 1.2 }]
        if (pg.body) noteKids.push({ tipe: 'teks', teks: String(pg.body), font: fonts.body, ukuran: 14, tebal: 500, warna: palette.text, lh: 1.45 })
        for (const b of notes) noteKids.push({ tipe: 'teks', teks: `—  ${b}`, font: fonts.body, ukuran: 14, tebal: 400, warna: palette.muted, lh: 1.4 })
        els.push({
          id: `${pfx}_tk`, tipe: 'grup', nama: 'Key Takeaways', x: mx, y: Math.min(nextY, 804), w: cw, tinggi: 'peluk',
          fill: palette.surface, radius: 8, garis: { tebal: 1, warna: rule },
          tata: { arah: 'kolom', jarak: 10, padding: 20, rata: 'regang' },
          anak: noteKids
        })
      }
      els.push(...reportFooterRail(pfx, { mx, cw, footerLabel, pageNum: idx + 1, total, palette, mono: fonts.mono, rule }))
    } else if (type === 'data-table' || type === 'table') {
      els.push(...reportHeaderRail(pfx, { mx, cw, docTitle: judul, section: pg.section || '02 / DATA TABLE', palette, mono: fonts.mono, accent: accentInkBg, rule }))
      els.push({
        id: `${pfx}_hdr`, tipe: 'grup', nama: 'Page Heading', x: mx, y: 112, w: cw, tinggi: 'peluk', fill: null,
        tata: { arah: 'kolom', jarak: 8, padding: 0, rata: 'regang' },
        anak: [
          { id: `${pfx}_hd`, tipe: 'teks', teks: String(pg.heading || 'Structured Data Breakdown'), font: fonts.display, ukuran: 28, tebal: 700, warna: palette.text, lh: 1.15, spasi: -0.5 },
          ...(pg.subtitle && !pg.isContinuation ? [{ id: `${pfx}_sub`, tipe: 'teks', teks: String(pg.subtitle), font: fonts.body, ukuran: 14, tebal: 400, warna: palette.muted, lh: 1.35 }] : [])
        ]
      })
      const tbl = pg.table || { columns: ['Metric', 'Value'], rows: [] }
      const tableY = pg.subtitle && !pg.isContinuation ? 224 : 200
      els.push(buildReportTable(pfx, {
        x: mx, y: tableY, w: cw,
        columns: tbl.columns, rows: tbl.rows || [], totalRow: tbl.totalRow || null, summaryRow: tbl.summaryRow || null,
        rightAlignFrom: tbl.rightAlignFrom ?? 1, numericCols: tbl.numericCols || null, palette, fonts, accent, rule
      }))
      if (pg.footnote) {
        els.push({
          id: `${pfx}_fnbox`, tipe: 'grup', nama: 'Audit Footnote', x: mx, y: 944, w: cw, tinggi: 'peluk',
          fill: palette.surface, radius: 6, garis: { tebal: 1, warna: rule },
          tata: { arah: 'kolom', jarak: 6, padding: [14, 18, 14, 18], rata: 'regang' },
          anak: [
            { tipe: 'teks', teks: 'NOTES & METHODOLOGY', font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.3, warna: accentInkSurf, lh: 1.2 },
            { tipe: 'teks', teks: String(pg.footnote), font: fonts.body, ukuran: 13, tebal: 400, warna: palette.muted, lh: 1.4 }
          ]
        })
      }
      els.push(...reportFooterRail(pfx, { mx, cw, footerLabel, pageNum: idx + 1, total, palette, mono: fonts.mono, rule }))
    } else {
      // notes-summary / conclusions / actions
      els.push(...reportHeaderRail(pfx, { mx, cw, docTitle: judul, section: pg.section || '03 / CONCLUSIONS', palette, mono: fonts.mono, accent: accentInkBg, rule }))
      els.push({
        id: `${pfx}_hdr`, tipe: 'grup', nama: 'Page Heading', x: mx, y: 112, w: cw, tinggi: 'peluk', fill: null,
        tata: { arah: 'kolom', jarak: 8, padding: 0, rata: 'regang' },
        anak: [
          { id: `${pfx}_hd`, tipe: 'teks', teks: String(pg.heading || 'Key Conclusions & Action Plan'), font: fonts.display, ukuran: 28, tebal: 700, warna: palette.text, lh: 1.15, spasi: -0.5 },
          ...(pg.body ? [{ id: `${pfx}_lead`, tipe: 'teks', teks: String(pg.body), font: fonts.body, ukuran: 15, tebal: 400, warna: palette.muted, lh: 1.45 }] : [])
        ]
      })
      const findings = Array.isArray(pg.findings || pg.bullets) ? (pg.findings || pg.bullets).slice(0, 4) : []
      let curY = pg.body ? 236 : 200
      if (findings.length) {
        els.push({
          id: `${pfx}_fnd`, tipe: 'grup', nama: 'Key Findings', x: mx, y: curY, w: cw, tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 12, padding: 0, rata: 'regang' },
          anak: findings.map((f, fi) => {
            const title = typeof f === 'string' ? f : String(f.title || '')
            const detail = typeof f === 'object' && f?.detail ? String(f.detail) : ''
            return {
              tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: palette.surface, radius: 6, garis: { tebal: 1, warna: rule },
              tata: { arah: 'baris', jarak: 16, padding: [14, 18, 14, 18], rata: 'awal' },
              anak: [
                { tipe: 'teks', w: 34, teks: String(fi + 1).padStart(2, '0'), font: fonts.mono, ukuran: 16, tebal: 700, warna: accent, lh: 1.2 },
                {
                  tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
                  tata: { arah: 'kolom', jarak: 4, padding: 0, rata: 'regang' },
                  anak: [
                    { tipe: 'teks', teks: title, font: fonts.body, ukuran: 15, tebal: 700, warna: palette.text, lh: 1.3 },
                    ...(detail ? [{ tipe: 'teks', teks: detail, font: fonts.body, ukuran: 14, tebal: 400, warna: palette.muted, lh: 1.4 }] : [])
                  ]
                }
              ]
            }
          })
        })
        curY += findings.length * 88 + 20
      }
      const actions = Array.isArray(pg.actions) ? pg.actions.slice(0, 5) : []
      if (actions.length) {
        els.push({ id: `${pfx}_act_lbl`, tipe: 'teks', x: mx, y: Math.min(curY, 580), w: cw, teks: 'NEXT-CYCLE ACTION PLAN', font: fonts.mono, ukuran: 13, tebal: 700, kapital: true, spasi: 1.5, warna: accent, lh: 1.2 })
        els.push(buildReportTable(`${pfx}_act`, {
          x: mx, y: Math.min(curY + 26, 606), w: cw,
          columns: ['Initiative', 'Owner', 'Target', 'Status'],
          rows: actions.map(a => Array.isArray(a) ? a : [a.action || a.title || '', a.owner || '', a.due || a.target || '', a.status || 'Planned']),
          rightAlignFrom: 2, palette, fonts, accent, rule
        }))
      }
      const signoff = Array.isArray(pg.signoff) && pg.signoff.length ? pg.signoff.slice(0, 3) : [
        { role: 'PREPARED BY', name: author || organization },
        { role: 'CLASSIFICATION', name: confidentiality },
        { role: 'DATE', name: date || period || '2026' }
      ]
      els.push({
        id: `${pfx}_sign`, tipe: 'grup', nama: 'Sign-Off Strip', x: mx, y: 944, w: cw, tinggi: 'peluk',
        fill: palette.surface, radius: 6, garis: { tebal: 1, warna: rule },
        tata: { arah: 'baris', jarak: 16, padding: [14, 18, 14, 18], rata: 'awal' },
        anak: signoff.map(s => ({
          tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 4, padding: 0, rata: 'regang' },
          anak: [
            { tipe: 'teks', teks: String(s.role || ''), font: fonts.mono, ukuran: 13, tebal: 600, kapital: true, spasi: 1, warna: palette.muted, lh: 1.2 },
            { tipe: 'teks', teks: String(s.name || ''), font: fonts.body, ukuran: 14, tebal: 600, warna: palette.text, lh: 1.25 }
          ]
        }))
      })
      els.push(...reportFooterRail(pfx, { mx, cw, footerLabel, pageNum: idx + 1, total, palette, mono: fonts.mono, rule }))
    }

    artboards.push({
      id: `a${idx + 1}`,
      nama: String(pg.name || pg.heading || `Page ${idx + 1}`).slice(0, 48),
      x: idx * (W + 120),
      y: 0,
      w: W,
      h: H,
      bg: palette.bg,
      ...(pg.notes ? { catatan: String(pg.notes) } : {}),
      elemen: flatten(els, null, [], { n: 0 }, pfx)
    })
  })

  const doc = normalisasi({
    versi: 1,
    judul,
    ...(brand ? { brand: brand.id } : {}),
    artboards
  })
  resolveLayout(doc)
  return { doc, direction: ad.direction, preset: 'admin-report', pageCount: artboards.length, slideCount: artboards.length }
}

// Explicit layouts win. Infer only from structured content; never extract numbers from prose.
const chartTypes = new Set(['bar', 'hbar', 'line', 'donut'])
const numeric = n => typeof n === 'number' && Number.isFinite(n)
export function chooseVisualType(slide = {}) {
  const explicit = String(slide.type || '').trim().toLowerCase()
  const chart = slide.chart || {}
  const chartType = String(chart.type || '').trim().toLowerCase()
  if (chartTypes.has(explicit)) return explicit
  if (explicit && explicit !== 'chart') return explicit
  if (chartTypes.has(chartType)) return chartType
  const { data, series, labels } = chart
  const points = Array.isArray(data) && data.length >= 2 && data.every(d => numeric(d?.value)) ? data : null
  const ordered = Array.isArray(labels) && labels.length >= 2 && Array.isArray(series) && series.length > 0 &&
    series.every(s => Array.isArray(s?.values) && s.values.length === labels.length && s.values.every(numeric))
  if (ordered || (points && ['trend', 'time'].includes(chart.intent))) return 'line'
  if (points && ['share', 'composition'].includes(chart.intent) && points.length <= 6 && points.every(d => d.value >= 0) && points.some(d => d.value > 0)) return 'donut'
  if (points) return points.length > 5 || points.some(d => String(d.label ?? '').length > 16) ? 'hbar' : 'bar'
  if (slide.table?.columns?.length && slide.table?.rows?.length) return 'table'
  if ((slide.nodes || slide.steps)?.length) return 'diagram'
  if (Array.isArray(slide.metrics) && slide.metrics.some(m => m?.label && m.value != null)) return 'stats'
  return 'narrative'
}

function tint(a, b, amount) {
  const start = hexRgb(a), end = hexRgb(b)
  return '#' + start.map((v, i) => Math.round(v + (end[i] - v) * amount).toString(16).padStart(2, '0')).join('').toUpperCase()
}

function pagePalette(theme, dark) {
  const bg = dark ? theme.dark : theme.light, text = dark ? theme.light : theme.dark
  return { bg, text, accent: theme.accent, surface: dark && theme.darkSurface || tint(bg, text, .055), muted: tint(text, bg, .25), rule: tint(bg, text, .22) }
}

// The planner always proposes a theme. A selected kit still owns the actual
// colors, including the type, chart series and artwork used on body pages.
function kitPalette(colors,theme) {
  const bg=colors.background || theme.light
  const ink=colors.text || colors.primary || contrastInk(bg)
  const text=ensureInkContrast(ink,bg,4.7)
  const surface=colors.surface || tint(bg,text,.055)
  const accent=colors.accent || colors.primary || colors.secondary || theme.accent
  return {bg,text,surface,accent,primary:colors.primary,secondary:colors.secondary,
    muted:ensureInkContrast(colors.muted || tint(text,bg,.22),bg,4.5),
    rule:tint(bg,text,.24),palette:colors.palette}
}

function directedPalette(style,base) {
  const valid=c=>typeof c==='string' && /^#[0-9a-f]{6}$/i.test(c)
  if (!valid(style?.bg) && !valid(style?.text)) return base
  const bg=valid(style.bg) ? style.bg : contrastInk(style.text)
  const text=ensureTextContrast(valid(style.text)?style.text:contrastInk(bg),bg,4.5)
  return {...base,bg,text,surface:tint(bg,text,.065),rule:tint(bg,text,.25),muted:tint(text,bg,.2)}
}

function projectTheme(theme,dir) {
  if(!dir?.ink || !dir.paper) return theme
  const dark=relLum(hexRgb(dir.ink)), light=relLum(hexRgb(dir.paper))
  // Reject inverted and low-contrast reference colors together. Keep the
  // geometry even when the proposed colors need the original theme.
  if ((light+.05)/(dark+.05)<6) return theme
  return {...theme,dark:dir.ink,light:dir.paper,darkSurface:null,accent:dir.accent||theme.accent}
}

function editorialCard(accent, bg, radius, highlight = false) {
  return { fill: '#FFFFFF', radius, bayangan: true,
    garis: { tebal: highlight ? 2 : 1, warna: highlight ? tint('#FFFFFF', accent, .42) : tint('#FFFFFF', hexRgb(bg) ? bg : '#E5DED3', .74) } }
}

const STATUS_TAG_RE = /^\s*(?:\[(CRITICAL|WARNING|WARN|PASS|OK|GOOD|FIXED|OPTIMAL|HIGH|MEDIUM|LOW|ISSUE|RISK|INFO|GAIN|TARGET|STRONG)\]|(CRITICAL|WARNING|WARN|PASS|OK|GOOD|FIXED|OPTIMAL|HIGH|MEDIUM|LOW|ISSUE|RISK|INFO|GAIN|TARGET|STRONG)\s*[:\-–—])\s*(.+)$/i

function normalizeStatusTag(raw) {
  const s = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
  if (!s) return ''
  if (['CRITICAL', 'FAIL', 'ERROR'].includes(s)) return 'CRITICAL'
  if (['WARNING', 'WARN'].includes(s)) return 'WARNING'
  if (['PASS', 'OK'].includes(s)) return 'PASS'
  return s
}

function normalizeCardItem(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const title = slideText(raw.title ?? raw.judul ?? raw.label ?? raw.heading ?? raw.text ?? raw.teks)
    const detail = slideText(raw.detail ?? raw.desc ?? raw.description ?? raw.body ?? raw.subjudul ?? raw.value)
    const status = normalizeStatusTag(raw.status ?? raw.badge ?? raw.tag ?? raw.severity ?? '')
    if (title || detail) return { title: title || detail, detail: title ? detail : '', status }
  }
  let s = slideText(raw)
  if (!s) return { title: '—', detail: '', status: '' }
  let status = ''
  const sm = STATUS_TAG_RE.exec(s)
  if (sm) {
    status = normalizeStatusTag(sm[1] || sm[2])
    s = sm[3].trim()
  }
  const sep = /^([^:—–]{3,58}?)\s*(?:—|–|:\s)\s*(.{8,})$/.exec(s)
  if (sep) return { title: sep[1].trim(), detail: sep[2].trim(), status }
  return { title: s, detail: '', status }
}

function statusBadgeStyle(status, accent) {
  const s = String(status || '').toUpperCase()
  if (['CRITICAL', 'HIGH', 'RISK', 'ISSUE'].includes(s)) {
    return { bg: '#FEE2E2', fg: ensureTextContrast('#B91C1C', '#FEE2E2', 4.7) }
  }
  if (['WARNING', 'MEDIUM', 'GAP', 'SLOW'].includes(s)) {
    // Hue ~25° clusters within 32° of crimson so audit slides stay ≤3 accent hue clusters
    return { bg: '#FEF3C7', fg: ensureTextContrast('#A14807', '#FEF3C7', 4.7) }
  }
  if (['PASS', 'GOOD', 'FIXED', 'OPTIMAL', 'GAIN', 'TARGET', 'STRONG'].includes(s)) {
    return { bg: '#ECFDF5', fg: ensureTextContrast('#047857', '#ECFDF5', 4.7) }
  }
  const bg = tint('#FFFFFF', accent, 0.11)
  return { bg, fg: ensureTextContrast(accent, bg, 4.7) }
}

function buildStructuredCardRows(rawItems, {
  innerW,
  fonts,
  accent,
  titleColor,
  detailColor,
  dividerColor,
  marker = '',
  markerColor = null,
  titleSize = 24,
  detailSize = 20,
  titleWeight = 700
}) {
  const items = (Array.isArray(rawItems) && rawItems.length ? rawItems : ['—']).map(normalizeCardItem)
  const rows = []
  let naturalH = 0
  const rowGap = 8
  const baseBetween = 16

  items.forEach((item, idx) => {
    const kids = []
    let itemH = 0
    if (item.status) {
      const st = statusBadgeStyle(item.status, accent)
      const badgeTextSpec = { teks: item.status, font: fonts.mono, ukuran: 18, tebal: 700, kapital: true, spasi: 1.2, lh: 1.15 }
      const textW = Math.ceil(layoutTeksServer({ ...badgeTextSpec, w: 320 }).lw / 0.86) + 8
      const pillW = Math.min(Math.round(innerW * 0.44), Math.max(96, textW + 24))
      const titleW = Math.max(140, innerW - pillW - 12)
      const titleSpec = { tipe: 'teks', lebar: 'isi', teks: item.title, font: fonts.display, ukuran: titleSize, tebal: titleWeight, warna: titleColor, lh: 1.22 }
      const pillH = Math.ceil(layoutTeksServer({ ...badgeTextSpec, w: pillW - 24 }).h) + 8
      const titleH = Math.ceil(layoutTeksServer({ ...titleSpec, w: titleW * 0.94 }).h)
      kids.push({
        tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
        tata: { arah: 'baris', jarak: 12, padding: 0, rata: 'tengah' },
        anak: [
          {
            tipe: 'grup', w: pillW, tinggi: 'peluk', fill: st.bg, radius: 6,
            tata: { arah: 'kolom', jarak: 0, padding: [4, 12, 4, 12], rata: 'tengah' },
            anak: [{ tipe: 'teks', w: pillW - 24, ...badgeTextSpec, warna: st.fg, rata: 'tengah' }]
          },
          titleSpec
        ]
      })
      itemH += Math.max(pillH, titleH)
    } else if (marker && !item.detail) {
      const leadSpec = { tipe: 'teks', teks: `${marker}  ${item.title}`, font: fonts.body, ukuran: titleSize, tebal: titleWeight, warna: titleColor, lh: 1.38 }
      kids.push(leadSpec)
      itemH += Math.ceil(layoutTeksServer({ ...leadSpec, w: innerW * 0.94 }).h)
    } else {
      const leadText = marker ? `${marker}  ${item.title}` : item.title
      const titleSpec = { tipe: 'teks', teks: leadText, font: item.detail ? fonts.display : fonts.body, ukuran: titleSize, tebal: titleWeight, warna: item.detail ? titleColor : (markerColor || titleColor), lh: 1.24 }
      kids.push(titleSpec)
      itemH += Math.ceil(layoutTeksServer({ ...titleSpec, w: innerW * 0.94 }).h)
    }

    if (item.detail) {
      const detailSpec = { tipe: 'teks', teks: item.detail, font: fonts.body, ukuran: detailSize, tebal: 400, warna: detailColor, lh: 1.38 }
      kids.push(detailSpec)
      itemH += rowGap + Math.ceil(layoutTeksServer({ ...detailSpec, w: innerW * 0.94 }).h)
    }

    rows.push({
      tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
      tata: { arah: 'kolom', jarak: rowGap, padding: 0, rata: 'regang' },
      anak: kids
    })
    naturalH += itemH
    if (idx < items.length - 1) {
      rows.push({ tipe: 'kotak', lebar: 'isi', h: 1, fill: dividerColor, dekoratif: true })
      naturalH += 1 + baseBetween * 2
    }
  })

  return { rows, naturalH, itemCount: items.length }
}

function buildProductMockup(pfx, {
  x, y, maxW, maxH,
  src,
  frame = 'browser',
  aspect = 1.6,
  dark = false,
  palette,
  accent,
  radius = 14
}) {
  const isDevice = frame === 'device'
  const frameRadius = isDevice ? 28 : Math.max(12, Math.min(18, radius + 2))
  if (isDevice) {
    const ratio = Math.max(0.42, Math.min(0.72, Number(aspect) || 0.5))
    const bezel = 14, topNotch = 28
    let viewH = maxH - bezel * 2 - topNotch
    let viewW = Math.round(viewH * ratio)
    if (viewW > maxW - bezel * 2) {
      viewW = maxW - bezel * 2
      viewH = Math.round(viewW / ratio)
    }
    const frameW = viewW + bezel * 2
    const frameH = viewH + bezel * 2 + topNotch
    const fx = x + Math.round((maxW - frameW) / 2)
    const fy = y + Math.round((maxH - frameH) / 2)
    const shellBg = dark ? '#111827' : '#0F172A'
    const shellBorder = dark ? tint(palette.bg, '#FFFFFF', 0.22) : '#334155'
    return {
      id: `${pfx}_mock`, tipe: 'grup', nama: 'Product device mockup',
      x: fx, y: fy, w: frameW, h: frameH,
      fill: shellBg, radius: frameRadius, bayangan: true,
      garis: { tebal: 2, warna: shellBorder },
      anak: [
        { tipe: 'kotak', nama: 'Device notch', x: fx + Math.round((frameW - 88) / 2), y: fy + 14, w: 88, h: 12, fill: '#334155', radius: 6, dekoratif: true },
        { id: `${pfx}_img`, tipe: 'gambar', nama: 'Uploaded product screenshot', x: fx + bezel, y: fy + bezel + topNotch, w: viewW, h: viewH, src, fit: 'cover', radius: 16 }
      ]
    }
  }

  // Framed desktop/SaaS browser mockup
  const ratio = Math.max(1.15, Math.min(2.05, Number(aspect) || 1.6))
  const barH = 44, pad = 6
  let viewW = maxW - pad * 2
  let viewH = Math.round(viewW / ratio)
  if (viewH > maxH - barH - pad * 2) {
    viewH = maxH - barH - pad * 2
    viewW = Math.round(viewH * ratio)
  }
  const frameW = viewW + pad * 2
  const frameH = viewH + barH + pad * 2
  const fx = x + Math.round((maxW - frameW) / 2)
  const fy = y + Math.round((maxH - frameH) / 2)
  const shellBg = dark ? (palette.surface || '#162036') : '#FFFFFF'
  const chromeBg = dark ? tint(shellBg, '#FFFFFF', 0.06) : '#F1F5F9'
  const chromeRule = dark ? tint(shellBg, '#FFFFFF', 0.14) : '#E2E8F0'
  const shellBorder = dark ? tint(palette.bg, '#FFFFFF', 0.20) : tint('#FFFFFF', hexRgb(palette.bg) ? palette.bg : '#E2E8F0', 0.72)
  const dotFill = dark ? '#64748B' : '#CBD5E1'
  const pillFill = dark ? tint(shellBg, '#000000', 0.25) : '#FFFFFF'
  const pillW = Math.min(340, Math.round(frameW * 0.44))
  return {
    id: `${pfx}_mock`, tipe: 'grup', nama: 'Product browser mockup',
    x: fx, y: fy, w: frameW, h: frameH,
    fill: shellBg, radius: frameRadius, bayangan: true,
    garis: { tebal: 1.5, warna: shellBorder },
    anak: [
      { tipe: 'kotak', nama: 'Browser chrome top', x: fx + 2, y: fy + 2, w: frameW - 4, h: barH - 2, fill: chromeBg, radius: Math.max(0, frameRadius - 2), dekoratif: true },
      { tipe: 'kotak', nama: 'Browser chrome seam', x: fx + 2, y: fy + barH - 12, w: frameW - 4, h: 12, fill: chromeBg, radius: 0, dekoratif: true },
      { tipe: 'kotak', nama: 'Browser accent edge', x: fx + 18, y: fy + 1, w: Math.min(128, Math.round(frameW * 0.18)), h: 3, fill: accent, radius: 2, dekoratif: true },
      { tipe: 'elips', nama: 'Window dot 1', x: fx + 20, y: fy + 17, w: 11, h: 11, fill: dotFill, dekoratif: true },
      { tipe: 'elips', nama: 'Window dot 2', x: fx + 38, y: fy + 17, w: 11, h: 11, fill: dotFill, dekoratif: true },
      { tipe: 'elips', nama: 'Window dot 3', x: fx + 56, y: fy + 17, w: 11, h: 11, fill: dotFill, dekoratif: true },
      { tipe: 'kotak', nama: 'Browser address bar', x: fx + Math.round((frameW - pillW) / 2), y: fy + 12, w: pillW, h: 22, fill: pillFill, radius: 11, garis: { tebal: 1, warna: chromeRule }, dekoratif: true },
      { tipe: 'kotak', nama: 'Browser divider', x: fx + 2, y: fy + barH, w: frameW - 4, h: 1, fill: chromeRule, dekoratif: true },
      { id: `${pfx}_img`, tipe: 'gambar', nama: 'Uploaded product screenshot', x: fx + pad, y: fy + barH + pad, w: viewW, h: viewH, src, fit: 'cover', radius: 6 }
    ]
  }
}

function compactStepper(nodes, { x, y, w, h, palette, fonts, radius }) {
  const gap = 24, pad = 22, spacing = 12
  const cardW = Math.floor((w - gap * (nodes.length - 1)) / nodes.length)
  const children = nodes.map((step, i) => [
    { tipe: 'teks', teks: String(step.title ?? `Step ${i + 1}`), ukuran: 27, tebal: 700, font: fonts.display, warna: ensureTextContrast(palette.text, '#FFFFFF'), lh: 1.16 },
    ...(step.detail ? [{ tipe: 'teks', teks: String(step.detail), ukuran: 21, font: fonts.body, warna: ensureTextContrast(palette.muted, '#FFFFFF'), lh: 1.3 }] : [])
  ])
  const height = kids => kids.reduce((sum, e) => sum + layoutTeksServer({ ...e, w: (cardW - pad * 2) * .94 }).h, 0) + pad * 2 + (kids.length - 1) * spacing
  const cardH = Math.min(h - 82, Math.max(122, Math.ceil(Math.max(...children.map(height))) + 12))
  const mid = y + Math.round((h - cardH - 78) / 2) + 25, first = x + Math.round(cardW / 2)
  const railW = (nodes.length - 1) * (cardW + gap) + 46
  const elements = [{ tipe: 'path', nama: 'Process rail', x: first - 23, y: mid - 1, w: railW, h: 2, vb: [railW, 2], d: `M0 1 H${railW}`, garis: { tebal: 2, warna: tint('#FFFFFF', palette.accent, .55) }, dekoratif: true }]
  children.forEach((anak, i) => {
    const cx = first + i * (cardW + gap), fill = nodes[i].highlight ? palette.accent : tint('#FFFFFF', palette.accent, .20)
    elements.push({ tipe: 'elips', nama: `Step marker ${i + 1}`, x: cx - 23, y: mid - 23, w: 46, h: 46, fill, dekoratif: true },
      { tipe: 'teks', x: cx - 22, y: mid - 13, w: 44, teks: String(nodes[i].badge || i + 1), font: fonts.mono, ukuran: 21, tebal: 700, rata: 'tengah', warna: ensureTextContrast(palette.text, fill), lh: 1.2 },
      { tipe: 'grup', nama: `Step ${i + 1}`, x: x + i * (cardW + gap), y: mid + 53, w: cardW, h: cardH,
        ...editorialCard(palette.accent, palette.bg, radius, Boolean(nodes[i].highlight)), tata: { arah: 'kolom', jarak: spacing, padding: pad, rata: 'regang' }, anak })
  })
  return elements
}

// Use the same series colours when composing a deck and when adding a chart later.
export function deckChartOptions(opts, theme) {
  const palette = tonalSeries({ accent: theme.accent, ink: theme.text, bg: theme.bg })
  const paint = (point, i) => ({ ...point, color: opts.highlightIndex != null && !opts.series?.length
    ? (i === opts.highlightIndex ? palette[0] : palette.at(-1)) : palette[i % palette.length] })
  return { ...opts, ...(opts.satuan && !opts.unit ? {unit:String(opts.satuan)} : {}), theme: { ...opts.theme, ...theme, palette },
    ...(Array.isArray(opts.data) ? { data: opts.data.map(paint) } : {}),
    ...(Array.isArray(opts.series) ? { series: opts.series.map(paint) } : {}) }
}

// Use reserved slots, not character counts. Keep complete copy, and fail explicitly
// when a slide is too dense to fit at a readable size instead of silently clipping it.
function fitDeckText(doc) {
  for (const ab of doc.artboards) {
    for (let pass = 0; pass < 12; pass++) {
      resolveLayout({ artboards: [ab] })
      let changed = false
      const els = ab.elemen, byId = new Map(els.map(e => [e.id, e]))
      for (const e of els.filter(el => el.tipe === 'teks' && el.teks)) {
        const parent = byId.get(e.induk)
        let bottom = ab.h - 12
        // A fixed card bounds its contents, even if an inner group hugs its text.
        for (let p = parent; p; p = byId.get(p.induk)) if (p.h && p.tinggi !== 'peluk') bottom = Math.min(bottom, p.y + p.h - 4)
        for (let zone = e; zone; zone = byId.get(zone.induk)) {
          if (byId.get(zone.induk)?.tata) continue // flow places siblings after the measured text
          for (const other of els) {
            if (other.dekoratif || other.induk !== zone.induk || other.y <= zone.y || other.x >= e.x + e.w || other.x + other.w <= e.x) continue
            bottom = Math.min(bottom, other.y - 4)
          }
        }
        const slot = bottom - e.y
        const m = layoutTeksServer({ ...e, w: e.w * .94 })
        if (m.lw <= e.w * .97 && m.h <= slot) continue
        if (e.ukuran <= 12) throw new Error(`Slide ${ab.id}: split the content of ${e.id} across slides; it cannot fit legibly.`)
        e.ukuran = Math.max(12, Math.floor(e.ukuran * Math.min(.94, e.w * .94 / m.lw, Math.sqrt(Math.max(1, slot) / m.h))))
        changed = true
      }
      if (!changed) break
      if (pass === 11) throw new Error(`Slide ${ab.id}: split the content across slides; layout did not converge.`)
    }
  }
  resolveLayout(doc)
}

export function buildPresentationDoc({
  judul = 'Presentation',
  subtitle = '',
  author = '',
  date = '',
  slides = [],
  locale,
  style = '',
  gaya = '', tema = '',
  accent: accentOverride = '',
  deckStyle = null,
  brand = null,
  ukuran = 'slide',
  preset = '',
  organization = '',
  period = '',
  docId = '',
  confidentiality = 'INTERNAL'
} = {}) {
  if (!Array.isArray(slides) || !slides.length) {
    throw new Error('Presentation requires a non-empty "slides" array.')
  }
  const fmt = String(ukuran || 'slide').toLowerCase()
  const pre = String(preset || '').toLowerCase()
  if (pre === 'admin-report' || pre === 'business-report' || fmt === 'a4' || fmt === 'admin-report') {
    return buildAdminReportDoc({
      judul, subtitle, organization: organization || author || 'Operations & Finance',
      period, author, date, docId, confidentiality, pages: slides, style: style || 'corporate-premium', brand
    })
  }
  const [W, H] = PRESET[fmt] || [1920, 1080]
  if (tema && !Object.hasOwn(DECK_THEMES, tema)) throw new Error(`Unknown presentation theme: ${tema}`)
  const hint = gaya || style
  const ad = buildArtDirection({ brief: `${judul} ${subtitle} presentation deck`, style: hint || DECK_THEMES[tema]?.lens, format: ukuran, w: W, h: H, brand })
  const themeId = tema || (Object.hasOwn(DECK_THEMES, hint) ? hint : themeForLens(ad.direction))
  const direction = normalizeDirection(deckStyle?.direction) ||
    (slides.some(s=>Array.isArray(s.sketches) && s.sketches.length) ? normalizeDirection({motif:'fold'}) : null)
  const branded = Boolean(brand?.colors && Object.values(brand.colors).some(c=>typeof c==='string' && hexRgb(c)))
  const theme = projectTheme(DECK_THEMES[themeId],branded ? null : direction)
  const accentRgb = hexRgb(deckStyle?.accent) || hexRgb(accentOverride)
  const customAccent = accentRgb ? '#' + accentRgb.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase() : null
  const effectiveTheme = customAccent ? { ...theme, accent: customAccent } : theme
  const brandFonts=brand?.fonts || {}
  const display=deckStyle?.sans ? 'Arial' : direction ? (direction.typeface==='serif'?'Georgia':'Arial') : theme.display
  const fonts = {display:brandFonts.display || brandFonts.body || display,
    body:brandFonts.body || 'Arial',mono:brandFonts.mono || brandFonts.body || 'Consolas'}
  const kit=branded ? kitPalette(brand.colors,effectiveTheme) : null
  const radius = brand?.style?.radius ?? (ad.direction === 'brutalism' ? 0 : ad.direction === 'swiss-editorial' || ad.direction === 'luxury-minimalism' ? 4 : 14)
  const strokeW = brand?.style?.strokeWidth ?? (ad.direction === 'brutalism' ? 3.5 : 1)
  const grid = scaleSystem(W, H, ad.direction === 'luxury-minimalism' ? 0.095 : 0.07)
  const mx = grid.margins.x, my = grid.margins.y, cw = grid.margins.contentW
  const logoSrc = brand?.logos?.[0]?.src || null

  const total = slides.length
  const artboards = []
  let coverReview
  const language = locale === 'id-ID' || (!locale && /\b(?:cabang|rupiah|pelanggan|toko|penawaran|anggaran|penjualan|target penjualan)\b/i.test(
    [judul, ...slides.map(s=>s?.heading)].join(' '))) ? 'id-ID' : 'en-US'
  const subject = deckSubject([judul,subtitle,slides[0]?.heading,slides[0]?.body,slides[0]?.eyebrow].join(' '))
  const coverSeed = printTheme(String(judul)).seed
  const opening=slides[0]
  let usedStudy=false
  let previousSpread
  const compositions=[]
  const trials=[]

  slides.forEach((sl, idx) => {
    const pfx = `s${idx + 1}`
    const visual = chooseVisualType(sl)
    const type = chartTypes.has(visual) ? 'chart' : visual
    const dark = ['cover', 'quote', 'divider', 'closing'].includes(type) || (type === 'showcase' && Boolean(sl.imageSrc)) || (!sl.type && type === 'narrative' && (idx === 0 || idx === slides.length - 1))
    const plate = type === 'cover' && !sl.imageSrc && !sl.reserveCover && sl.illustration !== false &&
      !sl.coverSeries && (sl.illustration ? deckSubject(String(sl.illustration)) : subject)
    const specificIllustration = plate || (type==='cover' && sl.illustration &&
      (subjectArt(String(sl.illustration)) || printTheme(String(sl.illustration)).coffee))
    const darkPage=direction && type==='cover' ? direction.tone==='dark' : dark && plate!=='print'
    const inferred = kit || pagePalette(effectiveTheme, darkPage)
    const basePalette = directedPalette(deckStyle,inferred)
    const palette = customAccent ? { ...basePalette, accent: customAccent } : basePalette
    const accent = palette.accent, rule = palette.rule || palette.muted
    const inkAccent = ensureTextContrast(ensureTextContrast(accent, palette.surface || palette.bg, 4.7), palette.bg, 4.7)
    const vizTheme = { ...palette, accentInk: inkAccent, displayFont: fonts.display, bodyFont: fonts.body, monoFont: fonts.mono }
    const cinematic = (!direction || type==='showcase' || type==='cover' && sl.imageSrc) &&
      basePalette===inferred && darkPage && !plate && !branded
    const bg = cinematic ? { warna: [direction?.ink ? tint(palette.bg, '#000000', .5) : DECK_SHADOWS[themeId], palette.bg], sudut: 128 } : palette.bg
    const cardInk = ensureTextContrast(palette.text, '#FFFFFF')
    const cardAccent = ensureTextContrast(accent, '#FFFFFF')
    const els = []
    const contentTop = my + 16
    const bodyTop = my + 178
    const bodyBottom = H - my - 56
    const bodyH = Math.max(260, bodyBottom - bodyTop)
    const page = {pfx,fonts,mx,my,cw,H,palette,inkAccent,bodyTop,bodyH}
    const numbers = sl.cards || sl.metrics
    const cardLabel = i => ({ tipe: 'teks', teks: String(i + 1).padStart(2, '0'), font: fonts.mono, ukuran: 20, tebal: 700, warna: cardAccent, lh: 1.2 })
    const artDirected = type==='cover' && sl.imageSrc && !['browser','device'].includes(sl.imageFrame) &&
      Number.isFinite(sl.imageAspect) && sl.imageAspect>0
    if (cinematic && !artDirected && type!=='quote' && type!=='closing') {
      const d = Math.round(H * .76)
      const hasPhoto = type === 'cover' && sl.imageSrc
      const hasMockup = hasPhoto && ['browser', 'device'].includes(sl.imageFrame)
      const w = hasMockup ? Math.round(W * .48) : (hasPhoto ? Math.round(W * .35) : d)
      const gx = hasMockup ? Math.round(W * .46) : (hasPhoto ? Math.round(W * .12) : W - mx - d)
      els.push({ tipe: 'elips', nama: 'Ambient glow', x: gx, y: Math.round(H * .12), w, h: d, fill: accent, opacity: .09, dekoratif: true })
    }

    const pushHeader = () => {
      if (sl.eyebrow) {
        els.push({ id: `${pfx}_ey`, tipe: 'teks', x: mx, y: contentTop, w: cw - 120, teks: String(sl.eyebrow), font: fonts.mono, ukuran: 18, tebal: 700, kapital: true, spasi: 2.5, warna: accent, lh: 1.2 })
      }
      if (sl.heading) {
        els.push({ id: `${pfx}_hd`, tipe: 'teks', x: mx, y: contentTop + (sl.eyebrow ? 34 : 0), w: cw, teks: String(sl.heading), font: fonts.display, ukuran: 56, tebal: 800, warna: palette.text, lh: 1.08, spasi: -1.5 })
      }
      els.push({ id: `${pfx}_hr`, tipe: 'kotak', x: mx, y: bodyTop - 22, w: 96, h: 4, fill: accent, radius: 0 })
    }

    const coverContext={...page,W,logoSrc,judul,author,date,subtitle}
    let composition=type
    let spread
    if (direction && !sl.imageSrc && !sl.reserveCover) {
      let items
      if (type==='narrative' || type==='agenda') items=sl.bullets?.map(normalizeCardItem)
      if (type==='bento' && !opening?.imageSrc && !printItems(numbers||[]) &&
          numbers?.every(c=>!c.status && !/\d/.test(c.value||''))) {
        items=numbers.map(c=>({title:c.value||c.title||c.label,
          detail:[c.value && (c.title||c.label),c.detail||c.body].filter(Boolean).join(' · ')}))
      }
      const steps=(type==='timeline'||type==='diagram') && sl.direction!=='vertical' && (sl.nodes||sl.steps)
      const subjects=items || (steps && steps.map(n=>typeof n==='string'?{title:n}:n))
      if(subjects)spread=illustratedPage(els,sl,page,subjects,direction,previousSpread)
      // The host may compare both arrangements on the same preview sheet.
      // Keep only geometry, in layer order. Never copy text or image assets.
      if(spread && idx>0 && deckStyle?.proofLayouts===true && subjects.length<=3 && trials.length<3){
        const alternate=[]
        const target=spread==='illustrated-list'?{placement:'base',energy:.8}:{placement:'left',energy:.32}
        const name=illustratedPage(alternate,sl,page,subjects,{...direction,...target},null)
        if(name && name!==spread && alternate.length===els.length &&
            alternate.every((e,i)=>e.tipe===els[i].tipe && e.teks===els[i].teks && e.d===els[i].d)){
          trials.push({index:idx,name,boxes:alternate.map(({x,y,w,h,ukuran,slotHeight})=>({x,y,w,h,ukuran,slotHeight}))})
        }
      }
      if(items && !spread)spread=projectSpread(els,sl,page,items,direction,coverSeed,previousSpread)
    }
    if (spread) {
      composition=previousSpread=spread
    } else if (artDirected) {
      const preferred=direction?.placementSource && ({left:'folio',right:'split',base:'panorama'})[direction.placement]
      const photoLayout=direction?.placementSource==='user' ? preferred : sl.photoLayout||preferred
      const result=composePhotoCover({...sl,photoLayout},coverContext)
      composition=result.layout
      els.push(...result.elements)
      if(idx===0)coverReview={artboard:'a1',width:W,height:H,layout:result.layout,candidates:result.options}
    } else if (direction && type==='cover' && !sl.imageSrc && !sl.reserveCover &&
        !sl.coverSeries && !(specificIllustration && direction.preferIllustration && !sl.sketches?.length && !sl.artCue) &&
        projectOpening(els,sl,coverContext,direction,coverSeed)) {
      composition=direction.motif==='none'?'type':direction.placement
    } else if (type === 'cover' || type === 'divider') {
      const photo = type === 'cover' && sl.imageSrc
      const mockupFrame = photo && ['browser', 'device'].includes(sl.imageFrame) ? sl.imageFrame : null
      const edge = Math.round(W * .48)
      const bars = !photo && Array.isArray(sl.coverSeries) && sl.coverSeries.length >= 2 && sl.coverSeries.length <= 8 &&
        sl.coverSeries.every(v => Number.isFinite(v) && v >= 0) && Math.max(...sl.coverSeries) > 0 ? sl.coverSeries : null
      const copyW = mockupFrame ? Math.round(cw * .43) : (photo ? edge - mx - 54 : Math.round(cw * (bars || sl.illustration || plate ? .54 : .73)))
      if (mockupFrame) {
        const slotX = mx + copyW + 56, slotW = W - mx - slotX
        const aspect = Number(sl.imageAspect) || (sl.imageWidth && sl.imageHeight ? Number(sl.imageWidth) / Number(sl.imageHeight) : (mockupFrame === 'device' ? 0.5 : 1.6))
        els.push(buildProductMockup(pfx, {
          x: slotX, y: my + 24, maxW: slotW, maxH: H - my * 2 - 48,
          src: photo, frame: mockupFrame, aspect, dark: true, palette, accent, radius
        }))
        if (logoSrc) els.push({ id: `${pfx}_logo`, tipe: 'gambar', x: mx, y: my, w: 88, h: 88, src: logoSrc, fit: 'contain' })
        const meta = [sl.author || author, sl.date || date].filter(Boolean).join('  ·  ')
        const stackTop = logoSrc ? my + 120 : my + 32
        const stackBottom = meta ? H - my - 104 : H - my - 32
        const coverKids = []
        if (sl.eyebrow) coverKids.push({ id: `${pfx}_ey`, tipe: 'teks', teks: String(sl.eyebrow), font: fonts.mono, ukuran: 20, tebal: 700, kapital: true, spasi: 3, warna: accent, lh: 1.2 })
        coverKids.push({ id: `${pfx}_t`, tipe: 'teks', teks: String(sl.heading || judul), font: fonts.display, ukuran: 72, tebal: 800, warna: palette.text, lh: 1.06, spasi: -2 })
        coverKids.push({ tipe: 'kotak', lebar: 'tetap', w: 84, h: 4, fill: accent, radius: 2, dekoratif: true })
        if (sl.body || subtitle) coverKids.push({ id: `${pfx}_sub`, tipe: 'teks', teks: String(sl.body || subtitle), font: fonts.body, ukuran: 26, tebal: 400, warna: palette.muted, lh: 1.45 })
        els.push({
          id: `${pfx}_copy`, tipe: 'grup', nama: 'Cover Copy', x: mx, y: stackTop, w: copyW, h: Math.max(320, stackBottom - stackTop),
          fill: null, tata: { arah: 'kolom', jarak: 24, padding: 0, rata: 'regang', sebar: 'tengah' },
          anak: coverKids
        })
        if (meta) {
          els.push({ id: `${pfx}_rule`, tipe: 'kotak', x: mx, y: H - my - 72, w: copyW, h: 1, fill: rule, radius: 0 })
          els.push({ id: `${pfx}_meta`, tipe: 'teks', x: mx, y: H - my - 48, w: copyW, teks: meta, font: fonts.mono, ukuran: 20, tebal: 600, warna: palette.muted, lh: 1.2 })
        }
      } else if (plate) {
        const mirrored = plate === 'record'
        const titleX = mirrored ? W - mx - copyW : mx
        const artX = mirrored ? mx : W - mx - (cw-copyW-40)
        const artW = cw-copyW-40
        const top = my + (logoSrc ? 115 : 0)
        const meta = [sl.author || author, sl.date || date].filter(Boolean).join('  ·  ')
        if (logoSrc) els.push({ id: `${pfx}_logo`, tipe:'gambar', x:titleX,y:my,w:88,h:88,src:logoSrc,fit:'contain' })
        if (plate === 'print') {
          for (const y of [my-14,H-my+12]) els.push({tipe:'kotak',nama:'Garis cetak',x:mx,y,w:cw,h:4,fill:palette.text,dekoratif:true})
        } else if (mirrored) {
          els.push({tipe:'kotak',nama:'Sampul rekaman',x:0,y:0,w:titleX-46,h:H,fill:inkAccent,dekoratif:true})
        } else if (plate === 'water') {
          els.push({tipe:'path',nama:'Bukit',x:0,y:Math.round(H*.76),w:W,h:Math.floor(H*.24),vb:[1000,180],
            d:'M0 98Q155 0 366 91T742 69Q871 6 1000 39V180H0Z',fill:inkAccent,opacity:.22,dekoratif:true})
        }
        const bleed = mirrored ? Math.round(mx*.33) : 0
        deckPlate(els,{x:artX-bleed*1.5,y:my,w:artW+bleed*2,h:H-2*my},plate,
          plate==='print' ? {...vizTheme,accentInk:accent} : vizTheme,coverSeed)
        const heading = String(sl.heading || judul)
        const titleY = Math.max(top+(sl.eyebrow ? 62 : 14),Math.round(H*(plate==='water' ? .2 : mirrored ? .32 : .24)))
        const bodyY = Math.round(H*(plate==='print' ? .71 : mirrored ? .65 : plate==='reuse' && heading.length<13 ? .50 : .6))
        if (sl.eyebrow) els.push({id:`${pfx}_ey`,tipe:'teks',x:titleX,y:top+12,w:copyW,teks:String(sl.eyebrow),font:fonts.mono,
          ukuran:24,tebal:700,kapital:true,spasi:2.5,warna:inkAccent,lh:1.2})
        els.push({id:`${pfx}_t`,tipe:'teks',x:titleX,y:titleY,w:copyW,teks:heading,font:fonts.display,
          ukuran:Math.round(H*(plate==='print' ? .19 : .131)),tebal:800,warna:palette.text,lh:1,spasi:-3})
        if (sl.body || subtitle) els.push({id:`${pfx}_sub`,tipe:'teks',x:titleX,y:bodyY,w:copyW,teks:String(sl.body || subtitle),
          font:fonts.body,ukuran:40,tebal:500,warna:palette.text,lh:1.28})
        if (meta) els.push({id:`${pfx}_meta`,tipe:'teks',x:titleX,y:H-my-64,w:copyW,teks:meta,font:fonts.mono,ukuran:22,warna:inkAccent,lh:1.2})
      } else {
        if (photo) {
          els.push({ id: `${pfx}_img`, tipe: 'gambar', nama: 'Full-bleed cover photo', x: edge, y: 0, w: W - edge, h: H, src: photo, fit: 'cover', radius: 0, dekoratif: true })
        } else if (bars) {
          const peak = Math.max(...bars), step = Math.floor(cw * .39 / bars.length)
          const base = H - my - 128
          bars.forEach((v, i) => {
            if (!v) return
            const h = Math.round(H * .59 * v / peak)
            els.push({ tipe: 'kotak', nama: 'Data ' + (i + 1), x: W - mx - (bars.length - i) * step,
              y: base - h, w: step - 12, h, fill: v === peak ? inkAccent : palette.text, opacity: v === peak ? 1 : .24 + .48 * i / bars.length })
          })
        } else if (sl.illustration) {
          const theme = printTheme(String(sl.illustration))
          const size = Math.round(Math.min(H * .65, cw * .4))
          const rect = { x: W - mx - size, y: Math.round((H - size) / 2), w: size, h: size }
          const art = subjectArt(String(sl.illustration))
          if (art) artPlate((nama, tipe, props) => els.push({ nama, tipe, ...props }), rect, art,
            { ...ART_PALETTES[art], ink: palette.text, bg: palette.bg, accent: inkAccent }, theme.seed)
          else if (theme.music) els.push({ ...rect, tipe: 'path', nama: 'Frekuensi', vb: [1000, 500], d: soundWaves(theme.seed),
            fill: null, garis: { warna: inkAccent, tebal: 4 } })
          else printMark((nama, tipe, props) => els.push({ nama, tipe, ...props }), rect, theme, inkAccent, palette.bg)
        } else {
          const markW = Math.round(cw * .19), markH = Math.round(H * .57)
          els.push({ tipe: 'path', nama: 'Section mark', x: W - mx - markW, y: Math.round(H * .20), w: markW, h: markH, vb: [100, 180], d: 'M1 179V61Q1 1 99 1V179Z M17 179V72Q17 26 80 18V179Z', fill: accent })
        }
        if (logoSrc) els.push({ id: `${pfx}_logo`, tipe: 'gambar', x: mx, y: my, w: 88, h: 88, src: logoSrc, fit: 'contain' })
        if (sl.eyebrow) els.push({ id: `${pfx}_ey`, tipe: 'teks', x: mx, y: logoSrc ? my + 120 : my + 32, w: copyW, teks: String(sl.eyebrow), font: fonts.mono, ukuran: 20, tebal: 700, kapital: true, spasi: 3, warna: accent, lh: 1.2 })
        els.push({ id: `${pfx}_t`, tipe: 'teks', x: mx, y: Math.round(H * 0.28), w: copyW, teks: String(sl.heading || judul), font: fonts.display, ukuran: 96, tebal: 800, warna: palette.text, lh: 1.04, spasi: -2 })
        if (sl.body || subtitle) {
          els.push({ id: `${pfx}_sub`, tipe: 'teks', x: mx, y: Math.round(H * 0.58), w: Math.min(copyW, Math.round(cw * .65)), teks: String(sl.body || subtitle), font: fonts.body, ukuran: bars ? 40 : 32, tebal: 400, warna: palette.muted, lh: 1.45 })
        }
        const meta = [sl.author || author, sl.date || date].filter(Boolean).join('  ·  ')
        if (meta) {
          els.push({ id: `${pfx}_rule`, tipe: 'kotak', x: mx, y: H - my - 72, w: photo ? copyW : cw, h: 1, fill: rule, radius: 0 })
          els.push({ id: `${pfx}_meta`, tipe: 'teks', x: mx, y: H - my - 48, w: photo ? copyW : cw, teks: meta, font: fonts.mono, ukuran: 20, tebal: 600, warna: palette.muted, lh: 1.2 })
        }
      }
    } else if (type==='bento' && subject==='print' && numbers?.length===3 && !sl.body &&
        numbers.every(c=>!c.value) && printItems(numbers)) {
      pushHeader()
      sequencePage(els,page,numbers,printItems(numbers))
    } else if (type === 'bento' && Array.isArray(numbers) && numbers.length >= 3 && numbers.length <= 4 &&
        numbers.every(item => /\d/.test(item?.value) && (item.title || item.label))) {
      pushHeader()
      metricPage(els,sl,page,numbers)
    } else if (type==='bento' && !usedStudy && opening.imageSrc && opening.imageAspect>0 &&
        !opening.imageFrame && !opening.protectSubject && !sl.imageSrc && numbers?.length>=2 && numbers.length<=4 &&
        numbers.every(c=>!c.status && !/\d/.test(c.value||'') && (c.title || c.label))) {
      pushHeader()
      featureStudy(els,page,numbers,opening,sl.body)
      usedStudy=true
    } else if (type === 'bento' || (type === 'stats' && sl.metrics?.length === 4)) {
      pushHeader()
      const gap = 24
      const cards = sl.cards || sl.metrics || []
      if (!cards.length || cards.length > 4) throw new Error('A bento slide needs 1–4 cards or metrics.')
      if (cards.length === 3) {
        const w = Math.floor((cw - gap * 2) / 3)
        const availH = bodyH - (sl.body ? 100 : 28)
        const h = Math.min(availH, 460)
        const baseY = bodyTop + Math.round((availH - h) * 0.36)
        cards.forEach((c, i) => {
          const x = mx + i * (w + gap), y = baseY
          els.push({ tipe: 'grup', nama: `Bento ${i + 1}`, x, y, w, h, ...editorialCard(accent, palette.bg, radius, i === 0),
            tata: { arah: 'kolom', jarak: 12, padding: 28, rata: 'regang', sebar: 'tengah' },
            anak: [cardLabel(i), ...[[c.value, 54], [c.title || c.label, 28], [c.detail || c.body, 20]].filter(([s]) => s != null && s !== '').map(([s, size]) => ({ tipe: 'teks', teks: String(s), font: size > 26 ? fonts.display : fonts.body, ukuran: size, tebal: size > 26 ? 700 : 400, warna: size <= 22 ? ensureTextContrast(palette.muted, '#FFFFFF', 4.7) : cardInk, lh: 1.25 }))] })
          if (i === 0) els.push({ tipe: 'kotak', nama: 'Bento accent', x: x + 28, y: y + 1, w: Math.round(w * .32), h: 4, fill: accent, dekoratif: true })
        })
      } else {
        const w = Math.floor((cw - gap) / 2), h = Math.floor((bodyH - gap - (sl.body ? 100 : 20)) / 2)
        const yOffset = cards.length <= 2 ? Math.round((bodyH - h - (sl.body ? 96 : 20)) * 0.32) : 0
        cards.forEach((c, i) => {
          const x = mx + i % 2 * (w + gap), y = bodyTop + yOffset + Math.floor(i / 2) * (h + gap)
          els.push({ tipe: 'grup', nama: `Bento ${i + 1}`, x, y, w, h, ...editorialCard(accent, palette.bg, radius, i === 0),
            tata: { arah: 'kolom', jarak: 12, padding: 28, rata: 'regang', sebar: 'tengah' },
            anak: [cardLabel(i), ...[[c.value, 58], [c.title || c.label, 30], [c.detail || c.body, 21]].filter(([s]) => s != null && s !== '').map(([s, size]) => ({ tipe: 'teks', teks: String(s), font: size > 28 ? fonts.display : fonts.body, ukuran: size, tebal: size > 28 ? 700 : 400, warna: cardInk, lh: 1.2 }))] })
          if (i === 0) els.push({ tipe: 'kotak', nama: 'Bento accent', x: x + 28, y: y + 1, w: Math.round(w * .32), h: 4, fill: accent, dekoratif: true })
        })
      }
      if (sl.body) els.push({ tipe: 'teks', x: mx, y: bodyBottom - 76, w: cw, teks: String(sl.body), font: fonts.body, ukuran: 22, warna: palette.text })
    } else if (type === 'stats') {
      pushHeader()
      const metrics = Array.isArray(sl.metrics) && sl.metrics.length ? sl.metrics.slice(0, 4) : [{ value: '—', label: 'Metric' }]
      els.push({
        id: `${pfx}_row`, tipe: 'grup', nama: 'Metrics Row', x: mx, y: bodyTop + 20, w: cw, tinggi: 'peluk', fill: null,
        tata: { arah: 'baris', jarak: 28, padding: 0, rata: 'regang' },
        anak: metrics.map((m, mi) => ({
          tipe: 'grup', nama: `Metric ${mi + 1}`, lebar: 'isi', tinggi: 'peluk',
          ...editorialCard(accent, palette.bg, radius, mi === 0),
          tata: { arah: 'kolom', jarak: 14, padding: 36, rata: 'regang' },
          anak: [
            cardLabel(mi),
            { tipe: 'teks', teks: String(m.value ?? ''), font: fonts.display, ukuran: 84, tebal: 800, warna: cardInk, lh: 1.0 },
            { tipe: 'teks', teks: String(m.label ?? ''), font: fonts.body, ukuran: 24, tebal: 700, warna: cardInk, lh: 1.25 },
            ...(m.detail ? [{ tipe: 'teks', teks: String(m.detail), font: fonts.body, ukuran: 20, tebal: 400, warna: ensureTextContrast(palette.muted, '#FFFFFF'), lh: 1.4 }] : [])
          ]
        }))
      })
      if (sl.body) {
        els.push({ id: `${pfx}_note`, tipe: 'teks', x: mx, y: bodyBottom - 76, w: cw, teks: String(sl.body), font: fonts.body, ukuran: 22, tebal: 400, warna: palette.muted, lh: 1.4 })
      }
    } else if (type === 'chart' && sl.chart) {
      const plot = direction && ['bar','hbar'].includes(visual) && projectChart(els,sl,page,direction)
      if (plot) composition='chart-'+direction.placement
      else pushHeader()
      const hasNote = Boolean(sl.body || (Array.isArray(sl.bullets) && sl.bullets.length))
      const vizW = hasNote ? Math.round(cw * 0.68) : cw
      const plotBox=plot || {x: mx, y: bodyTop + 12, w: vizW, h: bodyH - 24}
      const vizEl = buildDataVizElement({ largeLabels:true, locale:language, ...deckChartOptions(sl.chart, { ...vizTheme, fullLabels: true }), type: visual, ...plotBox }, { abBg: palette.bg, brand })
      els.push(vizEl)
      if (hasNote && !plot) {
        const rx = mx + vizW + 40, rw = cw - vizW - 40
        const noteKids = [
          { tipe: 'kotak', w: 88, h: 6, lebar:'tetap', fill:inkAccent, dekoratif:true }
        ]
        if (sl.body) noteKids.push({ tipe: 'teks', teks: slideText(sl.body), font: fonts.display, ukuran: sl.bullets?.length ? 28 : 38, tebal: 700, warna: palette.text, lh: 1.23 })
        for (const b of sl.bullets || []) {
          noteKids.push({ tipe: 'teks', teks: slideText(b), font: fonts.body, ukuran: 25, tebal: 500, warna: palette.muted, lh: 1.28 })
        }
        els.push({
          id: `${pfx}_tk`, tipe: 'grup', nama: 'Key Takeaways', x: rx, y: bodyTop + 12, w: rw, h:bodyH-24,
          fill: null,
          tata: { arah: 'kolom', jarak: 22, padding: [24,4], rata: 'regang', sebar: 'tengah' },
          anak: noteKids
        })
      }
    } else if (type === 'table' && sl.table) {
      pushHeader()
      const note = [sl.body,...(sl.bullets||[])].map(slideText).filter(Boolean).join(' · ')
      const height=bodyH-(note?138:36)
      const table=buildDataVizElement({ type: 'table', theme: vizTheme, ...sl.table, largeLabels:true, x: mx, y: bodyTop + 12, w: cw, h:height }, { abBg: palette.bg, brand })
      fitTableRows(table,height)
      els.push(table)
      if (note) els.push({tipe:'teks',x:mx,y:bodyBottom-90,w:cw,teks:note,font:fonts.body,ukuran:27,warna:palette.muted,lh:1.25})
    } else if ((type === 'timeline' || type === 'diagram') && (sl.nodes || sl.steps)) {
      pushHeader()
      const nodes = (sl.nodes || sl.steps).map((s, i) => typeof s === 'string' ? { badge: String(i + 1).padStart(2, '0'), title: s } : s)
      const box = { x: mx, y: bodyTop + 28, w: cw, h: bodyH - 40 }
      if (sl.direction !== 'vertical' && nodes.length>=2 && nodes.length<=4 &&
          nodes.every(n=>n.title && !n.detail && !n.highlight && String(n.title).length<=55)) sequencePage(els,page,nodes)
      else if (sl.direction !== 'vertical' && nodes.length >= 2 && nodes.length <= 5) els.push(...compactStepper(nodes, { ...box, palette, fonts, radius }))
      else els.push(buildDataVizElement({ type: 'diagram', theme: vizTheme, nodes, direction: sl.direction || 'horizontal', ...box }, { abBg: palette.bg, brand }))
    } else if (type === 'outline' && sl.nodes?.length) {
      pushHeader()
      const rowH = Math.floor((bodyH - 42) / sl.nodes.length)
      sl.nodes.forEach((node, i) => {
        const y = bodyTop + 28 + i * rowH
        const numW = Math.round(cw * .15), nameW = Math.round(cw * .31)
        els.push({ tipe: 'kotak', x: mx, y, w: cw, h: 2, fill: rule },
          { tipe: 'teks', x: mx, y: y + 16, w: numW - 16, teks: String((sl.offset || 0) + i + 1).padStart(2, '0'),
            font: fonts.display, ukuran: Math.min(136, Math.round(rowH * .64)), tebal: 800, spasi: -4, lh: 1, warna: inkAccent },
          { tipe: 'teks', x: mx + numW, y: y + 34, w: nameW - 36, teks: String(node.title),
            font: fonts.display, ukuran: 52, tebal: 700, warna: palette.text, lh: 1.1 },
          { tipe: 'teks', x: mx + numW + nameW, y: y + 40, w: cw - numW - nameW, teks: String(node.detail),
            font: fonts.body, ukuran: 34, tebal: 500, warna: palette.text, lh: 1.25 })
      })
    } else if (type === 'insight') {
      pushHeader()
      const statW = Math.round(cw * .45), start = mx + statW + 54
      const statY = bodyTop + Math.round(bodyH * .17)
      const title = String(sl.stat ?? '')
      const size = Math.min(210, Math.floor(statW / Math.max(1, title.length * .61)))
      els.push({ tipe: 'teks', nama: 'Angka utama', x: mx, y: statY, w: statW, teks: title,
        font: fonts.display, ukuran: Math.max(34, size), tebal: 800, warna: inkAccent, lh: 1.05, spasi: -2 })
      els.push({ tipe: 'teks', nama: 'Periode', x: mx, y: statY + 250, w: statW, teks: String(sl.statLabel || ''),
        font: fonts.mono, ukuran: 30, warna: palette.text, tebal: 600, lh: 1.2 })
      const facts = [sl.body, ...(sl.bullets || [])].filter(Boolean)
      const row = Math.min(186, Math.floor((bodyH - 62) / Math.max(1, facts.length)))
      const first = bodyTop + Math.round((bodyH - facts.length * row) * .43)
      facts.forEach((fact, i) => {
        const y = first + row * i, width = W - mx - start
        els.push({ tipe: 'kotak', x: start, y, w: width, h: 2, fill: i ? rule : accent },
          { tipe: 'teks', x: start, y: y + 28, w: 62, teks: String(i + 1).padStart(2, '0'), font: fonts.mono,
            ukuran: 23, tebal: 700, warna: inkAccent },
          { tipe: 'teks', x: start + 76, y: y + 23, w: width - 76, teks: slideText(fact), font: fonts.body,
            ukuran: i ? 31 : 36, tebal: i ? 500 : 700, warna: palette.text, lh: 1.26 })
      })
    } else if (type==='spotlight' && sl.stat && sl.statLabel && sl.bullets?.length===2 &&
        !sl.body && !sl.statDetail && !sl.statSub && sl.bullets.every(b=>typeof b==='object' && b && !b.status)) {
      pushHeader()
      metricPage(els,sl,page,[{value:sl.stat,label:sl.statLabel}, ...sl.bullets.map(b=>{
        const item=normalizeCardItem(b)
        return {value:item.detail||item.title,label:item.detail?item.title:''}
      })])
    } else if (type === 'spotlight') {
      pushHeader()
      const leftW = Math.round(cw * 0.40), gap = 40, rightX = mx + leftW + gap, rightW = cw - leftW - gap
      const maxCardH = bodyH - 36
      const statVal = String(sl.stat ?? sl.value ?? sl.metrics?.[0]?.value ?? '—')
      const statLbl = String(sl.statLabel ?? sl.label ?? sl.metrics?.[0]?.label ?? sl.eyebrow ?? 'KEY METRIC')
      const statDetail = String(sl.statDetail ?? sl.statSub ?? sl.metrics?.[0]?.detail ?? '').trim()
      const statSize = statVal.length > 7 ? 84 : statVal.length > 4 ? 104 : 118
      const pad = 36
      const leftInnerW = leftW - pad * 2, rightInnerW = rightW - pad * 2
      const cardMuted = ensureTextContrast(palette.muted, '#FFFFFF', 4.7)
      const cardDivider = tint('#FFFFFF', hexRgb(palette.bg) ? palette.bg : '#E2E8F0', 0.85)
      const bulletList = Array.isArray(sl.bullets) ? sl.bullets : Array.isArray(sl.items) ? sl.items : []

      const leftKids = [
        { tipe: 'kotak', lebar: 'tetap', w: 72, h: 5, fill: accent, radius: 2, dekoratif: true },
        { tipe: 'teks', teks: statVal, font: fonts.display, ukuran: statSize, tebal: 800, warna: inkAccent, lh: 1.06, spasi: -2 },
        { tipe: 'teks', teks: statLbl, font: fonts.mono, ukuran: 20, tebal: 700, kapital: true, spasi: 1.8, warna: palette.muted, lh: 1.3 },
        ...(statDetail ? [{ tipe: 'teks', teks: statDetail, font: fonts.body, ukuran: 20, tebal: 400, warna: palette.muted, lh: 1.4 }] : [])
      ]
      const leftNatH = pad * 2 + 5 + 24 * (leftKids.length - 1)
        + Math.ceil(layoutTeksServer({ teks: statVal, font: fonts.display, ukuran: statSize, tebal: 800, lh: 1.06, w: leftInnerW * 0.94 }).h)
        + Math.ceil(layoutTeksServer({ teks: statLbl, font: fonts.mono, ukuran: 20, tebal: 700, kapital: true, spasi: 1.8, lh: 1.3, w: leftInnerW * 0.94 }).h)
        + (statDetail ? Math.ceil(layoutTeksServer({ teks: statDetail, font: fonts.body, ukuran: 20, lh: 1.4, w: leftInnerW * 0.94 }).h) : 0)

      const rightHeaderKids = []
      let rightHeaderH = 0
      if (sl.body) {
        const bodySpec = { tipe: 'teks', teks: String(sl.body), font: fonts.display, ukuran: bulletList.length >= 3 ? 28 : 30, tebal: 700, warna: cardInk, lh: 1.28 }
        rightHeaderKids.push(bodySpec)
        rightHeaderH += Math.ceil(layoutTeksServer({ ...bodySpec, w: rightInnerW * 0.94 }).h)
        if (bulletList.length) {
          rightHeaderKids.push({ tipe: 'kotak', lebar: 'isi', h: 2, fill: tint('#FFFFFF', accent, 0.35), dekoratif: true })
          rightHeaderH += 16 + 2
        }
      }
      const built = bulletList.length
        ? buildStructuredCardRows(bulletList, {
            innerW: rightInnerW, fonts, accent,
            titleColor: cardInk, detailColor: cardMuted, dividerColor: cardDivider,
            marker: '→', markerColor: cardAccent,
            titleSize: bulletList.length >= 4 ? 22 : 24,
            detailSize: bulletList.length >= 4 ? 19 : 20,
            titleWeight: 700
          })
        : { rows: [], naturalH: 0, itemCount: 0 }

      const rightNatH = pad * 2 + rightHeaderH + (rightHeaderH && built.naturalH ? 24 : 0) + built.naturalH
      const cardH = Math.min(maxCardH, Math.max(Math.round(maxCardH * 0.58), Math.ceil(Math.max(leftNatH, rightNatH) + 48)))
      const cardY = bodyTop + 16 + Math.round((maxCardH - cardH) * 0.36)

      els.push({
        id: `${pfx}_sp_l`, tipe: 'grup', nama: 'Spotlight Stat', x: mx, y: cardY, w: leftW, h: cardH,
        fill: palette.surface, radius, garis: { tebal: strokeW, warna: rule },
        tata: { arah: 'kolom', jarak: 24, padding: pad, rata: 'regang', sebar: 'tengah' },
        anak: leftKids
      })

      const rightAnak = []
      if (rightHeaderKids.length) {
        rightAnak.push({
          tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 16, padding: 0, rata: 'regang' },
          anak: rightHeaderKids
        })
      }
      if (built.rows.length) {
        rightAnak.push({
          tipe: 'grup', lebar: 'isi', tinggi: 'isi', fill: null,
          tata: { arah: 'kolom', jarak: 16, padding: [0, 0, 8, 0], rata: 'regang', sebar: built.itemCount >= 2 ? 'antara' : 'tengah' },
          anak: built.rows
        })
      }
      els.push({
        id: `${pfx}_sp_r`, tipe: 'grup', nama: 'Spotlight Context', x: rightX, y: cardY, w: rightW, h: cardH,
        ...editorialCard(accent, palette.bg, radius, true),
        tata: { arah: 'kolom', jarak: 24, padding: [pad, pad, Math.max(16, pad - 8), pad], rata: 'regang', ...(built.rows.length ? {} : { sebar: 'tengah' }) },
        anak: rightAnak.length ? rightAnak : [{ tipe: 'teks', teks: String(sl.heading || ''), font: fonts.body, ukuran: 26, warna: cardInk }]
      })
    } else if (type === 'comparison') {
      pushHeader()
      const gap = 32, colW = Math.floor((cw - gap) / 2), maxColH = bodyH - (sl.body ? 104 : 36)
      const pad = 36, innerW = colW - pad * 2
      const leftTitle = String(sl.leftTitle || 'Sebelumnya')
      const rightTitle = String(sl.rightTitle || 'Sesudah Upgrade')
      const leftItems = (Array.isArray(sl.leftItems) ? sl.leftItems : (sl.bullets || []).slice(0, 3)).slice(0, 5)
      const rightItems = (Array.isArray(sl.rightItems) ? sl.rightItems : (sl.bullets || []).slice(3, 6)).slice(0, 5)
      const dense = Math.max(leftItems.length, rightItems.length) >= 4
      const leftTitleInk = ensureTextContrast(palette.text, palette.surface || palette.bg, 4.7)
      const leftDetailInk = ensureTextContrast(palette.muted, palette.surface || palette.bg, 4.7)
      const rightDetailInk = ensureTextContrast(palette.muted, '#FFFFFF', 4.7)
      const cardDivider = tint('#FFFFFF', hexRgb(palette.bg) ? palette.bg : '#E2E8F0', 0.85)

      const leftBuilt = buildStructuredCardRows(leftItems, {
        innerW, fonts, accent,
        titleColor: leftTitleInk, detailColor: leftDetailInk, dividerColor: rule,
        marker: '—', markerColor: leftDetailInk,
        titleSize: dense ? 22 : 24, detailSize: dense ? 19 : 20, titleWeight: 600
      })
      const rightBuilt = buildStructuredCardRows(rightItems, {
        innerW, fonts, accent,
        titleColor: cardInk, detailColor: rightDetailInk, dividerColor: cardDivider,
        marker: '✓', markerColor: cardAccent,
        titleSize: dense ? 22 : 24, detailSize: dense ? 19 : 20, titleWeight: 700
      })

      const hdrH = 22 + 12 + 3
      const leftNatH = pad * 2 + hdrH + 24 + leftBuilt.naturalH
      const rightNatH = pad * 2 + hdrH + 24 + rightBuilt.naturalH
      const cardH = Math.min(maxColH, Math.max(Math.round(maxColH * 0.56), Math.ceil(Math.max(leftNatH, rightNatH) + 48)))
      const cardY = bodyTop + 16 + Math.round((maxColH - cardH) * 0.36)

      els.push({
        id: `${pfx}_cmp_l`, tipe: 'grup', nama: 'Comparison Left', x: mx, y: cardY, w: colW, h: cardH,
        fill: palette.surface, radius, garis: { tebal: strokeW, warna: rule },
        tata: { arah: 'kolom', jarak: 24, padding: [pad, pad, Math.max(16, pad - 8), pad], rata: 'regang' },
        anak: [
          {
            tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
            tata: { arah: 'kolom', jarak: 12, padding: 0, rata: 'regang' },
            anak: [
              { tipe: 'teks', teks: '01  ·  ' + leftTitle.toUpperCase(), font: fonts.mono, ukuran: 18, tebal: 700, spasi: 1.6, warna: leftDetailInk, lh: 1.2 },
              { tipe: 'kotak', lebar: 'isi', h: 1, fill: rule, dekoratif: true }
            ]
          },
          {
            tipe: 'grup', lebar: 'isi', tinggi: 'isi', fill: null,
            tata: { arah: 'kolom', jarak: 16, padding: [0, 0, 8, 0], rata: 'regang', sebar: leftBuilt.itemCount >= 2 ? 'antara' : 'tengah' },
            anak: leftBuilt.rows
          }
        ]
      })
      els.push({
        id: `${pfx}_cmp_r`, tipe: 'grup', nama: 'Comparison Right', x: mx + colW + gap, y: cardY, w: colW, h: cardH,
        ...editorialCard(accent, palette.bg, radius, true),
        tata: { arah: 'kolom', jarak: 24, padding: [pad, pad, Math.max(16, pad - 8), pad], rata: 'regang' },
        anak: [
          {
            tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
            tata: { arah: 'kolom', jarak: 12, padding: 0, rata: 'regang' },
            anak: [
              { tipe: 'teks', teks: '02  ·  ' + rightTitle.toUpperCase(), font: fonts.mono, ukuran: 18, tebal: 700, spasi: 1.6, warna: cardAccent, lh: 1.2 },
              { tipe: 'kotak', lebar: 'isi', h: 3, fill: accent, dekoratif: true }
            ]
          },
          {
            tipe: 'grup', lebar: 'isi', tinggi: 'isi', fill: null,
            tata: { arah: 'kolom', jarak: 16, padding: [0, 0, 8, 0], rata: 'regang', sebar: rightBuilt.itemCount >= 2 ? 'antara' : 'tengah' },
            anak: rightBuilt.rows
          }
        ]
      })
      if (sl.body) els.push({ tipe: 'teks', x: mx, y: bodyBottom - 68, w: cw, teks: String(sl.body), font: fonts.body, ukuran: 22, warna: palette.muted, lh: 1.35 })
    } else if (type === 'showcase' && sl.imageSrc) {
      const mockupFrame = ['browser', 'device'].includes(sl.imageFrame) ? sl.imageFrame : null
      const splitX = Math.round(W * (mockupFrame ? 0.44 : 0.46))
      const copyW = splitX - mx - 56
      if (mockupFrame) {
        const aspect = Number(sl.imageAspect) || (sl.imageWidth && sl.imageHeight ? Number(sl.imageWidth) / Number(sl.imageHeight) : (mockupFrame === 'device' ? 0.5 : 1.6))
        els.push(buildProductMockup(pfx, {
          x: splitX, y: my + 24, maxW: W - mx - splitX, maxH: H - my * 2 - 48,
          src: sl.imageSrc, frame: mockupFrame, aspect, dark: true, palette, accent, radius
        }))
      } else {
        els.push({ id: `${pfx}_img`, tipe: 'gambar', nama: 'Full-bleed showcase visual', x: splitX, y: 0, w: W - splitX, h: H, src: sl.imageSrc, fit: 'cover', radius: 0, dekoratif: true })
      }
      const stack = []
      if (sl.eyebrow) stack.push({ tipe: 'teks', teks: String(sl.eyebrow), font: fonts.mono, ukuran: 18, tebal: 700, kapital: true, spasi: 2.5, warna: accent, lh: 1.2 })
      stack.push({ tipe: 'teks', teks: String(sl.heading || ''), font: fonts.display, ukuran: mockupFrame ? 52 : 60, tebal: 800, warna: palette.text, lh: 1.08, spasi: -1.5 })
      stack.push({ tipe: 'kotak', lebar: 'tetap', w: 88, h: 4, fill: accent, radius: 0, dekoratif: true })
      if (sl.body) stack.push({ tipe: 'teks', teks: String(sl.body), font: fonts.body, ukuran: 24, tebal: 400, warna: palette.muted, lh: 1.45 })
      const shBullets = sl.bullets || []
      if (shBullets.some(b => (b && typeof b === 'object') || STATUS_TAG_RE.test(String(b || '')))) {
        const shRows = buildStructuredCardRows(shBullets, {
          innerW: copyW, fonts, accent,
          titleColor: palette.text, detailColor: palette.muted, dividerColor: rule,
          marker: '•', markerColor: inkAccent,
          titleSize: 22, detailSize: 19, titleWeight: 700
        })
        stack.push({
          tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 12, padding: 0, rata: 'regang' },
          anak: shRows.rows
        })
      } else {
        for (const b of shBullets) {
          const item = normalizeCardItem(b)
          stack.push({ tipe: 'teks', teks: item.detail ? `•  ${item.title} — ${item.detail}` : `•  ${item.title}`, font: fonts.body, ukuran: 22, tebal: 500, warna: palette.text, lh: 1.4 })
        }
      }
      els.push({
        id: `${pfx}_sh_l`, tipe: 'grup', nama: 'Showcase Story', x: mx, y: my + 32, w: copyW, h: H - my * 2 - 96, fill: null,
        tata: { arah: 'kolom', jarak: 20, padding: 0, rata: 'regang', sebar: 'tengah' },
        anak: stack
      })
    } else if (type === 'split') {
      pushHeader()
      const mockupFrame = sl.imageSrc && ['browser', 'device'].includes(sl.imageFrame) ? sl.imageFrame : null
      const leftW = Math.round(cw * (mockupFrame ? .41 : sl.imageSrc ? .43 : .54)), gap = mockupFrame ? 56 : (sl.imageSrc ? 76 : 48)
      const rightX = mx + leftW + gap, rightW = cw - leftW - gap
      const leftKids = []
      if (sl.body) leftKids.push({ tipe: 'teks', teks: String(sl.body), font: fonts.body, ukuran: 26, tebal: 400, warna: palette.text, lh: 1.45 })
      const spBullets = sl.bullets || []
      if (spBullets.some(b => (b && typeof b === 'object') || STATUS_TAG_RE.test(String(b || '')))) {
        const spRows = buildStructuredCardRows(spBullets, {
          innerW: leftW, fonts, accent,
          titleColor: palette.text, detailColor: palette.muted, dividerColor: rule,
          marker: '•', markerColor: inkAccent,
          titleSize: 22, detailSize: 19, titleWeight: 700
        })
        leftKids.push({
          tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 12, padding: 0, rata: 'regang' },
          anak: spRows.rows
        })
      } else {
        for (const b of spBullets) {
          const item = normalizeCardItem(b)
          leftKids.push({ tipe: 'teks', teks: item.detail ? `•  ${item.title} — ${item.detail}` : `•  ${item.title}`, font: fonts.body, ukuran: 24, tebal: 500, warna: palette.muted, lh: 1.4 })
        }
      }
      els.push({
        id: `${pfx}_l`, tipe: 'grup', x: mx, y: bodyTop + 16, w: leftW, ...(sl.imageSrc ? { h: bodyH - 36 } : { tinggi: 'peluk' }), fill: null,
        tata: { arah: 'kolom', jarak: 20, padding: 0, rata: 'regang', ...(sl.imageSrc ? { sebar: 'tengah' } : {}) },
        anak: leftKids.length ? leftKids : [{ tipe: 'teks', teks: '', font: fonts.body, ukuran: 24, warna: palette.text }]
      })
      if (mockupFrame) {
        const aspect = Number(sl.imageAspect) || (sl.imageWidth && sl.imageHeight ? Number(sl.imageWidth) / Number(sl.imageHeight) : (mockupFrame === 'device' ? 0.5 : 1.6))
        els.push(buildProductMockup(pfx, {
          x: rightX, y: bodyTop + 12, maxW: rightW, maxH: bodyH - 28,
          src: sl.imageSrc, frame: mockupFrame, aspect, dark: false, palette, accent, radius
        }))
      } else if (sl.imageSrc) {
        const y = bodyTop + 16, h = bodyH - 36, pad = 16
        els.push({ tipe: 'kotak', nama: 'Editorial photo frame', x: rightX, y, w: rightW, h, ...editorialCard(accent, palette.bg, radius, true), dekoratif: true },
          { id: `${pfx}_img`, tipe: 'gambar', x: rightX + pad, y: y + pad, w: rightW - pad * 2, h: h - pad * 2, src: sl.imageSrc, fit: 'cover', radius: Math.max(0, radius - pad) },
          { tipe: 'kotak', nama: 'Photo edge accent', x: rightX + pad, y: y + 5, w: 104, h: 3, fill: accent, dekoratif: true })
      } else if (!sl.callout && !sl.quote) {
        deckPlate(els,{x:rightX,y:bodyTop+16,w:rightW,h:bodyH-36},deckSubject(sl.heading) || subject,vizTheme,coverSeed+idx)
      } else {
        els.push({
          id: `${pfx}_r`, tipe: 'grup', nama: 'Highlight Card', x: rightX, y: bodyTop + 16, w: rightW, h: Math.min(460, bodyH - 36),
          fill: palette.surface, radius, garis: { tebal: strokeW, warna: rule },
          tata: { arah: 'kolom', jarak: 16, padding: 36, rata: 'regang', sebar: 'tengah' },
          anak: [
            { tipe: 'teks', teks: String(sl.calloutTitle || sl.eyebrow || 'HIGHLIGHT'), font: fonts.mono, ukuran: 18, tebal: 700, kapital: true, spasi: 2, warna: accent, lh: 1.2 },
            { tipe: 'teks', teks: String(sl.callout || sl.quote), font: fonts.display, ukuran: 34, tebal: 700, warna: palette.text, lh: 1.22 }
          ]
        })
      }
    } else if (type === 'quote') {
      statementPage(els,sl,page)
    } else if (type==='closing' && direction && !logoSrc && !sl.imageSrc && !sl.contact && !author &&
        !(direction.preferIllustration && subject) && direction.placement!=='left' &&
        projectClose(els,sl,{...page,W,judul},direction,coverSeed)) {
      composition=direction.placement==='base'?'closing-base':'closing-left'
    } else if (type === 'closing') {
      const copyW = Math.round(cw * .64), panelX = mx + copyW + 60, panelW = W - mx - panelX
      const size=Math.min(panelW,Math.round(H*.58))
      const details=String(sl.contact||'').split(' · ').filter(Boolean)
      const sketch=direction?.motif!=='none' && pageDrawing(sl,slideText(sl.heading)+' '+slideText(sl.body))
      const useSchedule=!sketch && !sl.imageSrc && details.length>=2 && details.length<=4 &&
        /\d{1,2} \p{L}+ \d{4}/u.test(details[0]) && details.every(t=>t.length<=52)
      if (sl.imageSrc && sl.detailCrop && Number.isFinite(sl.imageAspect) && sl.imageAspect>0) {
        const width=W-panelX
        els.push({id:pfx+'_img',tipe:'gambar',nama:'Detail foto',x:panelX,y:0,w:width,h:H,
          src:sl.imageSrc,fit:'cover',dekoratif:true,
          photo:{aspect:sl.imageAspect,x:sl.imageFocus?.x??.5,y:sl.imageFocus?.y??.75,zoom:1.65}})
      } else if (useSchedule) {
        schedulePanel(els,page,panelX,W-panelX,details,contrastInk(accent))
      } else if (sketch || direction && !(direction.preferIllustration && ['print','record','reuse','water'].includes(subject))) {
        const box={x:panelX,y:(H-size)/2,w:size,h:size}
        if(sketch)drawSubject(els,box,palette,sketch)
        else projectMark(els,box,palette,direction,coverSeed,true)
      } else if (deckStyle?.italic && deckStyle?.accent) {
        // Offset lanes echo the slant of the headline without covering the copy.
        const unit=(W-panelX)/10, stroke=Math.floor(unit*1.5)
        for(let i=0;i<3;i++){
          const h=Math.round(H*(.72+.08*i)), run=Math.floor(h/H*5*unit)
          els.push({tipe:'path',nama:'Lintasan '+(i+1),
            x:Math.floor(panelX+i*2*unit),y:H-h,w:run+stroke,h,
            vb:[run+stroke,h],d:`M0 ${h}L${run} 0H${run+stroke}L${stroke} ${h}Z`,fill:accent,dekoratif:true})
        }
      } else if (subject==='print' || subject==='record' || subject==='reuse' || subject==='water') {
        deckPlate(els,{x:panelX,y:my,w:panelW,h:H-2*my},subject==='print'?'tote':subject,vizTheme,coverSeed)
      } else {
        const square={x:W-mx-size,y:Math.round((H-size)/2),w:size,h:size}
        els.push({tipe:'path',nama:'Closing section mark',...square,vb:[100,100],fill:accent,dekoratif:true,
          d:'M9 77L63 23H15V7H93V85H77V37L23 91Z'})
      }
      if (logoSrc) els.push({ id: `${pfx}_logo`, tipe: 'gambar', x: mx, y: my + 24, w: 92, h: 92, src: logoSrc, fit: 'contain' })
      const top=logoSrc ? my+145 : my+50
      if (sl.eyebrow) els.push({tipe:'teks',nama:'Closing badge',x:mx,y:top,w:copyW,teks:slideText(sl.eyebrow),font:fonts.mono,ukuran:24,tebal:700,kapital:true,spasi:2,warna:inkAccent})
      const title=slideText(sl.heading || judul)
      const titleW=useSchedule && title.length<=28 ? Math.round(copyW*.84) : copyW
      els.push({ id: `${pfx}_ch`, tipe: 'teks', x: mx, y: top+(sl.eyebrow?80:26), w: titleW, teks: title, font: fonts.display, ukuran: 100, tebal: 800, warna: palette.text, lh: 1.04, spasi: -2 })
      const support=[sl.body,...(sl.bullets||[])].map(slideText).filter(Boolean).join(' · ')
      if (support) els.push({ id: `${pfx}_cb`, tipe: 'teks', x: mx, y: Math.round(H * .62), w: copyW, teks: support, font: fonts.body, ukuran: 36, tebal: 400, warna: palette.text, lh: 1.3 })
      const ctaY = H - my - 116
      els.push({ tipe: 'kotak', nama: 'Closing CTA rail', x: mx, y: ctaY, w: copyW, h: 2, fill: accent })
      if (!useSchedule && (sl.contact || author)) els.push({ id: `${pfx}_cc`, tipe: 'teks', x: mx, y: ctaY + 26, w: copyW, teks: String(sl.contact || author), font: fonts.mono, ukuran: sl.contact?28:22, tebal: 600, warna: inkAccent, lh: 1.3 })
    } else if (type==='narrative' && sl.bullets?.length && (sl.heading || sl.body)) {
      narrativePage(els,sl,page,sl.bullets.map(normalizeCardItem))
    } else {
      pushHeader()
      const items = Array.isArray(sl.bullets) ? sl.bullets : []
      if (type === 'agenda' && items.length) {
        els.push({
          id: `${pfx}_ag`, tipe: 'grup', x: mx, y: bodyTop + 20, w: cw, tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 16, padding: 0, rata: 'regang' },
          anak: items.slice(0, 6).map((item, ii) => ({
            tipe: 'grup', lebar: 'isi', tinggi: 'peluk', fill: palette.surface, radius, garis: { tebal: strokeW, warna: rule },
            tata: { arah: 'baris', jarak: 24, padding: [20, 28, 20, 28], rata: 'tengah' },
            anak: [
              { tipe: 'teks', w: 60, teks: String(ii + 1).padStart(2, '0'), font: fonts.mono, ukuran: 24, tebal: 700, warna: accent, lh: 1.2 },
              { tipe: 'teks', lebar: 'isi', teks: slideText(item), font: fonts.display, ukuran: 30, tebal: 700, warna: palette.text, lh: 1.2 }
            ]
          }))
        })
      } else {
        const stackKids = []
        if (sl.body) stackKids.push({ tipe: 'teks', teks: String(sl.body), font: fonts.body, ukuran: 30, tebal: 400, warna: palette.text, lh: 1.48 })
        for (const b of items.slice(0, 6)) {
          stackKids.push({ tipe: 'teks', teks: slideText(b), font: fonts.body, ukuran: 30, tebal: 500, warna: palette.muted, lh: 1.3 })
        }
        els.push({
          id: `${pfx}_nar`, tipe: 'grup', x: mx, y: bodyTop + 20, w: Math.round(cw * 0.85), tinggi: 'peluk', fill: null,
          tata: { arah: 'kolom', jarak: 20, padding: 0, rata: 'regang' },
          anak: stackKids.length ? stackKids : [{ tipe: 'teks', teks: '', font: fonts.body, ukuran: 26, warna: palette.text }]
        })
      }
    }

    if (type !== 'cover' && type !== 'closing' && !(type === 'showcase' && sl.imageSrc)) {
      els.push(...railElements(pfx, { W, H, mx, my, deckTitle: judul, slideNum: idx + 1, total, palette, mono: fonts.mono, rule }))
    }

    if (sl.imageSrc && sl.imageAspect>0 && ['showcase','split'].includes(type) && !sl.imageFrame) {
      const photo=els.find(e=>e.tipe==='gambar' && e.src===sl.imageSrc)
      if(photo)photo.photo={aspect:sl.imageAspect,x:sl.imageFocus?.x??.5,y:sl.imageFocus?.y??.5}
    }
    if (sl.protectSubject && sl.imageSrc && !sl.imageFrame) {
      for(const e of els) if(e.tipe==='gambar' && e.src===sl.imageSrc) e.fit='contain'
    }
    if (deckStyle?.italic===true) for(const e of els) {
      if(e.tipe==='teks' && e.teks===String(sl.heading||judul)) e.miring=true
    }
    if (direction) compositions.push(composition)
    artboards.push({
      id: `a${idx + 1}`,
      nama: String(sl.name || sl.heading || `Slide ${idx + 1}`).slice(0, 48),
      vizTheme,
      x: idx * (W + 160),
      y: 0,
      w: W,
      h: H,
      bg,
      ...(sl.notes ? { catatan: String(sl.notes) } : {}),
      elemen: flatten(els, null, [], { n: 0 }, pfx).map(e => e.tipe === 'teks' && e.warna === accent ? { ...e, warna: inkAccent } : e)
    })
  })

  const overrides={}
  if (kit || direction && (theme!==DECK_THEMES[themeId] || deckStyle?.bg || deckStyle?.text)) {
    const base=directedPalette(deckStyle,kit || pagePalette(effectiveTheme,false))
    const accent=customAccent || base.accent
    overrides.colors={bg:base.bg,ink:base.text,body:base.text,muted:base.muted,surface:base.surface,
      border:base.rule,accent,accentInk:contrastInk(accent)}
  } else if(customAccent) overrides.colors={accent:customAccent,accentInk:contrastInk(customAccent)}
  if (brand || direction) overrides.fonts=fonts
  const docTokens = mergeTokens(TOKEN_PRESETS[themeId] || TOKEN_PRESETS['studio-light'],overrides)
  const doc = normalisasi({ versi: 1, judul, tema: themeId, tokens: docTokens, ...(brand ? { brand: brand.id } : {}), artboards })
  for(const [i,ab] of doc.artboards.entries()) {
    if (ab.elemen.some(e => e.tipe==='teks' && hasBrokenCopy(e.teks))) {
      throw new Error('Slide '+(i+1)+' berisi teks rusak. Isi semua kolom teks dengan nilai yang bisa dibaca.')
    }
  }
  fitDeckText(doc)
  const corrected=proofDeck(doc)
  if(corrected)doc.meta={...doc.meta,proof:{contrast:corrected}}
  if(coverReview)doc.meta={...doc.meta,coverReview}
  if(trials.length)doc.meta={...doc.meta,layoutTrials:trials}
  if(direction)doc.meta={...doc.meta,direction:{...direction,compositions}}
  return { doc, tema: themeId, direction: ad.direction, slideCount: artboards.length }
}
