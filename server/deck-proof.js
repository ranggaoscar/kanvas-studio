import {ensureInkContrast} from './dataviz.js'
import {layoutTeksServer} from './layout.js'

const hex = color=>typeof color==='string' && /^#[\da-f]{6}$/i.test(color)
function unlocked(el,byId){
  if (el.tipe!=='teks'||!el.teks||el.dekoratif||el.rotasi||(el.opacity??1)!==1) return false
  for(let p=el,n=0;p;p=byId.get(p.induk)){
    if(++n>byId.size || p.kunci || p.sembunyi || p.hidden || p.rotasi || (p.opacity??1)!==1)return false
  }
  return true
}

// Only reason about solid rectangles. Actual pixels decide for complex
// backgrounds, shadows, images, curves and overlapping translucent shapes.
function background(ab,el,i){
  const bottom=el.y+layoutTeksServer(el).h, right=el.x+el.w
  for(let j=i-1;j>=0;j--){
    const s=ab.elemen[j]
    if(s.sembunyi || s.opacity===0 || s.tipe==='teks' ||
       s.x>=right || s.y>=bottom || s.x+s.w<=el.x || s.y+s.h<=el.y)continue
    if(s.tipe==='gambar'||s.tipe==='chart')return null
    if(!s.fill||/^(none|transparent|initial)$/i.test(s.fill))continue
    if(!hex(s.fill) || s.rotasi || (s.opacity??1)!==1 || !['grup','kotak'].includes(s.tipe))return null
    const r=s.radius||0
    return s.x+r<=el.x && s.x+s.w-r>=right && s.y<=el.y && s.y+s.h>=bottom ? s.fill : null
  }
  return hex(ab.bg)?ab.bg:null
}

function betterInk(el,bg,palette) {
  if(!hex(bg)||!hex(el.warna))return null
  const threshold=el.ukuran>=36 || el.ukuran>=24 && el.tebal>=700 ? 3 : 4.5
  const improved=ensureInkContrast(el.warna,bg,threshold)
  if(improved===el.warna)return null
  // Keep the identity colors in circulation when they are already readable.
  const options=[palette?.accentInk,palette?.text,palette?.bg]
  return options.find(c=>hex(c) && ensureInkContrast(c,bg,threshold)===c) || improved
}

export function proofDeck(doc){
  let corrected=0
  for(const ab of doc.artboards){
    const byId=new Map(ab.elemen.map(el=>[el.id,el]))
    for(const [i,el] of ab.elemen.entries()){
      if(!unlocked(el,byId))continue
      const ink=betterInk(el,background(ab,el,i),ab.vizTheme)
      if(ink){el.warna=ink;corrected++}
    }
  }
  return corrected
}

// Renderer-supplied suggestions are proposals only. Build separate boards,
// make no edits to source content and let the host re-render before committing.
export function proposeRepairs(boards,metrics){
  if (metrics?.length!==boards.length) return null
  const changes=[]
  const pages=boards.map((ab,i)=>{
    const m=metrics[i]
    if(m?.id!==ab.id || !Array.isArray(m.repairs) || !m.repairs.length)return ab
    const byId=new Map(ab.elemen.map(e=>[e.id,e]))
    const updates=new Map()
    for(const fix of m.repairs.slice(0,128)){
      const el=byId.get(fix?.id)
      if(!el || !unlocked(el,byId))continue
      const next=updates.get(el.id) || {...el}
      const ink=betterInk(el,fix.background,ab.vizTheme)
      if(ink)next.warna=ink
      if(Number.isInteger(fix.size) && fix.size>=18 && fix.size<next.ukuran && el.slotHeight>0)next.ukuran=fix.size
      if(next.warna!==el.warna || next.ukuran!==el.ukuran)updates.set(el.id,next)
    }
    if(!updates.size)return ab
    changes.push({index:i,count:updates.size})
    return {...ab,elemen:ab.elemen.map(el=>updates.get(el.id)||el)}
  })
  return changes.length?{pages,changes}:null
}

export function improvedProof(before,after,changes){
  if(!before?.length || after?.length!==before.length || !changes?.length)return false
  return before.every((old,i)=>{
    const next=after[i]
    if(!next || next.id!==old.id || !Number.isFinite(next.skor) || !Number.isInteger(next.issues) ||
        next.issues>old.issues || next.skor<old.skor)return false
    if(!changes.some(c=>c.index===i))return true
    return next.issues===0 && (next.skor>old.skor || next.issues<old.issues ||
      (next.repairs?.length||0)<(old.repairs?.length||0))
  })
}
