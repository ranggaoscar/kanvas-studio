// The same intent and source anchors are used for planning and validation.
const profiles = [
  [/\b(laporan|keuangan|arus kas|omzet|stok|prospek|evaluasi|revenue|inventory|forecast)\b/i,'report','fold','Lead with the actual change. Label comparisons and keep units attached.'],
  [/\b(marmer|marble|teraso|terrazzo|batu alam|material|granit|granite|slab)\b/i,'material','veins','Show scale and material character before the decision.'],
  [/\b(teknologi|saas|software|startup|aplikasi|perangkat lunak|platform)\b/i,'technology','echo','Demonstrate an actual task and its outcome before asking for a trial.'],
  [/\b(musik|konser|rekaman|audio|pelari|jazz|orkestra|gig|music|concert|festival musik)\b/i,'performance','echo','Express rhythm. Keep the place, time and action together.'],
  [/tenun|anyaman|tekstil|rotan|fashion|koleksi/i,'collection','weave','Show texture and silhouette. Make the collection name memorable.'],
  [/hotel|properti|rumah|bangunan|arsitektur|penginapan|real estate|interior|lobi/i,'space','arch','Use perspective, proportion and light to suggest the space.'],
  [/tanam|kebun|botani|daun|bunga|pohon/i,'organic','bloom','Use branching organic growth. Prioritize the occasion over ornament.'],
  [/\b(kopi|restoran|makan|makanan|menu|roti|croissant|minuman|coffee|bakery|cafe)\b/i,'dining','ripple','Put the product, sensory qualities and price first.'],
  [/laut|pantai|perjalanan|wisata/i,'travel','ripple','Use a horizon or sweeping movement and a clear destination.'],
  [/investor|pitch|proposal|persetujuan|mitra/i,'proposal','arch','Frame the problem, show evidence, end with the specific decision requested.']
]
export const MOTIFS = ['veins','echo','weave','arch','bloom','fold','ripple']
const artNotes = {
  technology:'Show the real workflow, user and device, with clean directional light. Do not fake an interface or a dashboard.',
  material:'Show mineral veining at a believable scale. Raking light and a warm neutral surface.',
  space:'Maintain credible architecture, straight verticals and an identifiable human scale.',
  collection:'Show seams, weave and texture, with soft directional light and true material color.',
  dining:'Show real food textures, window light and the correct serving scale.',
  organic:'Use natural leaf structures, layered shadows and botanical detail.',
  performance:'Express motion with directional light and a single sharp focal subject.',
  travel:'Use a clear horizon, atmospheric perspective and believable natural light.',
  report:'Show the physical operation behind the numbers. Never fabricate charts or data.',
  proposal:'Show the product or service in context, with no fictional endorsements.'
}
// Visual constraints and narrative jobs, not ready-made slide copy.
const direction = {
  material:['#F3EFE6','#1D2D28','#986129','Compare finish at equal scale','Connect grain, light and intended use','Agree on a sample or mockup'],
  space:['#F8F4ED','#232E3B','#975332','Show the spatial promise','Explain a plan, sightline or route','Invite a visit or approve the design'],
  collection:['#F9F1EC','#2E1624','#9D2745','Open with the silhouette','Focus on a construction detail','Invite a fitting or select a piece'],
  technology:['#EFF5FF','#102751','#125BCD','Identify the task causing friction','Demonstrate the workflow and evidence','Propose a concrete pilot'],
  report:['#F2F5F3','#102C38','#006D5B','Lead with the result and time period','Compare amounts using a common baseline','Ask for a decision supported by the data'],
  dining:['#FFF0D3','#421E12','#B9361D','Make the offer tangible','Describe the actual menu and price','State how to order or visit'],
  performance:['#FEF4DA','#141229','#B7311D','Name the event','Convey the experience and venue','Give ticket or attendance details'],
  organic:['#F6F3DF','#143E31','#91422F','Introduce the subject','Show what participants will do','Explain how to take part'],
  travel:['#FFF3DE','#173954','#A13922','Lead with a place','Describe the itinerary','Request a date or a booking'],
  proposal:['#F6F3EA','#152740','#AD3C27','State the problem and who has it','Explain the proposed intervention','Request a specific commitment'],
  editorial:['#FAF6EB','#1D2026','#B23528','Define the subject','Develop the strongest supporting fact','End with the supplied objective']
}
export function industryDirection(domain,pages=1) {
  const [paper,ink,accent,opening,proof,ask]=direction[domain] || direction.editorial
  const roles=Array.from({length:pages},(_,i)=>i===0?opening:i===pages-1?ask:i===1?proof:
    ['Explain the trade-off','Demonstrate the proposed application','Resolve the main constraint',
      'Compare the alternatives','Support the recommendation','Show the implementation sequence',
      'Define a measurable outcome'][(i-2)%7])
  return {palette:{paper,ink,accent},visual:artNotes[domain] || 'Use an editorial visual anchored in the subject.',roles}
}

export function directImage(prompt,domain,{first=false,accent,framed=false}={}) {
  const note=artNotes[domain]||'One editorial subject, practical lighting, coherent perspective.'
  const scene=framed?'Establish the setting within the requested framing.':'Establish the setting in a wide composition.'
  return [prompt,note,first?scene:'Use a close detail or process view from the same setting.',
    /^#[a-f0-9]{6}$/i.test(accent)?'Use '+accent+' as a restrained color echo.':'',
    'Keep the key subject clear of crop edges. No text, logos or watermarks.'].filter(Boolean).join('\n')
}
export function creativeBrief(prompt,format) {
  const text=prompt.replace(/\nArt direction:.*$/i,'').trim()
  const title=text.match(/(?:judul(?:nya)?|berjudul|title)\s*[:=]?\s*["“]([^"”\n]{1,110})["”]/i)?.[1]
  const audience=text.match(/\b(?:audiens|target|untuk|for|audience)\s*[:=]?\s+([^.;\n]{2,110})/i)?.[1]?.trim()
  const objective=text.match(/\b(?:tujuan|goal|objective)\s*[:=]\s*([^.;\n]{2,140})/i)?.[1] ||
    text.match(/\b(?:ajak|undang|promosikan|tawarkan|minta|yakinkan|dorong|jelaskan|bandingkan|perkenalkan|umumkan|luncurkan|dapatkan|presentasikan|kenalkan|ajukan)\b[^.;\n]{1,120}/i)?.[0]
  const [,domain,motif,priority]=profiles.find(([re])=>re.test(text)) ||
    [null,'editorial','fold','Choose one focal idea specific to the subject.']
  const source=text.split(/(?:materi|isi|copy|data)\s*:\s*/i).at(-1)
    .replace(/\b(?:kuis|quiz)\s+\d+\s+(?:soal|pertanyaan)\b/gi,' ')
    .replace(/\b\d+\s*(?:slides?|halaman)\b/gi,' ')
    .replace(/\b(?:slides?|halaman)\s*(?:ke[- ]?)?\d{1,2}\b(?![.,]\d|%)/gi,' ')
    .replace(/\b(?:16\s*:\s*9|9\s*:\s*16|4\s*:\s*5|4\s*:\s*3|3\s*:\s*4|1\s*:\s*1)\b/gi,
      (ratio,i,s)=>/\b(?:skor|hasil|kedudukan|imbang|campuran|perbandingan)\s*$/i.test(s.slice(0,i)) ? ratio : ' ')
    .replace(/\b\d{3,5}\s*[x×]\s*\d{3,5}\s*(?:px\b)?/gi,' ')
    .replace(/\b[aA][0-6]\b/g,' ')
    .replace(/\b(?:urutan|susunan|outline|struktur)\b[^\n]*/gi, list => {
      let next=1
      return list.replace(/(^(?:urutan|susunan|outline|struktur)\s+|[:,;]\s*|\s+(?:dan|lalu)\s+)(\d{1,2})[.)]?\s+(?=\p{L})/giu,
        (match,split,n)=>Number(n)===next ? (next++,split) : match)
    })
    .replace(/^\s*\d{1,2}[.)]\s+(?=\p{L})/gmu,'')
  const facts=[...new Set(source.match(/(?:Rp\s*)?\d+(?:[.,:]\d+)*(?:\s*(?:(?:juta|jt|rb|ribu|miliar|unit|km)\b|%))?/gi)||[])].slice(0,32)
  const {roles,visual,palette}=industryDirection(domain,format.pages)
  return {domain,motif,priority,title,audience,objective,facts,visual,palette,
    sequence:format.deck ? roles : ['hook + details + action']}
}

export { checkCopy } from './brief-check.js'

