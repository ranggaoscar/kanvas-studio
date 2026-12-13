// Normalized geometry, repeated with a different crop and scale through a deck.
// Paths use cubic curves and straight edges shared by canvas, SVG and DrawingML.
export function projectMark(out,rect,p,direction,seed,small=false) {
  const {motif,energy}=direction
  if (motif==='none') return
  const paper=p.bg, ink=p.text, color=p.accent
  const phase=(seed%37)/37
  const round=Math.round
  const box=Object.fromEntries(['x','y','w','h'].map(k=>[k,round(rect[k])]))
  const path=(nama,d,fill,opacity=1)=>out.push({tipe:'path',nama,...box,vb:[1000,1000],d,fill,opacity,dekoratif:true})
  const disc=(nama,x,y,r,fill)=>{
    const size=round(2*r*Math.min(box.w,box.h))
    out.push({tipe:'elips',nama,x:round(box.x+x*box.w-size/2),y:round(box.y+y*box.h-size/2),
      w:size,h:size,fill,dekoratif:true})
  }
  if(motif==='wave'){
    const n=round((small?6:10)+energy*(small?5:14)), crest=round(100+phase*260)
    disc('Resonansi',.65,.4,.31,color)
    for(let i=0;i<n;i++){
      const t=i/(n-1), y=round(380+t*565), amp=round(185+energy*174)
      const band=round(300/n)+2
      const a=round(y-amp+t*90), b=round(765-t*500), c=round(crest+480*t)
      // Offset both edges of each ribbon by the same amount.
      const end=round(130+t*680)
      path('Gelombang '+(i+1),'M0 '+y+'C245 '+a+' 325 '+b+' 518 '+b+
        'C720 '+b+' 730 '+c+' 1000 '+end+'v'+band+
        'C730 '+(c+band)+' 720 '+(b+band)+' 518 '+(b+band)+
        'C325 '+(b+band)+' 245 '+(a+band)+' 0 '+(y+band)+'Z',i%4===0?paper:ink)
    }
  } else if(motif==='weave'){
    // Interlacing changes which thread passes on top at every crossing.
    const count=small?5:7+2*round(energy*2), step=900/count, half=step*.345
    const at=(u,v)=>round(500+.53*(u-v))+' '+round(500+.53*(u+v))
    const strip=(a,b,c,d)=>'M'+at(a,b)+'L'+at(c,b)+'L'+at(c,d)+'L'+at(a,d)+'Z'
    const center=i=>-450+step*(i+.5)
    for(let i=0;i<count;i++) {
      const u=center(i)
      path('Lusi '+(i+1),strip(u-half,-450,u+half,450),i===Math.floor(count/2)?color:ink)
    }
    for(let i=0;i<count;i++) {
      const v=center(i), top=[]
      path('Pakan '+(i+1),strip(-450,v-half,450,v+half),color)
      for(let j=i%2;j<count;j+=2) {
        const u=center(j)
        top.push(strip(u-half,v-half-1,u+half,v+half+1))
      }
      path('Silang '+(i+1),top.join(' '),ink)
    }
  } else if(motif==='bloom'){
    const n=small?8:10+2*round(energy*4)
    const angle=Math.PI*2/n, twist=.75*phase+.3*energy
    for(let i=0;i<n;i++){
      const a=angle*i+phase
      const pt=(r,delta)=>round(500+r*Math.cos(a+delta*angle))+' '+round(500+r*Math.sin(a+delta*angle))
      const tip=490-(i%2)*round(86*energy)
      path('Kelopak '+(i+1),'M'+pt(85,0)+'C'+pt(235,-.32)+' '+pt(425,twist-.81)+' '+pt(tip,twist)+
        'C'+pt(tip,twist+.61)+' '+pt(235,.86)+' '+pt(85,.18)+'Z',i%2?color:ink)
    }
    disc('Putik',.5,.5,.144,paper)
    disc('Biji',.5,.5,.102,color)
    disc('Inti',.5,.5,.045,ink)
  } else if(motif==='terrain'){
    const sun=.24+phase*.45
    disc('Matahari',sun,.35,.247,color)
    const n=small?3:5
    for(let i=0;i<n;i++){
      const y=round(380+i*495/(n-1)), rise=round(92+energy*140)
      const h=a=>Math.min(974,round(y+rise*Math.sin(a+i*1.34+phase*4)))
      const ridge='M0 '+h(0)+'C210 '+h(1)+' 274 '+h(3)+' 465 '+h(4)+
        'C690 '+h(5)+' 794 '+h(7)+' 1000 '+h(7.4)+'V1000H0Z'
      path('Punggung bukit '+(i+1),ridge,i===n-1?ink:paper)
      if(i<n-1)path('Kabut '+(i+1),ridge,ink,.13+i*.17)
    }
  } else if(motif==='fold'){
    // Parallel folded sheets. The small displacement gives the spine depth.
    const n=small?3:4+round(energy*3), edge=round(175+phase*255)
    for(let i=n-1;i>=0;i--){
      const y=round(38+i*493/(n-1)), a=y+192, b=y+395
      path('Lipatan '+(i+1),'M30 '+a+'L550 '+y+'L970 '+(y+179)+'L450 '+b+'Z',i===0?color:ink)
      path('Tepi kertas '+(i+1),'M30 '+a+'L450 '+b+'L970 '+(y+179)+'V'+(y+199)+'L450 '+(b+20)+'L30 '+(a+20)+'Z',paper)
      if(i===0)path('Bidang balik','M30 '+a+'L550 '+y+'L'+edge+' '+(y+74)+'L450 '+b+'Z',ink)
    }
  }
}
