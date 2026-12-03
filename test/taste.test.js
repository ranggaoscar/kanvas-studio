import { test } from 'node:test'
import assert from 'node:assert/strict'
import { terapkanOps } from '../server/ops.js'
import { tasteSaran, liftContrast } from '../server/taste.js'
import { fastQa } from '../server/fast-qa.js'

const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const doc = elemen => ({ versi: 1, judul: 't', artboards: [{ id: 'a1', nama: 'S', x: 0, y: 0, w: 1920, h: 1080, bg: '#FFFFFF', elemen }] })
const edit = (d, ops) => terapkanOps(d, ops, { auto_heal: true })
const el = (r, id) => r.doc.artboards[0].elemen.find(e => e.id === id)

test('contrast heal lifts unreadable small text the edit touched, keeping its hue', () => {
  const r = edit(doc([]), [{ op: 'tambah', elemen: { id: 'cap', tipe: 'teks', x: 120, y: 900, w: 800, teks: 'Sumber: laporan internal', ukuran: 20, warna: '#B8C2CC' } }])
  const c = el(r, 'cap').warna
  assert.notEqual(c, '#B8C2CC')
  assert.ok(ratio(c, '#FFFFFF') >= 4.5, `${c} reaches AA`)
  assert.ok(r.healed.some(h => h.id === 'cap' && h.rule === 'contrast'))
  // same hue family: still a cool grey-blue, not black
  const [rr, , bb] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
  assert.ok(bb > rr, c)
})

test('contrast heal leaves intentional choices alone', () => {
  const r = edit(doc([]), [{ op: 'tambah', elemen: [
    { id: 'muted', tipe: 'teks', x: 120, y: 100, w: 800, teks: 'Muted on purpose', ukuran: 20, warna: '#7A7A7A' },        // ~4.3:1, above the hard floor
    { id: 'mark', tipe: 'teks', x: 900, y: 100, w: 900, teks: '01', ukuran: 320, warna: '#F0F0F0' },                  // giant watermark numeral
    { id: 'img', tipe: 'gambar', x: 0, y: 500, w: 1920, h: 580, src: 'x.png' },
    { id: 'onimg', tipe: 'teks', x: 120, y: 700, w: 800, teks: 'Over a photo', ukuran: 20, warna: '#DDDDDD' },        // unknown backdrop
    { id: 'deco', tipe: 'teks', x: 120, y: 300, w: 800, teks: 'decor', ukuran: 20, warna: '#EEEEEE', dekoratif: true }
  ] }])
  for (const [id, c] of [['muted', '#7A7A7A'], ['mark', '#F0F0F0'], ['onimg', '#DDDDDD'], ['deco', '#EEEEEE']]) assert.equal(el(r, id).warna, c, id)
})

test('taste heal never touches elements the edit did not touch', () => {
  const base = doc([{ id: 'old', tipe: 'teks', x: 124, y: 400, w: 800, teks: 'User made this pale', ukuran: 20, warna: '#CCCCCC' },
    { id: 'h1', tipe: 'teks', x: 120, y: 100, w: 800, teks: 'Title', ukuran: 60 }, { id: 'h2', tipe: 'teks', x: 120, y: 200, w: 800, teks: 'Sub', ukuran: 30 }])
  const r = edit(base, [{ op: 'tambah', elemen: { id: 'new', tipe: 'kotak', x: 1400, y: 100, w: 200, h: 200, fill: '#EEEEEE' } }])
  assert.equal(el(r, 'old').warna, '#CCCCCC')
  assert.equal(el(r, 'old').x, 124)
  assert.deepEqual(r.healed.filter(h => h.id === 'old'), [])
})

test('heal leaves left-edge offsets alone (optical alignment is deliberate) and is idempotent', () => {
  const base = doc([{ id: 'h1', tipe: 'teks', x: 120, y: 100, w: 800, teks: 'Title', ukuran: 60 }, { id: 'h2', tipe: 'teks', x: 120, y: 200, w: 800, teks: 'Sub', ukuran: 30 }])
  const r = edit(base, [{ op: 'tambah', elemen: { id: 'serif', tipe: 'teks', x: 116, y: 300, w: 1200, teks: 'Display serif', ukuran: 116 } }])
  assert.equal(el(r, 'serif').x, 116)
  assert.deepEqual(edit(r.doc, [{ op: 'ubah', id: 'serif', set: { teks: 'Display serif' } }]).healed, [])
})

test('text on a chevron or circle is never recoloured (shape colour is unknown from its box)', () => {
  const r = edit(doc([]), [{ op: 'tambah', elemen: [
    { id: 'chev', tipe: 'path', x: 100, y: 100, w: 600, h: 200, vb: [600, 200], d: 'M0 0 L530 0 L600 100 L530 200 L0 200 Z', fill: '#0B3B27' },
    { id: 'lbl', tipe: 'teks', x: 140, y: 180, w: 400, teks: 'PRIORITAS', ukuran: 20, warna: '#FFFFFF' }
  ] }])
  assert.equal(el(r, 'lbl').warna, '#FFFFFF')
})

test('liftContrast returns null when no lightness can reach the target', () => {
  assert.equal(liftContrast('#777777', [[0, 0, 0], [255, 255, 255]], 7), null)
})

test('tasteSaran flags machine-made tells and stays quiet on a clean slide', () => {
  const ab = doc([
    { id: 'e1', tipe: 'teks', x: 100, y: 100, w: 80, teks: '🚀', ukuran: 48 },
    { id: 'outer', tipe: 'kotak', x: 100, y: 200, w: 600, h: 400, radius: 16, fill: '#F4F4F4' },
    { id: 'inner', tipe: 'kotak', x: 140, y: 240, w: 300, h: 200, radius: 12, fill: '#FFFFFF' },
    { id: 'it', tipe: 'teks', x: 160, y: 260, w: 200, teks: 'Isi kartu', ukuran: 20 },
    { id: 'pill', tipe: 'kotak', x: 480, y: 240, w: 160, h: 36, radius: 18, fill: '#DDEEFF' },
    { id: 'c', tipe: 'teks', x: 800, y: 200, w: 300, rata: 'tengah', ukuran: 20, teks: 'Paragraf panjang yang diratakan tengah sehingga sulit dibaca karena setiap baris mulai di posisi berbeda dan mata harus mencari awal baris.' },
    ...[12, 13, 16, 17, 22, 28, 40].map((u, i) => ({ id: 's' + i, tipe: 'teks', x: 1200, y: 100 + i * 60, w: 600, teks: 'x', ukuran: u, font: ['Inter', 'Roboto', 'Lato', 'Poppins'][i % 4] }))
  ]).artboards[0]
  const s = tasteSaran(ab, '[S]').join('\n')
  for (const re of [/emoji used as icons \(e1/, /card inside card \(inner in outer/, /centred body paragraph \(c/, /4 font families/]) assert.match(s, re)

  const clean = doc([
    { id: 't', tipe: 'teks', x: 120, y: 100, w: 1200, teks: 'Pendapatan naik 18%', ukuran: 72, font: 'Inter' },
    { id: 'b', tipe: 'teks', x: 120, y: 220, w: 900, teks: 'Didorong oleh cabang baru.', ukuran: 28, font: 'Inter' },
    { id: 'k', tipe: 'kotak', x: 120, y: 400, w: 500, h: 300, radius: 12, fill: '#F4F4F4' },
    { id: 'i', tipe: 'path', ikon: 'rocket', x: 150, y: 430, w: 40, h: 40, d: 'M0 0' }
  ]).artboards[0]
  assert.deepEqual(tasteSaran(clean, '[S]'), [])
})

test('fast QA surfaces taste suggestions to the agent', () => {
  const qa = fastQa(doc([{ id: 'e1', tipe: 'teks', x: 100, y: 100, w: 80, teks: '✅', ukuran: 40 }]))
  assert.ok(qa.saran.some(s => /emoji used as icons/.test(s)), qa.saran.join('\n'))
})
