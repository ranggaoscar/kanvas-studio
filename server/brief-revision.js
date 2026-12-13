import { checkCopy } from './brief-check.js'

const tokens = value => String(value || '').match(/(?:Rp\s*)?\d+(?:[.,:]\d+)*(?:\s*(?:(?:juta|jt|rb|ribu|miliar|unit|km)\b|%))?/gi) || []
const key = value => String(value).trim().toLowerCase().replace(/\s+/g,'')
const clock = /^(?:[01]?\d|2[0-3])[.:][0-5]\d$/
const minutes = time => Number(time.slice(0,-3))*60+Number(time.slice(-2))
const eventPatterns = [
  /\b\d{1,2}\s+(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+\d{4}\b/gi,
  /\b\d{1,2}[:.]\d{2}(?:\s*[-–—]\s*\d{1,2}[:.]\d{2})?\s*(?:WIB|WITA|WIT)\b/gi,
  /(?<![\w.])@[\w-]+(?:\.[\w-]+)*\b/g
]

function requestedTimeShift(oldValue, newValue, instruction) {
  if (!clock.test(oldValue) || !clock.test(newValue)) return false
  const shift=instruction.match(/\b(mundur|maju)\s+(?:selama\s+)?(satu|dua|\d{1,2})\s+(jam|menit)\b/i)
  if (!shift) return false
  const count=({satu:1,dua:2})[shift[2].toLowerCase()] || Number(shift[2])
  const delta=(/maju/i.test(shift[1])?-1:1)*count*(/jam/i.test(shift[3])?60:1)
  return (minutes(newValue)-minutes(oldValue)-delta)%1440===0
}

// Revise only anchors that disappeared from the same text layer and whose
// replacement is in the user instruction. Removing content never clears QA.
export function reviseBrief(before, after, instruction) {
  const brief=after.meta?.brief
  if (!brief || !instruction) return
  const requested=new Set(tokens(instruction).map(key))
  const facts=Array.isArray(brief.facts) ? brief.facts : []
  const original=new Map(before.artboards.flatMap(ab=>ab.elemen.filter(e=>e.tipe==='teks').map(e=>[ab.id+'\0'+e.id,e.teks])))
  const anchors=new Set(facts.map(key))
  const changes=new Map()
  const record=(id,next)=>changes.set(id,changes.has(id) && changes.get(id)!==next ? null : next)
  for (const ab of after.artboards) for (const el of ab.elemen) {
    const old=original.get(ab.id+'\0'+el.id)
    if (!old || el.tipe!=='teks' || !el.teks || old===el.teks || el.sembunyi || el.opacity===0) continue
    if (brief.title && key(old)===key(brief.title) && key(instruction).includes(key(el.teks))) brief.title=el.teks
    if (anchors.size) for (const pattern of eventPatterns) {
      const prior=String(old).match(pattern)||[], now=String(el.teks).match(pattern)||[]
      if (prior.length!==now.length) continue
      for (const [i,value] of prior.entries()) {
        const id=key(value), next=now[i]
        if (!anchors.has(id) || key(next)===id) continue
        if ((instruction.match(pattern)||[]).some(s=>key(s)===key(next))) record(id,next)
      }
    }
    const from=tokens(old), to=tokens(el.teks)
    if (from.length!==to.length) continue
    from.forEach((value,i)=>{
      const next=to[i], id=key(value)
      if (key(next)===id) return
      if (!requested.has(key(next)) && !requestedTimeShift(value,next,instruction)) return
      record(id,next)
    })
  }
  if (facts.length && changes.size) {
    brief.facts=[...new Set(facts.map(f=>changes.get(key(f)) || f))]
  }
  if (after.meta.reference) after.meta.reference.missing=checkCopy(after,brief)
}
