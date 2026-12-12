import test from 'node:test'
import assert from 'node:assert/strict'
import { createFromReference, readReferencePlan, referenceFormat, composeReference } from '../server/reference.js'
import { pagePrefixes } from '../server/visual-stream.js'

const style={composition:'grid',hierarchy:'judul',typography:'sans',texture:'cetak',
  paper:'#FCFAF3',ink:'#111922',accent:'#1957CC',secondary:'#8D442A'}
const title=text=>['title',text,[70,64,850,145],82,'ink']
const page=(text,visual)=>({background:'paper',nodes:[title(text),visual]})
const pages=[page('Sora } "Tiga"',['bars',[80,300,840,600],[['Bandung',156],['Jakarta',208],['Semarang',0]]]),
  page('Alur',['steps',[60,300,880,500],['Setor','Jemput','Pakai ulang']])]
const raw=JSON.stringify({title:'Sora',style,pages})
const format=referenceFormat('2 slide')

test('Short plans expand into bounded editable layers with exact labels, zero values and proportional bars',()=>{
  const doc=composeReference(readReferencePlan(raw,format),format)
  const [chart,process]=doc.artboards.map(a=>a.elemen)
  const bars=chart.filter(e=>e.tipe==='kotak'&&e.w>10)
  assert.equal(bars.length,2)
  assert.ok(Math.abs(bars[0].w/bars[1].w-.75)<.002)
  assert.deepEqual(chart.filter(e=>e.tipe==='teks').slice(1).map(e=>e.teks),['Bandung','156','Jakarta','208','Semarang','0'])
  const dots=process.filter(e=>e.tipe==='elips')
  assert.equal(dots.length,3)
  assert.deepEqual(process.filter(e=>e.tipe==='teks').slice(1).map(e=>e.teks),['1','Setor','2','Jemput','3','Pakai ulang'])
  for (const ab of doc.artboards) {
    assert.ok(ab.elemen.every(e=>e.x>=0 && e.y>=0 && e.x+e.w<=ab.w+1 && e.y+(e.h||e.slotHeight)<=ab.h+1))
  }
  for (const invalid of [['bars',[5,5,800,500],[['A',-1],['B',100]]],['steps',[5,5,800,500],['A']],['script',[5,5,800,500],'ink']]) {
    const bad=JSON.stringify({title:'X',style,pages:[page('Test',invalid),pages[1]]})
    assert.throws(()=>readReferencePlan(bad,format))
  }
})

test('The page scanner respects escapes and nested structures regardless of stream boundaries',()=>{
  for (const stride of [1,2,11,raw.length]) {
    const found=[]
    const feed=pagePrefixes(2,(prefix,count)=>found.push(JSON.parse(prefix).pages.length===count))
    for (let i=0;i<raw.length;i+=stride) feed(raw.slice(i,i+stride))
    assert.deepEqual(found,[true,true])
  }
})

test('The first validated page is visible before the model finishes, and a truncated response never reaches the renderer',async()=>{
  const previews=[]
  const attack='<image href="https://untrusted.test/p.png"/>'
  const first=JSON.stringify(page(attack,['steps',[60,300,880,500],['A','B']]))
  const prefix='{"title":"X","style":'+JSON.stringify(style)+',"pages":['+first
  await assert.rejects(createFromReference({prompt:'2 slide',briefOnly:true,compare:true,
    onPage:item=>previews.push(item),
    complete:async(_,step,onContent)=>{
      assert.equal(step,'design')
      onContent(prefix)
      assert.equal(previews.length,1)
      return prefix
    },render:async()=>assert.fail('must not publish a partial response')
  }),/JSON/)
  const svg=Buffer.from(previews[0].src.split(',')[1],'base64').toString()
  assert.ok(svg.includes('&lt;image'))
  assert.doesNotMatch(svg,/<image|<script|foreignObject/)
})

test('Buffered providers and incremental providers produce identical documents in two calls',async()=>{
  const run=async stream=>{
    const events=[]
    const result=await createFromReference({prompt:'2 slide',briefOnly:true,compare:true,
      onPage:p=>events.push(p.index),onSheet:()=>events.push('sheet'),
      complete:async(_,step,feed)=>{
        events.push(step)
        if (step==='review') return JSON.stringify({critique:'OK',patches:[]})
        if (stream) for (const chunk of raw) feed(chunk)
        return raw
      },
      render:async doc=>({content:[{type:'text',text:JSON.stringify({pages:doc.artboards.length,score:98,issues:[],suggestions:[],
        metrics:doc.artboards.map(a=>({id:a.id,skor:98,issues:0}))})},{type:'image',mimeType:'image/jpeg',data:'/9j/AAAA'}]}),
      validateUnchanged:()=>true
    })
    assert.deepEqual(events,['design',1,2,'sheet','review'])
    assert.doesNotMatch(JSON.stringify(result.doc),/data:image/)
    return result.doc
  }
  assert.deepEqual(await run(false),await run(true))
})
