import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import plugin,{engine} from '../../desktop/plugin.js'
import { periksa } from '../../app/lint.js'

const wait = () => new Promise(resolve=>setTimeout(resolve,30))
const output=document.getElementById('result')
const verify=(ok,msg)=>{ if(!ok) throw Error(msg) }
async function run(){
  const pic=document.createElement('canvas')
  pic.width=pic.height=10
  const c=pic.getContext('2d')
  c.fillStyle='#101634'
  c.fillRect(0,0,10,10)
  const label={id:'label',tipe:'teks',ukuran:32,font:'Arial',tebal:700,x:50,y:100,w:650,teks:'Q3',warna:'#FFFFFF'}
  const ab={id:'a',x:0,y:0,w:760,h:420,bg:'#FFFFFF',nama:'Cover',elemen:[
    {id:'photo',tipe:'gambar',src:pic.toDataURL(),x:0,y:0,w:760,h:420},
    label,{...label,id:'value',teks:'Rp 550 jt',rata:'kanan'}
  ]}
  const seed={versi:1,judul:'Audit',artboards:[ab]}
  const mk=(i,n)=>({...ab,id:'page'+i,nama:'Pilihan '+i,elemen:[{...label,id:'el'+i,teks:n+'-'+i,warna:'#101634'}]})
  seed.meta={reference:{comparison:{winner:'A',ranked:true,table:['A','B','C'].map(key=>({key,route:key,issues:0,taste:85}))}},
    studies:[0,1,2].map(i=>mk(i,'Opening')),studyPages:[0,1,2].map(i=>[mk(i+3,'Body')])}
  const path='test.kanvas.json'
  let pane
  plugin.register({
    storage:{get:(k,fallback)=>k==='file'?path:fallback,set(){},remove(){}},
    files:{folders:async()=>[],list:async()=>({ok:true,entries:[{name:path}]}),
      stat:async()=>({ok:true,exists:true,mtimeMs:1}),
      readText:async(_,name)=>name===path?{ok:true,text:JSON.stringify(seed)}:{ok:false},
      writeText:async()=>({ok:true})},
    onDispose(){},setInterval(){},registerMany:list=>{pane=list.find(c=>c.id==='pane')}
  })
  createRoot(document.getElementById('app')).render(createElement(pane.render))
  const find=async selector=>{
    for(let i=0;i<90;i++){
      const el=document.querySelector(selector)
      if(el)return el
      await wait()
    }
    throw Error('Missing '+selector)
  }
  const qa=await find('.kv-qa')
  for(let i=0;i<80&&!qa.textContent.includes('100');i++)await wait()
  verify(qa.textContent.includes('100'),'False positives on actual dark photo: '+qa.textContent)
  const samples=new Map()
  await engine.sampleArtboard(ab,samples)
  const other={...ab,id:'b',elemen:[label]}
  await engine.sampleArtboard(other,samples)
  verify(samples.get('a\0label').ratio>10,'Expected high contrast over photo')
  const panel={...ab,id:'harvest',bg:'#F6C65E',elemen:[
    {id:'callout',tipe:'kotak',x:20,y:60,w:720,h:220,fill:'#23472C'},
    {id:'frame',tipe:'kotak',x:25,y:65,w:710,h:210,fill:'none',garis:{warna:'#F6C65E',tebal:2}},
    {...label,id:'share',warna:'#F6C65E',teks:'42%'},
    {...label,id:'note',warna:'#FFE3A1',y:175,teks:'Tomat paling banyak dipanen'}
  ]}
  await engine.sampleArtboard(panel,samples)
  verify(Math.abs(samples.get('harvest\0share').ratio-6.55)<.05,'Frame erased the panel')
  verify(Math.abs(samples.get('harvest\0note').ratio-8.34)<.05,'Wrong foreground sample')
  verify(samples.get('b\0label').ratio===1,'Same text ID on a white page needs its own sample')
  const bad=structuredClone(seed)
  bad.artboards[0].elemen.push({...label,id:'overlap',teks:'Q2',warna:'#101634'})
  await engine.sampleArtboard(bad.artboards[0],samples)
  verify(samples.get('a\0overlap').ratio<3,'Expected low contrast under part of text')
  const live=engine.hitungQaCepat(bad,samples)
  const detail=periksa(bad,{...engine,samples})
  for(const result of [live,detail]){
    verify(result.masalah.some(m=>m.includes('overlaps text')),'Actual overlap was missed')
    verify(result.masalah.some(m=>m.includes('contrast')),'Actual contrast failure was missed')
  }
  engine.S.doc.meta.brief={pages:1}
  const open=await find('.kv-study-open')
  open.click()
  const page=await find('.kv-study-pages button:nth-of-type(2)')
  page.click()
  await wait()
  verify(document.querySelector('.kv-study-grid').textContent.includes('Body-3'),'Page preview did not advance')
  document.querySelectorAll('.kv-study-grid button')[1].click()
  await wait()
  const add=[...document.querySelectorAll('.kv-studies button')].find(b=>b.textContent.includes('Salin semua'))
  add.click()
  await wait()
  const boards=engine.S.doc.artboards
  verify(boards.length===3 && boards[1].elemen[0].teks==='Opening-1' && boards[2].elemen[0].teks==='Body-4','Wrong deck copied')
  verify(new Set(boards.flatMap(a=>a.elemen.map(e=>e.id))).size===5,'IDs collided')
  const changed=await find('.kv-qa')
  verify(changed.textContent.includes('Cek brief'),'Page-count change must not leave an all-clear badge')
  changed.click()
  const menu=await find('.kv-qmenu')
  verify(menu.textContent.includes('3 dari 1') && menu.textContent.includes('QA visual'),'Visual and brief QA must be separate')
  verify(menu.textContent.includes('Isi ·') && menu.textContent.includes('Jumlah halaman ·'),'Do not pass off layout QA as fact verification')
  changed.click()
  await wait()
  const sample=window.coverSeed
  const cover=sample.artboards[0]
  cover.elemen.find(e=>e.tipe==='gambar').src=pic.toDataURL()
  cover.elemen.find(e=>e.id==='s1_t').teks='Ruang Baru'
  engine.S.doc=sample
  engine.S.ab=cover.id
  changed.click()
  const launcher=await find('.kv-cover-open')
  launcher.click()
  const options=await find('.kv-photo-options')
  const choice=[...options.querySelectorAll('.kv-study-grid button')].find(el=>el.getAttribute('aria-pressed')==='false'&&!el.disabled)
  verify(choice,'No alternative cover available')
  const original=sample.meta.coverReview.layout
  choice.click()
  await wait()
  options.querySelector('.kv-mact .kv-ghost').click()
  await wait()
  verify(engine.S.doc.meta.coverReview.layout!==original,'Cover did not switch')
  verify(engine.S.doc.artboards.length===2 && engine.S.doc.artboards[0].elemen.some(e=>e.teks==='Ruang Baru'),'Copy lost on switch')
  verify(JSON.parse(engine.S.undo.at(-1)).meta.coverReview.layout===original,'Undo did not record cover')
  const art=engine.S.doc.artboards[0].elemen.find(e=>e.tipe==='gambar')
  engine.S.sel=[art.id]
  const menuButton=await find('.kv-qa')
  menuButton.click()
  await wait()
  menuButton.click()
  const zoom=await find('.kv-photo-crop input[aria-label="Zoom"]')
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(zoom,'155')
  zoom.dispatchEvent(new Event('input',{bubbles:true}))
  await wait()
  verify(art.photo.zoom===1.55,'Photo zoom control did not update the selected layer')
  const reset=await find('.kv-photo-crop button')
  reset.click()
  await wait()
  verify(art.photo.zoom===1 && art.photo.x===.5,'Crop reset failed')
  output.textContent='PASS'
}
run().catch(err=>{output.textContent=String(err)})
