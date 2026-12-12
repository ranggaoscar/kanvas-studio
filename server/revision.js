// Pure, local commands against the live document. Build a draft first so one
// unsupported clause, missing target or unsafe layout cancels the entire edit.
import { ART_SERIES } from './art-series.js'
import { posterBoard } from './poster.js'
import { ensureInkContrast } from './dataviz.js'
import { layoutTeksServer } from './layout.js'

const colors = {
  merah:'#D53230', biru:'#2458D6', hijau:'#15805A', ungu:'#8145CA', kuning:'#F5C442',
  hitam:'#111114', putih:'#FFFFFF', krem:'#FAF0DA', emas:'#DBAA37', oranye:'#FF722E',
  jingga:'#FF722E', navy:'#10244B', pink:'#EC5589', teal:'#048388', 'biru tua':'#142B56',
  'biru muda':'#7FBEFF', 'hijau tua':'#104834', 'merah muda':'#FB9BBF'
}
const roles = { judul:'judul', headline:'judul', title:'judul', subjudul:'subjudul', subheading:'subjudul', subheadline:'subjudul', cta:'cta', detail:'detail', tanggal:'detail', aksen:'aksen', accent:'aksen', latar:'latar', background:'latar', 'latar belakang':'latar' }
const rolePattern = /\b(latar belakang|latar|background|aksen|accent|judul|title|headline|subjudul|subheading|subheadline|cta|detail|tanggal)(?:nya)?\b/i
const page = /^(?:(?:di|pada|untuk)\s+)?(?:(?:poster|slide|halaman|artboard|konsep|desain|yang)\s+(?:nomor\s+)?(?:ke[- ]?)?(\d+|pertama|dua|tiga|empat|lima|enam|terakhir)|(?:semua|seluruh)(?:\s+(?:poster|slide|halaman|artboard|konsep|desain))?)\b[ ,:]*/i
const unquote = s => s.trim().replace(/^["“](.*)["”]$/, '$1')
const unsupported = 'Coba “ganti judul jadi …”, “kecilkan CTA 10%” atau “ubah aksen jadi biru”. Untuk instruksi bebas, pilih Agen AI.'

function splitCommands(text) {
  // Quoted copy can itself contain conjunctions, semicolons and command words.
  const parts = []
  let current = '', quoted = false
  for (const part of text.split(/(["“”]|\n|;|\s+(?:lalu|kemudian)\s+|(?:,\s*|\s+dan\s+)(?=(?:ubah|ganti|besar|kecil|perbesar|perkecil|rata|buat|tebal|warna)\w*\b))/i)) {
    if (/^["“”]$/.test(part)) quoted = !quoted
    else if (!quoted && /^(?:\n|;|,\s*|\s+(?:lalu|kemudian|dan)\s+)$/i.test(part)) {
      if (current.match(page)?.[0] === current && part.trim() === ',') { current += ' '; continue }
      if (current.trim()) parts.push(current.trim())
      current = ''
      continue
    }
    current += part
  }
  if (quoted) throw Error('Tutup tanda kutip pada teks pengganti.')
  if (current.trim()) parts.push(current.trim())
  return parts
}

function parseCommand(command, previous) {
  const text = command.replace(/^(?:tolong|coba|bisa)\s+/i, '').trim()
  if (/^(?:jangan|tidak|bukan|tanpa|batalkan)\b/i.test(text)) throw Error(unsupported)
  const literal = text.match(/^(?:ubah|ganti|replace)\s+(?:teks\s+)?["“](.+?)["”]\s+(?:menjadi|jadi|dengan|ke|with)\s+(.+)$/i)
  if (literal) return { kind: 'copy', find: literal[1], value: unquote(literal[2]) }
  const copy = text.match(/^(?:(?:ubah|ganti|jadikan|set|edit)\s+)?(?:teks\s+)?(judul|title|headline|subjudul|subheadline|cta|detail|teks)(?:nya)?\s*(?:jadi(?:kan)?\s+|menjadi\s+|ke\s+|dengan\s+|:\s*|=\s*|(?=["“]))(.+)$/i)
  if (copy && !/^(?:lebih\s+(?:besar|kecil|tebal)|rata (?:tengah|kiri|kanan)|warna\s+\S+)/i.test(copy[2])) {
    return { kind: 'copy', role: roles[copy[1].toLowerCase()], value: unquote(copy[2]) }
  }
  const variant = text.match(/^(?:(?:buat(?:kan|in)?|tambah(?:kan)?|bikin|pakai|ubah|ganti)\s+)?(?:(?:versi|gaya|konsep|alternatif)(?:\s+(?:baru|lain))?\s+)?(?:jadi\s+)?(orbit|botani|bauhaus|editorial|senja|cetak)$/i)
  if (variant) {
    const name = variant[1].toLowerCase()
    return { kind: 'variant', styles: [{ senja:'landscape', cetak:'print' }[name] || name] }
  }
  if (/^(?:(?:buat(?:kan|in)?|bikin|tambah(?:kan)?)\s+)?(?:3|tiga)\s+(?:versi|konsep|alternatif)(?:\s+(?:lain|baru|lagi))?$/i.test(text)) {
    return { kind: 'variant' }
  }

  const role = roles[text.match(rolePattern)?.[1]?.toLowerCase()]
  const action = text.toLowerCase().replace(rolePattern, '').replace(/[.!?]+$/, '').trim()
    .replace(/\b(?:ubah|ganti|buatkan|bikin|buat|jadikan|jadi|menjadi|ke|lebih|yang|itu|teks|warnanya|warna|fontnya|font|pakai|ukuran|ukurannya|tolong|pilihan|terpilih|ini|dikit|sedikit|lagi)\b/g, ' ')
    .replace(/\s+/g,' ').trim()
  const small = /\b(?:sedikit|dikit)\b/i.test(text)
  if (!role && /^(elegan|mewah|premium|hangat|ceria|berani|minimalis|minimal|retro)$/.test(action)) {
    const palette = /^(elegan|mewah|premium)$/.test(action) ? ['#111A26','#DBB566','Georgia']
      : /^(hangat|retro)$/.test(action) ? ['#FAECD1','#BD4625','Georgia']
        : /^(ceria|berani)$/.test(action) ? ['#FFEB77','#6233BB','Arial'] : ['#F6F5EF','#214A50','Arial']
    return { kind:'mood', role:action, palette }
  }
  if (!action && /\blagi\b/i.test(text) && previous?.kind === 'scale') {
    return { kind:'scale', role, factor: small ? (previous.factor > 1 ? 1.05 : .95) : previous.factor }
  }
  const size = action.match(/^(besar(?:kan)?|gede(?:in)?|perbesar|kecil(?:kan|in)?|perkecil|bigger|smaller)(?:\s+(\d+)\s*%)?$/)
  if (size) {
    const percent = size[2] ? Number(size[2]) : small ? 5 : 12
    if (percent < 1 || percent > 80) throw Error('Pilih perubahan ukuran 1–80%.')
    return { kind:'scale', role, factor: 1 + (/kecil|smaller/.test(size[1]) ? -1 : 1) * percent / 100 }
  }
  if (action === 'gelap' || action === 'terang') return { kind:'color', role:role || 'latar', value:action === 'gelap' ? '#101729' : '#FCF8F0' }
  if (Object.hasOwn(colors, action) || /^#[a-f0-9]{6}$/.test(action)) return { kind:'color', role, value:colors[action] || action.toUpperCase() }
  const align = action.match(/^(?:rata[ -]?)?(kiri|kanan|tengah)$/)
  if (align) return { kind:'align', role, value:align[1] }
  if (/^(?:tebal|tebalkan|bold|tipis|normal)$/.test(action)) return { kind:'weight', role, value:/tipis|normal/.test(action) ? 400 : 800 }
  if (/^(?:serif|georgia|sans|sans serif|arial|impact|monospace)$/.test(action)) {
    return { kind:'font', role, value:/^serif|georgia/.test(action) ? 'Georgia' : action === 'impact' ? 'Impact' : action === 'monospace' ? 'Courier New' : 'Arial' }
  }
  throw Error(unsupported)
}

function locked(el, byId) {
  const seen = new Set()
  for (let p = el; p; p = byId.get(p.induk)) {
    if (p.kunci || p.sembunyi || p.salinan || p.komponen || seen.has(p)) return true
    seen.add(p)
  }
  return false
}

function textFor(ab, role) {
  const texts = ab.elemen.filter(e => e.tipe === 'teks' && !e.sembunyi)
  const named = texts.filter(e => e.nama?.toLowerCase() === role)
  if (named.length) return named
  if (role === 'judul') {
    const heading = texts.find(e => /^s\d+_(?:t|hd|ch)$/.test(e.id))
    if (heading) return [heading]
    const biggest = Math.max(...texts.map(e => Number(e.ukuran) || 0))
    return texts.filter(e => e.ukuran === biggest)
  }
  if (role === 'subjudul') return texts.filter(e => /^s\d+_(?:sub|cb)$/.test(e.id))
  return []
}

function recolor(ab, role, value, byId) {
  const prev = ab.bg, accent = ab.meta?.poster?.accent || ab.vizTheme?.accent
  const color = c => typeof c === 'string' ? c.toUpperCase() : ''
  if (role === 'latar') {
    ab.bg = value
    if (ab.vizTheme) ab.vizTheme.bg = value
  }
  const poster = ab.meta?.poster
  const main = accent || ab.elemen.find(e => ['Signal','Horizon','Batas cetak','Garis kaki','Tanda cetak'].includes(e.nama))?.fill
  if (role === 'aksen' && !main) throw Error('Aksen tidak ditemukan. Pilih layer yang ingin diwarnai.')
  const same = c => !!main && color(c) === color(main)
  const ink = ab.vizTheme?.accentInk
  const sameInk = c => !!ink && color(c) === color(ink)
  const editable = ab.elemen.filter(e => !locked(e, byId))
  const solid = typeof ab.bg === 'string' ? ab.bg : ab.bg?.warna?.at(-1)
  if (role === 'aksen') {
    if (!same(ab.bg) && solid) value = ensureInkContrast(value, solid, 2.3)
    if (poster) { poster.sampledAccent = value; poster.accent = value }
    if (ab.vizTheme) {
      ab.vizTheme.accent = value
      ab.vizTheme.accentInk = ensureInkContrast(value, solid, 6)
    }
    if (same(ab.bg)) ab.bg = value
  }
  for (const e of editable) {
    if (role === 'aksen') {
      if (same(e.fill) || sameInk(e.fill) || (ab.vizTheme && /^Data \d+$/.test(e.nama || '') && e.opacity === 1)) e.fill = value
      if (same(e.garis?.warna) || sameInk(e.garis?.warna)) e.garis.warna = value
      if (same(e.warna) || sameInk(e.warna) || (ab.vizTheme && (e.nama === 'Angka utama' || /^s\d+_ey$/.test(e.id)))) e.warna = value
    } else if (e.tipe !== 'teks' && poster) {
      if (e.fill === prev) e.fill = value
      else if (typeof e.fill === 'string' && !same(e.fill)) e.fill = ensureInkContrast(e.fill, value, 2.3)
      if (e.garis?.warna === prev) e.garis.warna = value
      else if (e.garis?.warna && !same(e.garis.warna)) e.garis.warna = ensureInkContrast(e.garis.warna, value, 2.3)
    }
  }
  for (const e of editable) {
    if (e.tipe !== 'teks') continue
    let bg = typeof ab.bg === 'string' ? ab.bg : solid
    for (let p = byId.get(e.induk); p; p = byId.get(p.induk)) {
      if (p.fill) { bg = p.fill; break }
    }
    if (typeof bg === 'string' && bg.startsWith('#') && (role === 'latar' || prev !== ab.bg || bg === value || e.warna === value)) {
      e.warna = ensureInkContrast(e.warna, bg, 6)
    }
  }
}

// Bound edits by the actual text slot. Follow both browser and headless metrics.
function fitText(el, ab, measure, oldSize, enlarge) {
  const limit = Math.min(ab.h - el.y, el.slotHeight || Infinity, ...ab.elemen.filter(other =>
    other !== el && !other.dekoratif && !other.sembunyi && other.induk === el.induk && other.y > el.y &&
    other.x < el.x + el.w && other.x + other.w > el.x).map(o => o.y - el.y))
  const min = enlarge ? oldSize + 1 : Math.min(oldSize, Math.max(12, Math.round(ab.w * .015)))
  for (; el.ukuran >= min; el.ukuran--) {
    const server = layoutTeksServer(el)
    const actual = measure ? measure(el, ab) : server
    if (Math.max(server.h, actual.h) <= limit + 1 && Math.max(server.lw, actual.lw) <= el.w + 1) return
  }
  throw Error('Teks tidak muat di ruang yang tersedia. Coba teks lebih pendek atau ukuran lebih kecil.')
}

function alternate(doc, source, styles) {
  const meta = source.meta?.poster
  styles ??= ART_SERIES.includes(meta?.composition) ? ['editorial', 'landscape', 'print'] : ART_SERIES
  const fmt = meta?.fmt || source.nama?.split(' · ').at(-1)
  const texts = source.elemen.filter(e => e.tipe === 'teks' && !e.sembunyi)
  const get = key => texts.find(e => e.nama?.toLowerCase() === key)
  if (!get('judul') || !['ig-feed','ig-square','ig-story','a4'].includes(fmt)) throw Error('Versi baru tersedia untuk poster instan. Pilih satu poster.')
  const title = get('judul')
  const cfg = {
    headline:title.teks, subhead:get('subjudul')?.teks || '', details:get('detail')?.teks || texts.filter(e => e.nama === 'subjudul')[1]?.teks || '',
    eyebrow:get('merek')?.teks || '', cta:get('cta')?.teks || '',
    logoSrc:source.elemen.find(e => e.nama === 'Logo' && !e.sembunyi)?.src,
    imageSrc:source.elemen.find(e => e.tipe === 'gambar' && e.nama !== 'Logo' && !e.sembunyi)?.src,
    imageAspect:meta?.imageAspect, branded:meta?.branded, sampledAccent:meta?.sampledAccent,
    fonts:meta?.fonts || { display:title.font, body:'Arial', mono:'Consolas' },
    palette:meta?.palette || { bg:'#F8F5ED', text:'#15171B', accent:'#E64425' }
  }
  const occupied = new Set(doc.artboards.flatMap(ab => [ab.id,...ab.elemen.map(e => e.id)]))
  let x = Math.max(...doc.artboards.map(ab => ab.x + ab.w)) + 160
  let n = doc.artboards.length
  const added = []
  for (const kind of styles) {
    let ab
    do { ab = posterBoard(fmt, cfg, n++, x, kind, [source.w, source.h]) }
    while (occupied.has(ab.id) || ab.elemen.some(e => occupied.has(e.id)))
    ab.y = source.y
    x += ab.w + 160
    doc.artboards.push(ab)
    added.push(ab)
  }
  return added
}

export function reviseDesign(source, { prompt, artboard, selection = [], previous, measure } = {}) {
  if (!prompt?.trim() || prompt.length > 1500) throw Error(unsupported)
  const clauses = splitCommands(prompt.trim().replace(/^tolong\s+/i, ''))
  if (!clauses.length || clauses.length > 6) throw Error('Tulis 1–6 perubahan dalam satu pesan.')
  const doc = { ...source, artboards:[...source.artboards] }
  const start = doc.artboards.findIndex(ab => ab.id === artboard)
  if (start < 0) throw Error('Pilih halaman dulu.')
  let indices = [start], context = previous?.artboard === artboard ? previous : null
  let explicit = false
  const changed = new Set(), descriptions = []
  for (let clause of clauses) {
    // Accept "ubah judul di slide 2 jadi …" without treating numbers in the new copy as scope.
    const inline = clause.match(/^(.*?\s+)((?:di|pada|untuk)\s+(?:semua(?:\s+(?:slide|poster|halaman))?|(?:slide|poster|halaman|artboard)\s+\d+))(?=\s|$)/i)
    if (inline && !/["“”:=]|\b(?:jadi|menjadi|dengan|ke)\b/i.test(inline[1])) {
      clause = inline[2] + ' ' + inline[1].trim() + clause.slice(inline[0].length)
    }
    const scope = clause.match(page)
    if (scope) {
      const num = scope[1]?.toLowerCase()
      const ordinal = ['','pertama','dua','tiga','empat','lima','enam'].indexOf(num)
      indices = !num ? source.artboards.map((_,i) => i) : [num === 'terakhir' ? source.artboards.length-1 : (ordinal > 0 ? ordinal : Number(num))-1]
      if (indices.some(i => !source.artboards[i])) throw Error('Nomor halaman tidak ditemukan.')
      explicit = true
      context = null
      clause = clause.slice(scope[0].length)
    }
    const op = parseCommand(clause,context)
    if (op.kind === 'variant') {
      if (clauses.length !== 1 || indices.length !== 1) throw Error('Pilih satu poster, lalu minta versi baru dalam pesan tersendiri.')
      const added = alternate(doc, doc.artboards[indices[0]], op.styles)
      return { doc, artboard:added[0].id, context:null, text:added.map(a => a.nama.split(' · ')[0]).join(', ') + ' ditambahkan. Versi awal tetap ada.' }
    }
    const role = op.role || (!op.find && (explicit || !selection.length) ? context?.role : null)
    for (const index of indices) {
      if (!changed.has(index)) doc.artboards[index] = structuredClone(doc.artboards[index])
      const ab = doc.artboards[index]
      if (ab.kunci || ab.meta?.role === 'before') throw Error('Halaman ini dikunci.')
      const byId = new Map(ab.elemen.map(e => [e.id,e]))
      if (op.kind === 'mood') {
        const [bg, accent, font] = op.palette
        recolor(ab, 'latar', bg, byId)
        recolor(ab, 'aksen', accent, byId)
        const headings = textFor(ab, 'judul')
        for (const el of headings.length === 1 ? headings : []) {
          if (locked(el, byId)) continue
          el.font = font
          el.ukuran ??= 32
          el.warna = ensureInkContrast(bg === '#111A26' ? '#FFF1D6' : '#181821', bg)
          fitText(el, ab, measure, el.ukuran || 32, false)
        }
      } else if (role === 'latar' || role === 'aksen') {
        if (op.kind !== 'color') throw Error(unsupported)
        recolor(ab, role, op.value, byId)
      } else {
        const ids = !explicit && selection.length ? selection : context?.ids || []
        const targets = op.find ? ab.elemen.filter(e => e.teks === op.find)
          : role ? textFor(ab, role) : ids.map(id => byId.get(id)).filter(Boolean)
        if (!targets.length || (op.kind === 'copy' && targets.length !== 1) || (role && targets.length > 1)) {
          throw Error('Pilih satu layer yang sesuai atau sebutkan judul, subjudul, detail, atau CTA.')
        }
        for (const el of targets) {
          if (locked(el, byId)) throw Error('Layer dikunci, tersembunyi, atau bagian dari komponen.')
          if (op.kind === 'color' && el.tipe !== 'teks') {
            if (el.tipe === 'gambar' || el.tipe === 'grup') throw Error('Pilih teks atau bentuk vektor.')
            if (el.garis && !el.fill) el.garis.warna = op.value
            else el.fill = op.value
            continue
          }
          if (el.tipe !== 'teks') throw Error('Pilih layer teks.')
          const oldSize = Number(el.ukuran || 32)
          if (!Number.isFinite(oldSize) || oldSize > 2000) throw Error('Gunakan ukuran teks numerik.')
          if (op.kind === 'copy') {
            if (!op.value.trim()) throw Error('Teks pengganti kosong.')
            el.teks = op.value
          } else if (op.kind === 'scale') el.ukuran = Math.round(oldSize * op.factor)
          else if (op.kind === 'color') {
            const bg = byId.get(el.induk)?.fill || ab.bg
            el.warna = typeof bg === 'string' ? ensureInkContrast(op.value, bg) : op.value
          }
          else if (op.kind === 'align') el.rata = op.value
          else if (op.kind === 'font') el.font = op.value
          else if (op.kind === 'weight') el.tebal = op.value
          if (!['color','align'].includes(op.kind)) {
            el.ukuran ??= oldSize
            fitText(el, ab, measure, oldSize, op.factor > 1)
          }
        }
        op.ids = targets.map(t => t.id)
      }
      changed.add(index)
    }
    context = indices.length === 1 && op.kind !== 'mood' ? { artboard:doc.artboards[indices[0]].id, kind:op.kind, factor:op.factor, role, ids:op.ids } : null
    descriptions.push(role || 'pilihan')
  }
  if (![...changed].some(i => JSON.stringify(doc.artboards[i]) !== JSON.stringify(source.artboards[i]))) throw Error('Desain sudah sesuai. Tidak ada perubahan.')
  const target = indices.length === 1 ? indices[0] : start
  const label = 'Halaman ' + [...changed].map(i=>i+1).join(', ')
  return { doc, artboard:doc.artboards[target].id, context, text:label + ' · ' + [...new Set(descriptions)].join(', ') + ' diperbarui.' }
}
