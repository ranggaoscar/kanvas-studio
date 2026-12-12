// One source rectangle shared by the canvas, SVG, print renderer and DrawingML.
export function photoRect(photo,w,h,aspect=photo?.aspect) {
  if (!photo || !(w>0 && h>0 && aspect>0) || !Number.isFinite(aspect)) return null
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
  const zoom=clamp(Number(photo.zoom)||1,1,2.4)
  const width=Math.max(w,h*aspect)*zoom, height=width/aspect
  const focus=(v)=>Number.isFinite(v) ? clamp(v,0,1) : .5
  const left=clamp(w/2-width*focus(photo.x),w-width,0)
  const top=clamp(h/2-height*focus(photo.y),h-height,0)
  const crop=[-left/width,-top/height,1-(w-left)/width,1-(h-top)/height]
    .map(n=>clamp(Math.round(n*100000),0,99999))
  return {left,top,width,height,crop}
}

// The alternatives hold geometry only. Never restore stale text, source paths,
// colours, or layer IDs when the user changes their mind about the composition.
export function coverVariant(ab,review,name) {
  if(!ab || !review || ab.id!==review.artboard || ab.w!==review.width || ab.h!==review.height ||
      !Array.isArray(review.candidates) || !['split','folio','panorama'].includes(name)) return null
  const choice=review.candidates.find(c=>c?.name===name)
  if(!Array.isArray(choice?.boxes)||choice.boxes.length!==ab.elemen.length||choice.issues) return null
  const byId=new Map(ab.elemen.map(e=>[e.id,e]))
  const next=[]
  for(const box of choice.boxes) {
    const e=byId.get(box?.id)
    if(!e || e.kunci || e.induk || e.tipe!==box.tipe || ![box.x,box.y,box.w].every(Number.isFinite) ||
      box.x<0 || box.y<0 || box.w<=0 || box.x+box.w>ab.w || box.y>=ab.h) return null
    const layer={...e,x:box.x,y:box.y,w:box.w}
    if (e.tipe==='teks') {
      if (!Number.isFinite(box.ukuran) || box.ukuran<10 || box.ukuran>ab.h) return null
      layer.ukuran=box.ukuran
    } else {
      if (!Number.isFinite(box.h) || box.h<=0 || box.y+box.h>ab.h) return null
      layer.h=box.h
    }
    next.push(layer)
    byId.delete(e.id)
  }
  return {...ab,elemen:next}
}
