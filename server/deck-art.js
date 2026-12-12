// Print-inspired shapes on a shared 600 × 600 grid. Each colour plane is editable.
export function deckSubject(copy) {
  if (/\b(sablon|cetak saring|screen ?print(?:ing)?|risograf|linocut|cukil)\b/i.test(copy)) return 'print'
  if (/\b(wadah(?: makan)?|rantang|lunch ?box|bekal|guna ulang|putar pakai)\b/i.test(copy)) return 'reuse'
  if (/\b(siklus air|penguapan|genangan|hujan|hidrologi|rainfall|water cycle)\b/i.test(copy)) return 'water'
  if (/\b(konser|concert|akustik|jazz|vinyl|rekaman|album musik)\b/i.test(copy)) return 'record'
}

export function deckPlate(els, {x,y,w,h}, subject, palette, seed) {
  const size = Math.round(Math.min(w,h))
  const rect = { x:Math.round(x+(w-size)/2), y:Math.round(y+(h-size)/2), w:size, h:size }
  const {bg:paper,accentInk:ink,text} = palette
  const layer = (nama,d,fill,opacity=1) => els.push({tipe:'path',nama,...rect,vb:[600,600],d,fill,opacity,dekoratif:true})
  const disc = (nama,cx,cy,r,fill,opacity=1) => els.push({tipe:'elips',nama,fill,opacity,dekoratif:true,
    x:rect.x+Math.round(size*(cx-r)/600),y:rect.y+Math.round(size*(cy-r)/600),
    w:Math.round(size*r/300),h:Math.round(size*r/300)})
  if (subject==='print') {
    layer('Lembar cetak','M50 130L431 20L555 459L174 570Z',text)
    disc('Tinta matahari',295,260,133,ink)
    layer('Sapuan tinta','M128 376L487 195L534 362L174 543Z',paper)
    layer('Pita tinta',Array.from({length:6},(_,i)=>'M'+(164+i*6)+' '+(408+i*19)+'l335 -167 3 10 -335 167Z').join(' '),ink)
    layer('Rakel','M228 150L379 106L393 154L242 198ZM161 198L471 109L480 139L170 228Z',paper)
  } else if (subject==='reuse') {
    disc('Lingkar pakai',300,300,256,ink,.17)
    layer('Panah kembali','M69 223Q198 -34 451 109L487 57L512 179L390 188L423 144Q220 22 69 223Z',ink)
    layer('Wadah makan','M76 284H526L482 444Q474 477 425 477H175Q128 477 119 444Z',text)
    layer('Sisi wadah','M348 285H526L482 444Q474 477 425 477H310Z',ink)
    layer('Tutup wadah','M43 253Q43 223 73 223H527Q557 223 557 253V289H43ZM229 222V186Q229 163 255 163H345Q371 163 371 186V222H334V200H266V222Z',ink)
    layer('Kait wadah','M44 285H556V298H44ZM158 266H206V328H158ZM394 266H442V328H394Z',paper)
    layer('Garis pegangan','M157 403H168L181 435H272V446H173Z',ink)
  } else if (subject==='water') {
    disc('Matahari',443,154,99,ink)
    layer('Awan','M82 243C20 243 20 145 86 145C88 35 245 40 257 122C309 78 384 113 377 178C427 178 433 243 380 243Z',text)
    layer('Hujan',Array.from({length:7},(_,i)=>'M'+(103+i*54)+' 268l-32 '+(65+i%3*19)+'h11l32 -'+(65+i%3*19)+'Z').join(' '),ink)
    layer('Lembah','M0 441Q94 311 239 431Q345 509 461 372Q514 305 600 339V564H0Z',ink)
    layer('Aliran sungai','M0 481Q125 429 248 497Q352 548 448 470Q518 411 600 433V471Q519 450 450 502Q351 578 243 519Q125 450 0 503Z',text)
  } else if (subject==='record') {
    disc('Label luar',300,300,280,ink)
    disc('Piringan',300,300,264,paper)
    for(let i=0;i<6;i++) {
      const r=245-i*24
      const edge={x:rect.x+Math.round(size*(300-r)/600),y:rect.y+Math.round(size*(300-r)/600)}
      els.push({tipe:'elips',nama:'Alur vinil '+(i+1),...edge,w:Math.round(size*r/300),h:Math.round(size*r/300),
        fill:null,garis:{warna:text,tebal:2},opacity:.45,dekoratif:true})
    }
    disc('Label rekaman',300,300,96,ink)
    disc('Poros',300,300,13,paper)
    layer('Lengan pemutar','M524 68H543V314L418 464L403 450L524 306ZM415 417L445 443L386 512L356 487Z',text)
    disc('Engsel',535,69,38,text)
    disc('Inti engsel',535,69,18,paper)
  } else {
    // Vary rhythm and direction without implying measurements or adding claims.
    const n=5+seed%4
    for(let i=0;i<n;i++) {
      const l=Math.round(i*484/(n-1)), r=l+Math.floor(440/n)
      const top=65+Math.round(42*Math.cos(i*.9+seed%7))
      const bottom=540-Math.round(42*Math.sin(i*.9+seed%7))
      layer('Lipatan '+(i+1),'M'+l+' '+(top+90)+'L'+r+' '+top+'V'+(bottom-90)+'L'+l+' '+bottom+'Z',i===seed%n ? text : ink,.68+.32*i/(n-1))
    }
  }
}
