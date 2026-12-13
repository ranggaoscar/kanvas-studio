import { creativeBrief } from './creative-brief.js'

// The model can describe a composition, never supply executable drawing commands.
// Each axis is independent so the same subject can serve very different audiences.
const defaults = {
  report:      ['fold',   'right','sans',  .22,'light'],
  proposal:    ['fold',   'left', 'serif', .34,'light'],
  technology:  ['wave',   'right','sans',  .58,'dark'],
  collection:  ['weave',  'left', 'serif', .48,'light'],
  material:    ['terrain','right','serif', .23,'light'],
  organic:     ['bloom',  'right','serif', .52,'light'],
  space:       ['fold',   'left', 'serif', .20,'light'],
  dining:      ['bloom',  'left', 'serif', .38,'light'],
  performance: ['wave',   'base', 'sans',  .87,'dark'],
  travel:      ['terrain','base', 'serif', .33,'light'],
  editorial:   ['fold',   'right','serif', .38,'dark']
}
const motifs=['wave','weave','bloom','terrain','fold','none']
const placements=['left','right','base']
const voices=['sans','serif']
const tones=['light','dark']
const color = c => typeof c==='string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toUpperCase() : undefined
const pick = (options,v,fallback) => options.includes(v) ? v : fallback

export function normalizeDirection(input) {
  if (!input || !motifs.includes(input.motif)) return null
  const direction = {
    motif:input.motif, placement:pick(placements,input.placement,'right'),
    typeface:pick(voices,input.typeface,'sans'), tone:pick(tones,input.tone,'dark'),
    energy:Number.isFinite(input.energy) ? Math.min(1,Math.max(0,input.energy)) : .5
  }
  if (input.preferIllustration===true && input.motif!=='none') direction.preferIllustration=true
  if (['user','plan'].includes(input.placementSource)) direction.placementSource=input.placementSource
  for(const key of ['ink','paper','accent']) if(color(input[key])) direction[key]=color(input[key])
  return direction
}

const requestedMotifs = [
  [/\b(?:tanpa (?:motif|ornamen|ilustrasi|elemen dekoratif)|hanya teks|teks saja|no decoration|type only|text[- ]only)\b/i,'none'],
  [/\b(?:gelombang|waveform|soundwave|ritme suara|wave)\b/i,'wave'],
  [/\b(?:anyaman|tenun|woven|weave|kain silang)\b/i,'weave'],
  [/\b(?:flora|kelopak|botani|bunga|botanical|flower|floral)\b/i,'bloom'],
  [/\b(?:pegunungan|perbukitan|bukit|cakrawala|horizon|kontur tanah|landscape art|mountain)\b/i,'terrain'],
  [/\b(?:lipatan|origami|kertas lipat|folded paper)\b/i,'fold']
]

// Read only the user's brief here. Raw strings and reference content never
// become part of the saved direction, not even the image description.
export function projectDirection(brief, art, {intent,lockPalette=false,textOnly=false}={}) {
  const source=String(brief || '')
  const {domain,palette}=intent || creativeBrief(source,{deck:true,pages:3})
  const [motif,placement,typeface,energy,tone]=defaults[domain] || defaults.editorial
  const proposed=art?.composition || {}
  const explicit=requestedMotifs.find(([pattern])=>pattern.test(source))?.[1]
  const side=source.match(/\b(?:motif|visual|ilustrasi|gambar|ornamen|artwork|foto)\s+(?:di\s+|on\s+)?(?:sisi\s+|sebelah\s+|bagian\s+|the\s+)?(kiri|kanan|bawah|left|right|bottom)\b/i)?.[1]?.toLowerCase()
  const location=({kiri:'left',left:'left',kanan:'right',right:'right',bawah:'base',bottom:'base'})[side]
  const font=/\b(?:sans[ -]?serif|grotes[kq]\w*)\b/i.test(source) ? 'sans' : /\bserif\b/i.test(source) ? 'serif' : null
  const level=/\b(?:tenang|lembut|hening|minimalis|calm|quiet)\b/i.test(source) ? .16 :
    /\b(?:energi[kc]|dinamis|riuh|berani|kinetik|kinetic|bold|dynamic)\b/i.test(source) ? .91 : undefined
  const opening=/\b(?:latar|sampul|opening|cover|background) (?:yang )?(?:terang|light|putih)\b/i.test(source) ? 'light' :
    /\b(?:latar|sampul|opening|cover|background) (?:yang )?(?:gelap|dark|hitam)\b/i.test(source) ? 'dark' : null
  return normalizeDirection({
    motif:textOnly ? 'none' : explicit || pick(motifs,proposed.motif,motif),
    preferIllustration:!explicit && !location && !motifs.includes(proposed.motif),
    placement:location || pick(placements,proposed.placement,placement),
    placementSource:location ? 'user' : placements.includes(proposed.placement) ? 'plan' : undefined,
    typeface:font || pick(voices,proposed.typeface,typeface),
    tone:opening || pick(tones,proposed.tone,tone),
    energy:level ?? (Number.isFinite(proposed.energy) ? proposed.energy : energy),
    ...(!lockPalette && (domain!=='editorial' || color(proposed.ink) && color(proposed.paper)) && {
      ink:color(proposed.ink) || palette?.ink, paper:color(proposed.paper) || palette?.paper,
      accent:color(proposed.accent) || palette?.accent
    })
  })
}

export function directionHint(field='art_direction.composition') {
  return 'In '+field+', choose motif (wave, weave, bloom, terrain, fold or none), placement (left, right or base of page, for the art), typeface (serif or sans), energy (0–1), tone (light or dark opening), ink, paper and accent (#RRGGBB). Read visual balance, rhythm, negative space, color and type from any reference. Adapt these choices to the subject and audience. Never print design instructions as slide copy.'
}
