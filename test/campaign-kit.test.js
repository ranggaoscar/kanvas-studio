import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCampaignKit, campaignCaption, reviseCampaign, channels } from '../server/campaign-kit.js'
import { buildCampaignDoc } from '../server/campaign.js'
import { fastQa } from '../server/fast-qa.js'
import { readZip } from '../server/zip.js'
import { exportDocToPptx } from '../server/pptx.js'

const prompt='Royal Amber\nMarmer biru dengan aksen emas\nGaleri Senayan · Sabtu, 12 Juni\nCTA: Jadwalkan kunjungan'
const asset={src:'gambar/uploads/royal.png',aspect:2}
test('Campaign sizes are native, story copy stays in safe zones, and original product proportions survive',()=>{
  for(const aspect of [.52,1,2,3.2]) {
    const doc=buildCampaignKit({prompt,product:{...asset,aspect}})
    assert.equal(doc.artboards.length,10)
    const ids=new Set()
    for(const a of doc.artboards) {
      assert.deepEqual([a.w,a.h],channels[a.meta.channel])
      const image=a.elemen.find(e=>e.tipe==='gambar')
      assert.equal(image.src,asset.src)
      assert.ok(Math.abs(image.w/image.h-aspect)<.001)
      for (const e of a.elemen) {
        assert.ok(!ids.has(e.id))
        ids.add(e.id)
        if(a.id==='story'&&e.tipe==='teks') assert.ok(e.y>=200 && e.y+e.slotHeight<=1691)
      }
    }
    assert.deepEqual(fastQa(doc).masalah,[])
  }
})
test('Shared copy edits skip manual overrides, locked groups, and abort atomically for overflow',()=>{
  const doc=buildCampaignKit({prompt,product:asset})
  const get=(d,i)=>d.artboards[i].elemen.find(e=>e.campaignField==='cta')
  get(doc,1).teks='Khusus story'
  get(doc,2).induk='parent'
  doc.artboards[2].elemen.push({tipe:'grup',id:'parent',kunci:true})
  const original=structuredClone(doc)
  const {draft,changed,skipped}=reviseCampaign(doc,{cta:'Temui kami'})
  assert.ok(changed>=4)
  assert.equal(skipped,2)
  assert.equal(get(draft,1).teks,'Khusus story')
  assert.equal(get(draft,2).teks,'Jadwalkan kunjungan')
  assert.ok(campaignCaption(draft).includes('Temui kami'))
  assert.throws(()=>reviseCampaign(doc,{title:'Baru',cta:'X'.repeat(1000)}),/Ringkas/)
  assert.deepEqual(doc,original)
})
test('MCP kit uses only native presentation boards in PPTX; an individual poster remains exportable',()=>{
  const {doc}=buildCampaignDoc({judul:'Suara Kota',headline:'Suara Kota',subhead:'Jazz di ruang terbuka',cta:'Pesan tiket',layout:'kit'})
  assert.equal(doc.meta.campaign.domain,'performance')
  const zip=readZip(exportDocToPptx(doc))
  assert.ok(zip.has('ppt/slides/slide3.xml'))
  assert.ok(!zip.has('ppt/slides/slide4.xml'))
  assert.match(zip.get('ppt/presentation.xml').toString(),/cx="12192000" cy="6858000"/)
  assert.match(zip.get('ppt/slides/slide1.xml').toString(),/a:custGeom/)
  assert.match(zip.get('ppt/slides/slide3.xml').toString(),/Pesan tiket/)
  const single=readZip(exportDocToPptx(doc,{artboard:'poster'}))
  assert.ok(!single.has('ppt/slides/slide2.xml'))
})
test('Reject incomplete campaign text and unsafe product paths, honor a default brand',()=>{
  assert.throws(()=>buildCampaignKit({prompt:'Kampanye baru'}),/CTA/)
  assert.throws(()=>buildCampaignKit({prompt,product:{...asset,src:'../test.png'}}))
  const brand={id:'sample',name:'Atelier',colors:{background:'#F0F1F2',text:'#1C1829',accent:'#1A605B'},fonts:{display:'Georgia'}}
  const doc=buildCampaignKit({prompt,brand})
  assert.equal(doc.brand,brand.id)
  assert.ok(doc.artboards.every(a=>a.elemen.some(e=>e.teks==='Atelier')))
  assert.equal(doc.artboards[0].bg,brand.colors.background)
})
