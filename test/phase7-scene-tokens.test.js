import test from 'node:test'
import assert from 'node:assert/strict'
import { terapkanOps, desainBaru } from '../server/ops.js'
import { resolveDocTokens, extractTokensFromDoc, bindDocLiteralsToTokens, TOKEN_PRESETS } from '../server/tokens.js'
import { resolveLayout } from '../server/layout.js'
import { expandChartsInDoc } from '../server/dataviz.js'
import { exportDocToPptx } from '../server/pptx.js'
import { exportArtboardToCode } from '../server/codegen.js'
import { fastQa } from '../server/fast-qa.js'

test('Scene Graph v2: Design Tokens resolve document & per-artboard overrides non-destructively', () => {
  const base = desainBaru({ judul: 'Token Deck', ukuran: 'slide' })
  const { doc } = terapkanOps(base, [
    { op: 'restyle_tokens', preset: 'forest-terracotta' },
    { op: 'ubah_artboard', id: 'a1', set: { bg: '$color.bg' } },
    {
      op: 'insert_node',
      artboard: 'a1',
      elemen: [{
        id: 'card1', tipe: 'frame', x: 120, y: 120, w: 640, tinggi: 'peluk',
        fill: '$color.surface', radius: '$radius.md', garis: { tebal: 1, warna: '$color.border' },
        tata: { arah: 'kolom', jarak: '$space.sm', padding: '$space.md', rata: 'regang' },
        anak: [
          { id: 't1', tipe: 'text', teks: 'Judul Utama', font: '$font.display', ukuran: 48, tebal: 700, warna: '$color.ink' },
          { id: 't2', tipe: 'text', teks: 'Ringkasan metrik kuartal.', font: '$font.body', ukuran: 22, warna: '$color.muted' }
        ]
      }]
    },
    {
      op: 'artboard', id: 'a2', nama: 'Dark Divider', bg: '$color.bg',
      elemen: [{ id: 't3', tipe: 'text', x: 120, y: 200, w: 900, teks: 'Bab 02', font: '$font.display', ukuran: 72, warna: '$color.ink' }]
    },
    { op: 'restyle_tokens', scope: 'artboard', artboard: 'a2', set: { colors: { bg: '#0C1222', ink: '#F8FAFC' } } }
  ])

  // Stored doc preserves $token references
  assert.equal(doc.versi, 2)
  assert.equal(doc.artboards[0].bg, '$color.bg')
  assert.equal(doc.artboards[0].elemen.find(e => e.id === 'card1').fill, '$color.surface')
  assert.equal(doc.artboards[0].elemen.find(e => e.id === 'card1').radius, '$radius.md')

  // Resolved doc evaluates concrete values per artboard
  const resolved = resolveDocTokens(doc)
  assert.equal(resolved.artboards[0].bg, TOKEN_PRESETS['forest-terracotta'].colors.bg)
  assert.equal(resolved.artboards[1].bg, '#0C1222')
  assert.equal(resolved.artboards[1].elemen[0].warna, '#F8FAFC')
  const card = resolved.artboards[0].elemen.find(e => e.id === 'card1')
  assert.equal(card.fill, '#FFFFFF')
  assert.equal(card.radius, 14)
  assert.equal(card.tata.jarak, 16)
  assert.equal(card.tata.padding, 24)

  // Updating 1 global token updates all artboards bound to it
  const { doc: doc2 } = terapkanOps(doc, [{ op: 'restyle_tokens', set: { colors: { accent: '#1D4ED8', bg: '#EFF6FF' }, radius: { md: 22 } } }])
  const resolved2 = resolveDocTokens(doc2)
  assert.equal(resolved2.artboards[0].bg, '#EFF6FF')
  assert.equal(resolved2.artboards[0].elemen.find(e => e.id === 'card1').radius, 22)
  // Per-artboard override on a2 stays intact
  assert.equal(resolved2.artboards[1].bg, '#0C1222')
})

test('Scene Graph v2: extractTokensFromDoc + bindDocLiteralsToTokens upgrades v1 docs cleanly', () => {
  const v1 = {
    versi: 1,
    judul: 'Legacy Deck',
    artboards: [{
      id: 'a1', nama: 'Slide 1', x: 0, y: 0, w: 1920, h: 1080, bg: '#F4F1EA',
      elemen: [
        { id: 'c1', tipe: 'kotak', x: 100, y: 100, w: 600, h: 300, fill: '#EAE5DA', radius: 12 },
        { id: 'b1', tipe: 'kotak', x: 120, y: 120, w: 120, h: 36, fill: '#E03E2D', radius: 6 },
        { id: 't1', tipe: 'teks', x: 120, y: 180, w: 500, teks: 'Halo Dunia', font: 'Archivo', ukuran: 56, tebal: 800, warna: '#111111' }
      ]
    }]
  }
  const inferred = extractTokensFromDoc(v1)
  assert.equal(inferred.colors.bg, '#F4F1EA')
  assert.equal(inferred.colors.surface, '#EAE5DA')
  assert.equal(inferred.colors.accent, '#E03E2D')
  assert.equal(inferred.fonts.display, 'Archivo')

  const bound = bindDocLiteralsToTokens(v1)
  assert.ok(bound >= 4)
  assert.equal(v1.artboards[0].bg, '$color.bg')
  assert.equal(v1.artboards[0].elemen.find(e => e.id === 'b1').fill, '$color.accent')
})

test('Scene Graph v2: first-class chart node + token layout + PPTX + Codegen + Fast QA', () => {
  const { doc } = terapkanOps(desainBaru({ judul: 'Chart Deck', ukuran: 'slide' }), [
    { op: 'restyle_tokens', preset: 'corporate-slate' },
    { op: 'ubah_artboard', id: 'a1', set: { bg: '$color.bg' } },
    {
      op: 'tambah', artboard: 'a1',
      elemen: [
        {
          id: 'hdr', tipe: 'grup', x: 120, y: 80, w: 1680, tinggi: 'peluk',
          tata: { arah: 'kolom', jarak: '$space.xs', padding: '$space.sm', rata: 'regang' },
          anak: [
            { id: 'h1', tipe: 'teks', teks: 'Pertumbuhan Pendapatan Q1–Q4', font: '$font.display', ukuran: 54, tebal: 800, warna: '$color.ink' },
            { id: 'h2', tipe: 'teks', teks: 'Dalam miliar Rupiah (audited)', font: '$font.body', ukuran: 22, warna: '$color.muted' }
          ]
        },
        {
          id: 'ch1', tipe: 'chart', chartType: 'bar', title: 'Pendapatan Kuartalan', unit: 'M',
          x: 120, y: 300, w: 1680, h: 620, accent: '$color.accent',
          data: [
            { label: 'Q1', value: 24 },
            { label: 'Q2', value: 31 },
            { label: 'Q3', value: 42 },
            { label: 'Q4', value: 58 }
          ]
        }
      ]
    }
  ])

  // Layout resolves token spacing without overwriting $space.*
  resolveLayout(doc)
  const hdr = doc.artboards[0].elemen.find(e => e.id === 'hdr')
  assert.equal(hdr.tata.jarak, '$space.xs')
  assert.ok(hdr.h > 80)

  // Chart expansion resolves $color.accent
  const expanded = expandChartsInDoc(resolveDocTokens(doc))
  assert.ok(expanded.artboards[0].elemen.some(e => e.id.startsWith('ch1__c') && e.tipe === 'teks' && e.teks === 'Q4'))

  // Fast QA runs cleanly with tokens & chart node
  const qa = fastQa(doc)
  assert.equal(qa.masalah.length, 0, 'Unexpected QA issues: ' + qa.masalah.join('; '))

  // PPTX export succeeds & produces valid ZIP (PK\x03\x04)
  const pptx = exportDocToPptx(doc)
  assert.ok(Buffer.isBuffer(pptx) && pptx.length > 2000 && pptx.subarray(0, 2).toString('ascii') === 'PK')

  // Codegen resolves tokens & expands chart into HTML/Tailwind cleanly
  const html = exportArtboardToCode(doc, { target: 'html' })
  assert.match(html.code, /#F8FAFC/i)
  assert.match(html.code, /Pendapatan Kuartalan/)
  assert.doesNotMatch(html.code, /\$color\./)
})
