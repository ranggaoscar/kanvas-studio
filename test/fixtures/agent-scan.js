import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import plugin, {engine} from '../../desktop/plugin.js'

const file='demo.kanvas.json'
const shape={id:'shape',tipe:'kotak',x:100,y:90,w:230,h:160,radius:20,rotasi:18,fill:'#141F3C'}
const label={id:'cost',tipe:'teks',teks:'Harga\nRp 150',x:70,y:270,w:620,rata:'kanan',font:'Arial',ukuran:42,warna:'#151589'}
const doc={versi:1,judul:'Test',artboards:[
  {id:'a1',nama:'Satu',x:0,y:0,w:800,h:490,bg:'#FFFEFC',elemen:[{...shape,id:'first'}]},
  {id:'a2',nama:'Dua',x:940,y:140,w:800,h:490,bg:'#F4F4EE',elemen:[shape,label]}
]}
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
const wait=(ms=35)=>new Promise(resolve=>setTimeout(resolve,ms))
const signal=(type,data)=>window.dispatchEvent(new MessageEvent('message',{source:window,origin:location.origin,data:{file,type:'kanvas:'+type,...data}}))
let pane
plugin.register({
  storage:{get:(key,fallback)=>key==='file'?file:fallback,set(){},remove(){}},
  files:{folders:async()=>[],list:async()=>({ok:true,entries:[{name:file}]}),stat:async()=>({ok:true,exists:true,mtimeMs:1}),
    readText:async(_,name)=>name===file?{ok:true,text:JSON.stringify(doc)}:{ok:false},writeText:async()=>({ok:true})},
  onDispose(){},setInterval(){},registerMany:list=>{pane=list.find(c=>c.id==='pane')}
})
createRoot(document.getElementById('app')).render(createElement(pane.render))
const el=s=>document.querySelector(s), active=()=>el('.kv-scan')
async function check(){
  for(let i=0;i<80 && !el('.kv-world');i++)await wait()
  await wait(100)
  const s=engine.S
  s.agenSibuk=true;engine.emit()
  await wait()
  assert(!active(),'thinking without a known edit scanned the canvas')
  const start={target:{artboard:'a2',elemen:['shape']},request:'one'}
  signal('scan',{...start,file:'other.kanvas.json'})
  await wait()
  assert(!active(),'wrong file highlighted')
  signal('scan',start)
  await wait()
  assert(active()?.dataset.scanId==='shape','pending scan not visible')
  assert(active().closest('.kv-scan-plane').dataset.scanBoard==='a2','wrong board')
  assert(!el('.kv-thumb .kv-scan'),'scan leaked to previews')
  assert(getComputedStyle(el('.kv-scan-band')).pointerEvents==='none','beam intercepted pointer events')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  if(location.hash==='#reduced')assert(reduce,'browser did not emulate reduced motion')
  assert(getComputedStyle(el('.kv-scan-band')).animationName===(reduce?'none':'kv-beam'),'motion preference ignored')
  assert(getComputedStyle(el('.kv-scan-band')).display===(reduce?'none':'block'),'unexpected beam visibility')
  const compare=()=>{
    const a=active().getBoundingClientRect(),b=el('.kv-world [data-id="shape"]').getBoundingClientRect()
    for(const key of ['x','y','width','height'])assert(Math.abs(a[key]-b[key])<1,'geometry drift: '+key+' '+a[key]+' vs '+b[key])
  }
  compare()
  const view=el('.kv-view')
  view.dispatchEvent(new WheelEvent('wheel',{deltaX:57,deltaY:41,bubbles:true,cancelable:true}))
  view.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,clientX:800,clientY:350,deltaY:-120,bubbles:true,cancelable:true}))
  await wait(175)
  compare()
  signal('scan',{...start,request:'two'})
  signal('scan',{...start,stop:true})
  await wait()
  assert(active()?.dataset.scanId==='shape','stale stop cancelled newer scan')
  const newer=structuredClone(s.doc)
  newer.artboards[1].elemen[1].teks='Harga\nRp 175'
  signal('apply_doc',{doc:newer,artboardId:'a2',touchedIds:['cost'],persist:false})
  signal('scan',{...start,request:'two',stop:true})
  await wait()
  const mark=active()
  assert(mark?.dataset.scanId==='cost' && document.querySelectorAll('.kv-scan').length===1,'confirmed scan not restricted to touched layer')
  assert(parseFloat(mark.style.width)<200 && parseFloat(mark.style.left)>490,'right-aligned text used empty width')
  assert(parseFloat(mark.style.top)>315 && parseFloat(mark.style.height)<44,'unchanged line highlighted')
  assert(el('.kv-world [data-id="cost"]').textContent.includes('175'),'new text delayed')
  assert(!JSON.stringify(s.doc).includes('scan'),'animation leaked into design')
  const without=structuredClone(s.doc)
  without.artboards[1].elemen.shift()
  signal('apply_doc',{doc:without,touchedIds:['shape'],persist:false})
  await wait()
  assert(active()?.dataset.scanKind==='hapus' && parseFloat(active().style.width)===230,'missing delete geometry')
  const toggle=[...document.querySelectorAll('.kv-status label')].find(l=>l.textContent.includes('Agent animation')).querySelector('input')
  toggle.click();await wait()
  assert(!active() && s.bot===null,'disable left stale overlay')
  signal('scan',{request:'disabled',target:{artboard:'a2',elemen:['cost']}})
  await wait()
  assert(!active(),'animation preference ignored')
  toggle.click();await wait()
  signal('scan',{request:'abort',target:{artboard:'a2',elemen:['cost']}})
  await wait()
  signal('scan',{request:'abort',stop:true})
  await wait()
  assert(!active(),'cancel did not clear overlay')
  signal('apply_doc',{doc:newer,artboardId:'a2',touchedIds:['shape'],persist:false})
  await wait(1650)
  assert(!active(),'completed scan did not clear')
  document.querySelector('#result').textContent='PASS'
}
check().catch(e=>{document.querySelector('#result').textContent=String(e)})
