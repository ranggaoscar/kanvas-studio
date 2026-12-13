// Compose in slide coordinates. All titles, rows and figures stay editable.
import { layoutTeksServer } from './layout.js'
import { deckPlate } from './deck-art.js'
import { projectMark } from './project-art.js'
import { subjectDrawing, readSketch, drawSubject } from './slide-art.js'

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

// Reserve real copy space before drawing the artwork. A long headline can
// borrow space from the art, never from the subhead or the attribution.
export function projectOpening(out,sl,ctx,dir,seed) {
  const {W,H,mx,my,cw,pfx,fonts:f,palette:p,inkAccent:ink,judul,subtitle,author,date,logoSrc}=ctx
  const heading=slideText(sl.heading||judul), sub=slideText(sl.body||subtitle)
  if (!heading) return false
  const meta=[sl.author||author,sl.date||date].filter(Boolean).join('   /   ')
  const plain=dir.motif==='none', bottom=!plain && dir.placement==='base'
  const left=dir.placement==='left', gap=Math.round(cw*.042)
  const candidates=(plain?[0]:[.36,.42,.48]).map(share=>{
    const layers=[]
    const side=Math.min(Math.round(cw*share),H-my)
    const w=bottom||plain?cw:cw-side-gap
    const x=left&&!bottom&&!plain?mx+side+gap:mx
    const edge=bottom?Math.floor(H*(1-share)):H-my
    const eyebrowW=meta&&bottom?w*.58:w
    const inset=logoSrc?88:0
    if(sl.eyebrow)typeBlock(layers,{id:pfx+'_ey',copy:sl.eyebrow,x:x+inset,y:my+(logoSrc?8:0),w:eyebrowW-inset,h:54,font:f.mono,size:25,weight:700,color:ink})
    if(meta)typeBlock(layers,{id:pfx+'_meta',copy:meta,x:bottom?x+w*.61:x,y:bottom?my:edge-52,
      w:bottom?w*.39:w,h:52,font:f.mono,size:22,color:ink,align:bottom?'kanan':'kiri'})
    const y=my+(logoSrc||sl.eyebrow||bottom&&meta?84:10), end=edge-(bottom?24:meta?88:12)
    const stacked=!bottom || !sub
    const titleW=stacked?w:Math.floor(w*.61)
    const subH=stacked&&sub?Math.round((end-y)*.31):0
    const titleH=end-y-subH
    const size=Math.floor(H*(.134+dir.energy*.069))
    typeBlock(layers,{id:pfx+'_t',copy:heading,x,y,w:titleW,h:titleH-16,font:f.display,size,weight:800,color:p.text,lh:1.04})
    const title=layers.at(-1)
    const height=layoutTeksServer({...title,w:titleW*.94}).h
    const offset=Math.max(0,Math.floor((titleH-16-height)*.42))
    title.y+=offset
    if(sub)typeBlock(layers,{id:pfx+'_sub',copy:sub,x:stacked?x:x+titleW+gap,y:stacked?y+titleH+8:y+14,
      w:stacked?Math.min(w,cw*.71):w-titleW-gap,h:stacked?subH-8:titleH-28,
      font:f.body,size:bottom?38:40,color:p.text,lh:1.27})
    const subSize=sub?layers.at(-1).ukuran:40
    const fit=layers.every(e=>e.y+layoutTeksServer({...e,w:e.w*.94}).h<=edge+1)
    const score=title.ukuran/size+Math.min(1,subSize/38)+share*(.8+dir.energy)
    return {layers,side,edge,x,score:fit?score:-Infinity}
  })
  const winner=candidates.sort((a,b)=>b.score-a.score)[0]
  if(!Number.isFinite(winner.score))return false
  const {side,edge}=winner
  if(logoSrc)out.push({id:pfx+'_logo',tipe:'gambar',nama:'Logo',x:winner.x,y:my,w:64,h:64,src:logoSrc,fit:'contain'})
  if(!plain){
    const wide=bottom && ['wave','terrain'].includes(dir.motif)
    const size=bottom?H-edge:side
    const rect=wide?{x:0,y:edge,w:W,h:size}:{
      x:bottom?(W-size)/2:left?mx:W-mx-size,y:bottom?edge:(H-size)/2,w:size,h:size}
    const art=readSketch(sl.sketches?.[0],heading+' '+sub)
    if(art)drawSubject(out,rect,p,art)
    else projectMark(out,rect,p,dir,seed)
  }
  out.push(...winner.layers)
  return true
}

// Do not force generic icons on unmatched points, numerical data or dense copy.
// Both arrangements reserve non-overlapping slots for the images and the text.
export function illustratedPage(out,sl,ctx,items,dir,previous) {
  if(!sl.heading || dir.motif==='none' || sl.illustration===false ||
      items.length<2 || items.length>4 || items.some(v=>!v.title || v.status || v.highlight))return null
  const drawings=items.map((item,i)=>subjectDrawing(item.title+' '+(item.detail||''),sl.sketches?.[i]))
  if(drawings.some(d=>!d) || new Set(drawings.map(d=>d.subject)).size!==items.length)return null
  const {mx,my,cw,H,pfx,fonts:f,palette:p,inkAccent:ink}=ctx
  const top=my+14, end=H-my-78, h=end-top, gap=Math.round(cw*.038)
  const rows=dir.placement!=='base' && dir.energy<.55 && items.length<=3
  const mode=rows?'illustrated-list':'illustrated-columns'
  if(previous===mode && !drawings.some(d=>d.layers))return null
  const layers=[]
  const right=rows && dir.placement==='right'
  const titleW=rows?cw*.36:sl.body?cw*.59:cw
  const tx=right?mx+cw-titleW:mx
  const ty=top+(sl.eyebrow?57:0)
  const headlineH=rows?h*.49:h*.27-(ty-top)
  typeBlock(layers,{x:tx,y:top,w:titleW,h:44,copy:sl.eyebrow,font:f.mono,size:23,weight:700,color:ink})
  typeBlock(layers,{id:pfx+'_hd',x:tx,y:ty,w:titleW,h:headlineH,copy:sl.heading,
    font:f.display,size:rows?84:79,weight:800,color:p.text,lh:1.05})
  typeBlock(layers,{x:rows?tx:mx+titleW+gap,y:rows?ty+headlineH+32:ty,w:rows?titleW:cw-titleW-gap,
    h:rows?h*.30:headlineH,copy:sl.body,font:f.body,size:32,color:p.muted,lh:1.27})
  const start=rows?top:top+h*.28
  const step=rows?h/items.length:(cw+gap)/items.length
  const itemH=rows?step:end-start, itemW=rows?cw-titleW-gap:step-gap
  const size=Math.min(itemW*.86,itemH*(rows ? .86 : .51))
  for (const [i,item] of items.entries()){
    const x=rows?(right?mx:mx+titleW+gap):mx+step*i, y=rows?top+step*i:start
    const art={x:rows?x:x+(itemW-size)/2,y:rows?y+(step-size)/2:y,w:size,h:size}
    drawSubject(layers,art,p,drawings[i])
    const base=rows?y:y+size+22, startX=rows?x+size+28:x
    const width=rows?itemW-size-28:itemW, remaining=itemH-(base-y)
    rule(layers,startX,base,width,i?2:5,i?p.rule:ink)
    const labelW=Math.min(64,width*.16)
    typeBlock(layers,{x:startX,y:base+22,w:labelW,h:remaining*.3,copy:item.badge||String(i+1).padStart(2,'0'),
      font:f.mono,size:23,weight:700,color:ink})
    const headingHeight=remaining*(item.detail ? .34 : .72)
    typeBlock(layers,{x:startX+labelW,y:base+13,w:width-labelW,h:headingHeight,copy:item.title,
      font:f.display,size:47,weight:700,color:p.text,lh:1.06})
    layers.at(-1).slotHeight=Math.floor(headingHeight)
    typeBlock(layers,{x:startX+labelW,y:base+remaining*.39+13,w:width-labelW,h:remaining*.56-12,copy:item.detail,
      font:f.body,size:29,color:p.muted,lh:1.18})
    if(item.detail)layers.at(-1).slotHeight=Math.floor(remaining*.56-12)
  }
  if(layers.some(e=>e.tipe==='teks' && (e.ukuran<21 || e.y+layoutTeksServer({...e,w:e.w*.94}).h>end+1)))return null
  out.push(...layers)
  return mode
}

// Spread short arguments across a baseline. Longer explanations stay in a
// reading column. Alternate when the same argument structure recurs.
export function projectSpread(out,sl,ctx,items,dir,seed,previous) {
  if(!sl.heading || items.length<2 || items.length>4 || items.some(v=>v.status || !v.title))return null
  const {mx,my,cw,H,pfx,fonts:f,palette:p,inkAccent:ink}=ctx
  const y=my+24, bottom=H-my-76, h=bottom-y, gap=Math.floor(cw*.029)
  const horizontal=dir.placement==='base' || dir.energy>.58
  const layouts=['columns','margin'].map(name=>{
    const layers=[], cols=name==='columns'
    const left=dir.placement!=='right'
    const titleW=cols?(sl.body?cw*.57:cw):cw*.39
    const tx=cols||left?mx:mx+cw-titleW
    const headY=y+(sl.eyebrow?69:8)
    const rowY=cols?y+h*.47:y
    const slot=cols?(cw+gap)/items.length:cw-titleW-gap*2
    const rowH=cols?bottom-rowY:h/items.length
    typeBlock(layers,{copy:sl.eyebrow,x:tx,y,w:titleW,h:53,font:f.mono,size:22,color:ink,weight:700})
    typeBlock(layers,{id:pfx+'_hd',copy:sl.heading,x:tx,y:headY,w:titleW,h:y+.43*h-headY,
      font:f.display,size:cols?105:80,color:p.text,weight:800,lh:1.06})
    typeBlock(layers,{copy:sl.body,x:cols?mx+titleW+gap:tx,y:cols?headY:y+h*.49,
      w:cols?cw-titleW-gap:titleW,h:cols ? .31*h : h*.45,font:f.body,size:31,color:p.muted,lh:1.25})
    const titles=[]
    for(const [i,item] of items.entries()){
      const x=cols?mx+i*slot:left?mx+titleW+gap*2:mx
      const yy=rowY+(cols?0:i*rowH), w=cols?slot-gap:slot
      const markerH=cols?Math.floor(rowH*.29):0, indent=cols?0:Math.floor(w*.115)
      const labelH=item.detail?(rowH-markerH)*.36:rowH-markerH-35
      rule(layers,x,yy,w,i?2:5,i?p.rule:ink)
      typeBlock(layers,{x,y:yy+18,w:cols?w:indent-10,h:markerH||rowH*.48,copy:item.badge||String(i+1).padStart(2,'0'),
        font:cols?f.display:f.mono,size:cols?92:27,weight:700,color:ink,lh:1.02})
      typeBlock(layers,{x:x+indent,y:yy+markerH+20,w:w-indent,h:labelH,copy:item.title,font:f.display,
        size:cols?50:45,weight:700,color:p.text,lh:1.08})
      titles.push(layers.at(-1).ukuran)
      typeBlock(layers,{x:x+indent,y:yy+markerH+labelH+29,w:w-indent,h:rowH-markerH-labelH-40,copy:item.detail,
        font:f.body,size:31,color:p.muted,lh:1.24})
    }
    const content=layers.filter(e=>e.tipe==='teks')
    const fit=content.every(e=>{
      const m=layoutTeksServer({...e,w:e.w*.94})
      return m.lw<=e.w && e.ukuran>=21 && e.y+m.h<=bottom+2
    })
    const score=Math.min(...titles)+(horizontal===cols?8:0)-(name===previous?19:0)
    if(!cols&&!sl.body&&dir.motif!=='none') {
      const size=Math.min(h*.39,titleW)
      projectMark(layers,{x:tx,y:bottom-size,w:size,h:size},p,dir,seed,true)
    }
    return {layers,score:fit?score:-Infinity,name}
  })
  const best=layouts.sort((a,b)=>b.score-a.score)[0]
  if(!Number.isFinite(best.score))return null
  out.push(...best.layers)
  return best.name
}

// Allocate the plot around its takeaway without rescaling or synthesizing data.
// Dense labels and multi-series plots keep the standard full-width layout.
export function projectChart(out,sl,ctx,dir) {
  const {mx,my,cw,H,pfx,fonts:f,palette:p,inkAccent:ink}=ctx
  const data=sl.chart?.data
  if(!sl.heading || sl.bullets?.length || sl.chart?.series || !Array.isArray(data) ||
      data.length<2 || data.length>6 || data.some(v=>String(v.label).length>18))return null
  const top=my+38, bottom=H-my-88, height=bottom-top
  const stacked=dir.placement==='base'
  const gap=Math.round(cw*.055), plotW=stacked?cw:Math.round(cw*.57)
  if(plotW<820)return null
  const contentW=stacked ? (sl.body?cw*.655:cw) : cw-plotW-gap
  const x=dir.placement==='left'?mx+plotW+gap:mx
  // Move a trailing parenthetical onto its own scale line only for the
  // narrow layout. The entire label remains visible and editable.
  const label=!stacked && String(sl.heading).match(/^(.+?)\s+\(((?:orang|pengunjung|persen|unit|kg|buah|pesanan|rupiah|juta|ribu|miliar|idr|usd|users|people|orders|units|percent)\b[^()]{0,25})\)$/i)
  const eyebrow=[sl.eyebrow,label?.[2]].filter(Boolean).join('  /  ')
  const y=top+(eyebrow?60:0)
  const h=stacked?Math.min(height*.32,262):sl.body?height*.48:height*.69
  const copy=[]
  typeBlock(copy,{copy:eyebrow,x,y:top,w:contentW,h:47,font:f.mono,size:22,weight:700,color:ink})
  typeBlock(copy,{id:pfx+'_hd',copy:label?.[1]||sl.heading,x,y,w:contentW,h,font:f.display,
    size:stacked?69:76,weight:800,color:p.text,lh:1.09})
  const title=copy.at(-1)
  // Keep a trailing unit with a word of context on narrow side headings.
  while(title.ukuran>=44){
    const lines=layoutTeksServer({...title,w:title.w*.94}).lines
    if(lines.length<=3 && !/^\([^()]+\)$/.test(lines.at(-1)))break
    title.ukuran-=2
  }
  if(title.ukuran<44)return null
  if(sl.body){
    const bodyX=stacked?mx+contentW+gap:x
    const bodyY=stacked?y:y+h+38
    rule(copy,bodyX,bodyY,94,6,ink)
    typeBlock(copy,{copy:sl.body,x:bodyX,y:bodyY+30,w:stacked?cw-contentW-gap:contentW,
      h:stacked?h-30:bottom-bodyY-30,font:f.body,size:38,weight:600,color:p.text,lh:1.24})
    if(copy.at(-1).ukuran<25)return null
  }
  const plotY=stacked?y+h+22:top
  if(bottom-plotY<Math.max(325,data.length*80))return null
  out.push(...copy)
  return {x:dir.placement==='right'?mx+cw-plotW:mx,y:Math.round(plotY),w:plotW,h:Math.floor(bottom-plotY)}
}

export function projectClose(out,sl,ctx,dir,seed) {
  const {mx,my,W,H,cw,fonts:f,pfx,palette:p,inkAccent:ink,judul}=ctx
  const body=[sl.body,...(sl.bullets||[])].map(slideText).filter(Boolean).join(' · ')
  const wide=dir.placement==='base' || dir.motif==='none'
  const size=Math.round(Math.min(cw*.34,H*.65))
  const x=wide?mx:mx+size+Math.round(cw*.078)
  const w=mx+cw-x
  const y=my+21, titleY=y+(sl.eyebrow?68:0)
  const edge=wide && dir.motif!=='none'?Math.floor(H*.62):H-my-10
  const paired=wide && body
  const slot=edge-titleY
  const titleW=paired?w*.56:w
  const layers=[]
  typeBlock(layers,{copy:sl.eyebrow,x,y,w,h:48,font:f.mono,size:22,color:ink,weight:700})
  typeBlock(layers,{id:pfx+'_ch',copy:sl.heading||judul,x,y:titleY,w:titleW,h:slot*(paired||!body ? .92 : .62),
    font:f.display,size:118,weight:800,color:p.text,lh:1.06})
  if(body)typeBlock(layers,{id:pfx+'_cb',copy:body,x:paired?x+w*.61:x,y:paired?titleY+10:titleY+slot*.69,
    w:paired?w*.39:w,h:slot*(paired ? .8 : .3),font:f.body,size:paired?34:37,color:p.text,lh:1.26})
  if(layers.some(e=>e.ukuran<21 || e.y+layoutTeksServer({...e,w:e.w*.94}).h>edge+1))return false
  const landscape=['wave','terrain'].includes(dir.motif)
  const art=wide?(landscape?{x:0,y:edge,w:W,h:H-edge}:{x:(W-H+edge)/2,y:edge,w:H-edge,h:H-edge}):
    {x:mx,y:(H-size)/2,w:size,h:size}
  const illustration=dir.motif!=='none' && readSketch(sl.sketches?.[0],slideText(sl.heading)+' '+body)
  if(illustration)drawSubject(out,art,p,illustration)
  else projectMark(out,art,p,dir,seed,true)
  out.push(...layers)
  return true
}

// Feature descriptions should read like a material study, not a KPI dashboard.
// Reuse the original asset and keep each caption independent and editable.
export function featureStudy(out,ctx,cards,photo,body) {
  const {mx,cw,bodyTop:y,bodyH:h,palette:p,fonts:f,inkAccent}=ctx
  const imageW=Math.floor(cw*.39)
  const x=mx+imageW+56, w=cw-imageW-56
  const step=Math.floor((h-(body?102:8))/cards.length)
  out.push({tipe:'gambar',nama:'Detail material',x:mx,y,w:imageW,h:h-12,
    src:photo.imageSrc,fit:'cover',dekoratif:true,
    photo:{aspect:photo.imageAspect,x:photo.imageFocus?.x??.5,y:photo.imageFocus?.y??.5,zoom:1.13}})
  cards.forEach((card,i)=>{
    const top=y+i*step, head=card.value||card.title||card.label
    const detail=[card.value && (card.title||card.label),card.detail||card.body].filter(Boolean).join(' · ')
    rule(out,x,top,w,i?2:5,i?p.rule:p.accent)
    typeBlock(out,{x,y:top+23,w:70,h:46,copy:String(i+1).padStart(2,'0'),font:f.mono,size:25,color:inkAccent,weight:700})
    typeBlock(out,{x:x+78,y:top+15,w:w-78,h:step*.38,copy:head,font:f.display,size:42,color:p.text,weight:700})
    typeBlock(out,{x:x+78,y:top+step*.44,w:w-78,h:step*.49,copy:detail,font:f.body,size:27,color:p.muted})
  })
  if(body)typeBlock(out,{x,y:y+h-89,w,h:78,copy:body,font:f.body,size:26,color:p.text})
}

// Retain whole cells. Measure the tallest wrapped label in each row before
// allocating vertical padding so a long note does not run into the footer.
export function fitTableRows(table,available) {
  const rows=table.anak.filter(r=>r.tata?.arah==='baris' && r.anak?.length)
  if (!rows.length) return
  const budget=available-(rows.length-1)*table.tata.jarak
  for (let size=32; size>=18; size--) {
    const height=rows.reduce((sum,row)=>sum+Math.max(...row.anak.map(cell=>
      layoutTeksServer({...cell,w:cell.w*.92,ukuran:Math.min(size,cell.ukuran)}).h)),0)
    const pad=Math.min(rows[0].tata.padding[0],Math.floor((budget-height)/(2*rows.length)))
    if (pad<8 && size>18) continue
    if (pad<5) throw Error('Tabel terlalu padat. Bagi materi ke beberapa halaman.')
    for(const row of rows){
      row.tata.padding[0]=row.tata.padding[2]=pad
      for (const cell of row.anak) cell.ukuran=Math.min(size,cell.ukuran)
    }
    return
  }
}

// Use the right edge for the event details when no photographic closing was
// requested. Dates stay as complete, searchable strings in the exported deck.
export function schedulePanel(out,ctx,x,width,details,paperInk) {
  const {fonts:f,H,palette:p,pfx}=ctx
  const inset=Math.floor(width*.08), w=width-2*inset
  out.push({tipe:'kotak',nama:'Jadwal',x,y:0,w:width,h:H,fill:p.accent,dekoratif:true})
  const start=H*.15
  const step=H*.42/(details.length-1)
  rule(out,x+inset,start,w,4,paperInk)
  typeBlock(out,{id:pfx+'_date',x:x+inset,y:start+30,w,h:H*.32,copy:details[0],font:f.display,
    size:Math.min(118,width*.19),weight:800,color:paperInk,lh:1.02})
  for (const [i,copy] of details.slice(1).entries()) {
    const top=H*.53+i*step
    rule(out,x+inset,top,w,2,paperInk)
    typeBlock(out,{id:pfx+'_detail'+i,x:x+inset,y:top+18,w,h:step-32,copy,font:f.body,
      size:i?34:42,weight:i?500:700,color:paperInk})
  }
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
