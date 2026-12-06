import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPresentationDoc } from '../server/presentation.js'
import { restyleDeckTheme, TOKEN_PRESETS } from '../server/tokens.js'
import { fastQa } from '../server/fast-qa.js'
import { cariBrowser, render } from '../server/render.js'

test('Presentation Upgrade Engine: spotlight, comparison, full-bleed showcase & 1-click restyleDeckTheme preserve zero blockers and high Browser QA', { skip: !cariBrowser(), timeout: 90000 }, async () => {
  const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  const { doc } = buildPresentationDoc({
    judul: 'Transformasi Penjualan 2026',
    tema: 'forest-terracotta',
    slides: [
      { type: 'cover', eyebrow: 'EXECUTIVE BRIEF', heading: 'Penjualan Tumbuh 38% di Kuartal 3', body: 'Upgrade strategi B2B dan otomasi distribusi.' },
      { type: 'spotlight', eyebrow: 'SOROTAN UTAMA', heading: 'Konversi Naik Hampir 2× Lipat', stat: '+38%', statLabel: 'Pertumbuhan YoY', body: 'Kanal kemitraan menjadi pendorong utama margin.', bullets: ['Retensi pelanggan mencapai 94%', 'Siklus penutupan lebih cepat 12 hari'] },
      { type: 'comparison', eyebrow: 'TRANSFORMASI', heading: 'Dari Proses Manual ke Alur Otomatis', leftTitle: 'Sebelum Upgrade', leftItems: ['Laporan direkap manual di spreadsheet', 'Lead tertunda lebih dari 48 jam', 'Sulit memantau performa cabang'], rightTitle: 'Sesudah Upgrade', rightItems: ['Dashboard real-time otomatis setiap jam', 'Respon lead di bawah 15 menit', 'Visibilitas penuh di 14 cabang'] },
      { type: 'showcase', eyebrow: 'EKSEKUSI LAPANGAN', heading: 'Pengalaman Showroom Modern', body: 'Tata ruang baru meningkatkan durasi kunjungan dan nilai rata-rata transaksi.', bullets: ['Katalog digital interaktif', 'Konsultasi proyek 1-on-1'], imageSrc: tinyPng },
      { type: 'chart', heading: 'Tren Pendapatan Bulanan', chart: { type: 'line', unit: 'M', data: [{ label: 'Mei', value: 12 }, { label: 'Jun', value: 16 }, { label: 'Jul', value: 21 }, { label: 'Agu', value: 29 }] } },
      { type: 'table', heading: 'Perbandingan Segmen', table: { columns: ['Segmen', 'Q2', 'Q3', 'Selisih'], rows: [['B2B Proyek', 'Rp 4,2 M', 'Rp 6,1 M', '+45%'], ['Ritel', 'Rp 2,8 M', 'Rp 3,5 M', '+25%']] } },
      { type: 'closing', eyebrow: 'LANGKAH BERIKUTNYA', heading: 'Siap Ekspansi Q4', body: 'Finalisasi anggaran cabang baru minggu depan.' }
    ]
  })

  assert.equal(doc.artboards.length, 7)
  assert.ok(doc.tokens && doc.tokens.colors.accent === '#C85A32')
  // Full-bleed showcase slide (index 3) is dark cinematic with edge-to-edge right image
  const showcaseAb = doc.artboards[3]
  assert.ok(typeof showcaseAb.bg === 'object' && Array.isArray(showcaseAb.bg.warna), 'Showcase with image must use dark cinematic gradient')
  assert.ok(showcaseAb.elemen.some(e => e.tipe === 'gambar' && e.h === 1080), 'Showcase image must be full height')

  // Fast QA clean
  const fq = fastQa(doc)
  assert.equal(fq.masalah.length, 0, 'Initial deck fastQa issues: ' + JSON.stringify(fq.masalah))

  // 1-Click Vibe Switch across themes preserves dark covers + light body slides with zero contrast blockers!
  for (const preset of ['midnight-amber', 'swiss-editorial', 'obsidian-lime', 'corporate-slate']) {
    restyleDeckTheme(doc, preset)
    assert.equal(doc.tema, preset)
    assert.equal(doc.tokens.colors.accent, TOKEN_PRESETS[preset].colors.accent)
    assert.ok(typeof doc.artboards[0].bg === 'object', `Cover must remain dark gradient after switching to ${preset}`)
    assert.equal(typeof doc.artboards[1].bg, 'string', `Body slide must remain light solid after switching to ${preset}`)
  }

  // Real headless browser QA check after restyling to midnight-amber
  restyleDeckTheme(doc, 'midnight-amber')
  const dir = mkdtempSync(join(tmpdir(), 'kanvas-pres-vibe-'))
  process.env.KANVAS_HOME = dir
  const { mulaiStudio } = await import('../server/studio.js')
  const studio = await mulaiStudio({ port: 0, diam: true })
  try {
    writeFileSync(join(dir, 'vibe-deck.kanvas.json'), JSON.stringify(doc, null, 1))
    const qa = await render(studio, { file: 'vibe-deck.kanvas.json', mode: 'qa_only' })
    assert.equal(qa.ok, true, qa.error)
    assert.ok(qa.skor >= 90, `Expected Browser QA >= 90 after restyleDeckTheme, got ${qa.skor}: ${JSON.stringify(qa.masalah)}`)
  } finally {
    studio.server.closeAllConnections?.()
    await new Promise(r => studio.server.close(r))
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  }
})
