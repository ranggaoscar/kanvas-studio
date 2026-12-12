// Local-only audit report. Exclude raw prompts, base64 model requests and service credentials.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { cases } from './briefs.js'

const root=resolve(process.argv[2]||'preview/benchmark')
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const rows=cases.map(c=>{
  const dir=join(root,c.id)
  const folder=existsSync(join(dir,'verified','out.json'))?'verified/':''
  const doc=read(join(dir,folder,'out.json'))
  const calls=['design','review'].map(k=>read(join(dir,k+'.usage.json')))
  if(calls.some(call=>!call.ok||call.id!==c.id))throw Error('Missing usage '+c.id)
  const sum=k=>calls.reduce((s,t)=>s+t.usage[k],0)
  return {...c,folder,model:calls[0].model,report:doc.meta.reference,
    ms:calls.reduce((s,t)=>s+t.elapsedMs,0),tokensIn:sum('prompt_tokens'),tokensOut:sum('completion_tokens'),
    cached:sum('cached_tokens'),renderMs:read(join(dir,folder,'replay.json')).renderAndExportMs}
})
const total=fn=>rows.reduce((s,t)=>s+fn(t),0)
const mean=fn=>Math.round(total(fn)*10/rows.length)/10
const times=rows.map(c=>c.ms).sort((a,b)=>a-b)
const summary={
  model:rows[0].model,briefs:rows.length,pages:total(r=>r.pages),calls:rows.length*2,
  refined:total(r=>+(r.report.status==='refined')),rejected:total(r=>+(r.report.status==='rejected')),
  unchanged:total(r=>+(r.report.status==='unchanged')),missing:total(r=>r.report.missing.length),
  qaBefore:mean(r=>r.report.before),qaAfter:mean(r=>r.report.after),
  tokensIn:total(r=>r.tokensIn),tokensOut:total(r=>r.tokensOut),cached:total(r=>r.cached),
  medianSec:Math.round((times[14]+times[15])/200)/10,averageSec:Math.round(mean(r=>r.ms)/100)/10,
  averageRenderSec:Math.round(mean(r=>r.renderMs)/100)/10,
  winners:rows.reduce((acc,c)=>{const k=c.report.comparison.winner;acc[k]=(acc[k]||0)+1;return acc},{})
}
console.log(summary)
const data=JSON.stringify({summary,rows},null,1)
writeFileSync(join(root,'results.json'),data)
const html=readFileSync(new URL('benchmark.html',import.meta.url),'utf8')
writeFileSync(join(root,'index.html'),html.replace('/*DATA*/',()=>data.replaceAll('<','\\u003c')))
