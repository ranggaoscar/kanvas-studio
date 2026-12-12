import test from 'node:test'
import assert from 'node:assert/strict'
import { composeReference, createFromReference, readReferencePlan, referenceFormat, measureReference } from '../server/reference.js'

test('Image signals track light and dark balance, directional edges and coverage without storing pixels',()=>{
  const pixels=Buffer.alloc(48*48*4,255)
  for (let i=0;i<48*24;i++) pixels.fill(0,i*4,i*4+3)
  const stats=measureReference(pixels.toString('base64'))
  assert.deepEqual(stats.palette,[{hex:'#000000',areaPct:50},{hex:'#ffffff',areaPct:50}])
  assert.equal(stats.horizontalEdgePct,100)
  assert.deepEqual(stats.edgeEnergy3x3,[0,0,0,33,33,33,0,0,0])
  assert.equal(stats.darkPct,50)
  assert.equal(stats.lightPct,50)
  assert.equal(measureReference('malformed'),null)
})

const plan = {title:'Arus',style:{composition:'A diagonal cut',hierarchy:'Large title',typography:'Serif',texture:'Print',
  paper:'#FBF4E5',ink:'#12242B',accent:'#E7422A',secondary:'#265D99'},pages:[{background:'paper',nodes:[
  {kind:'path',d:'M0 100 Q40 10 100 0 L100 100 Z',paint:'accent',box:[100,300,800,450]},
  {kind:'text',role:'title',text:'Arus',box:[80,45,840,220],size:125,font:'serif',paint:'ink'},
  {kind:'text',role:'detail',text:'12 Juni',box:[80,800,840,105],size:38,paint:'ink'}
]}]}
const url='data:image/jpeg;base64,/9j/2Q=='
const format=referenceFormat('poster')
const sheet=(score,issues=[])=>({content:[
  {type:'text',text:JSON.stringify({score,issues,suggestions:[],pages:1})},
  {type:'image',mimeType:'image/jpeg',data:'/9j/AAAA'}
]})
async function run(patches,checks) {
  const calls=[],drafts=[]
  const result=await createFromReference({prompt:'Poster Arus',url,
    async complete(messages,step) {
      calls.push(messages)
      return JSON.stringify(step==='design'?plan:{critique:'A wider curve',patches})
    },
    async render(doc) { drafts.push(doc);return checks.shift() }
  })
  return {...result,calls,drafts}
}
test('The critic sees reference and actual contact sheet, improves geometry and retains the copy',async()=>{
  const {doc,calls,drafts,report}=await run([{id:'p1n1',box:[50,300,900,450]}],[sheet(62,['overlap']),sheet(98)])
  assert.equal(calls.length,2)
  assert.equal(drafts.length,2)
  assert.deepEqual(calls[1][1].content.slice(1).map(i=>i.image_url.url),[url,'data:image/jpeg;base64,/9j/AAAA'])
  assert.equal(report.status,'refined')
  assert.equal(doc.artboards[0].elemen[0].w,972)
  assert.deepEqual(doc.artboards[0].elemen.slice(1).map(n=>n.teks),['Arus','12 Juni'])
  assert.doesNotMatch(JSON.stringify(doc),/data:image/)
})
test('QA regressions, broken sheets, unsafe edits and text changes cannot displace the clean draft',async()=>{
  for (const [patch,after] of [
    [{id:'p1n1',paint:'ink'},sheet(62)],
    [{id:'p1n2',size:180},sheet(99,['overlap'])],
    [{id:'p1n2',size:110},{content:[]}],
    [{id:'p1n2',text:'Rewritten'}],
    [{id:'p1n2',src:'https://example.test/path'}],
    [{id:'unknown',size:56}]
  ]) {
    const {report,drafts,doc}=await run([patch],[sheet(95),after])
    assert.equal(report.status,'rejected')
    assert.equal(doc,drafts[0])
  }
  await assert.rejects(run([],[sheet(77,['outside'])]),/bermasalah/)
})
test('Bad plans and geometry are rejected without accepting arbitrary model attributes',()=>{
  for (const patch of [{kind:'image'},{kind:'script'},{d:'M0 0 L0 -3'},{d:'M1,0C0,0Z'},{box:[200,0,990,50]},{paint:'url(#id)'}]) {
    const copy=structuredClone(plan)
    Object.assign(copy.pages[0].nodes[0],patch)
    assert.throws(()=>readReferencePlan(JSON.stringify(copy),format))
  }
  const doc=composeReference(readReferencePlan(JSON.stringify({...plan,src:'test'}),format),format)
  assert.equal(doc.src,undefined)
  assert.equal(doc.artboards[0].w,1080)
  assert.throws(()=>referenceFormat('9 slide'))
  assert.throws(()=>readReferencePlan(JSON.stringify(plan),referenceFormat('2 slide')))
  const deck=referenceFormat('buat 2 slide')
  const parsed=readReferencePlan(JSON.stringify({...plan,pages:[plan.pages[0],plan.pages[0]]}),deck)
  assert.equal(composeReference(parsed,deck).artboards[1].w,1920)
})
test('Untrusted reference URLs are refused before any model call',async()=>{
  await assert.rejects(createFromReference({prompt:'Poster',url:'https://example.test/photo'}),/referensi/)
})
