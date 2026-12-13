// Deterministic brief → existing design tools. No model, network or arbitrary file access.
import { analyzeTabularData, readTabularFile, parseTabularNumber } from './xlsx.js'
import { projectDirection } from './deck-direction.js'

const clean = v => String(v ?? '').trim()
const number = n => n.toLocaleString('id-ID', { maximumFractionDigits: 4 })
const delimiter = line => line.includes('\t') ? '\t' : line.includes(';') ? ';' : ','
const titleOf = line => clean(line).replace(/^(?:(?:tolong\s+)?(?:buat(?:kan|in)?|bikin(?:in)?|create|make)\s+(?:a\s+)?)?(?:poster|deck|presentasi|presentation|judul)\b(?:\s+(?:untuk|tentang|for|about))?\s*[:\-]?\s*/i, '')

function readSheet(bytes, name) {
  const xlsx = /\.xlsx$/i.test(name)
  const first = xlsx ? '' : bytes.subarray(0, 4096).toString().split(/\r?\n/)[0]
  const { sheets } = readTabularFile(bytes, { format: xlsx ? 'xlsx' : 'csv', delimiter: delimiter(first), limit: 200 })
  const sheet = sheets.find(s => s.rows.length && s.headers.length >= 2)
  if (!sheet) throw Error('Gunakan tabel dengan header, satu kolom label dan minimal satu kolom angka.')
  return { ...sheet, name: xlsx ? name + ' / ' + sheet.name : name }
}

function seriesFor(metric, dimension, rows) {
  const data = rows.map((row, i) => ({ label: clean(row[dimension.index]), value: metric.values[i] }))
  if (data.some(p => !p.label || !Number.isFinite(p.value))) throw Error('Lengkapi label dan angka kosong di kolom ' + metric.header + '.')
  if (new Set(data.map(p => p.label)).size !== data.length) throw Error('Gunakan label unik per baris atau rekap data per kategori dulu.')
  // Only use units that appear in the source. A "Sales" header alone does not establish a currency.
  const units = new Set(rows.map(r => parseTabularNumber(r[metric.index])?.currency).filter(Boolean))
  if (units.size > 1) throw Error('Pisahkan mata uang pada kolom ' + metric.header + '.')
  const currency = [...units][0] || (/\busd\b/i.test(metric.header) ? '$' : /\beur\b/i.test(metric.header) ? '€' : /\b(rp|idr)\b/i.test(metric.header) ? 'Rp' : '')
  const pct = metric.kind === 'percent'
  const fmt = v => (currency ? currency + ' ' : '') + number(v) + (pct ? '%' : '')
  const time = dimension.kind === 'time'
  const sorted = [...data].sort((a, b) => b.value - a.value)
  const top = sorted[0], low = sorted.at(-1), first = data[0], last = data.at(-1)
  const shown = (time ? data.slice(-8) : sorted.slice(0, 8))
  const scope = data.length > 8 ? (time ? '8 terakhir' : '8 tertinggi') + ' dari ' + data.length : data.length + ' baris'
  const range = first.label + ' → ' + last.label
  const change = time && !pct && first.value > 0 ? (last.value - first.value) / first.value * 100 : null
  const delta = !Number.isFinite(change) ? null : (change > 0 ? '+' : '') + number(Number(change.toFixed(2))) + '%'
  const heading = top.value === low.value ? metric.header + ' sama di semua baris'
    : time ? metric.header + ' dari ' + fmt(first.value) + ' ke ' + fmt(last.value)
      : metric.header + ' tertinggi di ' + top.label
  const notes = top.value === low.value ? 'Nilai tetap di ' + fmt(top.value) + ' untuk ' + data.length + ' baris.'
    : 'Tertinggi di ' + top.label + ' (' + fmt(top.value) + '), terendah di ' + low.label + ' (' + fmt(low.value) + ').'
  const gap = v => pct ? number(v) + ' poin persentase' : fmt(v)
  const bullets = []
  if (time && data.length > 2) {
    const moves = data.slice(1).map((p, i) => ({ from: data[i].label, to: p.label, diff: p.value - data[i].value }))
    const largest = moves.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))[0]
    if (largest.diff) bullets.push('Perubahan terbesar dari ' + largest.from + ' ke ' + largest.to + (largest.diff > 0 ? ', naik ' : ', turun ') + gap(Math.abs(largest.diff)) + '.')
    const declines = moves.filter(m => m.diff < 0).length
    if (declines) bullets.push('Nilai turun pada ' + declines + ' dari ' + moves.length + ' pergantian periode.')
  } else if (!time && top.value !== low.value) {
    bullets.push('Selisih tertinggi dan terendah sebesar ' + gap(top.value - low.value) + '.')
  }
  const spotlight = {
    type: 'insight', heading, eyebrow: metric.header, stat: delta ?? fmt(top.value),
    statLabel: delta ? range : 'Tertinggi · ' + top.label, body: notes,
    bullets
  }
  // Negative bars are clamped in the existing renderer. Keep signed categories in the detail table.
  const chart = !time && low.value < 0 ? null : {
    type: 'chart', eyebrow: [scope, currency].filter(Boolean).join(' · '), heading: metric.header + ' per ' + dimension.header.toLowerCase(),
    chart: { type: time ? 'line' : 'hbar', data: shown, unit: pct ? '%' : '', showArea: low.value >= 0, largeLabels: true,
      highlightIndex: shown.indexOf(top) },
    notes
  }
  return { spotlight, chart, currency, gap, fmt }
}

export function dataSlides(sheet, { judul, imageSrc } = {}) {
  if (!Array.isArray(sheet?.headers) || !Array.isArray(sheet.rows) || !sheet.rows.every(Array.isArray)) throw Error('Gunakan header dan baris berbentuk array.')
  if (sheet.rowCount > 200 || sheet.rows.length > 200) throw Error('Batas deck instan 200 baris. Rekap data atau pilih sebagian terlebih dahulu.')
  if (sheet.rows.some(r => r.length > sheet.headers.length)) throw Error('Periksa pemisah kolom. Pakai tab atau titik koma untuk desimal dengan koma.')
  const { dimension, metrics, primaryMetric, dataRows } = analyzeTabularData(sheet)
  if (!primaryMetric || dataRows.length < 2) throw Error('Gunakan minimal dua baris data, satu kolom label dan satu kolom angka.')
  const selected = [primaryMetric, ...metrics.filter(m => m !== primaryMetric)].slice(0, 3)
  const cols = [dimension, ...selected]
  if (cols.some(c => !c.header || c.header.length > 36) || dataRows.some(r => cols.some(c => clean(r[c.index]).length > 36))) {
    throw Error('Gunakan header dan isi sel maksimal 36 karakter untuk deck instan.')
  }
  const source = (sheet.name || 'Tabel') + ' · ' + dataRows.length + ' baris · ' + selected.map(m => m.header).join(' / ') +
    (metrics.length > selected.length ? ' (3 dari ' + metrics.length + ' metrik)' : '')
  const series = selected.map(m => seriesFor(m, dimension, dataRows))
  const main = series[0]
  const target = selected.find(m => m.role === 'target')
  const targetIndex = selected.indexOf(target)
  const comparison = primaryMetric.role === 'actual' && target && primaryMetric.kind === target.kind &&
    main.currency === series[targetIndex].currency
  if (comparison) {
    const count = primaryMetric.values.filter((v, i) => v >= target.values[i]).length
    main.spotlight.bullets.push(primaryMetric.header + ' mencapai atau melebihi ' + target.header + ' pada ' + count + ' dari ' + dataRows.length + ' baris.')
    if (main.chart && dimension.kind==='time') {
      const shown = main.chart.chart.data
      const actual = shown.map(p=>p.value)
      const goal = target.values.slice(-shown.length)
      const diff = actual.at(-1)-goal.at(-1)
      const point = shown.at(-1).label
      const message = point + (diff===0 ? ' tepat sesuai target' : ' · '+main.gap(Math.abs(diff))+(diff<0?' di bawah target':' di atas target'))
      main.chart.heading=message
      main.chart.chart.series=[{name:primaryMetric.header,values:actual},{name:target.header,values:goal}]
      main.chart.chart.showArea=false
      main.chart.notes=message+'. '+primaryMetric.header+' '+main.fmt(actual.at(-1))+', '+target.header+' '+main.fmt(goal.at(-1))+'. Bandingkan dengan awal periode sebelum menarik kesimpulan.'
      series[targetIndex].chart=null
      series[targetIndex].spotlight=null
    }
  }
  const slides = [
    { type: 'cover', heading: judul || primaryMetric.header, imageSrc, body: main.spotlight.heading,
      coverSeries: main.chart?.chart.data.map(d => d.value), author: sheet.name === 'Data tempel' ? '' : sheet.name,
      eyebrow: dataRows.length <= 8 ? dataRows.length + ' ' + dimension.header : main.chart?.eyebrow },
    {...main.spotlight,notes:[main.spotlight.body,...main.spotlight.bullets].join(' ')},
    ...series.map((s, i) => s.chart || (i ? s.spotlight : null)).filter(Boolean)
  ]
  // Keep the source values (including signs and precision) editable. Label any excerpt explicitly.
  const excerpt = dataRows.length > 24 ? dataRows.slice(-8) : dataRows
  for (let i = 0; i < excerpt.length; i += 8) {
    slides.push({ type: 'table', heading: excerpt === dataRows ? 'Rincian per ' + dimension.header.toLowerCase() : '8 baris terakhir dari ' + dataRows.length,
      eyebrow: sheet.name, table: { columns: cols.map(c => c.header), rows: excerpt.slice(i, i + 8).map(row => cols.map(c => clean(row[c.index]))) } })
  }
  return slides.map(s => ({ ...s, notes: [source, s.notes].filter(Boolean).join('\n') }))
}

export function planInstant({ mode, prompt = '', image, paletteOnly, table, style, brand, explore = false } = {}) {
  if (prompt.length > 128000) throw Error('Lampirkan tabel sebagai CSV atau Excel.')
  if (mode === 'poster' && prompt.length > 1200) throw Error('Ringkas teks poster agar tetap terbaca.')
  const lines = prompt.split(/\r?\n/).map(clean).filter(Boolean)
  const imageSrc = paletteOnly ? undefined : image?.relPath
  const accent = /^#[\da-f]{6}$/i.test(image?.accent) ? image.accent : undefined
  const base = { style: style === 'auto' ? '' : style, brand, accent }
  if (mode === 'poster') {
    if (table) throw Error('Pilih Deck untuk mengolah CSV atau Excel.')
    const [first, ...copy] = lines
    const judul = titleOf(first)
    if (!judul) throw Error('Tulis judul poster di baris pertama.')
    const cta = /^cta\s*:/i.test(copy.at(-1)) ? copy.pop().replace(/^cta\s*:\s*/i, '') : ''
    const subhead = copy.shift() || ''
    return { tool: 'kanvas_campaign', args: { ...base, judul, headline: judul, subhead,
      details: copy.join(' · '), cta, imageSrc, imageAspect: image?.aspect, layout: explore ? 'explore' : 'concepts', formats: ['ig-feed'] } }
  }

  let sheet
  if (table) sheet = readSheet(table.bytes, table.name)
  else {
    const start = [0, 1].find(i => lines.length >= i + 2 && lines.slice(i, i + 3).every(l => l.includes(delimiter(lines[i]))) &&
      lines.slice(i + 1, i + 3).some(l => /\d/.test(l)))
    if (start !== undefined) sheet = readSheet(Buffer.from(lines.splice(start).join('\n')), 'Data tempel')
  }
  const judul = titleOf(lines.shift()) || (table ? table.name.replace(/\.[^.]+$/, '') : sheet?.headers.join(' / '))
  if (!judul || judul.length > 100) throw Error('Tulis judul singkat, maksimal 100 karakter di baris pertama.')
  let slides
  if (sheet) {
    if (lines.length) throw Error('Gunakan satu baris judul di atas tabel.')
    slides = dataSlides(sheet, { judul, imageSrc })
  } else {
    if (!lines.length || lines.length > 16 || lines.some(l => l.length > 320)) throw Error('Setelah judul, tambahkan 1–16 baris poin. Maksimal 320 karakter per baris.')
    slides = [{ type: 'cover', heading: judul, imageSrc, illustration: judul }]
    const points = lines.map(line => line.replace(/^[-•*]\s+/, ''))
    for (let i = 0; i < points.length;) {
      const group = []
      let chars = 0
      while (i < points.length && group.length < 4 && chars + points[i].length <= 500) {
        chars += points[i].length
        group.push(points[i++])
      }
      const structured = group.every(p => /^[^:]{1,45}:\s+.{1,200}$/.test(p))
      if (structured) {
        const items = group.map(p => ({ title: p.split(':')[0], detail: p.slice(p.indexOf(':') + 1).trim() }))
        const timeline = items.length > 1 && items.every(p => /^(tahap|fase|minggu|hari|bulan|step|phase|week|day|q[1-4])/i.test(p.title))
        slides.push({ type: timeline ? 'timeline' : 'outline', heading: judul, nodes: items, offset: i - group.length })
      } else slides.push({ type: 'agenda', heading: judul, bullets: group })
    }
  }
  const direction=projectDirection(judul, null, {lockPalette:Boolean(base.style || brand && brand!=='none')})
  // The first line is the title, so a topic like "Botani" still gets its
  // dedicated illustration. Use the new motifs for unillustrated subjects.
  direction.preferIllustration=true
  return { tool: 'kanvas_presentation', args: { ...base, judul, slides, deckStyle:{direction} } }
}
