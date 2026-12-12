import { seedFor } from './creative-art.js'
import { MOTIFS } from './creative-brief.js'
import { ensureInkContrast } from './dataviz.js'
import { productOpening } from './product.js'

const companions = { veins:'arch', arch:'fold', fold:'weave', weave:'bloom', echo:'ripple', ripple:'echo', bloom:'weave' }
export const tasteWeights = { hierarchy:20, composition:20, typography:15, color:10, originality:15, relevance:15, finish:5 }

export function weightedTaste(scores) {
  if (!Array.isArray(scores) || scores.length!==7 || !scores.every(v=>Number.isFinite(v)&&v>=0&&v<=10)) return null
  return Math.round(Object.values(tasteWeights).reduce((sum,w,i)=>sum+w*scores[i],0)/10)
}

// B and C reflow only the opening page. Content slides and text identities
// remain the same for all proposals, so a patch cannot change source facts.
function alternative(plan,format,brief,route,version) {
  const {style}=plan
  const primary=MOTIFS.includes(plan.strategy?.motif) ? plan.strategy.motif : brief.motif
  const motif=route==='B' || version>=2?primary:companions[primary]
  const seed=seedFor(plan.title+motif)
  const texts=plan.pages[0].nodes.filter(n=>n.kind==='text')
  const title=texts.find(n=>n.role==='title')
  const rest=texts.filter(n=>n!==title)
  const landscape=format.w>format.h
  const side=route==='B'
  const background=side?'paper':'ink'
  const fg=side?'ink':'paper'
  const left=side ? 58 : 55
  const stacked=rest.length>4 || rest.some(t=>t.text.length>120)
  const width=side && landscape?415:890
  const align=side?'left':(seed%2?'center':'right')
  const titleY=side?landscape?175:50:landscape?102:505
  const titleH=side?landscape?335:228:landscape?335:214
  const art=side
    ? landscape?[510,60,435,880]:[58,295,884,stacked?298:393]
    : landscape?[0,0,458,1000]:[0,0,1000,466]
  const titleBox=landscape&&!side?[503,titleY,442,titleH]:[left,titleY,width,titleH]
  const heading={...title,box:titleBox,paint:fg,align,
    font:side?(primary==='veins'||primary==='arch'?'serif':'sans'):(title.font==='serif'?'sans':'serif'),
    size:landscape?144:side?176:133,weight:700}
  const top=side?landscape?548:stacked?630:734:landscape?485:744
  const maxY=landscape?920:950
  const x=titleBox[0], w=titleBox[2]
  const columns=!landscape && rest.length>=2 && rest.length<=6 && rest.every(t=>t.text.length<80)
  const rows=columns?Math.ceil(rest.length/2):rest.length
  const rowH=Math.floor((maxY-top)/Math.max(1,rows))
  const bottom=rest.map((n,i)=>{
    const full=!columns || (i===0 && rest.length%2===1)
    const col=columns?(i+rest.length%2)%2:0
    const row=columns?Math.floor((i+rest.length%2)/2):i
    const tw=full?w:Math.floor(w*.474)
    return {...n,box:[x+(full||!col?0:w-tw),top+rowH*row,tw,Math.max(1,rowH-12)],
      weight:n.role==='cta'||n.role==='subtitle'?700:400,font:n.role==='detail'?'mono':'sans',
      size:Math.min(n.role==='subtitle'?52:40,Math.max(26,Math.round(rowH*format.h/1750))),
      paint:n.role==='cta'?'accent':fg,align:full?align:col?'right':'left'}
  })
  // The motif is compiled from fixed mathematical primitives, never model code.
  const visual={kind:'motif',id:'visual'+route,box:art,motif,seed,paint:'accent'}
  // Preserve the bespoke silhouettes as one cluster, without distorting them.
  const artwork=plan.pages[0].nodes.filter(n=>n.kind!=='text' && n.box[2]>=12 && n.box[3]>=12 &&
    !(n.kind==='rect' && n.box[2]*n.box[3]>900000))
  let illustration=[visual]
  if (version>=2 && side && artwork.length) {
    const ax=Math.min(...artwork.map(n=>n.box[0])), ay=Math.min(...artwork.map(n=>n.box[1]))
    const aw=Math.max(...artwork.map(n=>n.box[0]+n.box[2]))-ax
    const ah=Math.max(...artwork.map(n=>n.box[1]+n.box[3]))-ay
    const scale=Math.min(art[2]/aw,art[3]/ah)
    const dx=art[0]+(art[2]-aw*scale)/2,dy=art[1]+(art[3]-ah*scale)/2
    const old=plan.pages[0].background
    illustration=artwork.map(n=>{
      const [l,t,width,height]=n.box
      return {...n,paint:n.paint===old?background:n.paint===background?old:n.paint,
        box:[dx+(l-ax)*scale,dy+(t-ay)*scale,width*scale,height*scale].map(Math.round)}
    })
  }
  const rail={id:'rail'+route,kind:'rect',paint:'accent',box:[x,top-20,w,3]}
  const nodes=[...illustration,...(rest.length?[rail]:[]),heading,...bottom]
  return {...plan,style:{...style,accent:ensureInkContrast(style.accent,style[background],2.4)},
    pages:[{background,nodes},...plan.pages.slice(1)]}
}

export function proposals(plan,format,brief,version=2,product=null) {
  const routes=['A','B','C']
  // Stable across retries, with no fixed first slot for the model's drawing.
  const offset=version===1?0:seedFor(plan.title)%routes.length
  return routes.map((key,i)=>{
    const route=routes[(i+offset)%routes.length]
    return {key,route,plan:product ? productOpening(plan,format,route,product.aspect)
      : route==='A'?plan:alternative(plan,format,brief,route,version)}
  })
}

export function compareDocument(docs) {
  const covers=docs.map((doc,i)=>{
    const ab=doc.artboards[0]
    const key='ABC'[i]
    return {...ab,id:'cover'+key,nama:'Konsep '+key,x:i*(ab.w+160),
      elemen:ab.elemen.map(e=>({...e,id:key+'_'+e.id}))}
  })
  const body=docs[0].artboards.slice(1).map(a=>({...a,x:a.x+2*(a.w+160)}))
  return {versi:1,judul:'Perbandingan',meta:{compare:true},artboards:[...covers,...body]}
}

export function chooseProposal(options,qa,answer,preferredRoute) {
  const ratings=answer?.ratings
  const table=options.map(({key,route},i)=>{
    const page=qa.metrics[i]
    const scores=ratings?.[key]
    const taste=weightedTaste(scores)
    return {key,route,qa:page.skor,issues:page.issues,taste,scores:taste==null?null:scores}
  })
  const ranked=table.every(r=>r.taste!=null)
  const safe=table.filter(r=>!r.issues)
  const pool=safe.length?safe:table.slice()
  const preference=ranked ? answer?.candidate : options.find(o=>o.route==='A').key
  const best=pool.sort((a,b)=>a.issues-b.issues || (ranked?b.taste-a.taste:0) ||
    Number(preference===b.key)-Number(preference===a.key) || b.qa-a.qa)[0]
  // Explicit personal preferences can break a close race, never override
  // a blocker or rewrite the model's original ratings.
  const personal=ranked && safe.find(r=>r.route===preferredRoute && r.taste>=best.taste-4 && r.qa>=best.qa-4)
  const pick=personal || best
  const i=table.indexOf(pick)
  const selected=[qa.metrics[i],...qa.metrics.slice(3)]
  return {winner:pick.key,table,plan:options[i].plan,ranked,personalized:pick!==best,
    before:{score:Math.round(selected.reduce((s,m)=>s+m.skor,0)/selected.length),
      issues:selected.filter(m=>m.issues).map(m=>m.id)}}
}
