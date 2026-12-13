import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPresentationDoc, projectDirection,readSketch} from '../server/presentation.js'
import {proofDeck,proposeRepairs,improvedProof} from '../server/deck-proof.js'
import {exportDocToPptx} from '../server/pptx.js'
import {readZip} from '../server/zip.js'
import {fastQa} from '../server/fast-qa.js'

const kite={subject:'layang-layang',layers:[
  ['ink','poly',8,35,50,4,92,35,50,86],
  ['accent','poly',50,4,92,35,50,86],
  ['paper','box',19,34,62,2],
  ['ink','curve',50,85,28,92,44,96,68,91,48,100,29,91,50,85]
]}
const opening={type:'cover',heading:'Hari layang-layang',sketches:[kite]}
const agenda={type:'agenda',heading:'Tiga pengalaman',bullets:[
  {title:'Dengar',detail:'Duduk dekat panggung akustik.'},
  {title:'Rangkai',detail:'Kenali cara menenun kain.'},
  {title:'Tanam',detail:'Tukar bibit untuk balkon.'}
]}
const brand={id:'pijar',colors:{background:'#F8F1E5',text:'#142539',accent:'#B43F1E'},fonts:{display:'Georgia',body:'Arial',mono:'Consolas'}}
const direction=projectDirection('Motif gelombang, sampul gelap dan judul sans serif')
const args={judul:'Pijar',slides:[opening,agenda],tema:'obsidian-lime',brand,deckStyle:{direction,proofLayouts:true}}

test('Custom art and point-specific illustrations follow the selected kit, remain editable and never replace copy',()=>{
  const {doc}=buildPresentationDoc(args)
  assert.equal(doc.brand,'pijar')
  assert.equal(doc.tokens.colors.accent,brand.colors.accent)
  assert.equal(doc.tokens.colors.bg,brand.colors.background)
  assert.equal(doc.tokens.fonts.display,'Georgia')
  const [first,body]=doc.artboards
  for(const page of doc.artboards){
    assert.equal(page.bg,brand.colors.background)
    assert.equal(page.vizTheme.accent,brand.colors.accent)
    for(const e of page.elemen.filter(e=>e.tipe==='teks'))assert.ok(Object.values(brand.fonts).includes(e.font))
  }
  assert.ok(first.elemen.some(e=>e.nama==='layang layang 2' && e.fill===brand.colors.accent))
  for(const key of ['Badan gitar','Gulungan','Tangkai'])assert.ok(body.elemen.some(e=>e.nama===key))
  assert.equal(doc.meta.layoutTrials.length,1)
  assert.ok(!JSON.stringify(doc.meta.layoutTrials).includes('akustik'))
  assert.deepEqual(fastQa(doc).masalah,[])
  const files=readZip(exportDocToPptx(doc))
  assert.ok(![...files.keys()].some(k=>k.startsWith('ppt/media/')))
  const slide=files.get('ppt/slides/slide2.xml').toString()
  assert.match(slide,/<a:custGeom>/)
  assert.match(slide,/B43F1E/)
  for(const point of agenda.bullets)assert.ok(slide.includes(point.title))
})

test('Ignore arbitrary paths, code, ungrounded objects and excessive geometry',()=>{
  const read=layers=>readSketch({...kite,layers},opening.heading)
  assert.equal(readSketch(kite,'Belajar memasak'),null)
  for(const layer of [
    ['ink','path','<script>',1,2,3],['#123456','oval',1,2,3,4],['ink','oval',1,1,100,60],
    ['accent','curve',0,1,3,4,55,66],['ink','box',-1,1,3,4],['ink','poly',0,100,50,50,NaN,2]
  ])assert.equal(read([kite.layers[0],layer]),null)
  assert.equal(read(Array(11).fill(kite.layers[0])),null)
  const d=buildPresentationDoc({...args,deckStyle:{direction:projectDirection('Hanya teks')}}).doc
  assert.ok(!d.artboards.flatMap(a=>a.elemen).some(e=>e.tipe==='path'||e.tipe==='elips'))
  const unmatched={...agenda,bullets:[agenda.bullets[0],{title:'Bincang',detail:'Sesi diskusi'}]}
  const dense=buildPresentationDoc({...args,slides:[opening,unmatched]}).doc
  assert.ok(!dense.artboards[1].elemen.some(e=>e.nama==='Badan gitar'))
  assert.ok(dense.artboards[1].elemen.some(e=>e.teks==='Bincang'))
})

test('Proofs honor nested locks, protect source copy and accept only measured improvements',()=>{
  const board={id:'a',w:600,h:360,bg:'#FFFFFF',elemen:[
    {tipe:'grup',id:'box',x:0,y:0,w:500,h:200,kunci:true,fill:'#FFFFFF'},
    {tipe:'teks',id:'locked',induk:'box',x:10,y:10,w:300,ukuran:30,warna:'#EEEEEE',teks:'Jangan ubah'},
    {tipe:'teks',id:'note',x:20,y:240,w:300,ukuran:38,warna:'#EEEEEE',teks:'Semua harga',slotHeight:44}
  ]}
  const input=structuredClone(board)
  assert.equal(proofDeck({artboards:[input]}),1)
  assert.equal(input.elemen[1].warna,'#EEEEEE')
  assert.notEqual(input.elemen[2].warna,'#EEEEEE')
  const before=[{id:'a',skor:60,issues:2,repairs:[
    {id:'locked',background:'#FFFFFF'},{id:'note',background:'#FFFFFF'},{id:'note',size:28},
    {id:'note',size:1,teks:'diubah'}]}]
  const {changes,pages}=proposeRepairs([board],before)
  assert.equal(changes[0].count,1)
  assert.deepEqual(pages[0].elemen[1],board.elemen[1])
  assert.equal(board.elemen[2].ukuran,38)
  assert.equal(pages[0].elemen[2].teks,'Semua harga')
  assert.equal(pages[0].elemen[2].ukuran,28)
  assert.equal(improvedProof(before,[{id:'a',skor:99,issues:0}],changes),true)
  assert.equal(improvedProof(before,[{id:'a',skor:59,issues:0}],changes),false)
  assert.equal(improvedProof(before,[{id:'b',skor:99,issues:0}],changes),false)
  assert.equal(improvedProof(before,[{id:'a',skor:99,issues:1}],changes),false)
})
