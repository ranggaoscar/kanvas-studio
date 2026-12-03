import { test } from 'node:test'
import assert from 'node:assert/strict'

const { resolveVizTheme, tonalSeries, inferArtboardAccent, buildDataVizElement } = await import('../server/dataviz.js')

const RAINBOW = ['#1D4ED8', '#047857', '#D97706', '#7C3AED', '#0F766E', '#60A5FA', '#34D399', '#FBBF24', '#C084FC', '#2DD4BF']
const fills = els => els.map(e => String(e.fill || e.garis?.warna || '').toUpperCase()).filter(Boolean)

test('dataviz palette: no theme or brand never falls back to a rainbow', () => {
  for (const abBg of ['#FFFFFF', '#0E1117']) {
    const T = resolveVizTheme({ abBg })
    assert.ok(T.palette.length >= 4)
    for (const c of T.palette) assert.ok(!RAINBOW.includes(c), `${c} is a stock rainbow series colour`)
  }
})

test('dataviz palette: a lens accent drives the series and neutrals are tones of the page ink', () => {
  const T = resolveVizTheme({ abBg: '#F4F1EA', theme: { accent: '#E03E2D', text: '#111111' } })
  assert.equal(T.palette[0], '#E03E2D')
  assert.equal(T.palette[1], '#111111')
  // newsprint lens: the grey tones stay warm (red channel ≥ blue channel)
  for (const c of T.palette.slice(3)) {
    const r = parseInt(c.slice(1, 3), 16), b = parseInt(c.slice(5, 7), 16)
    assert.ok(r >= b, `${c} should be a warm tone of the newsprint ink`)
  }
})

test('dataviz palette: an accent too pale for the background is darkened to ≥3:1', () => {
  const [acc] = tonalSeries({ accent: '#FFE8A3', ink: '#111111', bg: '#FFFFFF' })
  assert.notEqual(acc, '#FFE8A3')
})

test('dataviz palette: explicit theme palette and Brand Kit colours are honoured first', () => {
  const T = resolveVizTheme({ theme: { palette: ['#0A3D62', '#E58E26'] } })
  assert.deepEqual(T.palette.slice(0, 2), ['#0A3D62', '#E58E26'])
  const B = resolveVizTheme({ brand: { colors: { primary: '#14532D', secondary: '#CA8A04' } } })
  assert.deepEqual(B.palette.slice(0, 2), ['#14532D', '#CA8A04'])
})

test('dataviz palette: infers the accent the artboard already uses, ignoring bg and full-bleed panels', () => {
  const ab = {
    w: 1920, h: 1080, bg: '#F4F1EA',
    elemen: [
      { tipe: 'kotak', x: 0, y: 0, w: 1920, h: 1080, fill: '#2563EB' },
      { tipe: 'teks', teks: 'Laporan Kuartal', ukuran: 120, warna: '#111111' },
      { tipe: 'kotak', x: 120, y: 900, w: 400, h: 12, fill: '#C2410C' },
      { tipe: 'teks', teks: '+42%', ukuran: 160, warna: '#C2410C' }
    ]
  }
  assert.equal(inferArtboardAccent(ab), '#C2410C')
  assert.equal(inferArtboardAccent({ w: 100, h: 100, elemen: [{ tipe: 'teks', teks: 'x', warna: '#333333' }] }), null)
})

test('dataviz palette: a multi-series chart uses accent + ink, not stock blue/green', () => {
  const line = buildDataVizElement({
    type: 'line', labels: ['Jan', 'Feb', 'Mar'],
    series: [{ name: 'A', values: [1, 2, 3] }, { name: 'B', values: [2, 3, 4] }, { name: 'C', values: [3, 1, 2] }],
    theme: { accent: '#C2410C', text: '#161514' }
  }, { abBg: '#F6F5F3' })
  const used = fills([line, ...(line.anak || [])].flatMap(function walk(e) { return [e, ...(e.anak || []).flatMap(walk)] }))
  assert.ok(used.includes('#C2410C'), 'accent series is drawn')
  for (const c of used) assert.ok(!RAINBOW.includes(c), `${c} is a stock rainbow series colour`)
})

test('kanvas_dataviz (MCP): with no Brand Kit, the chart follows the accent already on the artboard', { timeout: 60000 }, async () => {
  const { spawn } = await import('node:child_process')
  const { mkdtempSync, rmSync, readdirSync, readFileSync, statSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join, dirname } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..')
  const ruang = mkdtempSync(join(tmpdir(), 'kanvas-palet-'))
  const p = spawn(process.execPath, [join(AKAR, 'bin/kanvas.js'), 'mcp'], { env: { ...process.env, KANVAS_HOME: ruang, KANVAS_PORT: '0', KANVAS_NO_OPEN: '1' } })
  let buf = '', id = 0; const tunggu = new Map()
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); tunggu.get(m.id)?.(m); tunggu.delete(m.id) } })
  const minta = (method, params) => new Promise(ok => { const n = ++id; tunggu.set(n, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n') })
  const alat = async (name, args) => (await minta('tools/call', { name, arguments: args })).result
  const cari = dir => readdirSync(dir).flatMap(n => { const f = join(dir, n); return statSync(f).isDirectory() ? cari(f) : (n === 'laporan-teal.kanvas.json' ? [f] : []) })
  try {
    await minta('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'tes', version: '1' } })
    const buat = await alat('kanvas_create', { judul: 'Laporan Teal', ukuran: 'slide' })
    assert.ok(!buat.isError, buat.content[0].text)
    const file = buat.content[0].text.match(/Created: (\S+)/)[1]
    const ed = await alat('kanvas_edit', { file, ops: [{ op: 'tambah', elemen: [
      { tipe: 'teks', x: 120, y: 120, w: 1200, teks: 'Pertumbuhan Wilayah', ukuran: 96, tebal: 800, warna: '#0B2526' },
      { tipe: 'kotak', x: 120, y: 260, w: 320, h: 10, fill: '#0E6B6E' }] }] })
    assert.ok(!ed.isError, ed.content[0].text)
    const dv = await alat('kanvas_dataviz', { file, type: 'line', x: 120, y: 360, w: 1400, h: 560,
      labels: ['Q1', 'Q2', 'Q3'], series: [{ name: 'Jawa', values: [10, 20, 30] }, { name: 'Bali', values: [8, 12, 25] }, { name: 'NTB', values: [3, 9, 14] }] })
    assert.ok(!dv.isError, dv.content[0].text)
    const [path] = cari(ruang)
    const doc = JSON.parse(readFileSync(path, 'utf8'))
    const used = doc.artboards[0].elemen.flatMap(e => [e.fill, e.warna, e.garis?.warna]).filter(c => typeof c === 'string').map(c => c.toUpperCase())
    assert.ok(used.filter(c => c === '#0E6B6E').length >= 2, 'the teal accent on the slide is reused for the first series')
    for (const c of used) assert.ok(!RAINBOW.includes(c), `${c} is a stock rainbow series colour`)
  } finally { p.kill(); rmSync(ruang, { recursive: true, force: true }) }
})
