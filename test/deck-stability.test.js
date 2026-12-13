import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPresentationDoc,coverVariant,projectDirection} from '../server/presentation.js'
import {exportDocToPptx} from '../server/pptx.js'
import {readZip} from '../server/zip.js'

// 2 × 3 image with distinct bands at the two vulnerable edges.
const portrait='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEklEQVR4nGP4z8Dwn4EBTMBpAD7WBft21Y2BAAAAAElFTkSuQmCC'
test('A vertical runner survives all cover swaps and PPTX, including extreme focus',()=>{
  const shot={imageSrc:portrait,imageAspect:2/3,protectSubject:true,imageFocus:{x:1,y:1}}
  const {doc}=buildPresentationDoc({judul:'Sprint',slides:[
    {...shot,type:'cover',heading:'Pijar Sprint',photoLayout:'panorama'},
    {...shot,type:'split',heading:'Seragam',bullets:['Lengan reflektif']},
    {...shot,type:'showcase',heading:'Berlari di malam hari',body:'Aksen diagonal'}
  ]})
  const review=doc.meta.coverReview
  assert.equal(review.candidates.length,3)
  for(const c of review.candidates) {
    const page=coverVariant(doc.artboards[0],review,c.name)
    const image=page.elemen.find(e=>e.tipe==='gambar')
    assert.ok(Math.abs(image.w/image.h-2/3)<.002)
    assert.equal(c.retained,100)
    const artboards=[page,...doc.artboards.slice(1)]
    const zip=readZip(exportDocToPptx({...doc,artboards}))
    for(const [i,art] of artboards.entries()) {
      assert.equal(art.elemen.find(e=>e.tipe==='gambar').fit,'contain')
      const xml=zip.get('ppt/slides/slide'+(i+1)+'.xml').toString()
      assert.match(xml,/<p:pic>/)
      assert.doesNotMatch(xml,/<a:srcRect [^>]+>/)
    }
  }
})

test('Page cues survive contact panels without leaking into copy and honor text-only mode',()=>{
  const slides=[
    {type:'cover',heading:'Pasar Langit',artCue:'balon udara',illustration:false},
    {type:'closing',heading:'Daftar',contact:'24 Juli 2027 · Bandung',artCue:'pesawat kertas'}
  ]
  for (const instruction of ['Gelombang di kiri','Motif di bawah','Hanya teks']) {
    const {doc}=buildPresentationDoc({judul:'Festival',deckStyle:{direction:projectDirection(instruction)},slides})
    for(const [i,page] of doc.artboards.entries()){
      assert.equal(page.elemen.some(e=>e.nama?.toLowerCase()===slides[i].artCue),instruction!=='Hanya teks')
      assert.ok(page.elemen.every(e=>!e.teks?.toLowerCase().includes(slides[i].artCue)))
    }
    assert.ok(doc.artboards[1].elemen.some(e=>e.teks?.includes('Bandung')))
  }
})

test('The fifth chart annotation and a complete closing sentence reach editable PowerPoint',()=>{
  const closing='Serahkan rencana dalam 7 hari kerja — Kepala Cabang Simpang Lima menyerahkan kepada direksi rencana satu halaman untuk menutup selisih Rp23 juta, dengan tanggal evaluasi yang jelas.'
  const unit='% of resolved tickets'
  const {doc}=buildPresentationDoc({judul:'Review',deckStyle:{direction:projectDirection('Editorial')},slides:[
    {type:'chart',heading:'Resolved ('+unit+')',chart:{type:'bar',data:[{label:'Apr',value:75},{label:'May',value:85}]},
      bullets:['First','Second','Third','Fourth','Retain this fifth fact']},
    {type:'closing',heading:'Tindak lanjut',body:closing}
  ]})
  const zip=readZip(exportDocToPptx(doc))
  for(const [i,part] of [[1,unit],[1,'Retain this fifth fact'],[2,closing]]) {
    assert.ok(zip.get('ppt/slides/slide'+i+'.xml').toString().replace(/<[^>]*>/g,'').includes(part),part)
  }
})
