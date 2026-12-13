import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPresentationDoc, projectDirection} from '../server/presentation.js'
import {creativeBrief} from '../server/creative-brief.js'
import {fastQa} from '../server/fast-qa.js'
import {readZip} from '../server/zip.js'
import {exportDocToPptx} from '../server/pptx.js'

const slides=[
  {type:'cover',eyebrow:'Bandung / 22 Mei',heading:'Festival Sela',body:'Satu hari untuk musik dan kebun kota.'},
  {type:'agenda',heading:'Tiga kegiatan utama',bullets:[
    {title:'Dengar',detail:'Simak sesi akustik.'},
    {title:'Rangkai',detail:'Kenali teknik tenun.'},
    {title:'Tanam',detail:'Tukar bibit untuk balkon.'}
  ]},
  {type:'chart',heading:'Kapasitas tiap area (orang)',body:'Panggung menampung separuh pengunjung.',chart:{
    type:'hbar',data:[{label:'Panggung',value:180},{label:'Lokakarya',value:120},{label:'Kebun',value:60}]
  }},
  {type:'closing',eyebrow:'Pendaftaran',heading:'Pilih sesi pertamamu',body:'Pesan lewat @sela.contoh sebelum 18 Mei 2027.'}
]
const make=(dir,extra={})=>buildPresentationDoc({judul:'Festival Sela',deckStyle:{direction:dir},slides,...extra}).doc
const shape=ab=>ab.elemen.map(e=>[e.tipe,e.x,e.y,e.w,e.h])
const texts=ab=>ab.elemen.filter(e=>e.tipe==='teks').map(e=>e.teks).join(' ')

test('Explicit art, position, typography and color rules override model suggestions',()=>{
  const raw={composition:{motif:'bloom',placement:'right',energy:9,typeface:'sans',ink:'#121121',paper:'#fffddd',accent:'#0099ff'}}
  const direction=projectDirection('Anyaman di studio. Motif di kiri, pakai serif. Sampul terang.',raw)
  assert.equal(direction.motif,'weave')
  assert.equal(direction.placement,'left')
  assert.equal(direction.typeface,'serif')
  assert.equal(direction.energy,1)
  assert.equal(direction.tone,'light')
  const doc=make(direction)
  assert.equal(doc.tokens.colors.accent,'#0099FF')
  assert.equal(doc.tokens.fonts.display,'Georgia')
  assert.equal(doc.artboards[0].bg,'#FFFDDD')
  assert.equal(projectDirection('Hanya teks',raw).motif,'none')
  const locked=make(projectDirection('Gunakan tema forest-terracotta',raw,{lockPalette:true}),{tema:'forest-terracotta'})
  assert.equal(locked.artboards[1].vizTheme.accent,'#C85A32')
  assert.equal(projectDirection('Tanpa ornamen',raw).motif,'none')
  const unsafe=make({...direction,ink:'#FFFFFE',paper:'#FFFFFF',accent:'url(secret)',raw:'untrusted'})
  assert.ok(!JSON.stringify(unsafe).includes('secret'))
  assert.ok(!JSON.stringify(unsafe).includes('untrusted'))
  assert.notEqual(unsafe.artboards[1].vizTheme.text,'#FFFFFE')
})

test('Direction is deterministic, content-safe, and does not require a fixed template or a bitmap',()=>{
  const covers=new Set(), agenda=new Set(), charts=new Set(), endings=new Set()
  for (const ukuran of ['slide-4x3','slide-16x9']) for(const motif of ['wave','weave','bloom','terrain','fold','none']) {
    for(const placement of ['base','left','right']){
      const d={motif,placement,typeface:'serif',energy:placement==='base' ? .87 : .18}
      const doc=make(d,{ukuran})
      assert.deepEqual(doc,make(d,{ukuran}))
      assert.deepEqual(fastQa(doc).masalah,[],JSON.stringify(d))
      const [cover,program,chart,end]=doc.artboards
      assert.equal(doc.artboards.length,4)
      assert.equal(new Set(doc.artboards.flatMap(ab=>ab.elemen.map(e=>e.id))).size,doc.artboards.flatMap(ab=>ab.elemen).length)
      if(motif==='none')assert.equal(cover.elemen.some(e=>e.tipe!=='teks'),false)
      assert.match(texts(cover),/Festival Sela/)
      for (const point of slides[1].bullets) for(const word of [point.title,point.detail])assert.ok(texts(program).includes(word))
      assert.match(texts(end),/@sela.contoh sebelum 18 Mei 2027/)
      assert.match(texts(chart),/orang/)
      for(const v of [180,120,60])assert.ok(texts(chart).includes(String(v)))
      const widths=chart.elemen.filter(e=>e.nama?.startsWith('Bar ')).map(e=>e.w)
      assert.equal(widths.length,3)
      assert.ok(Math.abs(widths[0]-widths[2]*3)<=2 && Math.abs(widths[1]-widths[2]*2)<=2)
      if(ukuran==='slide-16x9'){
        for (const [set,ab] of [[covers,cover],[agenda,program],[charts,chart],[endings,end]]) set.add(JSON.stringify(shape(ab)))
      }
    }
  }
  assert.ok(covers.size>=10 && agenda.size>=3 && charts.size>=3 && endings.size>=3)
})

test('Illustration layers remain native DrawingML paths, and dense charts use the standard layout',()=>{
  const dir=projectDirection('Motif gelombang di bagian bawah, sampul gelap.')
  const doc=make(dir)
  const files=readZip(exportDocToPptx(doc))
  const cover=files.get('ppt/slides/slide1.xml').toString()
  assert.match(cover,/<a:custGeom>/)
  assert.match(cover,/Festival Sela/)
  assert.doesNotMatch(cover,/<p:pic>/)
  const dense={...slides[2],bullets:['Pertahankan seluruh rincian','Sediakan dua pintu masuk']}
  const data=make(dir,{slides:[dense]})
  assert.equal(data.meta.direction.compositions[0],'chart')
  for(const s of dense.bullets) assert.ok(texts(data.artboards[0]).includes(s))
  assert.ok(creativeBrief('Presentasi 10 slide',{deck:true,pages:10}).sequence.every(Boolean))
})

test('A repeated page structure varies without changing content order',()=>{
  const plan=make(projectDirection('Pameran tenun kontemporer'),{slides:[slides[0],slides[1],{...slides[1],heading:'Susunan acara'},slides[3]]})
  const layouts=plan.meta.direction.compositions
  assert.notEqual(layouts[1],layouts[2])
  for(const ab of plan.artboards.slice(1,3)){
    const body=texts(ab)
    assert.ok(body.indexOf('Dengar')<body.indexOf('Rangkai') && body.indexOf('Rangkai')<body.indexOf('Tanam'))
  }
})
