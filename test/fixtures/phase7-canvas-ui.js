import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import plugin, { engine } from '../../desktop/plugin.js'

const bridgeEvents = []
window.addEventListener('kanvas:bridge', e => { if (e.detail) bridgeEvents.push(e.detail) })

const seed = {
  versi: 1,
  judul: 'Canvas v1 UI Test',
  tokens: {
    colors: { bg: '#FFFFFF', surface: '#F4F5F8', text: '#101634', muted: '#64748B', accent: '#E03E2D', border: '#E2E8F0' },
    fonts: { display: 'Plus Jakarta Sans', body: 'Inter', mono: 'JetBrains Mono' },
    radius: { sm: 6, md: 12, lg: 20, pill: 999 },
    space: { xs: 8, sm: 16, md: 24, lg: 40 }
  },
  artboards: [
    {
      id: 'ab1', nama: 'Slide 1', x: 0, y: 0, w: 960, h: 540, bg: '$color.bg',
      elemen: [
        { id: 'c1', tipe: 'kotak', nama: 'Card A', x: 80, y: 80, w: 180, h: 120, fill: '$color.accent', radius: '$radius.md' },
        { id: 'c2', tipe: 'kotak', nama: 'Card B', x: 300, y: 80, w: 180, h: 120, fill: '$color.surface', radius: '$radius.md' },
        { id: 'ch1', tipe: 'chart', nama: 'Revenue Chart', x: 80, y: 240, w: 420, h: 220, chart: { kind: 'bar', title: 'Growth', unit: 'k', data: [{ label: 'Q1', value: 25 }, { label: 'Q2', value: 64 }] } }
      ]
    }
  ]
}

const path = 'ui-v1.kanvas.json'
let pane
plugin.register({
  storage: { get: (k, fallback) => k === 'file' ? path : fallback, set() {}, remove() {} },
  files: {
    folders: async () => [],
    list: async () => ({ ok: true, entries: [{ name: path }] }),
    stat: async () => ({ ok: true, exists: true, mtimeMs: 1 }),
    readText: async (_, name) => name === path ? { ok: true, text: JSON.stringify(seed) } : { ok: false },
    writeText: async () => ({ ok: true })
  },
  onDispose() {}, setInterval() {},
  registerMany: list => { pane = list.find(c => c.id === 'pane') }
})
createRoot(document.getElementById('app')).render(createElement(pane.render))

const wait = (ms = 25) => new Promise(r => setTimeout(r, ms))
async function find(sel) {
  for (let i = 0; i < 100; i++) {
    const el = document.querySelector(sel)
    if (el) return el
    await wait()
  }
  throw Error('Missing element: ' + sel)
}
function assert(ok, msg) { if (!ok) throw Error(msg) }

async function check() {
  const view = await find('.kv-view')
  const cardA = await find('.kv-ab [data-id="c1"]')
  const cardB = await find('.kv-ab [data-id="c2"]')
  const chartEl = await find('.kv-ab [data-id="ch1"] svg')
  assert(chartEl && chartEl.querySelectorAll('rect').length >= 2 && chartEl.textContent.includes('Growth') && chartEl.textContent.includes('64k'), 'Chart SVG did not render custom title/data: ' + (chartEl?.textContent || ''))

  // 1. Verify initial token color resolved onto Card A (#E03E2D -> rgb(224, 62, 45))
  const bgBefore = getComputedStyle(cardA).backgroundColor
  assert(bgBefore === 'rgb(224, 62, 45)', 'Expected resolved $color.accent rgb(224, 62, 45), got ' + bgBefore)

  // 2. Test Marquee selection over Card A and Card B (empty space above cards -> below cards)
  const rA = cardA.getBoundingClientRect()
  const rB = cardB.getBoundingClientRect()
  view.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: rA.left - 18, clientY: rA.top - 18, pointerType: 'mouse' }))
  window.dispatchEvent(new PointerEvent('pointermove', { clientX: rB.right + 12, clientY: rB.bottom + 12, pointerType: 'mouse' }))
  window.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'mouse' }))
  await wait(40)
  assert(engine.S.sel.includes('c1') && engine.S.sel.includes('c2'), 'Marquee did not select c1 and c2: ' + JSON.stringify(engine.S.sel))

  // 3. Test Shift+A wraps c1 & c2 into an Auto-Layout frame
  view.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'A', shiftKey: true }))
  await wait(40)
  assert(engine.S.sel.length === 1, 'Shift+A should select the new Auto-Layout frame')
  const frame = engine.S.doc.artboards[0].elemen.find(e => e.id === engine.S.sel[0])
  assert(frame && frame.tipe === 'grup' && frame.tata && frame.tata.arah === 'baris', 'Shift+A did not create horizontal auto-layout frame: ' + JSON.stringify(frame))

  // 4. Test PostMessage Bridge kanvas:open_tokens & Preset switch live update
  window.dispatchEvent(new MessageEvent('message', { origin: location.origin, data: { type: 'kanvas:open_tokens' } }))
  await wait(40)
  assert(engine.S.rightTab === 'tokens', 'kanvas:open_tokens did not activate tokens tab')
  const presetBtn = [...document.querySelectorAll('.kv-tpresets button')].find(b => b.textContent.includes('Forest Terracotta'))
  assert(presetBtn, 'Forest Terracotta token preset button missing')
  presetBtn.click()
  await wait(40)
  const cardAAfter = await find('.kv-ab [data-id="c1"]')
  const bgAfter = getComputedStyle(cardAAfter).backgroundColor
  // Editorial Forest accent is #C85A32 -> rgb(200, 90, 50)
  assert(bgAfter === 'rgb(200, 90, 50)', 'Token preset switch did not live-update Card A: ' + bgAfter)
  // Original token reference must remain intact (non-destructive)
  const rawC1 = engine.S.doc.artboards[0].elemen.find(e => e.id === 'c1')
  assert(rawC1.fill === '$color.accent', 'Token switch mutated $color.accent ref to ' + rawC1.fill)

  // 5. Test PostMessage Bridge kanvas:select & Ctrl+K emits kanvas:cmd_k with anchorRect
  window.dispatchEvent(new MessageEvent('message', { origin: location.origin, data: { type: 'kanvas:select', artboardId: 'ab1', ids: ['c1'] } }))
  await wait(30)
  assert(engine.S.sel.length === 1 && engine.S.sel[0] === 'c1', 'kanvas:select did not select c1')
  view.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'k', ctrlKey: true }))
  await wait(30)
  const cmdK = bridgeEvents.find(ev => ev.type === 'kanvas:cmd_k')
  assert(cmdK && cmdK.selectedIds?.[0] === 'c1' && cmdK.anchorRect && typeof cmdK.anchorRect.left === 'number', 'Ctrl+K did not emit kanvas:cmd_k with anchorRect: ' + JSON.stringify(cmdK))

  // 6. Test kanvas:apply_doc updates document live
  window.dispatchEvent(new MessageEvent('message', { origin: location.origin, data: { type: 'kanvas:apply_doc', doc: { ...seed, judul: 'Patched Live' } } }))
  await wait(30)
  assert(engine.S.doc.judul === 'Patched Live', 'kanvas:apply_doc did not update doc')

  document.getElementById('result').textContent = 'PASS'
}

check().catch(err => {
  document.getElementById('result').textContent = 'FAIL: ' + (err?.stack || err?.message || String(err))
})
