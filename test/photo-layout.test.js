import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPresentationDoc,coverVariant} from '../server/presentation.js'
import {photoRect} from '../server/photo-frame.js'
import {exportDocToPptx} from '../server/pptx.js'
import {readZip} from '../server/zip.js'
import {fastQa} from '../server/fast-qa.js'

const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const photo='data:image/png;base64,'+png
const slides=[
  {type:'cover',heading:'Ruang Reka',body:'Ruang rapat untuk percakapan yang lebih fokus.',eyebrow:'Proposal interior',imageSrc:photo,imageAspect:1.5},
  {type:'closing',heading:'Tinjau penawaran',body:'Konfirmasi ruang dan jadwal.',imageSrc:photo,imageAspect:1.5,detailCrop:true}
]
test('Crop coordinates preserve aspect, honor focal points and keep the entire frame covered',()=>{
  for(const a of [.3,.75,1,1.5,2,4])for(const zoom of [1,1.65,4])for(const x of [0,.5,1]){
    const f=photoRect({aspect:a,x,y:1-x,zoom},782,1024)
    assert.ok(Math.abs(f.width/f.height-a)<1e-6)
    assert.ok(f.top<=0 && f.left<=0 && f.width+f.left>=782-1e-6 && f.height+f.top>=1024-1e-6)
    const [l,t,r,b]=f.crop
    assert.ok([l,t,r,b].every(i=>i>=0&&i<100000))
    assert.ok(Math.abs(a*(1e5-l-r)/(1e5-t-b)-782/1024)<.001)
  }
  assert.deepEqual(photoRect({aspect:2,x:1},500,500).crop,[50000,0,0,0])
  assert.equal(photoRect(null,1,2),null)
})

test('Editable opening keeps the current copy and IDs across three compositions, respects locks and avoids stale geometry',()=>{
  for(const [imageAspect,ukuran] of [[.63,'slide-4x3'],[1,'slide-16x9'],[1.5,'slide-16x9'],[2.7,'slide-16x9']]){
    const {doc}=buildPresentationDoc({judul:'Interior',ukuran,slides:[{...slides[0],imageAspect}]})
    const ab=doc.artboards[0], review=doc.meta.coverReview
    const title=ab.elemen.find(e=>e.id==='s1_t')
    title.teks='Studio baru'
    assert.equal(review.candidates.length,3)
    assert.ok(!JSON.stringify(review).includes('data:image'))
    const boxes=[]
    for(const variant of review.candidates){
      const next=coverVariant(ab,review,variant.name)
      assert.deepEqual(next.elemen.map(e=>e.id),ab.elemen.map(e=>e.id))
      assert.equal(next.elemen.find(e=>e.id===title.id).teks,'Studio baru')
      const frame=next.elemen.find(e=>e.tipe==='gambar')
      boxes.push([frame.x,frame.y,frame.w,frame.h].join(','))
      assert.equal(frame.src,photo)
      assert.ok(next.elemen.filter(e=>e.tipe==='teks').every(e=>e.x+e.w<=frame.x||e.x>=frame.x+frame.w||e.y<frame.y))
      assert.deepEqual(fastQa({artboards:[next]}).masalah,[])
    }
    assert.equal(new Set(boxes).size,3)
    assert.equal(coverVariant({...ab,w:ab.w+1},review,'split'),null)
    title.kunci=true
    assert.equal(coverVariant(ab,review,'folio'),null)
    assert.equal(coverVariant(ab,review,'__proto__'),null)
  }
})

test('A runner keeps full vertical framing and explicit colors, even if the proposed cover is panoramic',()=>{
  const {doc}=buildPresentationDoc({judul:'Laju Kota',deckStyle:{bg:'#101010',text:'#FFFFFF',accent:'#CAFF00',italic:true,sans:true},
    slides:[{type:'cover',heading:'Laju Kota',imageSrc:photo,imageAspect:1.5,imageFocus:{x:.68,y:.48},
      protectSubject:true,photoLayout:'panorama'},{type:'closing',heading:'Konfirmasi ukuranmu',contact:'Sebelum 5 Januari 2027'}]})
  assert.notEqual(doc.meta.coverReview.layout,'panorama')
  assert.equal(doc.meta.coverReview.candidates[0].cropRisk,0)
  const image=doc.artboards[0].elemen.find(e=>e.tipe==='gambar')
  assert.equal(photoRect(image.photo,image.w,image.h).crop[1],0)
  for(const board of doc.artboards){
    assert.equal(board.bg,'#101010')
    assert.equal(board.vizTheme.accent,'#CAFF00')
    assert.ok(board.elemen.some(e=>e.miring && e.warna==='#FFFFFF'))
  }
})

test('A feature slide reuses a material detail without losing editable labels or generating more media',()=>{
  const cards=['Meja','Pencahayaan','Dinding','Jendela'].map((label,i)=>({label,value:'Bahan '+String.fromCharCode(65+i),detail:'Sesuai rancangan.'}))
  const {doc}=buildPresentationDoc({judul:'Ruang Reka',slides:[{type:'cover',heading:'Ruang Reka',imageSrc:photo,imageAspect:1.5},
    {type:'bento',heading:'Keputusan interior',cards}]})
  const detail=doc.artboards[1]
  assert.equal(detail.elemen.find(e=>e.tipe==='gambar').src,photo)
  for(const c of cards) assert.ok(detail.elemen.some(e=>e.teks?.includes(c.label)))
  assert.deepEqual(fastQa(doc).masalah,[])
})

test('Editable PowerPoint retains two crops and only one byte-identical PNG from the Cloud raster envelope',()=>{
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" viewBox="0 0 1 1"><image width="1" height="1" preserveAspectRatio="none" href="'+photo+'"/></svg>'
  const input=slides.map(s=>({...s,imageAspect:1,imageSrc:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')}))
  const {doc}=buildPresentationDoc({judul:'Ruang Reka',slides:input})
  const files=readZip(exportDocToPptx(doc))
  const media=[...files].filter(([k])=>k.startsWith('ppt/media/'))
  assert.equal(media.length,1)
  assert.deepEqual(media[0][1],Buffer.from(png,'base64'))
  const crops=[1,2].map(i=>files.get('ppt/slides/slide'+i+'.xml').toString().match(/<a:srcRect [^>]+>/)?.[0])
  assert.ok(crops.every(Boolean))
  assert.notEqual(crops[0],crops[1])
  assert.match(files.get('ppt/slides/slide1.xml').toString(),/<a:t>Ruang Reka<\/a:t>/)
})
