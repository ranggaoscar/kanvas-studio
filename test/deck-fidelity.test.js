import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPresentationDoc,buildReportFromSheets} from '../server/presentation.js'
import {sheetsFromDoc} from '../server/xlsx.js'
import {readZip} from '../server/zip.js'
import {exportDocToPptx} from '../server/pptx.js'
import {DECK_THEMES} from '../server/design-intelligence.js'
import {buildDataVizElement} from '../server/dataviz.js'
import {formatChartValue} from '../server/chart-label.js'
import {creativeBrief} from '../server/creative-brief.js'
import {checkBrief,checkCopy} from '../server/brief-check.js'
import {fastQa} from '../server/fast-qa.js'
import {terapkanOps} from '../server/ops.js'

const xmlOf=doc=>[...readZip(exportDocToPptx(doc))].filter(([name])=>/^ppt\/slides\/slide\d+\.xml$/.test(name)).map(([,v])=>v.toString())
const words=ab=>ab.elemen.filter(e=>e.tipe==='teks' && !e.sembunyi).map(e=>e.teks).join(' ')
const docWithText=(...lines)=>({versi:1,artboards:[{id:'a',w:1920,h:1080,bg:'#ffffff',elemen:lines.map((teks,i)=>({
  tipe:'teks',id:'t'+i,teks,x:64,y:80+i*100,w:1400,font:'Arial',ukuran:40,warna:'#142133'
}))}]})

test('Production audit: structured details and decision titles are present on canvas and in the editable PPTX',()=>{
  const bullets=[{title:'Lokasi',detail:'Ruang Anyam, Bandung'},{judul:'Kuota',detail:'24 kursi'}]
  const {doc}=buildPresentationDoc({judul:'Cetak Senja',slides:[
    {type:'narrative',heading:'Sabtu siang di Ruang Anyam',body:'Sabtu, 13 Maret 2027',bullets},
    {type:'quote',heading:'Prioritas pertama: Simpang Lima',quote:'Rp23 juta di bawah target',body:'Cek jumlah pesanan'},
    {type:'agenda',heading:'Materi',bullets},
    {type:'chart',heading:'Ringkasan',chart:{type:'bar',data:[{label:'A',value:20},{label:'B',value:40}]},bullets},
    {type:'closing',heading:'Daftar',bullets}
  ]})
  const xml=xmlOf(doc)
  for (const [i,ab] of doc.artboards.entries()) {
    for(const rendered of [words(ab),xml[i]]){
      assert.doesNotMatch(rendered,/\[object Object\]/)
      for(const needle of i===1?['Prioritas pertama: Simpang Lima','Rp23 juta di bawah target','Cek jumlah pesanan']:['Ruang Anyam, Bandung','24 kursi'])assert.ok(rendered.includes(needle),needle)
    }
  }
  const damaged=docWithText('— [object Object]')
  assert.ok(fastQa(damaged).masalah.some(m=>m.includes('invalid generated text')))
  assert.ok(checkBrief(damaged).some(m=>m.includes('Teks rusak')))
  assert.throws(()=>buildPresentationDoc({slides:[{heading:'Salah',body:'[object Object]'}]}),/teks rusak/)
  assert.throws(()=>terapkanOps(docWithText('Teks valid'),[{op:'ubah',id:'t0',set:{teks:'[object Object]'}}]),/Invalid generated text/)
})

test('Convert slide coordinates to hundredths of a point exactly once for text, tracking and line spacing',()=>{
  const doc=docWithText('KirimRapi')
  Object.assign(doc.artboards[0].elemen[0],{spasi:2,lh:1.2})
  const [slide]=xmlOf(doc)
  assert.match(slide,/sz="2000"/)
  assert.match(slide,/spc="100"/)
  assert.match(slide,/<a:spcPts val="2400"/)
  assert.doesNotMatch(slide,/spAutoFit/)
  doc.artboards[0].w=960
  doc.artboards[0].h=540
  doc.artboards[0].elemen[0].w=700
  assert.match(xmlOf(doc)[0],/sz="4000"/)
})

test('Rp amounts need corresponding scale, and quiz instructions are separate from evidence',()=>{
  const brief={facts:['98000000','Rp144.000.000','95%','895']}
  assert.deepEqual(checkCopy(docWithText('Penjualan (juta rupiah)','98','144','95%','895'),brief),[])
  assert.deepEqual(checkCopy(docWithText('98.000.000','Rp144 jt','95%','895'),brief),[])
  assert.deepEqual(checkCopy(docWithText('Penjualan','98','144','95%','895'),brief),brief.facts.slice(0,2))
  assert.deepEqual(checkCopy(docWithText('Penjualan (Rp juta)','98%','Rp144 juta','95%','895'),brief),['98000000'])
  assert.deepEqual(checkCopy(docWithText('Rp1,5 juta'),{facts:['Rp1.500.000']}),[])
  assert.deepEqual(creativeBrief('Kuis 1 soal tentang 3 cabang',{deck:true,pages:5}).facts,['3'])
})

test('A requested price and time change updates anchors without approving unrelated changes or deletions',()=>{
  const input=docWithText('Rp26.000','14.00–17.00 WIB','24 kursi')
  input.meta={brief:{pages:1,facts:['Rp26.000','14.00','17.00','24']},reference:{}}
  const editInstruction='Ubah harga menjadi Rp25.000. Jam selesai mundur satu jam.'
  const edits=[{op:'ubah',id:'t0',set:{teks:'Rp25.000'}},{op:'ubah',id:'t1',set:{teks:'14.00–18.00 WIB'}}]
  const {doc}=terapkanOps(input,edits,{editInstruction,auto_heal:true})
  assert.deepEqual(doc.meta.brief.facts,['Rp25.000','14.00','18.00','24'])
  assert.deepEqual(checkBrief(doc),[])
  assert.equal(input.meta.brief.facts[0],'Rp26.000')
  const unrelated=terapkanOps(input,edits,{editInstruction:'Ubah warna judul'}).doc
  assert.deepEqual(unrelated.meta.reference.missing,['Rp26.000','17.00'])
  assert.ok(checkBrief(terapkanOps(doc,[{op:'hapus',id:'t2'}],{editInstruction}).doc).length)
})

test('Explicit event revisions move the full date and leave an unrequested time change flagged',()=>{
  const input=docWithText('20 Februari 2027 · 09.00–12.00 WIB · @anyam.contoh')
  input.meta={brief:{facts:['20 Februari 2027','09.00–12.00 WIB','@anyam.contoh']}}
  const changes=[{op:'ubah',id:'t0',set:{teks:'27 Februari 2027 · 09:00–12:00 WIB · @anyam.contoh'}}]
  const {doc}=terapkanOps(input,changes,{editInstruction:'Pindahkan ke 27 Februari 2027.'})
  assert.equal(doc.meta.brief.facts[0],'27 Februari 2027')
  assert.deepEqual(checkBrief(doc),[])
  doc.artboards[0].elemen[0].teks='27 Februari 2027 · 08:00–12:00 WIB · @anyam.contoh'
  assert.match(checkBrief(doc).join(' '),/09.00/)
})

test('A long sponsor table retains whole cells in the editable PowerPoint',()=>{
  const facts=['Jenis dan jumlah perlengkapan untuk kelas berkapasitas 24 kursi.',
    'Kanal dan jadwal publikasi sebelum tenggat pendaftaran 10 Maret 2027.']
  const {doc}=buildPresentationDoc({judul:'Senja Mitra',slides:[{type:'table',heading:'Pilihan mitra',table:{
    columns:['Pilihan','Kebutuhan','Tindak lanjut'],rows:[['Alat','Sediakan tinta',facts[0]],['Promosi','Sebarkan informasi',facts[1]]]}}]})
  const xml=xmlOf(doc).join(' ')
  for(const fact of facts) {
    assert.ok(words(doc.artboards[0]).includes(fact))
    assert.ok(xml.includes(fact.split(' ').at(-2)))
  }
  assert.deepEqual(fastQa(doc).masalah,[])
})

test('Closing schedule uses distinct editable elements and keeps all event details in the presentation',()=>{
  const fields=['13 Maret 2027','13.00–16.00 WIB','Ruang Anyam, Bandung']
  const {doc}=buildPresentationDoc({judul:'Senja Mitra',slides:[{type:'closing',heading:'Dukung kelas Cetak Senja',
    body:'Pilih bentuk dukungan.',contact:fields.join(' · ')}]})
  const board=doc.artboards[0]
  for(const value of fields)assert.ok(board.elemen.some(e=>e.tipe==='teks' && e.teks===value))
  assert.ok(!board.elemen.some(e=>e.nama==='Closing section mark'))
  assert.deepEqual(fastQa(doc).masalah,[])
})

test('Chart labels keep scale and sign in both bar directions, and zero has no area',()=>{
  assert.equal(formatChartValue(208,'Rp jt'),'Rp208 jt')
  assert.equal(formatChartValue(208000000,'Rp'),'Rp208.000.000')
  assert.equal(formatChartValue(95,'%'),'95%')
  for (const type of ['bar','hbar']) {
    const chart=buildDataVizElement({type,largeLabels:true,unit:'Rp jt',w:1200,h:560,data:[
      {label:'A',value:8},{label:'B',value:-23},{label:'C',value:0}]})
    const obj=name=>chart.anak.find(e=>e.nama===name)
    const axis=obj('Zero baseline'),a=obj('Bar A'),b=obj('Bar B')
    assert.equal(obj('Bar C'),undefined)
    assert.ok(chart.anak.some(e=>e.teks==='-Rp23 jt'))
    assert.equal(type==='bar'?a.y+a.h:a.x,type==='bar'?axis.y:axis.x)
    assert.equal(type==='bar'?b.y:b.x+b.w,type==='bar'?axis.y:axis.x)
  }
})

test('Report formats currency for people and keeps the unformatted value for spreadsheet round trip',()=>{
  const {doc}=buildReportFromSheets([{name:'Rona',headers:['Cabang','Penjualan (Rp)'],rows:[['Dago',98000000],['Cikini',144000000]]}])
  const label=doc.artboards.flatMap(a=>a.elemen).find(e=>e.nominalRp===98000000)
  assert.equal(label.teks,'98.000.000')
  assert.equal(sheetsFromDoc(doc).some(s=>s.rows.some(r=>r.includes(98000000))),true)
  label.teks='Nilai berubah'
  assert.equal(sheetsFromDoc(doc).some(s=>s.rows.some(r=>r.includes('Nilai berubah'))),true)
})

test('Five themes across six professional slide structures preserve all heading and body anchors',()=>{
  for(const tema of Object.keys(DECK_THEMES)){
    const slides=[
      {type:'cover',heading:'Ruang Reka',body:'Renovasi interior'},
      {type:'narrative',heading:'Tiga tahapan',bullets:[{title:'Desain',detail:'Ruang rapat 40 m²'},'Produksi','Instalasi']},
      {type:'bento',heading:'Hasil kuartal',cards:['95%','Rp400 juta','895'].map((value,i)=>({value,label:['Capaian','Target','Pesanan'][i]}))},
      {type:'chart',heading:'Pelanggan aktif',chart:{type:'line',data:[{value:40,label:'Juli'},{value:64,label:'Agustus'},{value:96,label:'September'}]}},
      {type:'table',heading:'Biaya proyek',table:{columns:['Komponen','Anggaran'],rows:[['Desain','Rp6 juta'],['Total','Rp55 juta']]}},
      {type:'quote',heading:'Keputusan',quote:'Setujui prioritas Simpang Lima'}
    ]
    const {doc}=buildPresentationDoc({judul:'Ruang Reka',tema,slides})
    const xml=xmlOf(doc)
    assert.equal(xml.length,slides.length)
    const qa=fastQa(doc)
    assert.deepEqual(qa.masalah,[],tema+' '+JSON.stringify(qa.masalah))
    for(const [i,slide] of slides.entries()){
      for(const key of [slide.heading,['Renovasi interior','40 m²','Rp400 juta','40','Rp55 juta','Simpang Lima'][i]]){
        assert.ok(words(doc.artboards[i]).includes(key),key)
        assert.ok(xml[i].includes(key),key)
      }
    }
  }
})
