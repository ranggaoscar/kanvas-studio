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

// Recognize only a numbered horizontal sequence with one label per station.
// Never rearrange a chart just because it contains small positive numbers.
export function alignProcess(page) {
  const text=page.nodes.filter(n=>n.kind==='text' && n.role!=='title')
  const byX=(a,b)=>a.box[0]-b.box[0]
  const steps=text.filter(n=>/^0?[1-6]$/.test(n.text)).sort(byX)
  const n=steps.length
  if (n<3 || text.length!==2*n || steps.some((e,i)=>Number(e.text)!==i+1 ||
    Math.abs(e.box[1]-steps[0].box[1])>28)) return page
  const labels=text.filter(e=>!steps.includes(e)).sort(byX)
  if (labels.some((e,i)=>e.box[1]<steps[i].box[1] || e.box[1]-steps[i].box[1]>145 ||
    !/\p{L}/u.test(e.text) || /\d/.test(e.text))) return page
  const markers=page.nodes.filter(e=>['ellipse','path'].includes(e.kind) && e.box[2]<=65 &&
    e.box[3]<=100 && e.box[1]<=steps[0].box[1] && steps[0].box[1]-e.box[1]<=220).sort(byX)
  if (markers.length!==n || markers.filter(e=>e.kind==='ellipse').length<n-1) return page
  const centers=markers.map(e=>Math.round(e.box[0]+e.box[2]/2))
  if (centers.some((v,i)=>v<35 || v>965 || (i && v-centers[i-1]<130))) return page
  const updates=new Map()
  centers.forEach((cx,i)=>{
    const left=i ? Math.round((centers[i-1]+cx)/2)+10 : 36
    const right=i<n-1 ? Math.round((centers[i+1]+cx)/2)-10 : 964
    const [,y,,height]=steps[i].box
    updates.set(steps[i],{...steps[i],align:'center',box:[cx-34,y,68,height]})
    const label=labels[i]
    const w=Math.min(right-left,Math.max(110,label.box[2]))
    const x=Math.min(right-w,Math.max(left,Math.round(cx-w/2)))
    updates.set(label,{...label,align:'center',box:[x,label.box[1],w,label.box[3]]})
  })
  return {...page,nodes:page.nodes.map(node=>updates.get(node)||node)}
}

// Recompose the opening first. A/B/C keep the same source copy and notes.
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
  const spread=landscape && side && version>=3 && rest.length<=4
  if (spread) art.splice(0,4,55,426,445,504)
  const titleBox=spread?[52,47,896,310]:landscape&&!side?[503,titleY,442,titleH]:[left,titleY,width,titleH]
  const heading={...title,box:titleBox,paint:fg,align,
    font:side?(primary==='veins'||primary==='arch'?'serif':'sans'):(title.font==='serif'?'sans':'serif'),
    size:landscape?144:side?176:133,weight:700}
  const top=spread?447:side?landscape?548:stacked?630:734:landscape?485:744
  const maxY=landscape?920:950
  const x=spread?555:titleBox[0], w=spread?390:titleBox[2]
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
  if (spread) rail.box=[52,386,896,4]
  const nodes=[...illustration,...(rest.length?[rail]:[]),heading,...bottom]
  return {...plan,style:{...style,accent:ensureInkContrast(style.accent,style[background],2.4)},
    pages:[{...plan.pages[0],background,nodes},...plan.pages.slice(1)]}
}

// Keep the axes, markers, labels and illustrations in a shared coordinate
// system. A page can change composition without permuting its data points.
function reframe(page, route, index, closing, coverTitle) {
  const sourceTitle = page.nodes.find(n=>n.role==='title')
  const unique = role => {
    const matches = page.nodes.filter(n=>n.role===role)
    return matches.length===1 ? matches[0] : null
  }
  // A repeated project name belongs in the running head. Keep paired
  // labels and measurements with the graph instead of promoting a lone value.
  const lead = unique('subtitle') || (closing && unique('cta')) ||
    (!page.nodes.some(n=>n.role==='subtitle') && unique('body'))
  const promote = sourceTitle.text===coverTitle && lead && !/^\s*(?:Rp\s*)?[\d.,%\s]+$/i.test(lead.text)
  const heading = promote ? lead : sourceTitle
  const content = page.nodes.filter(n=>n!==heading && n!==sourceTitle)
  const bg=route==='C'?'ink':'paper'
  const ink=bg==='ink'?'paper':'ink'
  const caption = content.filter(n=>n.kind==='text')
  const eyebrow = caption.length===1 && caption[0].role==='detail' &&
    caption[0].text.length<=30 && !/\d/.test(caption[0].text) ? caption[0] : null
  const bounds = content.filter(n=>{
    if (n===eyebrow) return false
    if (n.kind!=='rect') return true
    const [,top,width,height] = n.box
    if (n.paint===page.background && width*height>=900000) return false
    // Replace decorative dividers in the new type grid, retaining chart axes.
    return !(height<=6 && width>400 && n.paint==='accent' && (top<110 || eyebrow))
  })
  if (!bounds.length) return page
  const x=Math.min(...bounds.map(n=>n.box[0])), y=Math.min(...bounds.map(n=>n.box[1]))
  const w=Math.max(...bounds.map(n=>n.box[0]+n.box[2]))-x
  const h=Math.max(...bounds.map(n=>n.box[1]+n.box[3]))-y
  const dense = w/h>1.45 || bounds.length>=12 || caption.length>4
  const side = route==='B' && !dense
  const reverse = side && (closing || index%2===0)
  const bottom = route==='B' && !side
  const hasEyebrow = promote || eyebrow
  const titleBox = side ? [reverse?660:48,215,298,660] :
    [50,bottom?765:hasEyebrow?103:51,900,hasEyebrow?143:187]
  const area = side ? [reverse?45:400,65,555,870] :
    [56,bottom?60:282,888,655]
  const scale = Math.min(area[2]/w,area[3]/h,1.55)
  const dx = area[0]+(area[2]-w*scale)/2, dy = area[1]+(area[3]-h*scale)/2
  const moved = bounds.map(n=>{
    const [l,t,width,height]=n.box
    const box=[dx+(l-x)*scale,dy+(t-y)*scale,width*scale,height*scale].map(v=>Math.max(1,Math.round(v)))
    const paint = n.paint===page.background ? bg : n.paint===bg ? page.background : n.paint
    return n.kind==='text' ? {...n,box,paint,size:Math.min(260,Math.max(18,Math.round(n.size*scale)))} : {...n,box,paint}
  })
  const title = {...heading,role:'title',box:titleBox,paint:ink,
    font:route==='B'?'sans':'serif',size:side?100:87,weight:700,
    align:side?'left':route==='C'?'center':'left'}
  const rule={id:'rule'+index,kind:'rect',paint:'accent',
    box:side?[reverse?660:48,185,105,12]:bottom?[50,700,104,12]:[452,249,96,8]}
  const captions = [...(promote?[sourceTitle]:[]),...(eyebrow?[eyebrow]:[])]
  const running = captions.map((n,i)=>{
    const [l,t,width,height]=side?[titleBox[0],52+i*61,298,56]:bottom?[180,681,766,64]:[50,38,900,54]
    const split=!side && captions.length===2
    return {...n,role:'detail',font:'mono',size:32,weight:700,align:split?(i?'right':'left'):title.align,
      paint:i?'accent':ink,box:[l+(split?i*width*.52:0),t,split?width*.48:width,height].map(Math.round)}
  })
  return {...page,background:bg,nodes:[rule,...moved,...running,title]}
}

function deckVariant(plan,route) {
  if (route==='A' || plan.pages.length<2) return plan
  const coverTitle = plan.pages[0].nodes.find(n=>n.role==='title').text
  return {...plan,pages:plan.pages.map((p,i)=>i===0?p:reframe(p,route,i,i===plan.pages.length-1,coverTitle))}
}

export function proposals(plan,format,brief,version=3,product=null) {
  const routes=['A','B','C']
  // Stable across retries, with no fixed first slot for the model's drawing.
  const offset=version===1?0:seedFor(plan.title)%routes.length
  return routes.map((key,i)=>{
    const route=routes[(i+offset)%routes.length]
    const opening=product ? productOpening(plan,format,route,product.aspect)
      : route==='A'?plan:alternative(plan,format,brief,route,version)
    return {key,route,plan:version>=3?deckVariant(opening,route):opening}
  })
}

export function compareDocument(docs) {
  const artboards=docs[0].artboards.flatMap((_,page)=>docs.map((doc,i)=>{
    const ab=doc.artboards[page]
    const key='ABC'[i]
    return {...ab,id:'study'+key+page,nama:'Konsep '+key+' · '+(page+1),x:i*(ab.w+160),y:page*(ab.h+100),
      elemen:ab.elemen.map(e=>({...e,id:key+'_'+e.id}))}
  }))
  return {versi:1,judul:'Perbandingan',meta:{compare:true},artboards}
}

export function chooseProposal(options,qa,answer,preferredRoute) {
  const ratings=answer?.ratings
  const table=options.map(({key,route},i)=>{
    const pages=qa.metrics.filter((_,index)=>index%options.length===i)
    const score=Math.round(pages.reduce((s,p)=>s+p.skor,0)/pages.length)
    const scores=ratings?.[key]
    const taste=weightedTaste(scores)
    return {key,route,qa:score,issues:pages.reduce((s,p)=>s+p.issues,0),taste,scores:taste==null?null:scores}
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
  const selected=qa.metrics.filter((_,index)=>index%options.length===i)
  return {winner:pick.key,table,plan:options[i].plan,ranked,personalized:pick!==best,
    before:{score:pick.qa,metrics:selected,
      issues:selected.filter(m=>m.issues).map(m=>m.id)}}
}
