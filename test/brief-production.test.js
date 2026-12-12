import assert from 'node:assert/strict'
import test from 'node:test'
import { creativeBrief,checkCopy } from '../server/creative-brief.js'
import { checkBrief } from '../server/brief-check.js'
import { buildPresentationDoc } from '../server/presentation.js'
import { exportDocToPptx } from '../server/pptx.js'

const copy=teks=>({artboards:[{elemen:[{tipe:'teks',teks}]}]})
const extract=prompt=>creativeBrief(prompt,{pages:6,deck:true})
test('Production brief checks preserve numeric boundaries and actual content',()=>{
  const brief=extract('Rapat Q2 2026, 4 slide 16:9')
  assert.deepEqual(brief.facts,['2','2026'])
  assert.deepEqual(checkCopy(copy('Rapat Q2 2026'),brief),[])
  assert.deepEqual(checkCopy(copy('Rapat Q2 2025'),brief),['2026'])
  assert.deepEqual(checkCopy(copy('Biaya Rp 45.000'),extract('Poster 4:5 1080×1350. Biaya Rp45.000')),[])
  assert.deepEqual(checkCopy(copy('Rp45.000.000'),extract('Tiket Rp45.000')),['Rp45.000'])
  assert.deepEqual(checkCopy(copy('Tiket Rp55.000'),extract('Tiket Rp45.000')),['Rp45.000'])
  assert.deepEqual(extract('6 slide 16:9. Urutan yang diinginkan: 1 buka, 2 uap, 3 awan, 4 hujan, 5 diagram, 6 kuis dengan 3 opsi.').facts,['3'])
  assert.deepEqual(extract('Poster A4 skor 1:1 pukul 13:00, 24 kursi, 95%').facts,['1:1','13:00','24','95%'])
})

test('Brief QA reacts to changed artboards and repaired content separately from visual quality',()=>{
  const doc=copy('Rapat')
  assert.deepEqual(checkBrief(doc),[])
  doc.meta={brief:{pages:2,facts:['50%'],unitWarnings:['Slide 1 perlu dicek satuan grafiknya.']}}
  assert.equal(checkBrief(doc).length,3)
  doc.artboards.push(copy('50%').artboards[0])
  doc.artboards[0].elemen[0].teks='Penjualan (juta rupiah)'
  assert.deepEqual(checkBrief(doc),[])
})

test('Artwork follows the topic, yields to photos and remains editable on export',()=>{
  for(const [judul,subject] of [['Kelas sablon','Rakel'],['Putar Pakai','Wadah makan'],['Siklus air','Hujan'],['Konser akustik','Piringan']]){
    const make=options=>buildPresentationDoc({judul,slides:[{type:'cover',heading:judul,...options},
      {type:'split',heading:'Fokus',body:'Pokok bahasan'}]}).doc
    const doc=make({})
    const art=doc.artboards[0].elemen.find(e=>e.nama===subject)
    assert.ok(art && ['elips','path'].includes(art.tipe))
    assert.ok(!JSON.stringify(doc).includes('Key evidence or visual focus'))
    assert.ok(!make({imageSrc:'foto.png'}).artboards[0].elemen.some(e=>e.nama===subject))
    assert.ok(!make({reserveCover:true}).artboards[0].elemen.some(e=>e.nama===subject))
    assert.equal(exportDocToPptx(doc).subarray(0,2).toString(),'PK')
  }
})
