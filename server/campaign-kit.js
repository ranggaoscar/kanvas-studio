// Single-brief campaign. All coordinates are native to their destination,
// so text and photo regions are re-composed instead of stretching a master.
import { creativeBrief, industryDirection } from './creative-brief.js'
import { drawMotif, seedFor } from './creative-art.js'
import { containProduct } from './product.js'
import { layoutTeksServer } from './layout.js'
import { ensureInkContrast } from './dataviz.js'

export const channels = {
  feed:[1080,1350], story:[1080,1920], banner:[1440,600], poster:[794,1123],
  carousel:[1080,1080], slide:[1920,1080]
}

export function campaignCopy(prompt) {
  const lines=String(prompt||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  const title=lines.shift() || ''
  const cta=/^cta\s*:/i.test(lines.at(-1)) ? lines.pop().replace(/^cta\s*:\s*/i,'') : ''
  const subtitle=lines.shift() || ''
  const details=lines.join(' · ')
  if (!title || !subtitle || !cta) throw Error('Isi judul, pesan utama, lalu baris terakhir “CTA: …”.')
  if (title.length>66 || subtitle.length>115 || details.length>125 || cta.length>58) {
    throw Error('Maksimal 66 karakter untuk judul, 115 untuk pesan utama, 125 untuk detail, dan 58 untuk CTA.')
  }
  return {title,subtitle,details,cta}
}

const channelName = {feed:'Feed',story:'Story',banner:'Banner',poster:'Poster A4',carousel:'Carousel',slide:'Presentasi'}
const clean = s=>String(s||'').replace(/\s+/g,' ').trim()
const themes = {
  editorial: {paper:'#F8F3E9',ink:'#192D29',accent:'#9B502B'},
  graphic: {paper:'#F9E966',ink:'#171329',accent:'#C73321'},
  night: {paper:'#F5F0DF',ink:'#10203D',accent:'#D85839'}
}

// A shallow display stage made of editable vector planes. Lighting and
// shadows are all behind the product, never composited into its pixels.
function displayStage(add,asset,box,dark) {
  const {x,y,w,h}=box
  const gradient=(a,b,sudut=90)=>({warna:[a,b],sudut})
  const plane=(nama,d,fill,opacity=1)=>add('path',{nama,...box,vb:[1000,1000],d,fill,opacity})
  const wall=dark?['#151616','#62594F']:['#9B8C78','#F7ECDC']
  add('kotak',{nama:'Dinding',...box,fill:gradient(...wall,114)})
  plane('Cahaya jendela','M350 0H740L230 840H0V570Z M778 0H980L472 840H263Z','#FFF9DF',dark?.09:.29)
  plane('Dinding samping','M0 0H110V840L0 1000Z M1000 0H946V840L1000 1000Z','#1E1C19',.27)
  plane('Lantai','M0 1000L110 838H946L1000 1000Z',gradient(wall[0],wall[1],174))
  plane('Bayangan alas','M126 910H840L948 840H266Z','#201C16',.32)
  const p=containProduct(asset,{x:x+w*.161,y:y+h*.09,w:w*.676,h:h*.68})
  p.y=y+h*.77-p.h
  const baseW=Math.max(w*.46,p.w+w*.068), start=x+(w-baseW)/2
  add('kotak',{nama:'Sisi alas',x:start,y:y+h*.77,w:baseW,h:h*.137,fill:gradient('#706356','#332E29',100)})
  add('kotak',{nama:'Tepi atas',x:start,y:y+h*.77,w:baseW,h:h*.011,fill:'#CEBC9E'})
  add('kotak',{nama:'Bayangan produk',x:p.x+w*.012,y:p.y+h*.007,w:p.w,h:p.h,fill:'#151310',opacity:.45,bayangan:true})
  add('gambar',p)
}

// Repeated offset grooves evoke a record without drawing dozens of objects.
function vinyl(add,box,ink,accent,paper) {
  const {x,y,w,h}=box
  const d=Math.min(w*.82,h*.97),l=x+(w-d)/2,t=y+(h-d)/2
  const disk=(r,fill)=>add('elips',{nama:'Piringan',x:l+d*(1-r)/2,y:t+d*(1-r)/2,w:d*r,h:d*r,fill})
  const path=(nama,data,fill)=>add('path',{nama,x,y,w,h,vb:[1000,1000],d:data,fill})
  path('Pita suara','M0 260L1000 54V230L0 480Z M0 774L1000 500V750L0 970Z',accent)
  disk(1,ink)
  const rings=[]
  for(let r=220;r<490;r+=17) {
    const k=Math.round(.552285*r)
    rings.push('M'+(500-r)+' 500 c0 '+(-k)+' '+(r-k)+' '+(-r)+' '+r+' '+(-r)+' s'+r+' '+(r-k)+' '+r+' '+r+' s'+(k-r)+' '+r+' '+(-r)+' '+r+' s'+(-r)+' '+(k-r)+' '+(-r)+' '+(-r)+' Z')
  }
  add('path',{nama:'Alur piringan',x:l,y:t,w:d,h:d,vb:[1000,1000],d:rings.join(' '),fill:null,garis:{warna:paper,tebal:d*.002},opacity:.50})
  disk(.39,accent)
  disk(.07,paper)
}

export function buildCampaignKit({prompt, product=null, brand=null, theme='auto'}={}) {
  const copy=campaignCopy(prompt)
  const {title,subtitle,details,cta}=copy
  const {domain,motif}=creativeBrief(prompt,{deck:false,pages:1})
  const defaults=Object.hasOwn(themes,theme)?themes[theme]:industryDirection(domain).palette
  const paper=brand?.colors?.background||defaults.paper
  const ink=ensureInkContrast(brand?.colors?.text||defaults.ink,paper,7)
  const accent=brand?.colors?.accent||brand?.colors?.primary||defaults.accent
  const display=brand?.fonts?.display || (theme==='editorial' || (theme==='auto' && ['material','space','dining','collection','travel'].includes(domain))?'Georgia':'Arial')
  const body=brand?.fonts?.body||'Arial'
  const mark=clean(brand?.name)
  const seed=seedFor(title+domain), artboards=[]
  const photo=Boolean(product)
  const big=display==='Georgia'?400:800
  const row=[0,0,0]
  const positions=[0,2090,3350]

  function page(channel,n=0) {
    const [w,h]=channels[channel]
    const wide=w>h, serial=channel==='slide'||channel==='carousel'
    const dark=theme==='night'?n!==2:channel==='story'||channel==='banner'||n===1
    const bg=dark?ink:paper, primary=dark?paper:ink
    const signal=ensureInkContrast(accent,bg,4.7)
    const id=channel+(n||''), name=channelName[channel]+(n?' '+n:'')
    const group=serial?(wide?2:1):0
    const x=row[group]
    row[group]+=w+118
    const els=[]
    const add=(type,props)=>els.push({id:id+'_'+(els.length+1),tipe:type,...props})
    const rect=(x,y,w,h,fill,opacity=1)=>add('kotak',{nama:'Bidang',x,y,w,h,fill,opacity})
    const label=(role,value,x,y,width,height,max,min,style={})=>{
      if (!value) return
      const el={nama:role,x,y,w:width,teks:value,slotHeight:height,font:body,tebal:500,warna:primary,lh:1.18,...style}
      for (let size=max;size>=min;size--) {
        el.ukuran=size
        const box=layoutTeksServer({...el,w:width*.9})
        if (box.h>height || box.lw>width*.93) continue
        const field = {judul:'title',subjudul:'subtitle',detail:'details',CTA:'cta',
          merek:!mark && serial && n>1?'title':null,isi:n===1?'subtitle':details?'details':'title'}[role]
        if(field && copy[field]===value) Object.assign(el,{campaignField:field, minSize:min, maxSize:max})
        add('teks',el)
        return
      }
      throw Error('Ringkas '+role+' untuk '+name+' agar tetap terbaca.')
    }
    function titleAt(value,x,y,width,height,max,min) {
      label('judul',value,x,y,width,height,max,min,{font:display,tebal:big,lh:1.04,spasi:-1.5})
    }
    function art(x,y,width,height,variation=0) {
      if (photo && (domain==='material'||domain==='space') && ['feed','slide1','carousel2'].includes(id)) {
        displayStage(add,product,{x,y,w:width,h:height},dark)
      } else if (photo) {
        const asset=containProduct(product,{x,y,w:width,h:height})
        const {x:l,y:t,w:pw,h:ph}=asset
        const depth=Math.min(width,height)*.028
        // Shallow edge and cast shadow live entirely behind the intact image.
        if (theme!=='graphic') {
          rect(l+depth,t+depth,pw,ph,primary,.09)
          rect(l,t+ph,pw,depth*.4,primary,.34)
        } else rect(l+depth,t+depth,pw,ph,signal)
        add('gambar',asset)
      } else if (domain==='performance' && ['poster','slide1','carousel1'].includes(id)) {
        vinyl(add,{x,y,w:width,h:height},primary,signal,bg)
      } else {
        const shape=channel==='banner'||variation===3?'ripple':variation===2?'fold':motif
        const secondary=ensureInkContrast(accent,bg,2.2)
        const list=drawMotif(shape,[x,y,width,height],{paper:bg,ink:primary,accent:secondary,
          secondary:dark?'#8298AF':'#8CA29A'},seed+variation)
        for (const e of list) add(e.tipe,e)
      }
    }
    const note=n===2?details||subtitle:n===3?cta:subtitle
    const margin=Math.round(w*(wide?.062:.068))
    const safeTop=channel==='story'?204:Math.round(h*(wide?.081:.057))
    const bottom=channel==='story'?h-230:h-safeTop
    const avail=w-2*margin
    const headH=Math.round(w*(wide?.027:.04))
    const rail=safeTop+headH+18
    const mast=mark || (serial && n>1?title:'')
    const topSize=Math.round(w*(wide?.015:.022))
    if (brand?.logos?.[0]?.src) {
      add('gambar',{nama:'Logo',src:brand.logos[0].src,x:margin,y:safeTop,w:headH,h:headH,fit:'contain'})
    }
    const logoSpace=brand?.logos?.[0]?.src?headH+16:0
    label('merek',mast,margin+logoSpace,safeTop,avail*.76-logoSpace,headH,topSize,14,
      {tebal:700,kapital:true,font:'Courier New',spasi:1.5})
    if(serial) label('urutan','0'+n+' / 03',w-margin-168,safeTop,168,headH,topSize,15,
      {rata:'kanan',font:'Courier New',warna:signal,tebal:700})
    rect(margin,rail,avail,3,signal)
    const start=rail+Math.round(h*.034), H=bottom-start

    if (serial) {
      // Opening, supporting claim and next step. Never invent extra copy.
      const lead=n===1?title:n===2?subtitle:cta
      const follow=n===1?subtitle:n===2?details:details||title
      const headingRole=n===2?'subjudul':n===3?'CTA':'judul'
      if (wide) {
        const flip=n===2, tx=flip?Math.round(w*.56):margin
        const leftW=Math.round(avail*.456), ax=flip?margin:Math.round(w*.525)
        const aw=flip?Math.round(avail*.505):w-margin-ax
        art(ax,start+H*.04,aw,H*.87,n)
        const tw=flip?w-margin-tx:leftW
        label(headingRole,lead,tx,start+H*.09,tw,H*.5,n===1?144:100,34,{font:display,tebal:big,lh:1.08,spasi:-1})
        rect(tx,start+H*.655,100,6,signal)
        label('isi',follow,tx,start+H*.71,tw,H*.275,40,24)
      } else if (n===2) {
        label(headingRole,lead,margin,start,avail,H*.33,84,34,{font:display,tebal:big,lh:1.06})
        art(margin,start+H*.35,avail*.65,H*.61,n)
        label('detail',follow,margin+avail*.7,start+H*.39,avail*.3,H*.58,32,18)
      } else {
        const heroH=H*(n===1?.33:.32)
        const top=n===1?start:start+H*.5
        label(headingRole,lead,margin,top,avail,heroH,n===1?142:102,38,{font:display,tebal:big,lh:1.06})
        art(margin,n===1?start+heroH+12:start,avail,H*.45,n)
        label('isi',follow,margin,start+H*.85,avail,H*.15,36,20)
      }
    } else if (wide) {
      const tw=Math.floor(avail*.47)
      titleAt(title,margin,start,tw,H*.39,94,32)
      label('subjudul',subtitle,margin,start+H*.405,tw,H*.26,33,18)
      label('detail',details,margin,start+H*.683,tw,H*.14,21,14)
      label('CTA',cta,margin,start+H*.85,tw,H*.15,29,16,{tebal:800,warna:signal})
      art(margin+avail*.53,start,avail*.47,H*.955)
    } else {
      const story=channel==='story', poster=channel==='poster'
      const tall=product?.aspect<.85
      const footer=Math.round(H*.18), y=bottom-footer
      const imageFirst=story && !tall
      if(tall) {
        const left=avail*.45
        titleAt(title,margin,start,left,H*.43,poster?72:112,28)
        label('subjudul',subtitle,margin,start+H*.46,left,H*.29,poster?30:40,19)
        art(margin+avail*.5,start,avail*.5,H*.74)
      } else if (poster) {
        art(margin,start,avail,H*.43,1)
        titleAt(title,margin,start+H*.465,avail,H*.21,103,31)
        label('subjudul',subtitle,margin,start+H*.69,avail,H*.112,31,17)
      } else {
        const top=imageFirst?start+H*.45:start
        titleAt(title,margin,top,avail,H*.208,poster?104:143,poster?30:38)
        label('subjudul',subtitle,margin,top+H*.218,avail,H*.12,poster?32:41,poster?17:21,
          {font:body,tebal:500})
        art(margin,imageFirst?start:start+H*.366,avail,H*.401)
      }
      rect(margin,y,avail,3,signal)
      const separate=details && (cta.length>27 || details.length>70)
      label('detail',details,margin,y+footer*.12,separate?avail:avail*.56,footer*(separate?.43:.80),poster?22:29,poster?15:17)
      const bx=separate||!details?margin:margin+avail*.59
      label('CTA',cta,bx,y+footer*(separate?.6:.12),w-margin-bx,footer*(separate?.4:.8),poster?29:40,poster?16:20,
        {tebal:800,rata:bx===margin?'kiri':'kanan',warna:signal})
    }
    artboards.push({id,nama:name,w,h,x,y:positions[group],bg,elemen:els,meta:{channel,order:n},catatan:note,
      vizTheme:{bg,accent:signal,text:primary}})
  }
  for (const c of ['feed','story','banner','poster']) page(c)
  for (const c of ['carousel','slide']) for(let i=1;i<=3;i++) page(c,i)
  return {versi:1,judul:title,...(brand?{brand:brand.id}:{}),meta:{campaign:{domain,theme,copy}},artboards}
}

// A linked revision is atomic and leaves manually edited, hidden and locked
// copies alone. It never changes art, layer order or the chosen palette.
export function reviseCampaign(doc,patch,measure) {
  const original=doc.meta?.campaign?.copy
  if (!original) throw Error('Dokumen ini tidak memiliki teks kampanye tertaut.')
  const next={...original}
  for (const key of Object.keys(original)) if (Object.hasOwn(patch,key)) {
    const value=clean(patch[key])
    if (!value && original[key]) throw Error('Lengkapi semua kolom sebelum menerapkan perubahan.')
    next[key]=value
  }
  const draft=structuredClone(doc)
  let changed=0,skipped=0
  for(const ab of draft.artboards) {
    const nodes=new Map(ab.elemen.map(el=>[el.id,el]))
    for(const el of ab.elemen) {
      const key=el.campaignField
      if(!key || !Object.hasOwn(original,key) || next[key]===original[key])continue
      let blocked=!!ab.kunci
      const seen=new Set()
      for(let p=el;p;p=nodes.get(p.induk)){
        if(seen.has(p)||p.kunci||p.sembunyi||p.komponen||p.salinan){blocked=true;break}
        seen.add(p)
      }
      if(blocked || el.teks!==original[key]){skipped++;continue}
      el.teks=next[key]
      const min=Math.max(12,Math.min(el.minSize,el.ukuran))
      let fits=false
      for(let s=Math.min(400,el.ukuran);s>=min;s--){
        el.ukuran=s
        const b=layoutTeksServer({...el,w:el.w*.90})
        const actual=measure?.(el,ab)||b
        if(b.h<=el.slotHeight && b.lw<=el.w*.93 && actual.h<=el.slotHeight && actual.lw<=el.w){
          fits=true
          break
        }
      }
      if(!fits) throw Error('Ringkas teks '+el.nama+' agar muat pada '+ab.nama+'.')
      changed++
    }
    if (ab.catatan===original.subtitle) ab.catatan=next.subtitle
    else if (ab.catatan===original.cta) ab.catatan=next.cta
    else if (ab.catatan===original.details) ab.catatan=next.details
  }
  if(!changed)throw Error(skipped?'Teks terkunci atau sudah diubah secara manual.':'Belum ada teks yang berubah.')
  draft.meta.campaign.copy=next
  if (draft.judul===original.title)draft.judul=next.title
  return {draft,changed,skipped}
}

export function campaignCaption(doc) {
  const abs=doc.artboards || []
  const cover=abs.find(a=>a.meta?.channel==='feed') || abs[0]
  const text=role=>clean(cover?.elemen?.find(e=>e.nama===role&&!e.sembunyi)?.teks)
  return [text('judul'),text('subjudul'),text('detail'),text('CTA')].filter(Boolean).join('\n\n')
}
