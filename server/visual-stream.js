// Interim views are ephemeral. Only the final, fully validated plan may be saved.
import { layoutTeksServer } from './layout.js'

// Scan each incoming character once. A pages array can contain nested arrays,
// escaped quotes and literal braces. Decode at most six complete page prefixes.
export function pagePrefixes(limit, accept) {
  let data='', depth=0, quoted=false, escaped=false, pages=false, seen=0
  return fragment=>{
    if (!fragment || seen>=limit || data.length>=120000) return
    let i=data.length
    data+=fragment
    if (data.length>=120000) return
    for (;i<data.length;i++) {
      const c=data[i]
      if (quoted) {
        if (escaped) escaped=false
        else if (c==='\\') escaped=true
        else if (c==='"') quoted=false
        continue
      }
      if (c==='"') { quoted=true; continue }
      if (c==='[' || c==='{') {
        if (depth===1 && c==='[') pages=/"pages"\s*:\s*$/.test(data.slice(Math.max(0,i-96),i))
        depth++
      } else if (c===']' || c==='}') {
        depth--
        if (depth===2 && pages && c==='}') {
          accept(data.slice(0,i+1)+']}',++seen)
          if (seen>=limit) return
        }
        if (depth<2) pages=false
      }
    }
  }
}

const xml = text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

// Accept only artboards from composeReference. No external resources, original
// photo paths, page notes or unvalidated provider markup cross the event boundary.
export function pagePreview(ab,index,total) {
  const parts=[fromRect(0,0,ab.w,ab.h,ab.bg)]
  for (const e of ab.elemen) {
    const {x,y,w,h,fill}=e
    if (e.tipe==='kotak') parts.push(fromRect(x,y,w,h,fill))
    else if (e.tipe==='elips') parts.push('<ellipse cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" rx="'+w/2+'" ry="'+h/2+'" fill="'+xml(fill)+'"/>')
    else if (e.tipe==='path') parts.push('<path d="'+xml(e.d)+'" transform="translate('+x+' '+y+') scale('+w/100+' '+h/100+')" fill="'+xml(fill)+'"/>')
    else if (e.tipe==='teks') {
      const {lines,lh}=layoutTeksServer(e)
      const align=e.rata==='tengah'?0.5:e.rata==='kanan'?1:0
      const anchor=align===0?'start':align===1?'end':'middle'
      for(const [i,line] of lines.entries()) {
        parts.push('<text x="'+(x+w*align)+'" y="'+(y+lh*(i+.5))+'" text-anchor="'+anchor+'" dominant-baseline="central" fill="'+xml(e.warna)+'" font-family="'+xml(e.font)+',sans-serif" font-weight="'+e.tebal+'" font-size="'+e.ukuran+'">'+xml(line)+'</text>')
      }
    }
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+ab.w+' '+ab.h+'">'+parts.join('')+'</svg>'
  return {index,total,title:ab.nama,src:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')}
}
function fromRect(x,y,w,h,color) {
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+xml(color)+'"/>'
}
