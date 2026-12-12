// Offline replay of saved, synthetic Vision responses. No provider calls.
import { readFileSync,writeFileSync,mkdirSync,existsSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { cases } from './briefs.js'
import { createFromReference } from '../server/reference.js'
import { performance } from 'node:perf_hooks'

const root=resolve(process.argv[2]||'preview/benchmark')
const start=Number(process.argv[3]||1),end=Number(process.argv[4]||30)
process.env.KANVAS_HOME=join(root,'render-workspace')
process.env.KANVAS_NO_OPEN='1'
mkdirSync(process.env.KANVAS_HOME,{recursive:true})
const {mulaiStudio}=await import('../server/studio.js')
const {callKanvasTool}=await import('../server/mcp.js')
const {exportDocToPptx}=await import('../server/pptx.js')
const studio=await mulaiStudio({port:0,diam:true})
const read=(f)=>readFileSync(f,'utf8')
const stop=new Error('review pending')
let failed=0
try {
  for (const c of cases.slice(start-1,end)) {
    const dir=join(root,c.id)
    const replay = process.env.KANVAS_RECHECK==='1'
    const target = replay ? join(dir,'verified') : dir
    mkdirSync(target,{recursive:true})
    const file=n=>join(/^(design|review)\.txt$/.test(n)?dir:target,n)
    if(!existsSync(file('design.txt'))) continue
    const source=join(root,'sample'+c.reference)
    const img=join(root,'ref'+c.reference+'.png')
    const url='data:image/png;base64,'+readFileSync(img).toString('base64')
    const started=performance.now()
    let index=0
    try {
      const result=await createFromReference({prompt:c.prompt,compare:true,comparisonVersion:1,url,sample:existsSync(source)?read(source):null,
        complete:async(messages,stage)=>{
          if (replay && stage==='review' && !existsSync(file('review.txt'))) throw Error('Missing review')
          if(stage==='review' && !existsSync(file('review.txt'))){
            writeFileSync(file('request.json'),JSON.stringify(messages))
            throw stop
          }
          return read(file(stage+'.txt'))
        },
        render:async doc=>{
          const rel=c.id+'-'+(++index)+'.json'
          writeFileSync(join(process.env.KANVAS_HOME,rel),JSON.stringify(doc))
          const result=await callKanvasTool('kanvas_view',{file:rel,mode:'sheet'},{studio})
          const pixels=result.content.find(b=>b.type==='image')
          if(pixels)writeFileSync(file(index===1?'candidates.jpg':'final.jpg'),Buffer.from(pixels.data,'base64'))
          const qa=result.content[0].text
          writeFileSync(file('qa'+index+'.json'),qa)
          return result
        }
      })
      writeFileSync(file('out.json'),JSON.stringify(result.doc,null,1))
      writeFileSync(file('design.kanvas.json'),JSON.stringify(result.doc,null,1))
      writeFileSync(file('design.pptx'),exportDocToPptx(result.doc))
      writeFileSync(file('replay.json'),JSON.stringify({renderAndExportMs:Math.round(performance.now()-started),renders:index}))
      console.log(c.id,result.report.status,result.report.comparison.winner,result.report.after,result.report.missing)
    } catch(e) {
      if(e===stop) {console.log(c.id,'ready');continue}
      console.error(c.id,e.message)
      failed++
    }
  }
} finally {studio.server.close()}
if(failed)process.exitCode=1
