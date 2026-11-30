// Animasi kerja agent: target yang dikirim tool MCP, daftar perubahan, dan tampilan bertahap
// (elemen yang belum "dikerjakan" robot masih tampil versi lamanya — lalu dipindai dan berubah).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { targetDariArgs, bedaDoc, tampilBertahap } from '../server/agen-visual.js'

const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..')
const ab = (id, elemen) => ({ id, nama: id, x: 0, y: 0, w: 100, h: 100, bg: '#fff', elemen })
const el = (id, teks = id) => ({ id, tipe: 'teks', x: 0, y: 0, w: 50, teks })

test('targetDariArgs: kanvas_edit menunjuk elemen yang diubah/dihapus dan artboard yang ditambah', () => {
  assert.deepEqual(targetDariArgs('kanvas_edit', { ops: [{ op: 'ubah', id: 'e1', set: {} }, { op: 'hapus', ids: ['e2', 'e3'] }, { op: 'tambah', artboard: 'a2', elemen: {} }] }),
    { artboard: 'a2', elemen: ['e1', 'e2', 'e3'] })
  assert.deepEqual(targetDariArgs('kanvas_dataviz', { artboard: 'a3', type: 'bar' }), { artboard: 'a3', elemen: [] })
  assert.deepEqual(targetDariArgs('kanvas_resize', { artboard: 'a1' }), { artboard: 'a1', elemen: [] })
  assert.equal(targetDariArgs('kanvas_read', { file: 'x' }), null)
  assert.equal(targetDariArgs('kanvas_edit', { ops: 'bukan array' }), null)
})

test('bedaDoc: tambah, ubah, hapus, dan artboard baru', () => {
  const lama = { artboards: [ab('a1', [el('e1'), el('e2'), el('e3')])] }
  const baru = { artboards: [ab('a1', [el('e1'), el('e2', 'berubah'), el('e4')]), ab('a2', [])] }
  const d = bedaDoc(lama, baru).map(x => `${x.jenis}:${x.el?.id || x.ab.id}`)
  assert.deepEqual(d, ['ubah:e2', 'tambah:e4', 'hapus:e3', 'artboard:a2'])
})

test('tampilBertahap: yang belum dikerjakan tampil versi lama; yang sudah tampil versi baru', () => {
  const abLama = ab('a1', [el('e1'), el('e2'), el('e3')])
  const abBaru = ab('a1', [el('e1'), el('e2', 'berubah'), el('e4')])
  const semua = new Set(['e2', 'e4', 'e3'])
  assert.deepEqual(tampilBertahap(abBaru, abLama, semua).map(e => `${e.id}:${e.teks}`), ['e1:e1', 'e2:e2', 'e3:e3'])
  assert.deepEqual(tampilBertahap(abBaru, abLama, new Set(['e4'])).map(e => `${e.id}:${e.teks}`), ['e1:e1', 'e2:berubah'])
  assert.deepEqual(tampilBertahap(abBaru, abLama, new Set()).map(e => e.id), ['e1', 'e2', 'e4'])
  assert.deepEqual(tampilBertahap(abBaru, null, semua).map(e => e.id), ['e1'])
})

test('plugin.js memakai modul agen-visual yang sama (hasil build) dan tidak lagi memilih elemen acak saat berpikir', () => {
  const plugin = readFileSync(join(AKAR, 'desktop/plugin.js'), 'utf8')
  const src = readFileSync(join(AKAR, 'server/agen-visual.js'), 'utf8').replace(/^export /gm, '').trim()
  assert.ok(plugin.includes(src), 'plugin.js tersinkron dengan server/agen-visual.js')
  assert.doesNotMatch(plugin, /kandidat\[AGEN\.tick % kandidat\.length\]/)
})

test('MCP menulis target ke _agen.json', () => {
  const mcp = readFileSync(join(AKAR, 'server/mcp.js'), 'utf8')
  assert.match(mcp, /tandaiAgen\(alat\.name, f, targetDariArgs\(alat\.name, /)
})
