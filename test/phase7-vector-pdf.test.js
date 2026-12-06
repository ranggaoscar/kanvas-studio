import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { cariBrowser, render } from '../server/render.js'
import { embedHybridKanvas, extractHybridKanvas } from '../server/pdf-bridge.js'

// Inspect raw Chromium Skia PDF structure (page count, MediaBox dimensions, vector text Tj/TJ operators)
function inspectPdfStructure(buf) {
  const latin = buf.toString('latin1')
  const mediaBoxes = [...latin.matchAll(/\/MediaBox\s*\[\s*([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s*\]/g)]
    .map(m => [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])])
  const hasFont = /\/Type\s*\/Font\b/.test(latin) || /\/FontDescriptor\b/.test(latin)
  let textOps = 0
  let streamCount = 0
  for (const m of latin.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    streamCount++
    const raw = Buffer.from(m[1], 'latin1')
    let text = ''
    try { text = inflateSync(raw).toString('latin1') } catch { text = m[1] }
    if (/\bBT\b[\s\S]*?\b(?:Tj|TJ)\b[\s\S]*?\bET\b/.test(text)) textOps++
  }
  return { mediaBoxes, hasFont, textOps, streamCount }
}

test('Vector Text PDF export renders mixed-size multi-artboard PDF with real vector fonts, charts, images & Hybrid round-trip', { skip: !cariBrowser(), timeout: 90000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kanvas-vecpdf-'))
  process.env.KANVAS_HOME = dir
  const { mulaiStudio } = await import('../server/studio.js')
  const studio = await mulaiStudio({ port: 0, diam: true })
  try {
    // 1x1 red PNG local workspace asset
    mkdirSync(join(dir, 'assets'), { recursive: true })
    const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
    writeFileSync(join(dir, 'assets', 'dot.png'), png1x1)

    const doc = {
      versi: 1,
      judul: 'Vector PDF Deck',
      tokens: {
        colors: { bg: '#F6F3EC', surface: '#FFFFFF', ink: '#16362C', body: '#354E45', muted: '#637A72', accent: '#C85A32', accentInk: '#FFFFFF', border: '#DCD6C8' },
        fonts: { display: 'Plus Jakarta Sans', body: 'Inter', mono: 'IBM Plex Mono' },
        radius: { sm: 6, md: 14, lg: 22, pill: 999 },
        spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
      },
      artboards: [
        {
          id: 's1', nama: 'Cover 16:9', x: 0, y: 0, w: 1920, h: 1080, bg: '$color.bg',
          elemen: [
            { id: 'card1', tipe: 'grup', x: 80, y: 80, w: 860, fill: '$color.surface', radius: '$radius.lg', tata: { arah: 'kolom', jarak: '$space.sm', padding: '$space.lg', rata: 'regang' }, lebar: 'tetap', tinggi: 'peluk' },
            { id: 't1', induk: 'card1', tipe: 'teks', teks: 'Kanvas Studio Vector PDF 2026', font: '$font.display', ukuran: 56, tebal: 800, warna: '$color.ink', lh: 1.15 },
            { id: 't2', induk: 'card1', tipe: 'teks', teks: 'Selectable crisp typography with Auto-Layout and Design Tokens.', font: '$font.body', ukuran: 24, tebal: 400, warna: '$color.body', lh: 1.4 },
            { id: 'img1', tipe: 'gambar', x: 1040, y: 80, w: 320, h: 200, src: 'assets/dot.png', radius: '$radius.md' },
            { id: 'ch1', tipe: 'chart', x: 1040, y: 340, w: 780, h: 420, chart: { kind: 'bar', title: 'Growth', unit: '%', data: [{ label: 'Q1', value: 28 }, { label: 'Q2', value: 52 }, { label: 'Q3', value: 84 }] } }
          ]
        },
        {
          id: 's2', nama: 'Summary A4', x: 2080, y: 0, w: 794, h: 1123, bg: '#FFFFFF',
          elemen: [
            { id: 't3', tipe: 'teks', x: 64, y: 72, w: 666, teks: 'Laporan Kuartal Keempat', font: '$font.display', ukuran: 40, tebal: 800, warna: '$color.ink', lh: 1.2 },
            { id: 'p1', tipe: 'path', x: 64, y: 180, w: 160, h: 40, vb: [160, 40], d: 'M0 20 H160', fill: null, garis: { tebal: 4, warna: '$color.accent' }, ujung: 'bulat' }
          ]
        }
      ]
    }
    const file = 'vector-deck.kanvas.json'
    writeFileSync(join(dir, file), JSON.stringify(doc, null, 2))

    const res = await render(studio, { file, format: 'pdf' })
    assert.equal(res.ok, true, res.error || 'render failed')
    assert.equal(res.vectorPdf, true, 'Expected vectorPdf === true')
    assert.equal(res.hasil.length, 1)
    assert.ok(res.hasil[0].data.startsWith('data:application/pdf;base64,'))

    const rawPdf = Buffer.from(res.hasil[0].data.split(',')[1], 'base64')
    assert.equal(rawPdf.subarray(0, 5).toString('ascii'), '%PDF-')

    const info = inspectPdfStructure(rawPdf)
    // Exact 2 pages (no trailing blank overflow page!)
    assert.equal(info.mediaBoxes.length, 2, 'Expected exactly 2 PDF pages, got ' + JSON.stringify(info.mediaBoxes))
    // Page 1: 1920x1080 px -> 1440x810 pt
    assert.ok(Math.abs(info.mediaBoxes[0][2] - 1440) < 2 && Math.abs(info.mediaBoxes[0][3] - 810) < 2, 'Page 1 size mismatch: ' + JSON.stringify(info.mediaBoxes[0]))
    // Page 2: 794x1123 px -> 595.5x842.25 pt
    assert.ok(Math.abs(info.mediaBoxes[1][2] - 595.5) < 2 && Math.abs(info.mediaBoxes[1][3] - 842.25) < 2, 'Page 2 size mismatch: ' + JSON.stringify(info.mediaBoxes[1]))
    // Real embedded PDF fonts + text drawing operators (NOT raster JPEG!)
    assert.equal(info.hasFont, true, 'Expected embedded PDF /Font objects for vector text')
    assert.ok(info.textOps >= 2, 'Expected vector text operators (BT..Tj/TJ..ET) on both pages, got ' + info.textOps)

    // Hybrid Kanvas round-trip MUST remain 100% compatible with Chromium Skia PDF output
    const hybrid = embedHybridKanvas(rawPdf, doc)
    const extracted = extractHybridKanvas(hybrid)
    assert.equal(extracted.judul, 'Vector PDF Deck')
    assert.equal(extracted.artboards.length, 2)
    assert.equal(extracted.tokens.colors.accent, '#C85A32')
  } finally {
    studio.server.closeAllConnections?.()
    await new Promise(r => studio.server.close(r))
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  }
})
