import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeTabularData } from '../server/xlsx.js'
import { reportPeriod } from '../server/presentation.js'
import { creativeBrief } from '../server/creative-brief.js'
import { createFromReference, referenceFormat } from '../server/reference.js'
import { exportDocToPptx } from '../server/pptx.js'
import { readZip } from '../server/zip.js'
import { alignProcess } from '../server/creative-composition.js'

test('A numbered process follows the route dots and terminal arrow without reordering content',()=>{
  const positions=[110,490,875]
  const page={nodes:positions.flatMap((x,i)=>[
    {kind:i===2?'path':'ellipse',box:[x-15,400,30,50]},
    {kind:'text',role:'detail',text:String(i+1),box:[i*220+100,510,80,72]},
    {kind:'text',role:'body',text:['Setor','Jemput','Pakai ulang'][i],box:[i*220+100,610,210,120]}
  ])}
  const fixed=alignProcess(page)
  assert.deepEqual(fixed.nodes.map(n=>n.text),page.nodes.map(n=>n.text))
  assert.deepEqual(fixed.nodes.filter(n=>n.role==='detail').map(n=>n.box[0]+n.box[2]/2),positions)
  page.nodes[2].text='Mei 2026'
  assert.equal(alignProcess(page),page)
})

test('Attainment is actual / target and variance remains a signed difference', () => {
  const profile = (rows) => analyzeTabularData({headers:['Cabang','Penjualan (Rp)','Target (Rp)'],rows})
  for (const [amount,variance,status] of [[90,'-10%',/di bawah/],[100,'0%',/tepat mencapai/],[110,'+10%',/melampaui/]]) {
    const out = profile([['A',amount,100],['B',amount,100]])
    const detail = out.insights.find(x=>x.tag==='CAPAIAN TARGET')
    assert.equal(out.kpis[2].value,variance)
    assert.equal(detail.title,amount+'%')
    assert.match(detail.detail,status)
  }
  const q3 = profile([['Bandung',156,145],['Jakarta',208,210],['Surabaya',99,115],['Semarang',87,80]])
  assert.equal(q3.stats.attainmentPct,100)
  assert.equal(q3.stats.growthPct,0)
  assert.equal(q3.chart.subtitle,'Per cabang · dalam Rp')
  for (const target of [0,-100,null]) {
    const out = profile([['A',120,target],['B',90,target === null ? 100 : target]])
    assert.equal(out.stats.attainmentPct,null)
    assert.ok(!out.insights.some(i=>i.tag==='CAPAIAN TARGET'))
  }
  assert.equal(reportPeriod([{name:'Penjualan Sora Q3'}],'Draft'),'Q3')
  assert.equal(reportPeriod([{name:'Kuartal 3 2026'}],'Draft'),'Q3 2026')
  assert.equal(reportPeriod([{name:'Q1'},{name:'Q2'}],'Draft'),'Belum ditentukan')
  assert.equal(reportPeriod([{name:'Penjualan'}],'Draft'),'Belum ditentukan')
})

const prompt='Presentasi Arus Balik 4 slide. Slide 1 pembuka. Slide 2 alur. Slide 3 data 1200, 1850, 2600. Slide 4 pilot 8 minggu di 12 toko.'
const style={composition:'rute',hierarchy:'judul',typography:'tebal',texture:'kertas',
  paper:'#FAF8EF',ink:'#122139',accent:'#1848DB',secondary:'#FF762F'}
const page=(title,i)=>({notes:'catatan '+i,background:'paper',nodes:[
  {kind:'path',d:'M0 0 L100 0 L80 100 Z',box:[540,305,380,410],paint:'accent'},
  {kind:'text',role:'title',text:title,box:[54,64,874,180],size:80,paint:'ink'},
  {kind:'text',role:'body',text:'Setor, jemput, pakai ulang',box:[56,440,420,170],size:36,paint:'ink'}
]})
const plan={title:'Arus Balik',style,pages:['Arus Balik','Dari toko, kembali dipakai','1200, 1850, 2600','8 minggu di 12 toko'].map(page)}
const sheet=(metrics,issues=[])=>({content:[
  {type:'text',text:JSON.stringify({score:Math.round(metrics.reduce((a,m)=>a+m.skor,0)/metrics.length),pages:metrics.length,metrics,issues,suggestions:[]})},
  {type:'image',mimeType:'image/jpeg',data:'/9j/AAAA'}
]})
const qa=(count,score=92)=>Array.from({length:count},(_,i)=>({id:'a'+i,skor:score,issues:0}))

test('Compare entire decks, keep notes and copy, reject a beautiful cover with a broken body',async()=>{
  const facts=creativeBrief(prompt,referenceFormat(prompt)).facts
  assert.deepEqual(facts,['1200','1850','2600','8','12'])
  const drafts=[],calls=[]
  const result=await createFromReference({prompt,briefOnly:true,compare:true,
    complete:async(messages,step)=>{
      calls.push(step)
      if(step==='design')return JSON.stringify(plan)
      assert.equal(JSON.parse(messages[1].content[0].text).layouts[0].pages.length,3)
      return JSON.stringify({candidate:'A',ratings:{A:Array(7).fill(10),B:Array(7).fill(9),C:Array(7).fill(7)},critique:'A',patches:[]})
    },
    render:async doc=>{
      drafts.push(doc)
      const metrics=qa(doc.artboards.length)
      if (metrics.length===12) metrics[6].issues=1
      return sheet(metrics)
    }})
  assert.deepEqual(calls,['design','review'])
  assert.deepEqual(drafts.map(d=>d.artboards.length),[12,4])
  assert.equal(result.report.comparison.winner,'B')
  assert.equal(result.doc.meta.studyPages.length,3)
  for(let i=1;i<4;i++){
    const variants=result.doc.meta.studyPages.map(deck=>deck[i-1])
    assert.equal(new Set(variants.map(a=>JSON.stringify(a.elemen.find(e=>e.nama==='judul').x)+'/'+a.elemen.find(e=>e.nama==='judul').y+'/'+a.elemen.find(e=>e.nama==='judul').font)).size,3)
    for (const v of variants) {
      assert.equal(v.catatan,'catatan '+i)
      assert.deepEqual(v.elemen.filter(e=>e.tipe==='teks').map(e=>e.teks).sort(),plan.pages[i].nodes.filter(e=>e.kind==='text').map(e=>e.text).sort())
    }
  }
  assert.equal([...readZip(exportDocToPptx(result.doc)).keys()].filter(s=>/^ppt\/slides\/slide\d+\.xml$/.test(s)).length,4)
})

test('Renderer corrections are bounded and reversible, even when the average score rises',async()=>{
  for (const regression of [false,true]) {
    let renders=0, calls=0
    const result=await createFromReference({prompt,url:'data:image/jpeg;base64,/9j/AAAA',
      complete:async(_,step)=>{calls++;return JSON.stringify(step==='design'?plan:{critique:'OK',patches:[]})},
      render:async doc=>{
        const metrics=qa(4,90)
        if (++renders===1) metrics[0].repairs=[{id:'p1n2',size:62}]
        else {
          assert.equal(doc.artboards[0].elemen.find(e=>e.id==='p1n2').ukuran,62)
          metrics[0].skor=100
          if (regression) metrics[1].skor=89
        }
        return sheet(metrics)
      }})
    assert.equal(renders,2)
    assert.equal(calls,2)
    assert.equal(result.report.repaired,regression?0:1)
    assert.equal(result.doc.artboards[0].elemen.find(e=>e.id==='p1n2').ukuran,regression?80:62)
  }
})

test('Only an unchanged clean column can skip rendering, never the host checks',async()=>{
  for (const scenario of ['clean','no-validator','blocker','patch','pending-repair','wrong-page']) {
    let frames=0, calls=0, checks=0
    const result=await createFromReference({prompt,briefOnly:true,compare:true,
      validateUnchanged:scenario==='no-validator'?undefined:doc=>{
        checks++
        assert.equal(doc.artboards.length,4)
        return scenario!=='blocker'
      },
      complete:async(messages,step)=>{
        calls++
        if (step==='design') return JSON.stringify(plan)
        const input=JSON.parse(messages[1].content[0].text)
        assert.equal(input.metrics.length,12)
        assert.ok(!JSON.stringify(input).includes('catatan 2'))
        return JSON.stringify({candidate:'B',ratings:{A:Array(7).fill(7),B:Array(7).fill(9),C:Array(7).fill(8)},
          critique:'OK',patches:scenario==='patch'?[{id:'p1n2',size:104}]:[]})
      },
      render:async doc=>{
        frames++
        const metrics=doc.artboards.map(a=>({id:a.id,skor:92,issues:0}))
        if (frames===1 && scenario==='pending-repair') metrics[1].repairs=[{id:'B_p1n2',size:68}]
        if (frames===1 && scenario==='wrong-page') metrics[1].id='unexpected'
        return sheet(metrics)
      }})
    assert.equal(calls,2,scenario)
    assert.equal(checks,['clean','blocker'].includes(scenario)?1:0,scenario)
    assert.equal(frames,scenario==='clean'?1:2,scenario)
    assert.equal(result.report.after,92)
  }
})
