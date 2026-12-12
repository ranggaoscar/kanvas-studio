// Print-inspired shapes on a shared 600 × 600 grid. Each colour plane is editable.
export function deckSubject(copy) {
  if (/\b(?:interior|renovasi|ruang rapat|arsitektur|architecture|showroom|apartemen|bangunan)\b/i.test(copy)) return 'space'
  if (/\b(?:pengiriman|daftar kemas|kemas pesanan|kirimrapi|logistik|kurir|delivery|shipping|fulfillment|logistics|warehouse)\b/i.test(copy)) return 'parcel'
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
  if (subject==='space') {
    // Axonometric cutaway. The floor, facade, mullions, fins and furniture
    // all share the two projected axes (±2 horizontal for 1 vertical).
    layer('Lantai','M22 395L322 245L578 373L278 523Z',text)
    layer('Tepi lantai','M22 395L278 523L578 373V392L278 542L22 414Z',text,.62)
    layer('Kaca','M22 395V159L322 9V245Z',text,.13)
    layer('Sirip dinding','M322 9L578 137V373L322 245Z',ink)
    layer('Bayangan kisi',Array.from({length:11},(_,i)=>'M'+(336+i*22)+' '+(16+i*11)+'l6 3v236l-6 -3Z').join(' '),paper,.35)
    layer('Bukaan','M400 284V156L502 207V335Z',paper)
    layer('Ambang pintu','M400 284L424 272V168L400 156Z',text,.46)
    layer('Rangka fasad','M22 395V159L322 9V18L30 164V391ZM22 245L322 95V103L22 253Z',text)
    for(let i=1;i<5;i++) {
      const a=22+60*i,b=159-30*i
      layer('Kusen '+i,'M'+a+' '+b+'l7 -3.5v236l-7 3.5Z',text)
      layer('Bayangan '+i,'M'+a+' '+(b+236)+'l7 -3.5 158 79 -7 3.5Z',paper,.28)
    }
    layer('Karpet','M119 395L316 296L478 377L281 476Z',ink,.42)
    layer('Kaki meja','M174 355H192V398H174ZM364 323H382V361H364ZM282 398H300V446H282Z',paper)
    layer('Meja rapat','M159 348L302 277L408 330L265 401Z',paper)
    layer('Tepi meja','M159 348L265 401L408 330V338L265 409L159 356Z',ink)
    layer('Lampu gantung','M249 82H253V205H249ZM342 128H346V251H342Z',text)
    layer('Lampu linear','M202 178L388 271V284L202 191Z',text)
  } else if (subject==='parcel') {
    layer('Garis pengiriman','M25 147H170V155H25ZM78 190H214V198H78ZM29 233H132V241H29ZM409 474H580V482H409ZM370 516H516V524H370Z',text,.6)
    layer('Paket · atas','M85 162L328 41L559 156L316 277Z',text)
    layer('Paket · sisi kiri','M85 171L311 284V555L85 442Z',ink)
    layer('Paket · sisi kanan','M320 284L559 165V436L320 555Z',ink,.62)
    layer('Pita segel','M180 115L224 93L455 208L411 230Z',paper)
    layer('Segel samping','M411 239L455 217V319L442 314L427 331L411 328Z',paper)
    layer('Lipatan','M207 101L437 216L432 219L202 104Z',ink)
    layer('Label pengiriman','M116 246L260 318V414L116 342Z',paper)
    layer('Baris label','M134 268L228 315V321L134 274ZM134 283L195 313V319L134 289Z',text)
    let x0=134
    for (const [i,width] of [5,2,3,8,2,6,3,3,9,5,2,5,3,7,2].entries()) {
      layer('Barcode '+(i+1),'M'+x0+' '+(237+x0/2)+'l'+width+' '+width/2+'v30l-'+width+' -'+width/2+'Z',text)
      x0+=width+3
    }
    layer('Arah paket','M470 396L497 351L524 369L504 379V429L490 436V386Z',paper)
  } else if(subject==='tote'){
    layer('Tali tas','M167 250V154C167 -12 433 -12 433 154V250H401V154C401 33 199 33 199 154V250Z',text)
    layer('Tote bag','M80 174H520L544 555H56Z',ink)
    disc('Matahari cetak',300,355,121,paper)
    layer('Tinta garis','M83 424L530 310V333L81 447ZM82 462L533 348V371L80 485ZM80 501L535 387V410L78 524Z',text)
  } else if(subject==='ink'){
    layer('Kaleng','M106 204H494V499Q300 600 106 499Z',text)
    layer('Tinta','M90 269Q195 296 210 335Q233 428 310 334Q370 260 510 288V402Q290 512 90 402Z',ink)
    layer('Bibir kaleng','M82 201C82 92 518 92 518 201C518 310 82 310 82 201Z',ink)
    layer('Permukaan tinta','M112 201C112 123 488 123 488 201C488 279 112 279 112 201Z',paper)
    layer('Pengaduk','M218 233L384 19L430 45L283 241Z',text)
  } else if(subject==='press'){
    layer('Bingkai','M51 160L471 38L578 440L158 562Z',text)
    layer('Kain','M96 185L446 84L535 415L185 516Z',paper)
    disc('Cetakan',312,312,123,ink)
    layer('Pegangan rakel','M188 122L335 79L386 249L239 292Z',text)
    layer('Rakel sablon','M132 280L486 177L503 236L149 339Z',ink)
    layer('Karet','M149 339L503 236L509 256L155 359Z',text)
  } else if (subject==='print') {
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
