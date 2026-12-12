// Deterministic vector primitives for alternative compositions. Each ink pass
// stays an editable shape, including after PowerPoint export.
export function seedFor(text) {
  let h=2166136261
  for(const c of text) h=Math.imul(h^c.codePointAt(0),16777619)
  return h>>>0
}

export function drawMotif(motif, box, colors, seed) {
  const [x,y,w,h]=box, {paper,ink,accent,secondary}=colors
  const items=[]
  const path=(d,fill,opacity=1,stroke=null,weight=1)=>items.push({
    tipe:'path',nama:motif,x,y,w,h,vb:[1000,1000],d,fill,opacity,
    ...(stroke?{garis:{warna:stroke,tebal:Math.max(1,weight*Math.min(w,h)/1000)}}:{})
  })
  const rect=(left,top,width,height,fill)=>items.push({tipe:'kotak',nama:motif,x:x+w*left,y:y+h*top,w:w*width,h:h*height,fill})
  const ellipse=(cx,cy,rx,ry,fill)=>items.push({tipe:'elips',nama:motif,x:x+w*(cx-rx),y:y+h*(cy-ry),w:w*2*rx,h:h*2*ry,fill})
  const point=(a,b)=>Math.round(a)+' '+Math.round(b)
  const clamp=n=>Math.max(0,Math.min(1000,n))
  const phase=seed%19
  if (motif==='veins') {
    rect(0,0,1,1,secondary)
    // Wavy transverse cuts follow one field at several different frequencies.
    const vein=(k,t)=>clamp(k-510*t+54*Math.sin(t*10+phase)+24*Math.sin(t*21+k*.013)+12*Math.sin(t*52+k*.004)+5*Math.sin(t*160))
    const walk=(k,reverse=false)=>Array.from({length:91},(_,i)=>{
      const a=(reverse?90-i:i)/90
      return point(a*1000,vein(k,a))
    })
    for(const [i,k] of [150,400,617,864,1010,1330].entries()){
      const start=walk(k)
      path('M'+start.join(' L')+' L'+walk(k+75+(i%3)*32,true).join(' L')+' Z',i%2?paper:ink,.22+.1*(i%3))
      const threads=[0,9,24].map(v=>'M'+walk(k+v).join(' L')).join(' ')
      path(threads,null,.94,i%2?accent:paper,i%2?3:2)
    }
    // A second slab with a straight bevel creates a clean break in the grain.
    path('M0 0H224L0 248Z M1000 708V1000H726Z',paper)
    path('M0 266L242 0 M705 1000L1000 690',null,1,accent,6)
  } else if (motif==='arch') {
    const count=5+seed%4
    for(let i=0;i<count;i++){
      const t=i/count, l=465*t, r=1000-360*t, cy=425+300*t, top=620*t
      const arch='M'+point(l,1000)+' L'+point(l,cy)+' C'+point(l,top+48)+' '+point(r,top+48)+' '+point(r,cy)+' L'+point(r,1000)+'Z'
      path(arch,[ink,secondary,paper,accent][i%4])
    }
    path('M0 1000L635 728L1000 1000Z',ink,.56)
    path('M250 1000L635 728L747 1000Z',paper,.8)
    ellipse(.633,.60,.06,.06,accent)
  } else if (motif==='weave') {
    const n=5+seed%3, a=1000/n
    const bands=[[],[],[]]
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const px=a*i, py=a*j, flip=(i+j)%2
      for(let k=0;k<4;k++){
        const lo=(k+.1)*a/4, hi=lo+a*.17
        const p=(u,v)=>point(px+(flip?u:v),py+(flip?v:u))
        bands[(i+2*j+(seed%5))%3].push(['M',p(0,lo),'L',p(a,lo),'L',p(a,hi),'L',p(0,hi),'Z'].join(' '))
      }
    }
    bands.forEach((b,i)=>path(b.join(' '),[accent,ink,secondary][i]))
  } else if (motif==='echo' || motif==='bloom') {
    const petals=motif==='bloom', n=petals?11+seed%6:72
    const polar=(angle,r)=>point(500+r*Math.cos(angle),500+r*Math.sin(angle))
    const shapes=[[],[],[]]
    for(let i=0;i<n;i++){
      const step=2*Math.PI/n, a=step*i+phase
      const r=petals?465:310+110*Math.sin(5*a+phase)+55*Math.sin(11*a)
      const d=petals
        ? ['M',polar(a,52),'C',polar(a-.3*step,r),polar(a+step*.3,r+20),polar(a+.9*step,r),'Q',polar(a+step*1.4,r*.43),polar(a,52),'Z']
        : ['M',polar(a,134),'L',polar(a,r),'L',polar(a+step*.7,r),'L',polar(a+step*.65,134),'Z']
      shapes[petals?i%3:Math.floor(i/24)].push(d.join(' '))
    }
    shapes.forEach((d,i)=>path(d.join(' '),[accent,secondary,ink][i]))
    ellipse(.5,.5,.137,.137,paper)
    ellipse(.5,.5,.062,.062,accent)
  } else if (motif==='fold') {
    const count=8+seed%6, bands=[[],[],[]]
    for(let i=0;i<count;i++){
      const left=1000*i/count, right=1000*(i+1)/count
      const top=30+190*(1+Math.sin(i*.56+phase))
      const bottom=970-165*(1+Math.cos(i*.43+phase))
      bands[i%2].push(['M',point(left,top),'L',point(right,top+72),'L',point(right,bottom),'L',point(left,bottom-72),'Z'].join(' '))
      bands[2].push(['M',point(left,top),'L',point(right,top+72),'L',point(left,bottom-72),'Z'].join(' '))
    }
    path(bands[0].join(' '),accent)
    path(bands[1].join(' '),secondary)
    path(bands[2].join(' '),ink,.34)
  } else {
    const waves=[[],[]]
    for(let i=0;i<26;i++){
      const d=Array.from({length:46},(_,j)=>{
        const t=j/45, dy=125*Math.sin(t*7+phase+i*.095)+35*Math.sin(t*12+i*.19)
        return point(t*1000,172+26*i+dy)
      })
      waves[i<13?0:1].push('M'+d.join(' L'))
    }
    waves.forEach((d,i)=>path(d.join(' '),null,1,i?accent:ink,12))
  }
  return items
}
