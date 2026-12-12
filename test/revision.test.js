import test from 'node:test'
import assert from 'node:assert/strict'
import { reviseDesign } from '../server/revision.js'
import { buildCampaignDoc } from '../server/campaign.js'
import { buildPresentationDoc } from '../server/presentation.js'
import { planInstant } from '../server/instant.js'
import { fastQa } from '../server/fast-qa.js'
import { exportDocToPptx } from '../server/pptx.js'
import { readZip } from '../server/zip.js'

const poster = (layout = 'explore', extra = {}) => buildCampaignDoc({
  judul: 'Pasar Rupa', headline: 'Pasar Rupa', subhead: 'Seni dan kriya',
  details: '12 April 2027, Bandung', cta: 'Masuk gratis', layout, ...extra
}).doc
const title = ab => ab.elemen.find(e => e.nama === 'judul')
const edit = (doc, prompt, args = {}) => reviseDesign(doc, { prompt, artboard: doc.artboards[0].id, ...args })

test('Three new compositions fit portrait, story, square and A4, including vector PPTX', () => {
  const doc = poster('explore', { formats: ['ig-feed','ig-square','a4','ig-story'] })
  assert.equal(doc.artboards.length, 12)
  assert.deepEqual(fastQa(doc).masalah, [])
  assert.deepEqual(doc.artboards.slice(0,3).map(a => a.meta.poster.composition), ['botani','orbit','bauhaus'])
  const zip = readZip(exportDocToPptx(poster()))
  for (const n of [1,2,3]) assert.match(zip.get('ppt/slides/slide'+n+'.xml').toString(), /a:custGeom/)
})

test('A compound edit targets only poster 2, follow-up remembers its title', () => {
  const doc = poster()
  const original = structuredClone(doc)
  const one = edit(doc, 'Poster 2, ganti judul jadi “Bulan Baru” lalu kecilkan judul 20%')
  const ab = one.doc.artboards[1]
  assert.deepEqual(doc, original)
  assert.equal(one.artboard, ab.id)
  assert.equal(title(ab).teks, 'Bulan Baru')
  assert.deepEqual(one.doc.artboards[0], doc.artboards[0])
  assert.deepEqual(one.doc.artboards[2], doc.artboards[2])
  const two = edit(one.doc, 'sedikit lagi', { artboard: one.artboard, previous: one.context })
  assert.ok(title(two.doc.artboards[1]).ukuran < title(ab).ukuran)
  assert.throws(() => edit(two.doc, 'lagi', { previous: two.context }))
  assert.throws(() => edit(doc, 'ubah judul jadi Senja lalu luncurkan kampanye'))
  assert.deepEqual(doc, original)
})

test('New art directions keep current copy, image and CTA, even after reopening a classic poster', () => {
  const doc = poster('concepts', { imageSrc: 'gambar/foto.jpg' })
  delete doc.artboards[0].meta
  const edited = edit(doc,'Ganti CTA jadi "Booking sekarang"').doc
  const result = edit(edited,'Coba versi Orbit')
  assert.equal(result.doc.artboards.length, 4)
  assert.deepEqual(result.doc.artboards.slice(0,3), edited.artboards)
  const added = result.doc.artboards.at(-1)
  assert.ok(added.elemen.some(e => e.teks === 'Booking sekarang'))
  assert.ok(added.elemen.some(e => e.src === 'gambar/foto.jpg'))
  assert.deepEqual(fastQa(result.doc).masalah, [])
})

test('Protected descendants, unrecognized requests, missing pages and invalid sizing fail without mutation', () => {
  const doc = poster()
  const ab = doc.artboards[0], heading = title(ab)
  ab.elemen.unshift({ id: 'lock', tipe: 'grup', kunci: true })
  heading.induk = 'lock'
  const original = structuredClone(doc)
  assert.throws(() => edit(doc, 'ganti judul jadi Hai'), /kunci/i)
  assert.throws(() => edit(doc, 'buat lebih kecil', { selection: [heading.id] }), /kunci/i)
  assert.throws(() => edit(doc, 'ubah judul poster 99 jadi Tes'))
  assert.throws(() => edit(doc, 'jangan ubah judul jadi Halo'))
  assert.throws(() => edit(doc, 'buatkan laporan baru'))
  assert.throws(() => edit(doc, 'poster 2 besarkan judul 500%'))
  assert.deepEqual(doc, original)
})

test('Natural page references, quoted copy, follow-up alignment and mood changes stay scoped', () => {
  const doc = poster()
  const renamed = edit(doc, 'Tolong ganti judul di poster 3 jadi “Kopi lalu Kue” lalu rata tengah')
  assert.equal(title(renamed.doc.artboards[2]).teks, 'Kopi lalu Kue')
  assert.equal(title(renamed.doc.artboards[2]).rata, 'tengah')
  assert.deepEqual(renamed.doc.artboards[1],doc.artboards[1])
  const next = edit(renamed.doc, 'yang kedua buat lebih elegan')
  assert.equal(next.doc.artboards[1].bg, '#111A26')
  assert.equal(title(next.doc.artboards[1]).font, 'Georgia')
  assert.deepEqual(next.doc.artboards[0],doc.artboards[0])
  const again = edit(next.doc, 'Ganti teks “Kopi lalu Kue” jadi “Pagi”', { artboard: next.doc.artboards[2].id })
  assert.equal(title(again.doc.artboards[2]).teks,'Pagi')
})

test('Image and brand survive variations and the source stays independent', () => {
  const doc = poster('explore', {imageSrc:'gambar/file.png',brand:{
    id:'contoh', name:'Contoh', fonts:{display:'Arial',body:'Georgia',mono:'Consolas'},
    colors:{background:'#FEFBF2',text:'#1A1418',accent:'#AC1111'},logos:[{src:'gambar/logo.png'}]
  }})
  const result = edit(doc,'Tambahkan 3 konsep baru')
  assert.equal(result.doc.artboards.length,6)
  assert.equal(new Set(result.doc.artboards.map(a=>a.meta.poster.composition)).size,6)
  for (const ab of result.doc.artboards) {
    assert.ok(ab.elemen.some(e=>e.src==='gambar/file.png'))
    assert.ok(ab.elemen.some(e=>e.src==='gambar/logo.png'))
    assert.ok(ab.elemen.some(e=>e.teks?.includes('Contoh')))
  }
  assert.deepEqual(fastQa(result.doc).masalah, [])
})

test('Multi-page palette and copy changes preserve chart data, selection and notes', () => {
  const { args } = planInstant({mode:'deck', prompt:'Bulan,Unit\nJan,42\nFeb,81\nMar,120'})
  const doc = buildPresentationDoc(args).doc
  const result = edit(doc,'Semua slide, ubah aksen jadi ungu')
  assert.notDeepEqual(result.doc.artboards[0],doc.artboards[0])
  for (const [i,ab] of result.doc.artboards.entries()) {
    assert.equal(ab.catatan, doc.artboards[i].catatan)
    assert.deepEqual(ab.elemen.map(e=>e.teks),doc.artboards[i].elemen.map(e=>e.teks))
  }
  const renamed = edit(doc,'Slide 2, ubah judul jadi "Kinerja kuartal ini"')
  assert.ok(renamed.doc.artboards[1].elemen.some(e => e.teks === 'Kinerja kuartal ini'))
  const file = poster()
  const cta = file.artboards[0].elemen.find(e => e.nama === 'CTA')
  const selected = edit(file, 'buat lebih kecil', { selection: [cta.id] })
  assert.ok(selected.doc.artboards[0].elemen.find(e=>e.id===cta.id).ukuran < cta.ukuran)
  assert.deepEqual(title(selected.doc.artboards[0]), title(file.artboards[0]))
})

test('A second accent edit retints illustrated covers and readable outline numbers', () => {
  const { args } = planInstant({mode:'deck', prompt:'Festival Botani\nLokasi: Taman\nAcara: Pameran'})
  const { doc } = buildPresentationDoc(args)
  const first = edit(doc, 'Semua slide, ubah aksen jadi oranye').doc
  const next = edit(first, 'Semua slide, ubah aksen jadi ungu').doc
  for (const draft of [first, next]) {
    const [cover, outline] = draft.artboards
    assert.equal(cover.elemen.find(e => e.nama === 'Mahkota bunga').fill, cover.vizTheme.accent)
    assert.equal(outline.elemen.find(e => e.teks === '01').warna, outline.vizTheme.accentInk)
  }
})
