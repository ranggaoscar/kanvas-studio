import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPresentationDoc } from '../server/presentation.js'
import { DECK_THEMES } from '../server/design-intelligence.js'
import { cariBrowser, render } from '../server/render.js'

function testImage() {
  // Small contrasting raster; the optional visual review uses a local JPEG photograph.
  const chunk = (type, data) => {
    const bytes = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), crc = Buffer.alloc(4)
    size.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(bytes))
    return Buffer.concat([size, bytes, crc])
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.from('00000002000000010802000000', 'hex')),
    chunk('IDAT', deflateSync(Buffer.from([0, 24, 36, 40, 240, 224, 180]))), chunk('IEND', Buffer.alloc(0))])
}

function cinematicBrief(imageSrc) {
  return { judul: 'Ruang Teduh', slides: [
    { ...brief.slides[0], imageSrc },
    { type: 'split', heading: 'Ambang yang mengundang', imageSrc, body: 'Dari jalan yang ramai, teras memperlambat langkah sebelum pengunjung masuk ke ruang baca.', bullets: ['Sediakan tempat duduk dekat pintu.', 'Arahkan pandangan ke halaman.'] },
    brief.slides[1],
    { type: 'split', heading: 'Ruang baca menghadap halaman', imageSrc, body: 'Meja panjang menghadap pohon. Rak buku meredam hiruk-pikuk di bagian paling tenang.', bullets: ['Sisakan jalur yang mudah dilalui.'] },
    { type: 'timeline', heading: 'Lima langkah sebelum dibuka', nodes: [
      { title: 'Amati tapak', detail: 'Catat arah cahaya sore.' }, { title: 'Tandai jalur', detail: 'Uji lebar akses masuk.' },
      { title: 'Atur meja', detail: 'Coba posisi hadap halaman.' }, { title: 'Undang warga', detail: 'Uji pemakaian nyata.' }, { title: 'Revisi', detail: 'Perbaiki titik yang tersendat.' }
    ] },
    { type: 'bento', heading: 'Yang perlu diuji', cards: [
      { title: 'Cahaya', detail: 'Lihat bayangan di meja baca.' }, { title: 'Akses', detail: 'Pastikan pintu mudah dicapai.' },
      { title: 'Akustik', detail: 'Dengar suara dari teras.' }, { title: 'Skala', detail: 'Jajal ukuran furnitur sebenarnya.' }
    ] },
    { ...brief.slides[5], eyebrow: 'Uji lapangan', contact: 'Mulai dari simulasi akses masuk.' }
  ] }
}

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
    assert.deepEqual(doc.artboards.map(a => a.bg?.warna?.at(-1) ?? a.bg), [theme.dark, theme.light, theme.light, theme.dark, theme.light, theme.dark])
    assert.equal(doc.artboards[2].vizTheme.accent, theme.accent)
    const bars = doc.artboards[2].elemen.filter(e => e.nama?.startsWith('Bar ') && e.tipe === 'kotak')
    assert.equal(bars.length, 4); assert.equal(new Set(bars.map(e => e.fill)).size, 4)
    const cards = doc.artboards[1].elemen.filter(e => e.tipe === 'grup' && e.nama?.startsWith('Bento '))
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

test('cinematic geometry: edge-to-edge cover, elevated surfaces and compact 4–5-step timelines', () => {
  for (const ukuran of ['slide-16x9', 'slide-4x3']) {
    const sample = cinematicBrief('fixture.png')
    if (ukuran === 'slide-4x3') sample.slides[4].nodes.pop()
    const { doc } = buildPresentationDoc({ ...sample, ukuran, tema: 'midnight-amber' })
    const [cover, split, bento, , process, , end] = doc.artboards
    const img = cover.elemen.find(e => e.tipe === 'gambar')
    assert.deepEqual([img.x + img.w, img.y, img.h], [cover.w, 0, cover.h])
    assert.equal(img.x, Math.round(cover.w * .48))
    assert.ok(cover.elemen.filter(e => e.tipe === 'teks').every(e => e.x + e.w < img.x))
    assert.ok(cover.bg.warna.length === 2 && end.bg.warna.length === 2)
    assert.ok(cover.elemen.some(e => e.nama === 'Ambient glow' && e.opacity === .09))
    assert.ok(split.elemen.some(e => e.nama === 'Editorial photo frame' && e.bayangan))
    const cards = bento.elemen.filter(e => e.nama?.startsWith('Bento ') && e.tipe === 'grup')
    assert.equal(cards.length, 4)
    assert.ok(cards.every(e => e.fill === '#FFFFFF' && e.bayangan && e.garis.tebal > 0))
    assert.ok(bento.elemen.some(e => e.nama === 'Bento accent'))
    const steps = process.elemen.filter(e => /^Step \d+$/.test(e.nama || ''))
    assert.equal(steps.length, sample.slides[4].nodes.length)
    assert.ok(steps.every(e => e.h < process.h / 4))
    assert.ok(end.elemen.some(e => e.nama === 'Closing CTA rail'))
  }
})

test('headless browser: seven PNGs per theme, every slide scores ≥95 with no layout issues', { skip: !cariBrowser(), timeout: 360000 }, async t => {
  const prev = process.env.KANVAS_HOME, home = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'kanvas-editorial-'))
  process.env.KANVAS_HOME = home
  t.after(() => { if (prev === undefined) delete process.env.KANVAS_HOME; else process.env.KANVAS_HOME = prev; rmSync(home, { recursive: true, force: true }) })
  const { mulaiStudio } = await import('../server/studio.js')
  const studio = await mulaiStudio({ port: 0, diam: true }); t.after(() => studio.server.close())
  const photoFile = process.env.KANVAS_QA_PHOTO
  // Wrap the optional large photo so headless virtual-time capture doesn't outrun raster decode.
  const photo = photoFile
    ? 'data:image/svg+xml;base64,' + Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1000"><image width="900" height="1000" href="data:image/jpeg;base64,${readFileSync(photoFile).toString('base64')}"/></svg>`).toString('base64')
    : `data:image/png;base64,${testImage().toString('base64')}`
  const visualBrief = cinematicBrief(photo)
  for (const tema of ['forest-terracotta', 'midnight-amber']) {
    const file = tema + '.kanvas.json', { doc } = buildPresentationDoc({ ...visualBrief, tema })
    writeFileSync(join(home, file), JSON.stringify(doc))
    const r = await render(studio, { file, format: 'png' })
    assert.equal(r.ok, true, r.error); assert.equal(r.hasil.length, 7)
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
    assert.deepEqual(r.masalah, []); assert.ok(scores.length === 7 && scores.every(s => s >= 95), `${tema}: ${scores}`)
  }
})
