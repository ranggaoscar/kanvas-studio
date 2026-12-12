// Trusted image slots. Only the host binds a workspace path; a model can
// supply copy and colors but never an asset URL or arbitrary file name.
import { layoutTeksServer } from './layout.js'
import { ensureInkContrast } from './dataviz.js'
import { creativeBrief, industryDirection } from './creative-brief.js'

export const PRODUCT_LIMIT = 8 * 1024 * 1024
export function inspectProduct(bytes, name) {
  const fail = () => { throw Error('Foto produk harus berupa PNG atau JPEG yang valid, maksimal 8 MiB dan 32 megapiksel.') }
  if (!Buffer.isBuffer(bytes) || bytes.length < 24 || bytes.length > PRODUCT_LIMIT) fail()
  let width, height
  if (/\.png$/i.test(name) && bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a' && bytes.toString('ascii',12,16)==='IHDR') {
    width=bytes.readUInt32BE(16)
    height=bytes.readUInt32BE(20)
  } else if (/\.jpe?g$/i.test(name) && bytes.readUInt16BE(0)===0xffd8) {
    for (let at=2; at+9<bytes.length;) {
      if (bytes[at++]!==0xff) break
      while (bytes[at]===0xff) at++
      const marker=bytes[at++]
      if (at+7>bytes.length || marker===0xda) break
      const len=bytes.readUInt16BE(at)
      if (len<2 || at+len>bytes.length) break
      if (len>=7 && [192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) {
        width=bytes.readUInt16BE(at+5)
        height=bytes.readUInt16BE(at+3)
        break
      }
      at+=len
    }
  }
  if (!width || !height || width*height>32000000 || Math.max(width,height)>16000) fail()
  return {width,height,aspect:width/height}
}

export function containProduct(asset,slot) {
  const {src,aspect}=asset
  if (!/^(?:gambar|uploads)\/(?:[\p{L}\p{N}_-]+\/)*[\p{L}\p{N} _-]+\.(png|jpe?g)$/iu.test(src) ||
      !Number.isFinite(aspect) || aspect<=0) throw Error('Sumber produk tidak valid.')
  const w=Math.min(slot.w,slot.h*aspect), h=w/aspect
  return {tipe:'gambar',nama:'Foto produk',src,fit:'contain',x:slot.x+(slot.w-w)/2,y:slot.y+(slot.h-h)/2,w,h}
}

// Product treatments use the actual aspect ratio, not the size of the preview.
// All body text is given a slot outside the image. Subject and lettering
// remain separate even when the user replaces the original product layer.
export function productOpening(plan,format,route,aspect) {
  const {deck}=format
  const texts=plan.pages[0].nodes.filter(n=>n.kind==='text')
  const title=texts.find(n=>n.role==='title')
  const copy=texts.filter(n=>n!==title)
  const inverted=route==='B'
  const split=deck || aspect<.94
  const bg=inverted?'ink':'paper', fg=inverted?'paper':'ink'
  const layout = split ? {
    A:[[468,65,486,870],[52,170,374,310],[52,535,374,388]],
    B:[[0,0,496,1000],[545,120,410,330],[545,519,410,420]],
    C:[[555,161,400,678],[47,92,472,345],[47,510,472,422]]
  } : {
    A:[[57,275,886,438],[57,44,886,209],[57,762,886,196]],
    B:[[0,0,1000,478],[54,502,892,215],[54,770,892,187]],
    C:[[105,311,790,411],[52,73,896,208],[52,781,896,180]]
  }
  const [photo,heading,[x,y,w,h]]=layout[route]
  const cartouche=route==='C'
  const nodes=[]
  if(cartouche){
    nodes.push({id:'mount',kind:'rect',box:[photo[0]-22,photo[1]-20,photo[2]+44,photo[3]+40],paint:'secondary'})
  }
  nodes.push({kind:'photo',box:photo,id:'product'})
  nodes.push({...title,box:heading,paint:fg,align:cartouche?'center':'left',
    font:inverted?'sans':title.font,weight:inverted?700:title.weight,size:deck?125:135})
  if(copy.length) {
    nodes.push({kind:'rect',id:'productRail',box:[x,y-18,w,3],paint:'accent'})
    const columns=!split && copy.length>=2 && copy.every(t=>t.text.length<80)
    const row=Math.floor(h/(columns?Math.ceil(copy.length/2):copy.length))
    copy.forEach((n,i)=>{
      const k=columns?i+copy.length%2:i
      const right=columns && k%2 && !(copy.length%2 && i===0)
      const full=!columns || (i===0 && copy.length%2)
      const wide=full?w:Math.floor(w*.47)
      nodes.push({...n,paint:n.role==='cta'?'accent':fg,align:right?'right':'left',
        box:[right?x+w-wide:x,y+Math.floor(k/(columns?2:1))*row,wide,Math.max(1,row-10)],
        size:n.role==='detail'?32:41,weight:n.role==='cta'?700:400})
    })
  }
  return {...plan,pages:[{...plan.pages[0],background:bg,nodes},...plan.pages.slice(1)]}
}

function fitText(el,maxH,min=22) {
  for (;el.ukuran>=min;el.ukuran-=2) {
    const box=layoutTeksServer({...el,w:el.w*.92})
    if (box.h<=maxH && box.lw<=el.w*.94) return {...el,slotHeight:maxH}
  }
  throw Error('Teks katalog terlalu panjang untuk ditampilkan dengan jelas. Ringkas judul atau deskripsi produk.')
}

export function catalogCopy(prompt,images) {
  const lines=String(prompt).split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  const title=lines.shift()
  if (!images.length || images.length>6 || !title) throw Error('Lampirkan 1–6 foto dan beri judul katalog di baris pertama.')
  const cta=/^cta\s*:/i.test(lines.at(-1)) ? lines.pop().replace(/^cta\s*:\s*/i,'') : ''
  if (lines.length && lines.length!==images.length) throw Error('Gunakan satu baris per foto sesuai urutan lampiran, atau cukup tulis judul katalog.')
  const items=images.map((im,i)=>{
    const [name,...details]=(lines[i] || im.name.replace(/\.[^.]+$/,'').replace(/[_-]/g,' ')).split('|').map(t=>t.trim())
    if(!name) throw Error('Nama produk tidak boleh kosong.')
    return {...im,name,details:details.filter(Boolean).join('\n')}
  })
  if(title.length>110||items.some(i=>i.name.length>90||i.details.length>240)||cta.length>140) throw Error('Ringkas isi katalog sebelum melanjutkan.')
  return {title,items,cta}
}

export function catalogFromBrief(prompt,images,brand) {
  const input=catalogCopy(prompt,images)
  const {domain}=creativeBrief(prompt,{deck:true,pages:input.items.length+2})
  const {palette}=industryDirection(domain)
  return buildCatalog({...input,domain,brand,palette:{
    paper:brand?.colors?.background || palette.paper,
    ink:brand?.colors?.text || palette.ink,
    accent:brand?.colors?.accent || palette.accent
  }})
}

export function buildCatalog({title,items,cta,domain='material',palette,brand}){
  const w=1920,h=1080,m=112,artboards=[]
  const {paper,ink,accent}=palette
  const display=brand?.fonts?.display || (['material','space','collection','dining'].includes(domain)?'Georgia':'Arial')
  const sans=brand?.fonts?.body || 'Arial', mono='Courier New'
  function page(nama,dark,notes) {
    const i=artboards.length,id='c'+(i+1)
    const bg=dark?ink:paper
    const primary=ensureInkContrast(dark?paper:ink,bg,6)
    const signal=ensureInkContrast(accent,bg,4.6)
    const els=[]
    artboards.push({id,nama,x:i*(w+160),y:0,w,h,bg,catatan:notes,vizTheme:{bg,text:primary,accent:signal},elemen:els})
    const add=e=>els.push({...e,id:id+'e'+(els.length+1)})
    const rule=(x,y,width,color=signal,height=3)=>add({tipe:'kotak',nama:'Garis',x,y,w:width,h:height,fill:color})
    const text=(role,teks,x,y,width,maxH,ukuran,style={})=>{
      if(teks)add(fitText({tipe:'teks',nama:role,teks,x,y,w:width,font:sans,ukuran,tebal:400,warna:primary,lh:1.19,...style},maxH))
    }
    const image=(asset,x,y,w,h)=>add(containProduct(asset,{x,y,w,h}))
    const label=(s,x,y,width)=>text('detail',s,x,y,width,65,28,{font:mono,warna:signal,tebal:700})
    const heading=(s,x,y,width,height,size)=>text('judul',s,x,y,width,height,size,{font:display,lh:1.06,tebal:display==='Georgia'?400:700,spasi:-1})
    return {text,rule,image,label,heading}
  }
  const count=items.length, lead=items[0]
  const cover=page(title,true,'Perkenalkan koleksi dan kebutuhan yang ingin dibahas.')
  cover.label(brand?.name || 'KATALOG PRODUK',m,85,1280)
  cover.rule(m,170,w-2*m)
  cover.heading(title,m,280,748,500,132)
  cover.label(String(count).padStart(2,'0')+' PRODUK',m,902,600)
  if (count>=3 && lead.aspect>1.3) {
    cover.image(lead,898,226,910,455)
    cover.image(items[1],898,702,446,223)
    cover.image(items[2],1362,702,446,223)
  } else {
    cover.image(lead,910,218,898,705)
    cover.text('detail',lead.name,910,946,898,75,27,{rata:'kanan'})
  }
  for(const [index,p] of items.entries()){
    const {heading,text,label,rule,image}=page(p.name,index%3===2,[p.name,p.details].filter(Boolean).join('\n'))
    const number=String(index+1).padStart(2,'0')
    label(number+' / '+String(count).padStart(2,'0'),m,82,420)
    text('detail',title,670,82,1138,65,26,{rata:'kanan'})
    rule(m,154,w-2*m)
    const reverse=index%2===1
    const px=reverse?m:1276, pw=532
    const ax=reverse?725:m
    image(p,ax,213,1083,740)
    heading(p.name,px,318,pw,240,87)
    if(p.details){
      rule(px,603,92)
      text('isi',p.details,px,647,pw,342,35,{lh:1.36})
    }
  }
  if(cta||count>1){
    const {image,heading,text,rule}=page('Pilihan produk',true,'Bandingkan pilihan dan konfirmasikan langkah berikutnya.')
    heading(cta||'Pilihan produk',m,84,1696,160,84)
    rule(m,262,1696)
    const cols=count>3?3:count, rows=Math.ceil(count/cols), gap=42
    const cw=(1696-(cols-1)*gap)/cols,ch=674/rows
    items.forEach((it,k)=>{
      const x=m+(k%cols)*(cw+gap),y=306+Math.floor(k/cols)*ch
      image(it,x,y,cw,ch-97)
      text('detail',it.name,x,y+ch-81,cw,70,28,{rata:'tengah'})
    })
  }
  return {versi:1,judul:title,...(brand?{brand:brand.id}:{}),artboards}
}
