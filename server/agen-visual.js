// Animasi kerja agent (sumber tunggal: file ini; scripts/build.js menyalinnya ke desktop/plugin.js).
// Fungsi murni: target yang sedang disentuh tool, daftar perubahan dokumen, dan tampilan bertahap.

// Bagian yang akan disentuh sebuah panggilan tool (ditulis ke _agen.json supaya kanvas memindai
// tempat yang benar, bukan elemen acak). null = tool tidak mengubah bagian tertentu.
export function targetDariArgs(alat, args) {
  const a = args && typeof args === 'object' ? args : {}
  if (alat === 'kanvas_edit') {
    if (!Array.isArray(a.ops)) return null
    const elemen = [], ab = []
    for (const op of a.ops) {
      if (!op || typeof op !== 'object') continue
      for (const id of [op.id, ...(Array.isArray(op.ids) ? op.ids : [])]) if (typeof id === 'string' && id && (op.op !== 'ubah_artboard' && op.op !== 'hapus_artboard')) elemen.push(id)
      if ((op.op === 'tambah' || op.op === 'artboard') && typeof op.artboard === 'string') ab.push(op.artboard)
      if ((op.op === 'ubah_artboard' || op.op === 'hapus_artboard') && typeof op.id === 'string') ab.push(op.id)
    }
    if (!elemen.length && !ab.length) return null
    return { artboard: ab[0] || null, elemen: [...new Set(elemen)].slice(0, 40) }
  }
  if (['kanvas_dataviz', 'kanvas_resize', 'kanvas_brand'].includes(alat) && typeof a.artboard === 'string') return { artboard: a.artboard, elemen: [] }
  return null
}

// Re-serializing a document can reorder fields without changing the artwork.
function samaVisual(a,b) {
  if (a===b) return true
  if (!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b)) return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length && keys.every(key=>Object.hasOwn(b,key) && samaVisual(a[key],b[key]))
}

// Perubahan dari dokumen lama ke baru, urut per artboard: ubah/tambah sesuai urutan tumpukan, lalu hapus.
export function bedaDoc(lama, baru) {
  const out = []
  const abLama = new Map((lama?.artboards || []).map(a => [a.id, a]))
  for (const ab of baru?.artboards || []) {
    const al = abLama.get(ab.id)
    if (!al) { out.push({ ab, el: null, jenis: 'artboard' }); continue }
    if (al.w !== ab.w || al.h !== ab.h || !samaVisual(al.bg,ab.bg)) out.push({ ab, el: null, jenis: 'latar' })
    const peta = new Map(al.elemen.map(e => [e.id, e]))
    const ada = new Set()
    for (const e of ab.elemen) {
      ada.add(e.id)
      const sl = peta.get(e.id)
      if (e.sembunyi) {
        if (sl && !sl.sembunyi) out.push({ ab, el: sl, jenis: 'hapus' })
      } else if (!sl || sl.sembunyi) out.push({ ab, el: e, jenis: 'tambah' })
      else if (!samaVisual(sl,e)) out.push({ ab, el: e, jenis: 'ubah', sebelum: sl })
    }
    for (const e of al.elemen) if (!e.sembunyi && !ada.has(e.id)) out.push({ ab, el: e, jenis: 'hapus' })
  }
  return out
}

// A tool may give us IDs before the modified document arrives. Do not guess
// a page for ambiguous legacy IDs or scan the active page for an unknown target.
export function sasaranPindai(doc, target) {
  if (!Array.isArray(target?.elemen) || !target.elemen.length) return []
  const wanted = new Set(target.elemen.slice(0, 40).filter(id => typeof id === 'string' && id))
  const found = new Map()
  for (const ab of doc?.artboards || []) {
    if (target.artboard && target.artboard !== ab.id) continue
    for (const el of ab.elemen) {
      if (!wanted.has(el.id)) continue
      if (found.has(el.id) || el.sembunyi || el.kunci) found.set(el.id, null)
      else found.set(el.id, { ab, el, jenis: 'target' })
    }
  }
  return [...found.values()].filter(Boolean)
}

// Coordinates stay in artboard space. For aligned text the ink can occupy
// only a small part of the layout slot. Rotation still pivots on the slot.
export function bidangPindai(el, height, rows = []) {
  const x = el.x || 0, y = el.y || 0, w = el.w || 100
  let left = x, top = y, right = x + w, bottom = y + height
  if (el.tipe === 'teks' && rows.length) {
    left = Math.min(...rows.map(r => r[0]))
    top = Math.min(...rows.map(r => r[1]))
    right = Math.max(...rows.map(r => r[2]))
    bottom = Math.max(...rows.map(r => r[3]))
  }
  if (![left, top, right, bottom].every(Number.isFinite) || right <= left || bottom <= top) return null
  return { x: left, y: top, w: right - left, h: bottom - top,
    cx: x + w / 2 - left, cy: y + height / 2 - top, rotasi: el.rotasi || 0 }
}

// Elemen yang digambar untuk sebuah artboard selama robot masih bekerja: id di `belum` = belum
// dikerjakan → tampil versi lama (baru ditambah = belum tampil, akan dihapus = masih tampil).
export function tampilBertahap(abBaru, abLama, belum) {
  if (!belum || !belum.size) return abBaru.elemen
  const lama = new Map((abLama?.elemen || []).map(e => [e.id, e]))
  const out = []
  const ada = new Set()
  for (const e of abBaru.elemen) {
    ada.add(e.id)
    if (!belum.has(e.id)) out.push(e)
    else if (lama.has(e.id)) out.push(lama.get(e.id))
  }
  for (const e of abLama?.elemen || []) if (!ada.has(e.id) && belum.has(e.id)) out.push(e)
  return out
}
