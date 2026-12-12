// Compose in slide coordinates. All titles, rows and figures stay editable.
import { layoutTeksServer } from './layout.js'
import { deckPlate } from './deck-art.js'

export function slideText(value) {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim()
  if (Array.isArray(value)) return value.map(slideText).filter(Boolean).join(' · ')
  const head = value.title ?? value.judul ?? value.label ?? value.heading ?? value.teks ?? value.text
  const info = value.detail ?? value.desc ?? value.description ?? value.body ?? value.subjudul ?? value.value
  if (head == null && info == null) throw Error('Slide content needs a text, title or detail field.')
  return [head, info].map(slideText).filter(Boolean).join(' — ')
}

// Shrink only inside the allocated slot. The final deck fit still checks every layer.
function typeBlock(out, {x,y,w,h,copy,font,size,weight=500,color,lh=1.15,id,align='kiri',name}) {
  const teks = slideText(copy)
  if (!teks) return
  const e = {tipe:'teks', x:Math.round(x), y:Math.round(y), w:Math.floor(w), teks, font, ukuran:Math.round(size),
    tebal:weight, warna:color, lh, rata:align, ...(name ? {nama:name} : {}), ...(id ? {id} : {})}
  while (e.ukuran > 16) {
    const m = layoutTeksServer({...e,w:e.w*.94})
    if (m.h <= h && m.lw <= e.w*.97) break
    e.ukuran = Math.max(16, Math.floor(e.ukuran * Math.min(.95, Math.sqrt(h/Math.max(m.h,1)), e.w*.94/Math.max(m.lw,1))))
  }
  out.push(e)
}
function rule(out,x,y,w,h,fill) {
  out.push({tipe:'kotak',nama:'Garis editorial',x:Math.round(x),y:Math.round(y),w:Math.round(w),h,fill,dekoratif:true})
}

// Lead with the argument on the left. Address, schedule, scope and action items
// keep their own lines on the right, even if the visual provider is unavailable.
export function narrativePage(out,sl,ctx,items) {
  const {pfx,fonts:f,mx,my,cw,H,palette:p,inkAccent:ink}=ctx
  const left=Math.round(cw*(items.length>3 ? .39 : .435)), gap=Math.round(cw*.065)
  const right=cw-left-gap, x=mx+left+gap, bottom=H-my-76
  const top=my+43
  const copyY=top+(sl.eyebrow?80:25)
  const title=sl.heading || sl.body
  const sub=sl.heading ? sl.body : ''
  const headlineH=sub?(bottom-copyY)*.52:bottom-copyY-26
  rule(out,mx,top-18,Math.min(120,left*.23),7,ink)
  typeBlock(out,{x:mx,y:top+12,w:left,h:46,copy:sl.eyebrow,font:f.mono,size:21,weight:700,color:ink})
  typeBlock(out,{id:pfx+'_hd',x:mx,y:copyY,w:left,h:headlineH,copy:title,font:f.display,size:77,weight:800,color:p.text,lh:1.06})
  const subY=copyY+headlineH+28
  typeBlock(out,{x:mx,y:subY,w:left*.96,h:bottom-subY,copy:sub,font:f.body,size:33,color:p.muted,lh:1.34})
  const rowH=Math.floor((bottom-top)/items.length)
  const idxW=items.length>1 ? Math.round(right*.12) : 0
  items.forEach(({title,detail,status},i)=>{
    const base=top+i*rowH
    rule(out,x,base,right,i?2:4,i?p.rule:ink)
    const py=base+Math.min(46,rowH*.18)
    if(idxW)typeBlock(out,{x,y:py+4,w:idxW-6,h:rowH*.46,copy:String(i+1).padStart(2,'0'),font:f.mono,size:27,weight:700,color:ink})
    const withDetail=Boolean(detail)
    const slot=withDetail ? Math.min(100,rowH*.34) : rowH*.68
    const single=items.length===1 && withDetail
    const caption=status ? status+'  /  '+title : title
    typeBlock(out,{x:x+idxW,y:py,w:right-idxW,h:slot,copy:caption,font:single?f.mono:f.display,
      size:single?26:items.length<4?43:33,weight:700,color:single?ink:p.text,lh:1.1})
    const gap=single ? 86 : Math.min(slot,layoutTeksServer(out.at(-1)).h)+14
    if(withDetail)typeBlock(out,{x:x+idxW,y:py+gap,w:right-idxW,h:rowH*.41,copy:detail,
      font:single?f.display:f.body,size:single?64:items.length<4?30:24,weight:single?700:400,color:single?p.text:p.muted,lh:1.22})
  })
}

// A quote and its context must both be on the exported slide, not just in metadata.
export function statementPage(out,sl,ctx) {
  const {pfx,fonts:f,mx,my,cw,H,palette:p,inkAccent:ink}=ctx
  const seen=new Set()
  function distinct(value) {
    const text=slideText(value)
    const key=text.toLowerCase().replace(/\s+/g,' ').trim()
    if(!key||seen.has(key))return ''
    seen.add(key)
    return text
  }
  const line=distinct(sl.quote || sl.heading || sl.body)
  const heading=distinct(sl.heading)
  const eyebrow=distinct(sl.eyebrow)
  const body=[sl.body,...(sl.bullets||[])].map(distinct).filter(Boolean).join(' · ')
  const by=distinct(sl.author)
  const numeric=/^(?:[+−-]\s*)?(?:(?:Rp|IDR|\$)\s*)?\d/i.test(line)
  const top=my+36, w=Math.round(cw*.92), footer=H-my-98
  rule(out,mx,top,cw,2,p.rule)
  rule(out,mx,top,Math.round(cw*.18),7,ink)
  const topic=[eyebrow,heading].filter(Boolean).join('   /   ')
  typeBlock(out,{id:pfx+'_hd',x:mx,y:top+37,w:cw,h:H*.119,copy:topic,font:f.body,size:41,weight:600,color:p.text})
  const y=top+(topic?H*.20:H*.12)
  const lower=footer-(body?H*.125:0)-(by?70:0)
  const quoteMark=!numeric&&by
  if(quoteMark)typeBlock(out,{id:pfx+'_qm',x:mx,y,w:100,h:150,copy:'“',font:f.display,size:128,weight:800,color:ink,lh:1})
  typeBlock(out,{id:pfx+'_qt',x:mx+(quoteMark?96:0),y,w:w-(quoteMark?96:0),h:lower-y-10,copy:line,
    font:f.display,size:numeric?135:line.length<55?104:78,weight:800,color:numeric?ink:p.text,lh:1.08})
  typeBlock(out,{id:pfx+'_body',x:mx,y:lower+8,w,h:H*.11,copy:body,font:f.body,size:34,color:p.text,lh:1.25})
  if(by)typeBlock(out,{id:pfx+'_qa',x:mx,y:footer-52,w,h:70,copy:'— '+by,font:f.mono,size:26,weight:600,color:ink})
}

// A principal figure with a ruled comparison column for numeric summaries.
export function metricPage(out,sl,ctx,cards) {
  const {fonts:f,mx,cw,bodyTop,bodyH,palette:p,inkAccent:ink}=ctx
  const w=Math.round(cw*.51), gap=Math.round(cw*.055), right=cw-w-gap
  const x=mx+w+gap, y=bodyTop+24, h=bodyH-(sl.body?142:48)
  const [lead,...rest]=cards
  rule(out,mx,y,w,6,ink)
  typeBlock(out,{x:mx,y:y+42,w,h:h*.17,copy:lead.title||lead.label,font:f.body,size:38,weight:600,color:p.text})
  typeBlock(out,{x:mx,y:y+h*.29,w,h:h*.43,copy:lead.value,font:f.display,size:139,weight:800,color:ink,lh:1.04})
  typeBlock(out,{x:mx,y:y+h*.75,w,h:h*.23,copy:lead.detail||lead.body,font:f.body,size:27,color:p.muted})
  const rh=h/rest.length
  rest.forEach((item,i)=>{
    const top=y+i*rh
    rule(out,x,top,right,2,p.rule)
    typeBlock(out,{x,y:top+16,w:right,h:rh*.24,copy:item.title||item.label,font:f.body,size:26,color:p.muted})
    const detail=item.detail||item.body
    typeBlock(out,{x,y:top+rh*.34,w:right,h:rh*(detail ? .34 : .55),copy:item.value,font:f.display,size:68,weight:700,color:p.text})
    if(detail)typeBlock(out,{x,y:top+rh*.73,w:right,h:rh*.24,copy:detail,font:f.body,size:22,color:p.muted})
  })
  if(sl.body) {
    rule(out,mx,y+h+9,cw,2,p.rule)
    typeBlock(out,{x:mx,y:y+h+35,w:cw,h:76,copy:sl.body,font:f.body,size:32,weight:600,color:p.text})
  }
}

// Give short steps and items the same visual weight without oversized empty cards.
export function sequencePage(out,ctx,items,art=[]) {
  const {fonts:f,mx,cw,bodyTop,bodyH,palette:p,inkAccent:ink}=ctx
  const w=Math.floor(cw/items.length),pad=Math.round(w*.055)
  const lineY=bodyTop+Math.round(bodyH*(art.length ? .58 : .4))
  const size=Math.min(w-3*pad, Math.floor(bodyH*.49))
  if (!art.length) {
    const width=w*items.length-pad
    out.push({tipe:'path',nama:'Process rail',x:mx,y:lineY,w:width,h:4,vb:[width,4],
      d:'M0 2H'+width,garis:{warna:p.text,tebal:3},fill:null,dekoratif:true})
  }
  items.forEach((item,i)=>{
    const x=mx+i*w
    if(art.length) {
      deckPlate(out,{x,y:bodyTop+6,w:w-pad,h:size},art[i],{...p,accentInk:p.accent},i)
    } else {
      typeBlock(out,{x,y:lineY-bodyH*.27,w:w-pad,h:bodyH*.23,copy:item.badge||String(i+1).padStart(2,'0'),font:f.display,
        size:140,weight:800,color:ink,lh:1.03})
    }
    if (art.length) rule(out,x,lineY,w-pad,4,p.text)
    if(!art.length && i<items.length-1) {
      out.push({tipe:'path',nama:'Arah proses',x:x+w-pad-29,y:lineY-11,w:30,h:26,vb:[30,26],d:'M0 0L30 13L0 26Z',fill:p.text,dekoratif:true})
    }
    const copy=item.title || item.label || item.judul
    typeBlock(out,{x,y:lineY+28,w:w-pad*2,h:bodyH*.16,copy,font:f.display,size:44,weight:700,color:p.text})
    typeBlock(out,{x,y:lineY+bodyH*.21,w:w-pad*2,h:bodyH*.15,copy:item.detail||item.body,font:f.body,size:30,color:p.muted})
  })
}

export function printItems(cards) {
  const motifs=cards.map(c=>{
    const title=String(c.title || c.label)
    if(/tote bag|tas kain/i.test(title))return 'tote'
    if(/tinta|ink/i.test(title))return 'ink'
    if(/alat cetak|rakel|screen print/i.test(title))return 'press'
  })
  return motifs.every(Boolean)&&new Set(motifs).size===cards.length?motifs:null
}
