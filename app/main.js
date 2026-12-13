// App lokal Kanvas Studio: UI kanvas yang sama dengan plugin Hermes, dijalankan di browser biasa,
// dengan file di "ruang kerja" yang dikelola server lokal (bin/kanvas.js).
// Mode render (render.html): tidak menampilkan UI, hanya menggambar desain jadi PNG/SVG/PDF + memeriksa, untuk agent.
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import plugin, { engine } from '../desktop/plugin.js'
import { host, createDocumentAction, createLocalChat } from './host.js'
import { periksa } from './lint.js'
import { pptxEntries } from '../server/pptx-core.js'
import { photoRect } from '../server/photo-frame.js'
import { campaignCaption, reviseCampaign } from '../server/campaign-kit.js'
import { expandChartsInDoc } from '../server/dataviz.js'

const api = (jalur, body) => fetch('/api/' + jalur, {
  method: body ? 'POST' : 'GET',
  headers: { 'X-Kanvas': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) },
  body: body ? JSON.stringify(body) : undefined
}).then(r => r.json()).catch(e => ({ ok: false, error: 'io-error', message: e.message }))
const q = encodeURIComponent

const INFO = await api('info')
// server yang jalan harus versi yang sama dengan halaman ini (setelah update, server lama perlu di-restart)
if (!INFO.ok || INFO.build !== __BUILD__) {
  const pesan = !INFO.ok ? 'The Kanvas Studio server did not answer correctly.' : 'Kanvas Studio was just updated, but the running server is an older version. Restart it (stop and run `kanvas` again, or restart the agent that uses the Kanvas MCP).'
  if (window.KANVAS_RENDER) document.getElementById('out').textContent = JSON.stringify({ ok: false, error: pesan })
  else {
    const message = pesan.split('`').map((part, i) => i % 2 ? h('code', { key: i }, part) : part)
    createRoot(document.getElementById('app')).render(
      h('main', { role: 'alert', style: { display: 'grid', placeItems: 'center', background: '#101634', color: '#F3F0E9', font: '15px system-ui' } },
        h('section', { style: { maxWidth: 480, lineHeight: 1.6, padding: 24 } },
          h('h2', null, 'Restart needed'), h('p', null, ...message))))
  }
  document.title = window.KANVAS_RENDER ? 'DONE' : 'Kanvas Studio · restart needed'
  throw new Error(pesan)
}
const kunci = k => 'kanvas:' + INFO.ruangKerja + ':' + k
// The Cloud host owns navigation. A sibling tab must not change this frame's file.
const storageFor = key => key === 'file' && window.KANVAS_TAB_FILES ? sessionStorage : localStorage

// ruang kerja = folder 'data' bagi UI (sama seperti folder data plugin di Hermes)
const files = {
  dataPath: INFO.ruangKerja,
  folders: async () => [],
  list: (f, dir) => api('list?dir=' + q(dir || '')),
  readText: (f, p) => api('read?path=' + q(p)),
  writeText: (f, p, text) => api('write', { path: p, text }),
  stat: (f, p) => api('stat?path=' + q(p)),
  readDataUrl: (f, p) => api('dataurl?path=' + q(p))
}
const ctx = {
  files,
  hostOwnsNavigation: Boolean(window.KANVAS_EMBED),
  campaignCaption,
  reviseCampaign,
  pptxEntries: (doc, resolve) => pptxEntries(expandChartsInDoc(doc),resolve),
  documentAction: createDocumentAction(api),
  storage: {
    get: (k, d) => { const v = storageFor(k).getItem(kunci(k)); return v == null ? d : JSON.parse(v) },
    set: (k, v) => storageFor(k).setItem(kunci(k), JSON.stringify(v)),
    remove: k => storageFor(k).removeItem(kunci(k))
  },
  os: {
    writeClipboard: async t => { try { await navigator.clipboard.writeText(t); return true } catch { return false } },
    revealPath: p => api('reveal', { path: p }).then(r => !!r.ok)
  },
  // simpan ke folder pilihan user lewat dialog pilih-folder bawaan browser (Chrome/Edge)
  simpanKe: async (folder, file) => {
    if (!window.showDirectoryPicker) { host.notify({ message: 'This browser cannot pick folders. Use Chrome or Edge, or Export → Design file.' }); return { ok: false } }
    let dir; try { dir = await showDirectoryPicker({ id: 'kanvas-simpan', mode: 'readwrite' }) } catch { return { ok: false } }
    const tulis = async (d, path, isi) => {
      const bag = path.replace(/\\/g, '/').split('/'); for (const x of bag.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true })
      const w = await (await d.getFileHandle(bag.at(-1), { create: true })).createWritable(); await w.write(isi); await w.close()
    }
    const r = await files.readText('data', file); if (!r.ok) return { ok: false }
    await tulis(dir, file.replace(/\\/g, '/').split('/').pop(), r.text)
    let n = 0
    for (const src of gambarDipakai(JSON.parse(r.text))) {
      const g = await files.readDataUrl('data', src)
      if (g.ok) { await tulis(dir, src, await (await fetch(g.url)).blob()); n++ }
    }
    return { ok: true, path: dir.name + '/' + file.replace(/\\/g, '/').split('/').pop() + (n ? ` (+${n} image${n > 1 ? 's' : ''})` : '') }
  },
  muatIkon: () => fetch('/dist/ikon.json').then(r => r.json()),
  muatTemplate: () => fetch('/dist/template.json').then(r => r.json()),
  onDispose: () => {}, setInterval: (f, ms) => setInterval(f, ms),
  registerMany: list => KONTRIB.push(...list), register: c => KONTRIB.push(c)
}
const KONTRIB = []
const gambarDipakai = doc => [...new Set((doc.artboards || []).flatMap(ab => (ab.elemen || []).filter(e => e.tipe === 'gambar' && e.src && !/^(data:|https?:)/.test(e.src)).map(e => String(e.src))))]
  .filter(s => /\.(png|jpe?g|webp|gif|svg)$/i.test(s) && !s.split(/[\\/]/).some(x => x.startsWith('.') || x === '..'))

if (window.KANVAS_RENDER) {
  // ---------------- mode render untuk agent ----------------
  const out = document.getElementById('out')
  const params = new URLSearchParams(location.search)
  if (params.get('mode') === 'print') {
    try { out.textContent = JSON.stringify(await renderPrint(params)) }
    catch (e) { out.textContent = JSON.stringify({ ok: false, error: String(e?.message || e) }) }
  } else {
    try { out.textContent = JSON.stringify(await render(params)) }
    catch (e) { out.textContent = JSON.stringify({ ok: false, error: String(e?.message || e) }) }
  }
  document.title = 'DONE'
} else {
  // ---------------- mode studio ----------------
  const buka = new URLSearchParams(location.search).get('buka')
  if (buka) { ctx.storage.set('file', buka); history.replaceState(null, '', '/') }
  host.chat = createLocalChat(api)
  ctx.storage.set('sesiAgent', 'agent')   // bar agent menyala saat agent (lewat MCP) sedang bekerja
  plugin.register(ctx)
  const pane = KONTRIB.find(c => c.id === 'pane')
  createRoot(document.getElementById('app')).render(h(pane.render))
  const cekAgen = async () => {
    const r = await api('agen')
    const lama = host.state.busyBySession.get().agent
    if (!!r.sibuk !== !!lama) host.state.busyBySession.set({ agent: !!r.sibuk })
    // pindah ke desain yang dikerjakan agent ditangani plugin (cekAgen), sama dengan panel Hermes
  }
  setInterval(cekAgen, 900)
}

async function render(p) {
  const file = p.get('file'), target = p.get('artboard'), format = p.get('format') || 'png'
  const skala = Math.max(0.1, Math.min(4, Number(p.get('skala')) || 1))
  const r = await files.readText('data', file)
  if (!r.ok) return { ok: false, error: r.message || r.error }
  engine.S.ctx = ctx; engine.S.folder = { id: 'data', path: INFO.ruangKerja, data: true }
  const doc = engine.normalisasi(JSON.parse(r.text)) // resolve cross-artboard component sources first
  const filter = p.get('artboard_ids')
  const ids = filter !== null ? new Set(JSON.parse(filter)) : target ? new Set([target]) : null
  if (ids) doc.artboards = doc.artboards.filter(ab => ids.has(ab.id))
  // muat font artboard terpilih sebelum mengukur/menggambar
  await engine.muatFontDoc(doc)   // Google Fonts apa pun yang dipakai desain
  await document.fonts.ready
  engine.terapkanTata(doc)   // auto-layout dihitung setelah font siap (ukuran teks akurat)
  const gambarAda = new Set()
  for (const ab of doc.artboards) for (const e of ab.elemen) if (e.tipe === 'gambar' && e.src) {
    if (/^data:/i.test(e.src) || (/^https?:/i.test(e.src) && engine.urlGambarAman(e.src))) gambarAda.add(e.src)
    else if (!/^https?:/i.test(e.src) && (await files.stat('data', e.src)).exists) gambarAda.add(e.src)
  }
  let brand = null
  if (doc.brand) {
    const br = await api('brands')
    if (br.ok && Array.isArray(br.brands)) brand = br.brands.find(b => b.id === doc.brand) || null
  }
  const samples = new Map()
  const resolved = engine.resolveDocTokens(doc)
  const check = () => periksa(resolved, { layoutTeks: engine.layoutTeks, fontStr: engine.fontStr, adaGambar: s => gambarAda.has(s), fontGagal: engine.fontGagal, brand, samples, qaLines:engine.qaLines })
  const pilih = doc.artboards, hasil = []
  if (p.get('mode') === 'sheet') {
    // Keep the complete draft in one bounded Vision image. Run layout and QA
    // on the original artboards, never on a scaled copy of the scene graph.
    if (!pilih.length || pilih.length > (doc.meta?.compare ? 18 : 8)) throw Error('Jumlah halaman di luar batas pratinjau.')
    const cols = doc.meta?.compare ? 3 : pilih.length === 1 ? 1 : 2, rows = Math.ceil(pilih.length / cols)
    const review = doc.meta?.compare === true
    const cellW = Math.floor((review ? 1380 : 1500) / cols), cellH = Math.floor((review ? 1440 : 1550) / rows)
    const scale = Math.min(1, ...pilih.flatMap(a => [(cellW - 16) / a.w, (cellH - 16) / a.h]))
    const w = Math.ceil(Math.max(...pilih.map(a => a.w * scale))) + 16
    const h = Math.ceil(Math.max(...pilih.map(a => a.h * scale))) + 16
    const c = document.createElement('canvas')
    c.width = w * cols
    c.height = h * rows
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#D6D6D6'
    ctx.fillRect(0, 0, c.width, c.height)
    for (const [i, ab] of resolved.artboards.entries()) {
      const page = await engine.gambarAb(ab, scale, samples)
      ctx.drawImage(page, i % cols * w + 8, Math.floor(i / cols) * h + 8)
    }
    // Only the disposable review sheet is compressed. Exports keep their native resolution.
    hasil.push({ id: 'sheet', nama: 'Review', w:c.width, h:c.height, data:c.toDataURL('image/jpeg', review ? .79 : .9) })
    return { ok:true, judul:doc.judul, hasil, ...check() }
  }
  for (const ab of resolved.artboards) {
    if (engine.isGrad(ab.bg) || ab.elemen.some(e=>e.tipe==='gambar'||e.tipe==='path'||engine.isGrad(e.fill)||e.opacity<1)) {
      await engine.sampleArtboard(ab,samples)
    }
  }
  const cek = check()
  if (p.get('mode') === 'qa_only') return { ok: true, judul: doc.judul, hasil, ...cek }
  if (format === 'pdf') {
    const hal = []
    for (const ab of pilih) {
      const c = await engine.gambarAb(ab, skala)
      // decode JPEG synchronously via toDataURL so Chrome --dump-dom never dumps before async toBlob finishes
      const raw = atob(c.toDataURL('image/jpeg', 0.92).split(',')[1])
      const jpg = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) jpg[i] = raw.charCodeAt(i)
      hal.push({ w: ab.w, h: ab.h, pw: c.width, ph: c.height, jpg })
    }
    const buf = engine.buatPdfBytes(hal)
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
    hasil.push({ id: 'semua', data: 'data:application/pdf;base64,' + btoa(bin) })
  } else for (const ab of pilih) {
    if (format === 'svg') hasil.push({ id: ab.id, nama: ab.nama, data: await engine.svgAb(ab) })
    else hasil.push({ id: ab.id, nama: ab.nama, w: ab.w, h: ab.h, data: (await engine.gambarAb(ab, skala)).toDataURL(format === 'jpg' ? 'image/jpeg' : 'image/png', 0.92) })
  }
  return { ok: true, judul: doc.judul, hasil, ...cek }
}

// Vector Text PDF print renderer: mounts exact artboards as crisp HTML text + inline SVG + high-res <img>
// so headless Chromium --print-to-pdf produces selectable, searchable vector text & sharp shapes/charts.
async function renderPrint(p) {
  const file = p.get('file'), target = p.get('artboard')
  const r = await files.readText('data', file)
  if (!r.ok) return { ok: false, error: r.message || r.error }
  engine.S.ctx = ctx; engine.S.folder = { id: 'data', path: INFO.ruangKerja, data: true }
  const doc = engine.normalisasi(JSON.parse(r.text))
  engine.S.doc = doc
  const filter = p.get('artboard_ids')
  const ids = filter !== null ? new Set(JSON.parse(filter)) : target ? new Set([target]) : null
  if (ids) doc.artboards = doc.artboards.filter(ab => ids.has(ab.id))
  if (!doc.artboards.length) return { ok: false, error: 'No matching artboard to print.' }

  await engine.muatFontDoc(doc)
  await document.fonts.ready
  engine.terapkanTata(doc)

  // Resolve local workspace images to data URLs so Chromium print embeds full-resolution images cleanly
  const imgMap = new Map()
  for (const ab of doc.artboards) {
    for (const el of ab.elemen || []) {
      if (el.tipe !== 'gambar' || !el.src || imgMap.has(el.src)) continue
      if (/^data:/i.test(el.src)) imgMap.set(el.src, el.src)
      else if (/^https?:/i.test(el.src)) { if (engine.urlGambarAman(el.src)) imgMap.set(el.src, el.src) }
      else {
        const g = await files.readDataUrl('data', el.src)
        if (g.ok && g.url) imgMap.set(el.src, g.url)
      }
    }
  }

  // Per-artboard CSS named @page rules (supports mixed sizes e.g. 16:9 + A4 in one PDF without trailing blank pages)
  const pt = px => (Math.round(px * 0.75 * 1000) / 1000) + 'pt'
  const first = doc.artboards[0]
  const pageRules = [
    '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }',
    'html, body { margin: 0; padding: 0; background: transparent; }',
    '#out { display: none !important; }',
    `@page { size: ${pt(first.w)} ${pt(first.h)}; margin: 0; }`,
    ...doc.artboards.map((ab, i) => `@page kvp${i} { size: ${pt(ab.w)} ${pt(ab.h)}; margin: 0; }`),
    '.kv-print-page { position: relative; overflow: hidden; break-after: page; page-break-after: always; contain: strict; }',
    '.kv-print-page:last-child { break-after: auto; page-break-after: auto; }'
  ].join('\n')
  const styleEl = document.createElement('style')
  styleEl.textContent = pageRules
  document.head.appendChild(styleEl)

  const SVG_NS = 'http://www.w3.org/2000/svg'
  const root = document.createElement('main')
  root.id = 'kv-print-root'
  const imgsToDecode = []

  doc.artboards.forEach((ab, abIdx) => {
    const tokens = engine.abTokens(ab)
    const bg = engine.resolveFillTokens(ab.bg || '#FFFFFF', tokens)
    const sec = document.createElement('section')
    sec.className = 'kv-print-page'
    sec.style.page = 'kvp' + abIdx
    sec.style.width = ab.w + 'px'
    sec.style.height = ab.h + 'px'
    sec.style.background = engine.fillCss(bg)

    for (const rawEl of ab.elemen || []) {
      if (rawEl.sembunyi) continue
      const el = engine.resolveElementTokens(rawEl, tokens)
      const w = el.w || 100
      const hh = engine.tinggi(el, tokens)
      const box = document.createElement('div')
      box.style.position = 'absolute'
      box.style.left = (el.x || 0) + 'px'
      box.style.top = (el.y || 0) + 'px'
      box.style.width = w + 'px'
      box.style.height = hh + 'px'
      if (el.opacity != null && el.opacity !== 1) box.style.opacity = String(el.opacity)
      if (el.rotasi) box.style.transform = `rotate(${el.rotasi}deg)`

      if (el.tipe === 'kotak' || el.tipe === 'elips' || el.tipe === 'grup') {
        if (el.fill) box.style.background = engine.fillCss(el.fill)
        box.style.borderRadius = el.tipe === 'elips' ? '50%' : ((el.radius || 0) + 'px')
        if (el.garis?.tebal) box.style.border = `${el.garis.tebal}px solid ${el.garis.warna || '#000'}`
        if (el.bayangan) box.style.boxShadow = '0 18px 48px rgba(16,22,52,.28)'
        sec.appendChild(box)
      } else if (el.tipe === 'teks') {
        const L = engine.layoutTeks(el, tokens)
        box.style.font = engine.fontStr(el, tokens)
        box.style.color = el.warna || '#101634'
        if (el.spasi) box.style.letterSpacing = el.spasi + 'px'
        box.style.textAlign = el.rata === 'tengah' ? 'center' : el.rata === 'kanan' ? 'right' : 'left'
        for (const ln of L.lines) {
          const lineDiv = document.createElement('div')
          lineDiv.style.height = L.lh + 'px'
          lineDiv.style.lineHeight = L.lh + 'px'
          lineDiv.style.whiteSpace = 'pre'
          lineDiv.textContent = ln || '\u200b'
          box.appendChild(lineDiv)
        }
        sec.appendChild(box)
      } else if (el.tipe === 'path') {
        const k = engine.skalaPath(el)
        const gid = `kvpg-${abIdx}-${el.id}`
        const sw = el.garis?.tebal ? el.garis.tebal / Math.min(k.sx, k.sy) : 0
        if (el.bayangan) box.style.filter = 'drop-shadow(0 18px 24px rgba(16,22,52,.28))'
        const svg = document.createElementNS(SVG_NS, 'svg')
        svg.setAttribute('width', '100%')
        svg.setAttribute('height', '100%')
        svg.setAttribute('viewBox', `0 0 ${k.vw} ${k.vh}`)
        svg.setAttribute('preserveAspectRatio', 'none')
        svg.style.overflow = 'visible'
        svg.style.display = 'block'
        if (engine.isGrad(el.fill)) {
          const defs = document.createElementNS(SVG_NS, 'defs')
          const lg = document.createElementNS(SVG_NS, 'linearGradient')
          lg.setAttribute('id', gid)
          const gs = engine.gradSvg(el.fill)
          for (const [gk, gv] of Object.entries(gs)) lg.setAttribute(gk, gv)
          el.fill.warna.forEach((c, idx) => {
            const stp = document.createElementNS(SVG_NS, 'stop')
            stp.setAttribute('offset', String(el.fill.warna.length === 1 ? 0 : idx / (el.fill.warna.length - 1)))
            stp.setAttribute('stop-color', c)
            lg.appendChild(stp)
          })
          defs.appendChild(lg)
          svg.appendChild(defs)
        }
        const pathEl = document.createElementNS(SVG_NS, 'path')
        pathEl.setAttribute('d', String(el.d || ''))
        pathEl.setAttribute('fill', engine.isGrad(el.fill) ? `url(#${gid})` : (el.fill || 'none'))
        pathEl.setAttribute('fill-rule', el.aturan === 'evenodd' ? 'evenodd' : 'nonzero')
        pathEl.setAttribute('stroke', sw ? (el.garis.warna || '#101634') : 'none')
        pathEl.setAttribute('stroke-width', String(sw))
        pathEl.setAttribute('stroke-linecap', engine.CAP[el.ujung] || 'round')
        pathEl.setAttribute('stroke-linejoin', el.ujung === 'datar' ? 'miter' : 'round')
        svg.appendChild(pathEl)
        box.appendChild(svg)
        sec.appendChild(box)
      } else if (el.tipe === 'chart') {
        box.style.overflow = 'hidden'
        if (el.radius) box.style.borderRadius = el.radius + 'px'
        box.innerHTML = engine.chartSvgString(el, tokens)
        sec.appendChild(box)
      } else if (el.tipe === 'gambar') {
        const src = imgMap.get(el.src)
        box.style.overflow = 'hidden'
        if (el.radius) box.style.borderRadius = el.radius + 'px'
        if (src) {
          const img = document.createElement('img')
          img.src = src
          img.style.width = '100%'
          img.style.height = '100%'
          img.style.objectFit = el.fit === 'contain' ? 'contain' : 'cover'
          const rect=el.fit==='contain'?null:photoRect(el.photo,w,hh)
          if(rect)Object.assign(img.style,{position:'absolute',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})
          img.style.display = 'block'
          box.appendChild(img)
          imgsToDecode.push(img)
        }
        sec.appendChild(box)
      }
    }
    root.appendChild(sec)
  })

  document.body.appendChild(root)
  if (imgsToDecode.length) {
    await Promise.all(imgsToDecode.map(im => im.decode().catch(() => {})))
  }
  await document.fonts.ready
  await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)))
  return { ok: true, judul: doc.judul, pages: doc.artboards.length }
}
