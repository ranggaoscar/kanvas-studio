import {deckPlate} from './deck-art.js'
import {ensureInkContrast} from './dataviz.js'

// A short list of shapes, tied to a phrase in the visible copy. Neither path
// strings nor model-provided colors, IDs, links or metadata enter the document.
const paint = ['ink','accent','paper','tint']
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

export function readSketch(raw,copy) {
  if (!raw || typeof raw.subject!=='string' || raw.subject.length>48 ||
      !Array.isArray(raw.layers) || raw.layers.length<2 || raw.layers.length>10) return null
  const subject=normalize(raw.subject)
  if (subject.length<3 || !(' '+normalize(copy)+' ').includes(' '+subject+' ')) return null
  const layers=[]
  for(const layer of raw.layers) {
    if(!Array.isArray(layer) || layer.length<6 || layer.length>28) return null
    const [role,shape,...v]=layer
    if(!paint.includes(role) || v.some(n=>!Number.isFinite(n)||n<0||n>100)) return null
    if(shape==='oval' || shape==='box'){
      if(v.length!==4 || v[2]<1 || v[3]<1 || v[0]+v[2]>100 || v[1]+v[3]>100)return null
    } else if(shape==='poly'){
      if(v.length<6 || v.length%2)return null
    } else if(shape==='curve'){
      if(v.length<8 || (v.length-2)%6)return null
    } else return null
    layers.push([role,shape,...v.map(n=>Math.round(10*n)/10)])
  }
  if(!layers.some(([role])=>role==='ink'||role==='accent')) return null
  return {subject,layers}
}

export function sketchHint() {
  return 'Optional sketches per slide: for a concrete subject in a cover, closing, agenda or process, you may design a small cut-paper illustration using 2–10 layers on a 100×100 grid. Use "sketches":[{"subject":"exact noun in the copy","layers":[["ink","oval",15,10,70,70],["accent","poly",10,90,50,35,90,90]]}]. Match the subject, do not copy this example. Roles ink/accent/tint/paper. Oval and box use x,y,width,height. Poly uses point pairs. Curve uses a start pair then cubic control pairs and endpoint. Use one sketch per item in order. Omit for charts, text-only briefs, photos, or when unnecessary.'
}

// Local drawings cover common topics even when the model omits a sketch.
// Match the specific point first, never borrow an unrelated cue from the deck.
const subjects=[
  [/\b(?:balon udara|hot air balloon)\b/i,'balloon'],
  [/\b(?:pesawat kertas|paper (?:air)?plane)\b/i,'plane'],
  [/\b(?:buku terbuka|open book)\b/i,'book'],
  [/\b(?:gitar|akustik|guitar|acoustic|musik|music)\b/i,'guitar'],
  [/\b(?:tenun|menenun|benang|tekstil|weaving|yarn|kain)\b/i,'spool'],
  [/\b(?:tumbuh|bibit|kebun|tanam|menanam|tanaman|semai|seedling|garden|planting)\b/i,'plant'],
  [/\b(?:kopi|espresso|latte|coffee|barista|cappuccino)\b/i,'coffee'],
  [/\b(?:croissant|pastry|roti|bread|bakery)\b/i,'bread'],
  [/\b(?:paket kiriman|paket barang|kemasan|kardus|pengiriman|shipping|parcel|delivery)\b/i,'parcel'],
  [/\b(?:tote bag|tas kain)\b/i,'tote'],
  [/\b(?:rakel|alat cetak|sablon)\b/i,'press'],
  [/\b(?:tinta|ink)\b/i,'ink'],
  [/\b(?:piringan|vinyl|vinil|rekaman)\b/i,'record'],
  [/\b(?:hujan|siklus air|rainfall)\b/i,'water']
]

export function subjectDrawing(copy,sketch) {
  const custom=readSketch(sketch,copy)
  if(custom)return custom
  const subject=subjects.find(([pattern])=>pattern.test(copy))?.[1]
  return subject?{subject}:null
}

// A user-specified subject need not be repeated as a caption. Restrict the
// sketch to that subject so an unrelated slide title cannot override it.
export function pageDrawing(sl,copy) {
  return typeof sl.artCue==='string' && sl.artCue.trim() && sl.artCue.length<=48
    ? subjectDrawing(sl.artCue,sl.sketches?.[0]) : readSketch(sl.sketches?.[0],copy)
}

export function drawSubject(out,box,p,drawing) {
  const size=Math.floor(Math.min(box.w,box.h))
  const x=Math.round(box.x+(box.w-size)/2), y=Math.round(box.y+(box.h-size)/2)
  const ink=p.text, paper=p.bg, accent=ensureInkContrast(p.accent,paper,2.2)
  const rect={x,y,w:size,h:size}
  const layer=(nama,d,fill,opacity=1)=>out.push({tipe:'path',nama,...rect,vb:[400,400],d,fill,opacity,dekoratif:true})
  const ellipse=(nama,cx,cy,rx,ry,fill,opacity=1)=>out.push({tipe:'elips',nama,fill,opacity,dekoratif:true,
    x:x+(cx-rx)*size/400,y:y+(cy-ry)*size/400,w:rx*size/200,h:ry*size/200})
  if(drawing.layers){
    const colors={ink,paper,accent,tint:ink}
    for(const [i,[role,shape,...v]] of drawing.layers.entries()){
      const props={nama:drawing.subject+' '+(i+1),fill:colors[role],opacity:role==='tint' ? .28 : 1,dekoratif:true}
      if(shape==='box'||shape==='oval') {
        out.push({...props,tipe:shape==='box'?'kotak':'elips',x:x+v[0]*size/100,y:y+v[1]*size/100,w:v[2]*size/100,h:v[3]*size/100})
      } else {
        const op=shape==='poly'?'L':'C', stride=shape==='poly'?2:6
        let d='M'+v[0]+' '+v[1]
        for(let j=2;j<v.length;j+=stride)d+=op+v.slice(j,j+stride).join(' ')
        out.push({...props,tipe:'path',...rect,vb:[100,100],d:d+'Z'})
      }
    }
    return
  }
  switch (drawing.subject) {
    case 'balloon':
      ellipse('Matahari',302,107,76,76,accent,.21)
      layer('Tali keranjang','M159 269H167L184 337H176ZM233 269H241L224 337H216Z',ink)
      layer('Balon udara','M160 285C134 242 68 206 68 134C68 -22 332 -22 332 134C332 206 266 242 240 285Z',accent)
      layer('Panel balon','M176 285C102 141 134 32 200 17C266 32 298 141 224 285Z',paper)
      layer('Garis tengah','M192 285C169 169 177 64 200 17C223 64 231 169 208 285Z',accent)
      layer('Keranjang','M155 278H245V295H155ZM161 328H239L231 381H169Z',ink)
      layer('Pita','M162 337H238L236 350H164Z',accent)
      break
    case 'plane':
      ellipse('Langit',190,200,156,156,accent,.13)
      layer('Pesawat kertas','M10 170L387 44L256 354L156 245L105 214Z',ink)
      layer('Sayap depan','M10 170L387 44L119 209Z',accent)
      layer('Lipatan','M119 209L387 44L163 245L131 321Z',ink)
      layer('Ekor','M131 321L163 245L204 287Z',accent)
      layer('Sayap belakang','M163 245L387 44L256 354Z',accent)
      layer('Tepi','M163 245L387 44L171 253Z',paper)
      break
    case 'book':
      ellipse('Cakrawala',200,163,136,136,accent)
      layer('Sampul buku','M9 106Q95 90 200 142Q305 90 391 106V328Q294 310 200 364Q106 310 9 328Z',ink)
      layer('Buku terbuka','M28 68Q113 62 196 124V340Q113 287 28 295ZM204 124Q287 62 372 68V295Q287 287 204 340Z',paper)
      layer('Teks halaman',Array.from({length:5},(_,i)=>'M54 '+(126+i*28)+'q60 0 112 32v7q-52 -32 -112 -32ZM234 '+(158+i*28)+'q52 -32 112 -32v7q-60 0 -112 32Z').join(''),ink)
      layer('Pembatas buku','M296 81L326 74V211L311 198L296 220Z',accent)
      break
    case 'guitar':
      ellipse('Panggung',193,199,163,163,accent,.16)
      layer('Badan gitar','M199 118C112 100 128 167 93 185C-16 225 52 380 164 356C222 343 200 295 250 277C336 235 279 136 199 118Z',ink)
      layer('Papan suara','M189 121C111 103 132 170 92 185C-14 238 62 368 153 337C209 318 193 276 244 261C320 218 268 133 189 121Z',accent)
      layer('Leher gitar','M187 186L300 43L332 69L211 206Z',ink)
      layer('Kepala gitar','M298 45L323 8L368 41L333 78Z',ink)
      ellipse('Roset',184,213,43,43,paper)
      ellipse('Lubang suara',184,213,34,34,ink)
      layer('Jembatan','M83 257L97 241L163 296L150 312Z',ink)
      layer('Senar',[0,1,2].map(i=>'M'+(112+5*i)+' '+(271+4*i)+'l203 -246 2 2 -203 246Z').join(' '),paper)
      layer('Kunci stem','M294 18l10 8 -7 9 -10 -8ZM283 34l10 8 -7 9 -10 -8ZM346 75l10 8 -7 9 -10 -8ZM359 59l10 8 -7 9 -10 -8Z',accent)
      break
    case 'spool':
      ellipse('Bayangan',200,344,170,24,ink,.15)
      layer('Ujung benang','M148 249C75 266 26 320 57 340C96 366 291 290 331 322C343 333 332 349 310 370L322 378C400 309 337 288 272 300C137 324 24 367 78 309L156 262Z',accent)
      layer('Poros','M80 95L257 40L311 270L133 317Z',ink)
      layer('Gulungan','M63 135Q141 104 276 79L319 241Q203 289 106 297Z',accent)
      layer('Serat',Array.from({length:10},(_,i)=>'M'+(67+4*i)+' '+(146+15*i)+'l214 -54 1 4 -214 54Z').join(' '),paper,.82)
      layer('Silangan','M65 137L309 206L312 217L68 149ZM80 194L317 232L319 243L83 206Z',ink)
      layer('Tutup kayu','M42 81L278 18L285 49L50 112ZM109 326L343 264L351 295L117 358Z',ink)
      layer('Jarum','M344 70L369 47L375 53L353 84L209 301Z',ink)
      ellipse('Lubang jarum',362,63,4,6,paper)
      break
    case 'plant':
      ellipse('Mentari',263,117,94,94,accent,.86)
      layer('Daun kiri','M194 218C65 230 23 136 23 70C135 80 179 128 194 218Z',ink)
      layer('Daun kanan','M200 249C211 147 298 130 374 157C347 255 275 258 200 249Z',ink)
      layer('Pucuk','M186 135Q130 57 226 6Q263 104 186 135Z',ink)
      layer('Tangkai','M176 108Q190 173 190 262H210Q202 147 190 106Z',ink)
      layer('Tulang daun','M54 99L184 202L180 209ZM222 237L348 168L224 229ZM187 114L215 34L194 114Z',paper)
      layer('Pot','M86 259H314L280 379H120Z',accent)
      layer('Bibir pot','M68 246H332V279H68Z',ink)
      layer('Alur pot',Array.from({length:7},(_,i)=>'M'+(112+26*i)+' 296h9l'+(14-i*4)+' 64h-6Z').join(' '),paper,.76)
      break
    case 'coffee':
      ellipse('Tatakan',196,315,179,45,ink)
      ellipse('Pantulan',196,308,154,30,paper)
      layer('Pegangan','M275 151C391 119 404 251 278 271L276 242C357 232 362 158 276 183Z',accent)
      layer('Cangkir','M44 139H300Q312 324 173 324Q37 324 44 139Z',accent)
      ellipse('Bibir cangkir',172,139,128,31,paper)
      ellipse('Seduhan',172,142,115,23,ink)
      layer('Buih','M102 143Q147 117 178 139Q227 118 248 144Q178 171 102 143Z',paper)
      layer('Uap',[0,1,2].map(i=>'M'+(114+50*i)+' 101c16 -23 -32 -45 3 -91 -14 40 37 55 -3 91Z').join(' '),ink)
      layer('Kilau','M72 183Q86 265 139 296Q81 281 63 180Z',paper)
      break
    case 'bread':
      ellipse('Bayangan roti',199,291,178,25,ink,.22)
      layer('Roti','M18 246C20 98 199 30 341 119Q392 153 380 246Q367 310 183 310Q21 310 18 246Z',accent)
      layer('Kerak','M18 246Q200 290 380 246Q367 310 183 310Q21 310 18 246Z',ink)
      layer('Sayatan',[0,1,2].map(i=>'M'+(73+i*84)+' 218q8 -85 82 -109q-50 58 -82 109Z').join(' '),paper)
      layer('Remah','M56 321l24 7 -18 10ZM279 338l12 -12 20 10ZM109 333l15 -5 6 10Z',accent)
      break
    default:
      deckPlate(out,rect,drawing.subject,{...p,accentInk:accent},0)
  }
}
