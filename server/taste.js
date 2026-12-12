// Anti-slop taste rules (inspired by Hallmark-style lint), kept deliberately narrow.
//
// Two kinds of rules live here:
// - tasteSaran(): suggestions only. They flag common machine-made tells (emoji icons,
//   cards inside cards, sprawling type scales, centred paragraphs, font sprawl) and leave
//   the decision to the designer/agent, because each can also be intentional.
// - tasteHeal(): silent repairs, limited to a defect nobody intends (unreadable small text on a
//   known solid backdrop). It runs only on elements the current edit touched, so an agent edit
//   never rewrites parts of a design the user made by hand.
//
// Measured and dropped: snapping 1–6px left-edge drift broke optical alignment (serif display type
// set a few px left on purpose, labels spaced off an icon) on many well-made slides.
// Measured and dropped: a "≤5 type sizes" rule flagged ~30% of well-made template and composer
// slides (rich slides legitimately use 6–9 sizes), so it would push agents to damage good work.
//
// Rules we deliberately do NOT auto-apply: banning pure black/white (brand colours),
// "hairlines instead of cards" (a style choice, not an error), gradient bans (cinematic
// scrims need them), and a 45–75 character measure (slides use larger type).
import { layoutTeksServer } from './layout.js'

function hexRgb(c) {
  let s = String(c || '').trim().replace(/^#/, '')
  if (s.length === 3) s = [...s].map(x => x + x).join('')
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(s)) return null
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16))
}
const alphaOf = c => { const s = String(c || '').replace(/^#/, ''); return s.length === 8 ? parseInt(s.slice(6), 16) / 255 : 1 }
const lum = rgb => { const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2]) }
const kontras = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05) }

function rgbHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function hslRgb([h, s, l]) {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l)
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0), f(8), f(4)].map(v => Math.round(v * 255))
}
const toHex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()

/** Box of an element in artboard coordinates (text boxes are measured, alignment-aware). */
function boxOf(e) {
  const x = Number(e.x) || 0, y = Number(e.y) || 0
  if (e.tipe !== 'teks') return [x, y, x + (Number(e.w) || 100), y + (Number(e.h) || 100)]
  const L = layoutTeksServer(e), w = Number(e.w) || 400
  const x0 = e.rata === 'tengah' ? x + (w - L.lw) / 2 : e.rata === 'kanan' ? x + w - L.lw : x
  return [x0, y, x0 + L.lw, y + L.h]
}
const inside = (p, [x0, y0, x1, y1]) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1

/** Solid colours behind point p below index i: array of rgb, or null when unknown (image, translucent). */
function backdrop(ab, els, i, p) {
  for (let j = i - 1; j >= 0; j--) {
    const b = els[j]
    if (b.sembunyi || !inside(p, boxOf(b))) continue
    if (b.tipe === 'gambar') return null
    // Non-rectangular shapes (chevrons, circles, icons) only have a bounding box here: the point may
    // sit outside the actual shape, so their colour is unknown rather than guessed.
    if ((b.tipe === 'path' || b.tipe === 'elips') && b.fill) return null
    if (!['kotak', 'grup'].includes(b.tipe) || !b.fill) continue
    if ((b.opacity ?? 1) < 0.9) return null
    if (typeof b.fill === 'string') { if (alphaOf(b.fill) < 0.9) return null; const c = hexRgb(b.fill); return c ? [c] : null }
    if (Array.isArray(b.fill?.warna)) {
      const cs = b.fill.warna.map(c => (alphaOf(c) < 0.9 ? null : hexRgb(c)))
      return cs.every(Boolean) ? cs : null
    }
    return null
  }
  const bg = typeof ab.bg === 'string' ? hexRgb(ab.bg) : Array.isArray(ab.bg?.warna) ? null : hexRgb('#FFFFFF')
  return bg ? [bg] : null
}

// Below these ratios text is unreadable, not "muted on purpose"; heal lifts it to WCAG AA.
const HARD = uk => (uk >= 36 ? 2.6 : uk >= 24 ? 3 : 3.5)
const TARGET = (uk, tebal) => (uk >= 24 || (uk >= 18.66 && tebal >= 700) ? 3 : 4.5)

/** Smallest lightness shift (hue and saturation kept) that reaches `target` against every backdrop colour. */
export function liftContrast(hex, backs, target) {
  const rgb = hexRgb(hex)
  if (!rgb) return null
  const [h, s, l] = rgbHsl(rgb)
  let best = null
  for (const dir of [-1, 1]) {
    for (let k = 1; k <= 50; k++) {
      const nl = l + dir * k * 0.02
      if (nl < 0 || nl > 1) break
      const c = hslRgb([h, s, nl])
      if (backs.every(b => kontras(c, b) >= target)) { if (!best || k < best.k) best = { k, hex: toHex(c) }; break }
    }
  }
  return best?.hex || null
}

/**
 * Contrast repair on touched elements only. `report(id, rule)` records each change.
 * @param {object} ab artboard (mutated)
 * @param {Set<string>} touched ids added or changed by the current edit
 */
export function tasteHeal(ab, touched, report) {
  const els = ab.elemen || []
  const inInstance = e => { for (let p = e, n = 0; p?.induk && n < 50; n++) { p = els.find(x => x.id === p.induk); if (p?.salinan) return true } return false }
  els.forEach((e, i) => {
    if (e.tipe !== 'teks' || e.sembunyi || !touched.has(e.id) || e.dekoratif || (e.opacity ?? 1) < 0.6 || inInstance(e)) return
    const uk = Number(e.ukuran) || 32
    // Giant faint numerals/watermarks are a deliberate device; only body and sub-head sizes are rescued.
    if (uk >= 60 || !hexRgb(e.warna || '#101634')) return
    const [x0, y0, x1, y1] = boxOf(e), cy = (y0 + y1) / 2
    const pts = x1 - x0 > 40 ? [[x0 + 6, cy], [(x0 + x1) / 2, cy], [x1 - 6, cy]] : [[(x0 + x1) / 2, cy]]
    const backs = []
    for (const p of pts) { const b = backdrop(ab, els, i, p); if (!b) return; backs.push(...b) }
    const ink = hexRgb(e.warna || '#101634')
    const worst = Math.min(...backs.map(b => kontras(ink, b)))
    if (worst >= HARD(uk)) return
    const fixed = liftContrast(e.warna || '#101634', backs, TARGET(uk, Number(e.tebal) || 400))
    if (fixed) { e.warna = fixed; report(e.id, 'contrast') }
  })
}

const EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u200D\uFE0F\u{1F3FB}-\u{1F3FF}\s])+$/u

/** Suggestions for one artboard (strings, prefixed with `label`). */
export function tasteSaran(ab, label) {
  const out = [], els = (ab.elemen || []).filter(e => !e.sembunyi)
  const W = Number(ab.w) || 0, H = Number(ab.h) || 0
  const texts = els.filter(e => e.tipe === 'teks')

  const emoji = texts.filter(e => { const t = String(e.teks || '').trim(); return t && [...t].length <= 4 && EMOJI.test(t) && (Number(e.ukuran) || 32) >= 20 })
  if (emoji.length) out.push(`${label} emoji used as icons (${emoji.slice(0, 4).map(e => e.id).join(', ')}); emoji render differently per platform and read as clip-art. Use tipe:"ikon" (Lucide) in the design's ink or accent colour.`)

  // A "card" is a rounded, filled panel big enough to hold content and actually holding text.
  // Pills, badges, progress tracks and photo frames inside a card are fine and never count.
  const holdsText = bx => texts.some(t => { const tb = boxOf(t); return tb[0] >= bx[0] && tb[1] >= bx[1] && tb[2] <= bx[2] && tb[3] <= bx[3] })
  const opaque = f => (typeof f === 'string' ? alphaOf(f) >= 0.9 : Array.isArray(f?.warna) && f.warna.every(c => alphaOf(c) >= 0.9)) // scrims are not cards
  const cards = els.filter(e => e.tipe === 'kotak' && opaque(e.fill) && (Number(e.radius) || 0) > 0 && (e.opacity ?? 1) >= 0.6 && (Number(e.w) || 0) * (Number(e.h) || 0) < W * H * 0.6 && Math.min(Number(e.w) || 0, Number(e.h) || 0) >= 100)
  const nested = []
  for (const inner of cards) for (const outer of cards) {
    if (inner === outer) continue
    const a = boxOf(inner), b = boxOf(outer), aw = a[2] - a[0], ah = a[3] - a[1], bw = b[2] - b[0], bh = b[3] - b[1]
    if (a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3] && aw * ah < bw * bh * 0.8 && aw >= bw * 0.3 && holdsText(a)) { nested.push(`${inner.id} in ${outer.id}`); break }
  }
  if (nested.length >= 1) out.push(`${label} card inside card (${nested.slice(0, 3).join('; ')}); flatten the inner card into plain text, a hairline divider, or a tinted row.`)

  const centred = texts.filter(e => e.rata === 'tengah' && (Number(e.ukuran) || 32) < 36 && layoutTeksServer(e).lines.length >= 4)
  if (centred.length) out.push(`${label} centred body paragraph (${centred.slice(0, 3).map(e => e.id).join(', ')}, ≥4 lines); left-align running text, centre only short headlines.`)

  const fonts = [...new Set(texts.map(e => String(e.font || '').trim()).filter(Boolean))]
  if (fonts.length > 3) out.push(`${label} uses ${fonts.length} font families (${fonts.join(', ')}); consolidate to 2–3.`)
  return out
}
