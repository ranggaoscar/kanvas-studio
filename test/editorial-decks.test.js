import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPresentationDoc } from '../server/presentation.js'
import { DECK_THEMES } from '../server/design-intelligence.js'
import { cariBrowser, render } from '../server/render.js'

// Fictional study: same content on both themes so colour, fit and rhythm are comparable.
const brief = { judul: 'Ruang Teduh', slides: [
  { type: 'cover', heading: 'Ruang\nTeduh', body: 'Studi konsep perpustakaan lingkungan', author: 'Contoh editorial' },
  { type: 'stats', heading: 'Empat ruang, satu halaman', metrics: [{ value: '96 m²', label: 'Ruang baca' }, { value: '48 m²', label: 'Studio anak' }, { value: '32 m²', label: 'Lokakarya' }, { value: '24 m²', label: 'Arsip lokal' }] },
  { heading: 'Ruang baca mendapat porsi terbesar', chart: { type: 'bar', unit: ' m²', data: [{ label: 'Ruang baca', value: 96 }, { label: 'Studio anak', value: 48 }, { label: 'Lokakarya', value: 32 }, { label: 'Arsip lokal', value: 24 }] } },
  { type: 'quote', quote: 'Dari jalan yang ramai, masuk ke halaman yang tenang.', author: 'Catatan rancangan' },
  { type: 'timeline', heading: 'Dari ambang ke halaman', nodes: [{ title: 'Teras', detail: 'Tempat berteduh dari jalan.' }, { title: 'Serambi', detail: 'Meja pinjam di dekat pintu.' }, { title: 'Halaman', detail: 'Ruang baca menghadap pohon.' }] },
  { type: 'closing', heading: 'Uji ruang di tapak.', body: 'Tandai batas teras dan cek arah sinar sore sebelum menentukan letak meja baca.' }
] }

test('five editorial themes resolve by ID or lens; four metrics form two measured rows', () => {
  assert.equal(Object.keys(DECK_THEMES).length, 5)
  for (const [tema, theme] of Object.entries(DECK_THEMES)) {
    const { doc } = buildPresentationDoc({ ...brief, tema })
    assert.deepEqual(buildPresentationDoc({ ...brief, gaya: theme.lens }).doc, doc)
    assert.deepEqual(doc.artboards.map(a => a.bg), [theme.dark, theme.light, theme.light, theme.dark, theme.light, theme.dark])
    assert.equal(doc.artboards[2].vizTheme.accent, theme.accent)
    const bars = doc.artboards[2].elemen.filter(e => e.nama?.startsWith('Bar ') && e.tipe === 'kotak')
    assert.equal(bars.length, 4); assert.equal(new Set(bars.map(e => e.fill)).size, 4)
    const cards = doc.artboards[1].elemen.filter(e => e.nama?.startsWith('Bento '))
    assert.equal(cards.length, 4); assert.ok(cards[0].x + cards[0].w < cards[1].x && cards[0].y + cards[0].h < cards[2].y)
  }
  assert.throws(() => buildPresentationDoc({ ...brief, tema: 'typo' }), /Unknown presentation theme/)
})

test('dense 4:3 deck preserves copy or explicitly refuses unreadable text', () => {
  const label = 'Lokakarya keluarga dan pengembangan koleksi untuk anak di lingkungan sekitar'
  const heading = 'Membuka ruang bersama untuk anak dan keluarga di sepanjang koridor perkotaan'
  const { doc } = buildPresentationDoc({ tema: 'forest-terracotta', ukuran: 'slide-4x3', slides: [
    { type: 'cover', heading, body: label }, { heading, chart: { type: 'bar', data: [{ value: 20, label }, { value: 30, label: 'Arsip lokal' }] } }
  ] })
  assert.ok(doc.artboards[1].elemen.some(e => e.teks === label))
  assert.ok(doc.artboards[0].elemen.find(e => e.teks === heading).ukuran < 96)
  assert.throws(() => buildPresentationDoc({ slides: [{ type: 'cover', heading: 'M'.repeat(5000) }] }), /cannot fit legibly/)
})

test('headless browser: six PNGs per theme, every slide scores ≥95 with no layout issues', { skip: !cariBrowser(), timeout: 360000 }, async t => {
  const prev = process.env.KANVAS_HOME, home = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'kanvas-editorial-'))
  process.env.KANVAS_HOME = home
  t.after(() => { if (prev === undefined) delete process.env.KANVAS_HOME; else process.env.KANVAS_HOME = prev; rmSync(home, { recursive: true, force: true }) })
  const { mulaiStudio } = await import('../server/studio.js')
  const studio = await mulaiStudio({ port: 0, diam: true }); t.after(() => studio.server.close())
  for (const tema of ['forest-terracotta', 'midnight-amber']) {
    const file = tema + '.kanvas.json', { doc } = buildPresentationDoc({ ...brief, tema })
    writeFileSync(join(home, file), JSON.stringify(doc))
    const r = await render(studio, { file, format: 'png' })
    assert.equal(r.ok, true, r.error); assert.equal(r.hasil.length, 6)
    const scores = r.metrik.map(m => m.skor)
    t.diagnostic(`${tema}: ${scores.join(', ')}; deck ${r.skor}; ${JSON.stringify({ issues: r.masalah, suggestions: r.saran })}`)
    if (process.env.KANVAS_QA_OUTPUT) {
      const dir = join(process.env.KANVAS_QA_OUTPUT, tema); mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, file), JSON.stringify(doc)); writeFileSync(join(dir, 'qa.json'), JSON.stringify({ scores, score: r.skor, issues: r.masalah, suggestions: r.saran }, null, 2))
    }
    for (const page of r.hasil) {
      const png = Buffer.from(page.data.split(',')[1], 'base64'); assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
      if (process.env.KANVAS_QA_OUTPUT) writeFileSync(join(process.env.KANVAS_QA_OUTPUT, tema, `${page.id}.png`), png)
    }
    assert.deepEqual(r.masalah, []); assert.ok(scores.length === 6 && scores.every(s => s >= 95), `${tema}: ${scores}`)
  }
})
