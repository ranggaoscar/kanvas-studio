import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCatalog, catalogCopy, containProduct, inspectProduct, productOpening } from '../server/product.js'
import { createFromReference, composeReference, referenceFormat, readReferencePlan } from '../server/reference.js'
import { creativeBrief, industryDirection } from '../server/creative-brief.js'
import { chooseProposal } from '../server/creative-composition.js'
import { fastQa } from '../server/fast-qa.js'
import { readZip } from '../server/zip.js'
import { exportDocToPptx } from '../server/pptx.js'
import { readFileSync } from 'node:fs'

const bytes=readFileSync(new URL('../assets/banner.png',import.meta.url))
const info=inspectProduct(bytes,'demo.png')
const photo={src:'gambar/uploads/photo.png',aspect:info.aspect,name:'demo.png'}
test('PowerPoint embeds each repeated raster once but preserves independent SVG frames',()=>{
  const jpeg='data:image/png;base64,'+bytes.toString('base64')
  const svg='data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64')
  const doc={versi:1,judul:'Photo',artboards:[0,1].map(i=>({id:'a'+i,w:1920,h:1080,bg:'#fff',
    elemen:[jpeg,svg].map((src,k)=>({tipe:'gambar',id:'img'+i+k,x:50+k*700,y:100,w:600,h:350,src}))}))}
  const zip=readZip(exportDocToPptx(doc))
  const media=[...zip.keys()].filter(n=>n.startsWith('ppt/media/'))
  assert.equal(media.filter(n=>n.endsWith('.svg')).length,2)
  assert.equal(media.filter(n=>n.endsWith('.png')).length,1)
  assert.deepEqual(zip.get(media.find(n=>n.endsWith('.png'))),bytes)
})
const plan={title:'Calacatta',style:{paper:'#FCEEDD',ink:'#12283A',accent:'#9A3321',secondary:'#BAA383',
  composition:'Portrait',texture:'Mineral',typography:'Serif',hierarchy:'Headline'},
  pages:[{background:'paper',nodes:[
    {kind:'rect',paint:'ink',box:[29,300,600,45]},
    {kind:'text',role:'title',text:'Calacatta',size:120,font:'serif',box:[40,85,820,215],paint:'ink'},
    {kind:'text',role:'detail',text:'15 Juni',size:36,font:'sans',box:[60,820,450,50],paint:'ink'}
  ]}]}

test('Industry inference separates product photos, sales decisions and performance reports',()=>{
  const domain=prompt=>creativeBrief(prompt,{deck:true,pages:3}).domain
  assert.equal(domain('Laporan omzet gerai marmer'),'report')
  assert.equal(domain('Presentasi material untuk arsitek'),'material')
  assert.equal(domain('Menu roti untuk mitra'),'dining')
  assert.equal(domain('Aplikasi untuk investor'),'technology')
  assert.equal(domain('Rencana menuju puncak'),'editorial')
  assert.match(industryDirection('report',4).roles.at(-1),/decision/)
})

test('Product layouts preserve the source, aspect ratio and separate text slots',()=>{
  for(const aspect of [.4,1,2.7]) for(const kind of ['A','B','C']) for(const deck of [true,false]){
    const format=referenceFormat(deck?'1 slide':'poster')
    const variant=productOpening(readReferencePlan(JSON.stringify(plan),format),format,kind,aspect)
    const doc=composeReference(variant,format,{...photo,aspect})
    const {elemen}=doc.artboards[0]
    const image=elemen.find(e=>e.tipe==='gambar')
    assert.ok(Math.abs(image.w/image.h-aspect)<.0001)
    assert.equal(image.src,photo.src)
    assert.deepEqual(fastQa(doc).masalah,[])
    for(const t of elemen.filter(e=>e.tipe==='teks')){
      assert.ok(t.x>=image.x+image.w || t.y>=image.y+image.h || t.x+t.w<=image.x || t.y+t.slotHeight<=image.y)
    }
  }
  assert.throws(()=>containProduct({...photo,src:'../test.png'},{}))
  assert.throws(()=>inspectProduct(bytes,'wrong.jpg'))
  assert.throws(()=>inspectProduct(Buffer.from('oops'),'wrong.png'))
})

test('Catalog enforces order, labels, photo reuse and notes',()=>{
  const items=Array.from({length:6},(_,i)=>({...photo,name:'Batu '+i+'.png',aspect:i%2?2:.8}))
  const input=catalogCopy('Batu Alam\nCTA: Pilih sampel',items)
  const doc=buildCatalog({...input,...industryDirection('material')})
  assert.equal(doc.artboards.length,8)
  assert.equal(doc.artboards.at(-1).elemen.filter(e=>e.tipe==='gambar').length,6)
  assert.deepEqual(fastQa(doc).masalah,[])
  assert.throws(()=>catalogCopy('Batu Alam\nSatu nama',items),/satu baris/)
})

test('Product feedback receives pixels, never source paths, and cannot hide the product',async()=>{
  const result=await createFromReference({prompt:'Poster Calacatta',url:'data:image/jpeg;base64,/9j/2Q==',compare:true,product:photo,
    complete:async (messages,step)=>{
      assert.ok(!JSON.stringify(messages).includes(photo.src))
      if(step==='design')return JSON.stringify(plan)
      return JSON.stringify({candidate:'A',ratings:{A:Array(7).fill(10),B:Array(7).fill(8),C:Array(7).fill(8)},
        critique:'Move product',patches:[{id:'product',box:[1,1,1,1]}]})
    },
    render:async doc=>{
      assert.ok(doc.artboards.every(ab=>ab.elemen.some(el=>el.src===photo.src)))
      return {content:[{type:'text',text:JSON.stringify({pages:doc.artboards.length,score:96,issues:[],suggestions:[],metrics:doc.artboards.map(a=>({id:a.id,skor:96,issues:0}))})},
      {type:'image',mimeType:'image/jpeg',data:'/9j/2Q=='}]}
    }
  })
  assert.equal(result.report.status,'rejected')
  assert.ok(result.doc.meta.studies.every(a=>a.elemen.some(e=>e.src===photo.src)))
})

test('Preference is route-based and cannot override large differences or blockers',()=>{
  const options=['B','C','A'].map((route,i)=>({key:'ABC'[i],route,plan}))
  const qa={metrics:options.map(o=>({id:o.key,issues:0,skor:94}))}
  const answer={candidate:'A',ratings:{A:Array(7).fill(9),B:Array(7).fill(8.8),C:Array(7).fill(7)}}
  assert.equal(chooseProposal(options,qa,answer,'C').winner,'B')
  assert.equal(chooseProposal(options,qa,answer,'A').winner,'A')
  qa.metrics[1].issues=1
  assert.equal(chooseProposal(options,qa,answer,'C').winner,'A')
})
