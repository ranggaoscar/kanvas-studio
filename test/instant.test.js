import test from 'node:test'
import assert from 'node:assert/strict'
import { planInstant, dataSlides } from '../server/instant.js'
import { buildPresentationDoc } from '../server/presentation.js'
import { buildCampaignDoc } from '../server/campaign.js'
import { fastQa } from '../server/fast-qa.js'
import { writeXlsx } from '../server/xlsx.js'
import { exportDocToPptx } from '../server/pptx.js'
import { readZip } from '../server/zip.js'

test('Paste from Excel: preserve actuals, exclude totals, distinguish growth from target', () => {
  const { args } = planInstant({ mode: 'deck', prompt: 'Pesanan Q1\nBulan\tAktual\tTarget\nJan\t100\t150\nFeb\t90\t150\nMar\t120\t150\nTotal\t310\t450' })
  assert.equal(args.judul, 'Pesanan Q1')
  assert.equal(args.slides[1].stat, '+20%')
  assert.match(args.slides[1].bullets.at(-1), /0 dari 3/)
  assert.equal(args.slides.filter(s=>s.chart).length,1)
  assert.match(args.slides[2].heading,/Mar · 30 di bawah target/)
  assert.deepEqual(args.slides[2].chart.series.map(s=>s.values),[[100,90,120],[150,150,150]])
  assert.match(args.slides[2].notes,/Aktual 120, Target 150/)
  assert.deepEqual(args.slides.find(s => s.chart).chart.data.map(d => d.value), [100, 90, 120])
  assert.equal(args.slides.at(-1).table.rows.length, 3)
  const { doc } = buildPresentationDoc(args)
  assert.deepEqual(fastQa(doc).masalah, [])
})

test('CSV with decimal commas, negative values, zero baseline and no synthetic growth', () => {
  const { args } = planInstant({ mode: 'deck', prompt: 'Bulan;Laba (Rp)\nJan;0\nFeb;-2500,50\nMar;4000' })
  assert.equal(args.slides.find(s => s.chart).chart.type, 'line')
  assert.doesNotMatch(JSON.stringify(args), /Infinity|NaN|\d%/)
  assert.match(JSON.stringify(args), /-2500,50/)
  assert.deepEqual(fastQa(buildPresentationDoc(args).doc).masalah, [])
})

test('XLSX, chart limits, and missing values are explicit', () => {
  const rows = Array.from({ length: 12 }, (_, n) => ['Toko ' + n, n + 1])
  const bytes = writeXlsx({ sheets: [{ name: 'Cabang', headers: ['Toko', 'Pesanan'], rows }] })
  const { args } = planInstant({ mode: 'deck', table: { bytes, name: 'Jawa.xlsx' } })
  assert.equal(args.slides.find(s => s.chart).chart.data.length, 8)
  assert.match(JSON.stringify(args), /8 tertinggi/)
  assert.throws(() => dataSlides({ headers: ['Area','Unit'], rows, rowCount: 201 }), /200/)
  assert.throws(() => dataSlides({ headers: ['Area','Unit'], rows: [...rows,['Lain', '']] }), /kosong/)
  assert.throws(() => planInstant({ mode: 'deck', prompt: 'Pesanan' }), /baris/)
})

test('Poster fits long copy, keeps reference editable, honors reference-only and skips fake CTA', () => {
  const image = { relPath: 'gambar/uploads/mock.jpg', accent: '#E55021', aspect: .7 }
  for (const paletteOnly of [true, false]) {
    const { args } = planInstant({ mode: 'poster', image, paletteOnly, prompt: 'Buat poster Ruang untuk Bertumbuh\nSabtu, 12 Desember 2026\nGaleri Selatan, Bandung' })
    const { doc } = buildCampaignDoc(args)
    assert.equal(doc.artboards.length, 3)
    assert.deepEqual(fastQa(doc).masalah, [])
    const els = doc.artboards[0].elemen
    assert.equal(els.some(e => e.src === image.relPath), !paletteOnly)
    assert.ok(els.some(e => e.fill === image.accent))
    assert.ok(els.some(e => e.teks === 'Ruang untuk Bertumbuh'))
    assert.doesNotMatch(JSON.stringify(els), /Learn more|CAMPAIGN/)
  }
})

test('Different briefs generate distinct editable illustrations and survive PPTX export', () => {
  for (const [name, mark] of [['Kopi Sore', 'Cangkir'], ['Suara Kota', 'Gelombang suara'], ['Pasar Rupa', 'Kelopak']]) {
    const { args } = planInstant({ mode: 'poster', prompt: name + '\nSabtu malam\nBandung\nCTA: Masuk gratis' })
    const { doc } = buildCampaignDoc(args)
    const all = doc.artboards.flatMap(a => a.elemen)
    assert.equal(new Set(all.map(e => e.id)).size, all.length)
    assert.equal(doc.artboards.length, 3)
    assert.ok(all.some(e => e.tipe === 'path' && e.nama === mark))
    for (const ab of doc.artboards) {
      assert.ok(ab.elemen.some(e => e.teks === name))
      assert.ok(ab.elemen.some(e => e.teks === 'Masuk gratis'))
    }
    const zip = readZip(exportDocToPptx(doc))
    const xml = zip.get('ppt/slides/slide3.xml').toString()
    assert.match(xml, /a:custGeom/)
    assert.match(xml, /Masuk gratis/)
  }
})

test('Does not silently discard brief lines, currency conflicts or ambiguous labels', () => {
  assert.throws(() => planInstant({ mode: 'deck', prompt: 'Bulan,Omzet\nJan,Rp 100\nFeb,USD 10' }), /mata uang/)
  assert.throws(() => planInstant({ mode: 'deck', prompt: 'Bulan,Unit\nJan,1\nJan,10' }), /unik/)
  const prompt = 'Acara\n' + Array.from({ length: 7 }, (_, i) => 'Poin ' + i).join('\n')
  const { args } = planInstant({ mode: 'deck', prompt })
  const { doc } = buildPresentationDoc(args)
  assert.ok(doc.artboards.at(-1).elemen.some(e => e.teks === 'Poin 6'))
})

test('Topic-led outline and sequence layouts keep the supplied copy editable', () => {
  for (const [points, type] of [['Lokasi: Galeri\nTim: Barista', 'outline'], ['Hari 1: Galeri\nHari 2: Barista', 'timeline']]) {
    const { args } = planInstant({ mode: 'deck', prompt: 'Kopi Sore\n' + points })
    assert.equal(args.slides[1].type, type)
    const { doc } = buildPresentationDoc(args)
    assert.ok(doc.artboards[0].elemen.some(e => e.nama === 'Cangkir'))
    assert.ok(doc.artboards[1].elemen.some(e => e.teks === 'Barista'))
    assert.deepEqual(fastQa(doc).masalah, [])
  }
})
