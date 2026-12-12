import test from 'node:test'
import assert from 'node:assert/strict'
import { creativeBrief,checkCopy,directImage,MOTIFS } from '../server/creative-brief.js'
import { drawMotif } from '../server/creative-art.js'
import { proposals,chooseProposal,weightedTaste } from '../server/creative-composition.js'
import { readReferencePlan,composeReference,referenceFormat,createFromReference } from '../server/reference.js'
import { cases } from '../scripts/briefs.js'
import { readZip } from '../server/zip.js'
import { exportDocToPptx } from '../server/pptx.js'

const format=referenceFormat('poster')
const prompt='Buat poster berjudul “Serat” untuk arsitek hotel. Undang mereka melihat marmer. Materi: 18 Juli.'
const plan={title:'Serat',strategy:{audience:'Arsitek',motif:'veins'},style:{
  composition:'Vertikal',hierarchy:'Satu judul',texture:'Batu alam',typography:'Serif',
  paper:'#FAF0E1',ink:'#15152E',accent:'#C62133',secondary:'#718677'
},pages:[{background:'paper',nodes:[
  {kind:'path',d:'M0 0 Q105 20 75 99 L0 100 Z',box:[80,300,800,400],paint:'accent'},
  {kind:'text',role:'title',text:'Serat',size:100,box:[60,45,890,200],paint:'ink'},
  {kind:'text',role:'detail',text:'18 Juli',size:36,box:[60,810,890,100],paint:'ink'}
]}]}
const base=readReferencePlan(JSON.stringify(plan),format)
const sheet=n=>({content:[{type:'text',text:JSON.stringify({score:95,pages:n,issues:[],suggestions:[],
  metrics:Array.from({length:n},(_,i)=>({id:String(i),skor:95,issues:0}))})},{type:'image',mimeType:'image/jpeg',data:'/9j/AAAA'}]})

test('Brief extracts audience, goal, domain, factual anchors, and does not confuse slide counts with evidence',()=>{
  const b=creativeBrief(prompt,format)
  assert.equal(b.domain,'material')
  assert.equal(b.audience,'arsitek hotel')
  assert.match(b.objective,/Undang/)
  assert.deepEqual(b.facts,['18'])
  const doc=composeReference(base,format)
  assert.deepEqual(checkCopy(doc,b),[])
  doc.artboards[0].elemen.at(-1).teks='180 Juli'
  assert.deepEqual(checkCopy(doc,b),['18'])
  assert.equal(cases.length,30)
  assert.equal(new Set(cases.map(c=>c.prompt)).size,30)
  for(const c of cases){
    const f=referenceFormat(c.prompt)
    assert.equal(f.pages,c.pages)
    assert.equal(creativeBrief(c.prompt,f).title,c.title)
  }
  assert.match(directImage('Stone','material',{first:true,accent:'#234456'}),/veining.*\n.*wide.*\n.*#234456/)
})
test('Proposals rotate across slots, maintain copy and draw distinct fully editable artwork',()=>{
  const slots=new Set()
  for (const c of cases) {
    const opts=proposals({...base,title:c.title},format,creativeBrief(c.prompt,format))
    slots.add(opts.find(o=>o.route==='A').key)
    const variants=opts.map(o=>composeReference(o.plan,format).artboards[0])
    for (const a of variants){
      assert.deepEqual(a.elemen.filter(e=>e.tipe==='teks').map(e=>e.teks),['Serat','18 Juli'])
      assert.equal(new Set(a.elemen.map(e=>e.id)).size,a.elemen.length)
      assert.ok(a.elemen.every(e=>e.x>=0&&e.y>=0&&e.x+e.w<=a.w+1))
    }
    assert.equal(new Set(variants.map(a=>JSON.stringify(a.elemen))).size,3)
  }
  assert.equal(slots.size,3)
  for (const kind of MOTIFS) {
    const shapes=drawMotif(kind,[0,0,800,800],base.style,357)
    assert.ok(shapes.some(e=>e.tipe==='path'))
    assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(shapes)))
    const doc={versi:1,judul:'Art',artboards:[{id:'a1',w:1080,h:1350,bg:'#FFFFFF',elemen:shapes.map((e,i)=>({...e,id:'e'+i}))}]}
    assert.match(readZip(exportDocToPptx(doc)).get('ppt/slides/slide1.xml').toString(),/a:custGeom/)
  }
})
test('Technical blockers override aesthetic preferences and malformed ratings cannot win',()=>{
  assert.equal(weightedTaste([10,10,10,10,10,10,10]),100)
  assert.equal(weightedTaste([10,0,0,0,0,0,0]),20)
  assert.equal(weightedTaste([10,10,10,10,10,10,11]),null)
  const options=proposals(base,format,creativeBrief(prompt,format))
  const qa={metrics:[{skor:80,issues:1},{skor:93,issues:0},{skor:95,issues:0}]}
  const scores={A:Array(7).fill(10),B:Array(7).fill(9),C:Array(7).fill(7)}
  assert.equal(chooseProposal(options,qa,{ratings:scores,candidate:'A'}).winner,'B')
})
test('Text-only director compares real sheet slots in two calls. Only the winning opener is published.',async()=>{
  const seen=[]
  const result=await createFromReference({prompt,briefOnly:true,compare:true,
    complete:async(messages,step)=>{
      seen.push(messages[1].content.filter(e=>e.type==='image_url').length)
      if(step==='design')return JSON.stringify(plan)
      const order=JSON.parse(messages[1].content[0].text).openings
      assert.deepEqual(order.map(o=>o.key),['A','B','C'])
      return JSON.stringify({candidate:'C',ratings:{A:Array(7).fill(6),B:Array(7).fill(7),C:Array(7).fill(9)},critique:'C paling jelas.',patches:[]})
    },
    render:async doc=>sheet(doc.artboards.length)
  })
  assert.deepEqual(seen,[0,1])
  assert.equal(result.doc.artboards.length,1)
  assert.equal(result.doc.meta.studies.length,3)
  assert.equal(result.report.comparison.winner,'C')
  assert.equal(result.report.comparison.table[2].taste,90)
  assert.equal(result.report.strategy.audience,'Arsitek')
  assert.ok(!readZip(exportDocToPptx(result.doc)).has('ppt/slides/slide2.xml'))
})
