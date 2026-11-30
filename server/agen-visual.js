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

// Perubahan dari dokumen lama ke baru, urut per artboard: ubah/tambah sesuai urutan tumpukan, lalu hapus.
export function bedaDoc(lama, baru) {
  const out = []
  const abLama = new Map((lama?.artboards || []).map(a => [a.id, a]))
  for (const ab of baru?.artboards || []) {
    const al = abLama.get(ab.id)
    if (!al) { out.push({ ab, el: null, jenis: 'artboard' }); continue }
    if (al.w !== ab.w || al.h !== ab.h || JSON.stringify(al.bg) !== JSON.stringify(ab.bg)) out.push({ ab, el: null, jenis: 'latar' })
    const peta = new Map(al.elemen.map(e => [e.id, JSON.stringify(e)]))
    const ada = new Set()
    for (const e of ab.elemen) {
      ada.add(e.id)
      const sl = peta.get(e.id)
      if (sl === undefined) out.push({ ab, el: e, jenis: 'tambah' })
      else if (sl !== JSON.stringify(e)) out.push({ ab, el: e, jenis: 'ubah' })
    }
    for (const e of al.elemen) if (!ada.has(e.id)) out.push({ ab, el: e, jenis: 'hapus' })
  }
  return out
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
