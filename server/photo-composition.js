import {layoutTeksServer} from './layout.js'
import {photoRect} from './photo-frame.js'

// Build competing compositions from the same photograph and the very same copy.
// Layouts never put body text over an uncontrolled photograph.
export function composePhotoCover(sl,ctx) {
  const {W,H,mx,my,cw,pfx,fonts:f,palette:p,inkAccent:ink,logoSrc,judul,author,date,subtitle}=ctx
  const meta=[sl.author||author,sl.date||date].filter(Boolean).join('   /   ')
  const title=String(sl.heading || judul), body=String(sl.body||subtitle||'')
  const aspect=Number(sl.imageAspect)
  const image={aspect,x:sl.imageFocus?.x??.5,y:sl.imageFocus?.y??.5}
  const edge=Math.round(W*(aspect>1.25 ? .395 : .49))
  const gutter=Math.ceil(cw*.036)
  const protect = sl.protectSubject === true
  const layouts=[
    {name:'split', frame:[edge,0,W-edge,H], copy:[mx,my,edge-mx-gutter,H-2*my]},
    {name:'folio', frame:[mx,my,Math.round(cw*.54),H-2*my],copy:[mx+Math.round(cw*.54)+gutter,my,cw-Math.round(cw*.54)-gutter,H-2*my]},
    {name:'panorama',frame:[0,Math.round(H*.4),W,H-Math.round(H*.4)],copy:[mx,Math.round(my*.67),cw,Math.round(H*.4-my)]}
  ]
  const candidates=layouts.map(layout=>{
    const els=[]
    let [x,y,w,h]=layout.frame
    const [tx,ty,tw,th]=layout.copy
    const wide=layout.name==='panorama'
    const rect=photoRect(image,w,h)
    const retained=w*h/(rect.width*rect.height)
    // A focal point cannot tell us where a head or a foot ends. Inscribe the
    // original photo in every candidate, including manually selected variants.
    if (protect) {
      const width=Math.min(w,h*aspect), height=Math.min(h,w/aspect)
      x+=Math.round((w-width)/2)
      y+=Math.round((h-height)/2)
      w=Math.max(1,Math.floor(width))
      h=Math.max(1,Math.floor(height))
    }
    const text=(suffix,copy,xx,yy,ww,hh,font,size,weight,color,lh=1.12)=>{
      const e={id:pfx+'_'+suffix,tipe:'teks',x:Math.round(xx),y:Math.round(yy),w:Math.floor(ww),teks:copy,
        font,ukuran:Math.floor(size),tebal:weight,warna:color,lh}
      if(suffix==='ey')Object.assign(e,{kapital:true,spasi:2})
      if(suffix==='t')e.spasi=-2
      while(e.ukuran>16){
        const b=layoutTeksServer({...e,w:e.w*.94})
        if(b.h<=hh && b.lw<=e.w*.96)break
        e.ukuran=Math.max(16,Math.floor(e.ukuran*.96))
      }
      els.push(e)
      return e
    }
    els.push({id:pfx+'_img',tipe:'gambar',nama:'Foto utama',x,y,w,h,src:sl.imageSrc,fit:protect?'contain':'cover',photo:{...image},dekoratif:true})
    if(logoSrc)els.push({id:pfx+'_logo',tipe:'gambar',nama:'Logo',x:tx,y:ty,w:68,h:68,src:logoSrc,fit:'contain'})
    const eyeX=tx+(logoSrc?96:0)
    if (sl.eyebrow) text('ey',String(sl.eyebrow),eyeX,ty+(logoSrc?12:0),tw-(eyeX-tx),50,f.mono,21,700,ink)
    const y0=ty+(logoSrc?92:sl.eyebrow?68:6)
    const bottom=ty+th-(meta?70:0)
    const share=wide && body ? .58 : 1
    const titleTop=wide?y0:Math.max(y0,Math.floor(ty+th*.15))
    const end=wide?bottom:bottom-(body?Math.ceil(th*.30):0)
    const main=text('t',title,tx,titleTop,tw*share,end-titleTop-15,f.display,wide?118:130,800,p.text,1.04)
    const mt=layoutTeksServer(main)
    let desc
    if(body){
      const dy=wide?y0:Math.min(end+8,titleTop+mt.h+48)
      const dx=wide?Math.round(tw*share)+gutter:0
      desc=text('sub',body,tx+dx,dy,tw-dx,bottom-dy-12,f.body,wide?32:35,500,p.text,1.28)
    }
    els.push({id:pfx+'_line',tipe:'kotak',nama:'Garis sampul',dekoratif:true,x:tx,y:bottom,w:tw,h:3,fill:ink})
    if(meta) text('meta',meta,tx,bottom+18,tw,48,f.mono,21,600,ink)
    const fit=Math.min(1,main.ukuran/95,desc?desc.ukuran/31:1)
    const preference=layout.name===sl.photoLayout ? 22:0
    const rhythm=wide&&aspect>=1.9 ? 12 : layout.name==='split'?4:layout.name==='folio'&&aspect<.9?10:0
    // Rank protected variants by how much of the slot they fill, not by crop.
    const score=(protect?90:45)*retained+42*fit+13*(w*h/(W*H))+rhythm+preference
    return {name:layout.name,els,retained:protect?100:Math.round(100*retained),score:Math.round(score),headline:main.ukuran}
  })
  candidates.sort((a,b)=>b.score-a.score)
  const chosen=candidates[0]
  return {elements:chosen.els,layout:chosen.name,options:candidates.map(({name,score,retained,headline,els})=>({
    name,score,retained,headline,...(protect ? {cropRisk:0} : {}),
    boxes:els.map(({id,tipe,x,y,w,h,ukuran})=>({id,tipe,x,y,w,h,ukuran}))
  }))}
}
