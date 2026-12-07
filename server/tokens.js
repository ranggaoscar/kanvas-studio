// Design Tokens engine for Kanvas Studio Scene Graph v2 (single source: synced to desktop/plugin.js by scripts/build.js).
// Pure JS, zero imports & zero DOM so server (ops, layout, pptx, codegen, fast-qa, render) and browser share identical resolution.

export const DEFAULT_TOKENS = {
  colors: {
    bg: '#FFFFFF',
    surface: '#F4F5F8',
    ink: '#101634',
    body: '#3B425E',
    muted: '#6B7280',
    accent: '#FF4D3D',
    accentInk: '#FFFFFF',
    border: '#E2E6F0'
  },
  fonts: {
    display: 'Plus Jakarta Sans',
    body: 'Inter',
    mono: 'IBM Plex Mono'
  },
  radius: { sm: 6, md: 14, lg: 24, pill: 999 },
  spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
}

export const TOKEN_PRESETS = {
  'studio-light': {
    label: 'Studio Light',
    colors: { bg: '#FFFFFF', surface: '#F4F5F8', ink: '#101634', body: '#3B425E', muted: '#6B7280', accent: '#FF4D3D', accentInk: '#FFFFFF', border: '#E2E6F0' },
    fonts: { display: 'Plus Jakarta Sans', body: 'Inter', mono: 'IBM Plex Mono' },
    radius: { sm: 6, md: 14, lg: 24, pill: 999 },
    spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
  },
  'midnight-amber': {
    label: 'Midnight Amber',
    colors: { bg: '#0C1222', surface: '#162036', ink: '#F8FAFC', body: '#CBD5E1', muted: '#94A3B8', accent: '#F59E0B', accentInk: '#0F172A', border: '#273552' },
    fonts: { display: 'Playfair Display', body: 'Inter', mono: 'IBM Plex Mono' },
    radius: { sm: 4, md: 12, lg: 20, pill: 999 },
    spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
  },
  'forest-terracotta': {
    label: 'Forest Terracotta',
    colors: { bg: '#F6F3EC', surface: '#FFFFFF', ink: '#16362C', body: '#354E45', muted: '#637A72', accent: '#C85A32', accentInk: '#FFFFFF', border: '#DCD6C8' },
    fonts: { display: 'Instrument Serif', body: 'Plus Jakarta Sans', mono: 'IBM Plex Mono' },
    radius: { sm: 6, md: 14, lg: 22, pill: 999 },
    spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
  },
  'swiss-editorial': {
    label: 'Swiss Editorial',
    colors: { bg: '#F4F1EA', surface: '#EAE5DA', ink: '#111111', body: '#33312E', muted: '#66625B', accent: '#E03E2D', accentInk: '#FFFFFF', border: '#111111' },
    fonts: { display: 'Archivo', body: 'Inter', mono: 'IBM Plex Mono' },
    radius: { sm: 0, md: 4, lg: 8, pill: 999 },
    spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
  },
  'obsidian-lime': {
    label: 'Obsidian Lime',
    colors: { bg: '#0B0D10', surface: '#161A21', ink: '#F5F7FA', body: '#C4CBD6', muted: '#8590A2', accent: '#A3E635', accentInk: '#0B0D10', border: '#262C36' },
    fonts: { display: 'Space Grotesk', body: 'Inter', mono: 'IBM Plex Mono' },
    radius: { sm: 8, md: 16, lg: 26, pill: 999 },
    spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
  },
  'corporate-slate': {
    label: 'Corporate Slate',
    colors: { bg: '#F8FAFC', surface: '#FFFFFF', ink: '#0F172A', body: '#334155', muted: '#64748B', accent: '#2563EB', accentInk: '#FFFFFF', border: '#E2E8F0' },
    fonts: { display: 'Plus Jakarta Sans', body: 'Inter', mono: 'IBM Plex Mono' },
    radius: { sm: 6, md: 12, lg: 18, pill: 999 },
    spacing: { xs: 8, sm: 16, md: 24, lg: 40 }
  }
}

const TOKEN_REF_RE = /^\$(colors?|fonts?|radius|spac(?:e|ing))\.([A-Za-z0-9_-]{1,40})$/
const TOKEN_GROUP_MAP = {
  color: 'colors', colors: 'colors',
  font: 'fonts', fonts: 'fonts',
  radius: 'radius',
  space: 'spacing', spacing: 'spacing'
}

export function isTokenRef(v) {
  return typeof v === 'string' && TOKEN_REF_RE.test(v.trim())
}

export function parseTokenRef(v) {
  if (typeof v !== 'string') return null
  const m = TOKEN_REF_RE.exec(v.trim())
  if (!m) return null
  return { group: TOKEN_GROUP_MAP[m[1]], key: m[2] }
}

function normHexToken(c) {
  if (typeof c !== 'string') return null
  const s = c.trim()
  if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + [...s.slice(1)].map(ch => ch + ch).join('').toUpperCase()
  if (/^#[0-9a-f]{6}$/i.test(s) || /^#[0-9a-f]{8}$/i.test(s)) return s.toUpperCase()
  return null
}

function cleanFontToken(f) {
  const s = String(f || '').replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 64)
  return s || null
}

export function mergeTokens(base = null, override = null) {
  const out = {
    colors: { ...DEFAULT_TOKENS.colors },
    fonts: { ...DEFAULT_TOKENS.fonts },
    radius: { ...DEFAULT_TOKENS.radius },
    spacing: { ...DEFAULT_TOKENS.spacing }
  }
  for (const src of [base, override]) {
    if (!src || typeof src !== 'object') continue
    if (src.colors && typeof src.colors === 'object') {
      for (const [k, v] of Object.entries(src.colors)) {
        const hx = normHexToken(v)
        if (hx && /^[A-Za-z0-9_-]{1,40}$/.test(k)) out.colors[k] = hx
      }
    }
    if (src.fonts && typeof src.fonts === 'object') {
      for (const [k, v] of Object.entries(src.fonts)) {
        const fn = cleanFontToken(v)
        if (fn && /^[A-Za-z0-9_-]{1,40}$/.test(k)) out.fonts[k] = fn
      }
    }
    for (const grp of ['radius', 'spacing']) {
      if (src[grp] && typeof src[grp] === 'object') {
        for (const [k, v] of Object.entries(src[grp])) {
          const n = Number(v)
          if (Number.isFinite(n) && n >= 0 && n <= 999 && /^[A-Za-z0-9_-]{1,40}$/.test(k)) out[grp][k] = Math.round(n * 100) / 100
        }
      }
    }
  }
  return out
}
export function resolveTokenValue(val, tokens, fallback = undefined) {
  if (!isTokenRef(val)) return val
  const parsed = parseTokenRef(val)
  if (!parsed) return fallback !== undefined ? fallback : val
  const t = tokens || DEFAULT_TOKENS
  const v = t[parsed.group]?.[parsed.key] ?? DEFAULT_TOKENS[parsed.group]?.[parsed.key]
  return v !== undefined ? v : (fallback !== undefined ? fallback : val)
}

export function resolveFillTokens(fill, tokens) {
  if (!fill) return fill
  if (typeof fill === 'string') return resolveTokenValue(fill, tokens, fill)
  if (typeof fill === 'object' && Array.isArray(fill.warna)) {
    return { ...fill, warna: fill.warna.map(c => resolveTokenValue(c, tokens, c)) }
  }
  return fill
}

export function resolvePaddingTokens(padding, tokens) {
  if (Array.isArray(padding)) return padding.map(v => Number(resolveTokenValue(v, tokens, 0)) || 0)
  if (isTokenRef(padding)) return Number(resolveTokenValue(padding, tokens, 0)) || 0
  return padding
}

export function resolveElementTokens(el, tokens) {
  if (!el || typeof el !== 'object') return el
  const t = tokens || DEFAULT_TOKENS
  let out = null
  const set = (k, v) => { if (!out) out = { ...el }; out[k] = v }
  if (el.fill !== undefined) {
    const f = resolveFillTokens(el.fill, t)
    if (f !== el.fill) set('fill', f)
  }
  if (isTokenRef(el.warna)) set('warna', resolveTokenValue(el.warna, t, '#101634'))
  if (isTokenRef(el.font)) set('font', resolveTokenValue(el.font, t, 'Plus Jakarta Sans'))
  if (isTokenRef(el.radius)) set('radius', Number(resolveTokenValue(el.radius, t, 0)) || 0)
  if (isTokenRef(el.accent)) set('accent', resolveTokenValue(el.accent, t, t.colors.accent))
  if (el.garis && typeof el.garis === 'object' && isTokenRef(el.garis.warna)) {
    set('garis', { ...el.garis, warna: resolveTokenValue(el.garis.warna, t, '#101634') })
  }
  if (el.tata && typeof el.tata === 'object') {
    const jRef = isTokenRef(el.tata.jarak)
    const pRef = isTokenRef(el.tata.padding) || (Array.isArray(el.tata.padding) && el.tata.padding.some(isTokenRef))
    if (jRef || pRef) {
      set('tata', {
        ...el.tata,
        ...(jRef ? { jarak: Number(resolveTokenValue(el.tata.jarak, t, 0)) || 0 } : {}),
        ...(pRef ? { padding: resolvePaddingTokens(el.tata.padding, t) } : {})
      })
    }
  }
  return out || el
}

export function resolveDocTokens(doc) {
  if (!doc || typeof doc !== 'object') return doc
  const cloned = JSON.parse(JSON.stringify(doc))
  const docTokens = mergeTokens(cloned.tokens)
  for (const ab of cloned.artboards || []) {
    const t = ab.tokens ? mergeTokens(docTokens, ab.tokens) : docTokens
    if (ab.bg !== undefined) ab.bg = resolveFillTokens(ab.bg, t)
    if (Array.isArray(ab.elemen)) {
      ab.elemen = ab.elemen.map(el => resolveElementTokens(el, t))
    }
  }
  return cloned
}

function tokenLum(hex) {
  const h = normHexToken(hex)
  if (!h) return null
  const rgb = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
  const ch = v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])
}

function tokenSat(hex) {
  const h = normHexToken(hex)
  if (!h) return 0
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
  if (mx === mn) return 0
  const l = (mx + mn) / 2
  return l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn)
}

/** Deterministically infer initial Design Tokens from an existing v1/v2 document. */
export function extractTokensFromDoc(doc) {
  if (doc?.tokens && typeof doc.tokens === 'object') return mergeTokens(doc.tokens)
  const bgCounts = new Map(), surfCounts = new Map(), inkCounts = new Map(), accentCounts = new Map()
  const displayFonts = new Map(), bodyFonts = new Map(), radii = []
  const bump = (m, k, w = 1) => { if (k) m.set(k, (m.get(k) || 0) + w) }
  const topOf = (m, fb) => {
    let best = fb, bestW = -1
    for (const [k, w] of m) if (w > bestW) { best = k; bestW = w }
    return best
  }
  for (const ab of doc?.artboards || []) {
    const abBg = normHexToken(typeof ab.bg === 'string' ? ab.bg : ab.bg?.warna?.[0])
    if (abBg) bump(bgCounts, abBg, 10)
    const abArea = Math.max(1, (ab.w || 1920) * (ab.h || 1080))
    for (const el of ab.elemen || []) {
      if (el.sembunyi) continue
      if (el.tipe === 'teks') {
        const col = normHexToken(el.warna)
        const sz = Number(el.ukuran) || 24
        if (col) {
          if (tokenSat(col) >= 0.38 && sz <= 28) bump(accentCounts, col, 3)
          else bump(inkCounts, col, sz >= 32 ? 4 : 2)
        }
        const f = cleanFontToken(el.font)
        if (f) {
          if (sz >= 34 || (sz >= 26 && (Number(el.tebal) || 400) >= 700)) bump(displayFonts, f, 2)
          else bump(bodyFonts, f, 1)
        }
      } else {
        const fHex = normHexToken(typeof el.fill === 'string' ? el.fill : el.fill?.warna?.[0])
        const area = Math.max(1, (el.w || 100) * (el.h || 100))
        if (fHex && fHex !== abBg) {
          if (tokenSat(fHex) >= 0.35 && area < abArea * 0.45) bump(accentCounts, fHex, 4)
          else if (area >= abArea * 0.04 && area < abArea * 0.75) bump(surfCounts, fHex, 3)
        }
        const r = Number(el.radius)
        if (Number.isFinite(r) && r > 0 && r < 200) radii.push(r)
      }
    }
  }
  const bg = topOf(bgCounts, DEFAULT_TOKENS.colors.bg)
  const dark = (tokenLum(bg) ?? 1) < 0.25
  const surface = topOf(surfCounts, dark ? '#1E293B' : '#F4F5F8')
  const ink = topOf(inkCounts, dark ? '#F8FAFC' : '#101634')
  const accent = topOf(accentCounts, DEFAULT_TOKENS.colors.accent)
  const accentInk = (tokenLum(accent) ?? 0.5) > 0.45 ? '#0F172A' : '#FFFFFF'
  radii.sort((a, b) => a - b)
  const mdR = radii.length ? radii[Math.floor(radii.length / 2)] : DEFAULT_TOKENS.radius.md
  const display = topOf(displayFonts, topOf(bodyFonts, DEFAULT_TOKENS.fonts.display))
  const body = topOf(bodyFonts, display)
  return mergeTokens({
    colors: {
      bg, surface, ink,
      body: dark ? '#CBD5E1' : '#3B425E',
      muted: dark ? '#94A3B8' : '#6B7280',
      accent, accentInk,
      border: dark ? '#334155' : '#E2E6F0'
    },
    fonts: { display, body, mono: DEFAULT_TOKENS.fonts.mono },
    radius: { sm: Math.max(0, Math.round(mdR * 0.45)), md: Math.round(mdR), lg: Math.round(mdR * 1.6), pill: 999 },
    spacing: { ...DEFAULT_TOKENS.spacing }
  })
}

/**
 * Bind matching literal properties in a document to $token references (non-destructive:
 * only binds properties that match the extracted/current token values so manual overrides stay intact).
 */
export function bindDocLiteralsToTokens(doc, tokens = null) {
  const t = mergeTokens(tokens || doc.tokens || extractTokensFromDoc(doc))
  doc.tokens = t
  const colorToRef = new Map()
  for (const key of ['bg', 'surface', 'accent', 'ink', 'body', 'muted', 'border', 'accentInk']) {
    const hx = normHexToken(t.colors[key])
    if (hx && !colorToRef.has(hx)) colorToRef.set(hx, `$color.${key}`)
  }
  const fontDisp = cleanFontToken(t.fonts.display)?.toLowerCase()
  const fontBody = cleanFontToken(t.fonts.body)?.toLowerCase()
  const fontMono = cleanFontToken(t.fonts.mono)?.toLowerCase()
  let bound = 0
  for (const ab of doc.artboards || []) {
    const abHex = normHexToken(ab.bg)
    if (abHex && abHex === normHexToken(t.colors.bg)) { ab.bg = '$color.bg'; bound++ }
    for (const el of ab.elemen || []) {
      if (el.tipe === 'teks') {
        const wHex = normHexToken(el.warna)
        if (wHex && colorToRef.has(wHex)) { el.warna = colorToRef.get(wHex); bound++ }
        const fn = cleanFontToken(el.font)?.toLowerCase()
        if (fn) {
          const isDisplay = (Number(el.ukuran) || 24) >= 34 || ((Number(el.ukuran) || 24) >= 26 && (Number(el.tebal) || 400) >= 700)
          if (fn === fontMono && /mono|code|courier/i.test(fn)) { el.font = '$font.mono'; bound++ }
          else if (isDisplay && fn === fontDisp) { el.font = '$font.display'; bound++ }
          else if (!isDisplay && fn === fontBody) { el.font = '$font.body'; bound++ }
        }
      } else {
        const fHex = normHexToken(el.fill)
        if (fHex && colorToRef.has(fHex)) { el.fill = colorToRef.get(fHex); bound++ }
        if (el.garis?.warna) {
          const gHex = normHexToken(el.garis.warna)
          if (gHex && colorToRef.has(gHex)) { el.garis = { ...el.garis, warna: colorToRef.get(gHex) }; bound++ }
        }
        if (typeof el.radius === 'number' && el.radius > 0 && el.radius < 200) {
          if (Math.abs(el.radius - t.radius.md) <= 3) { el.radius = '$radius.md'; bound++ }
          else if (Math.abs(el.radius - t.radius.sm) <= 2) { el.radius = '$radius.sm'; bound++ }
          else if (Math.abs(el.radius - t.radius.lg) <= 4) { el.radius = '$radius.lg'; bound++ }
        }
      }
    }
  }
  return bound
}

/** Update document or artboard tokens safely; supports named preset or partial set object. */
export function applyTokenUpdates(doc, { preset = null, set = null, scope = 'document', artboard = null, bind = false } = {}) {
  if (!doc || typeof doc !== 'object') throw new Error('Invalid document')
  if (bind && !doc.tokens) bindDocLiteralsToTokens(doc)
  const presetObj = preset && TOKEN_PRESETS[preset] ? TOKEN_PRESETS[preset] : null
  if (preset && !presetObj) throw new Error(`Unknown token preset "${preset}". Options: ${Object.keys(TOKEN_PRESETS).join(', ')}`)
  const patch = presetObj ? mergeTokens(presetObj, set || {}) : set
  if (!patch || typeof patch !== 'object') throw new Error('Provide "set" or "preset" for token update')
  if (scope === 'artboard') {
    const ab = (doc.artboards || []).find(a => a.id === artboard)
    if (!ab) throw new Error(`Artboard "${artboard}" does not exist`)
    const cur = ab.tokens || {}
    ab.tokens = {
      ...(cur.colors || patch.colors ? { colors: { ...(cur.colors || {}), ...(cleanPartialGroup('colors', patch.colors)) } } : {}),
      ...(cur.fonts || patch.fonts ? { fonts: { ...(cur.fonts || {}), ...(cleanPartialGroup('fonts', patch.fonts)) } } : {}),
      ...(cur.radius || patch.radius ? { radius: { ...(cur.radius || {}), ...(cleanPartialGroup('radius', patch.radius)) } } : {}),
      ...(cur.spacing || patch.spacing ? { spacing: { ...(cur.spacing || {}), ...(cleanPartialGroup('spacing', patch.spacing)) } } : {})
    }
    return ab.tokens
  }
  const base = doc.tokens ? mergeTokens(doc.tokens) : extractTokensFromDoc(doc)
  doc.tokens = mergeTokens(base, patch)
  if (!doc.versi || doc.versi < 2) doc.versi = 2
  return doc.tokens
}

function cleanPartialGroup(group, obj) {
  if (!obj || typeof obj !== 'object') return {}
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(k)) continue
    if (group === 'colors') {
      const hx = normHexToken(v)
      if (hx) out[k] = hx
    } else if (group === 'fonts') {
      const fn = cleanFontToken(v)
      if (fn) out[k] = fn
    } else {
      const n = Number(v)
      if (Number.isFinite(n) && n >= 0 && n <= 999) out[k] = Math.round(n * 100) / 100
    }
  }
  return out
}

export const DECK_VIBE_META = {
  'midnight-amber': {
    dark: '#0F172A', darkShadow: '#070B16', darkSurface: '#18223A', light: '#F8F5EE',
    accent: '#F59E0B', display: 'Playfair Display', body: 'Inter', mono: 'IBM Plex Mono', radius: 12
  },
  'forest-terracotta': {
    dark: '#16362C', darkShadow: '#081C16', darkSurface: '#1E4639', light: '#F6F3EC',
    accent: '#C85A32', display: 'Instrument Serif', body: 'Plus Jakarta Sans', mono: 'IBM Plex Mono', radius: 14
  },
  'swiss-editorial': {
    dark: '#111634', darkShadow: '#080A16', darkSurface: '#1B224A', light: '#F5F2EB',
    accent: '#D93829', display: 'Archivo', body: 'Inter', mono: 'IBM Plex Mono', radius: 4
  },
  'obsidian-lime': {
    dark: '#0B0D14', darkShadow: '#161B26', darkSurface: '#161B26', light: '#EFF2E9',
    accent: '#C6F432', display: 'Space Grotesk', body: 'Inter', mono: 'IBM Plex Mono', radius: 14
  },
  'corporate-slate': {
    dark: '#0F2942', darkShadow: '#071725', darkSurface: '#173A5C', light: '#FAF9F6',
    accent: '#0D8A88', display: 'Plus Jakarta Sans', body: 'Inter', mono: 'IBM Plex Mono', radius: 12
  },
  'studio-light': {
    dark: '#101634', darkShadow: '#080C20', darkSurface: '#1A224D', light: '#FFFFFF',
    accent: '#FF4D3D', display: 'Plus Jakarta Sans', body: 'Inter', mono: 'IBM Plex Mono', radius: 14
  }
}

function hexRgbTok(c) {
  const h = normHexToken(c)
  if (!h) return null
  return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
}
function lumTok(hex) {
  const rgb = hexRgbTok(hex)
  if (!rgb) return 0.5
  const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])
}
function contrastTok(a, b) {
  const la = lumTok(a), lb = lumTok(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
function tintTok(a, b, amt) {
  const ra = hexRgbTok(a) || [255, 255, 255], rb = hexRgbTok(b) || [16, 22, 52]
  return '#' + ra.map((v, i) => Math.round(v + (rb[i] - v) * amt).toString(16).padStart(2, '0')).join('').toUpperCase()
}
function readableInkTok(fg, bg, fallbackDark, fallbackLight) {
  if (contrastTok(fg, bg) >= 4.5) return fg
  return contrastTok(fallbackDark, bg) >= contrastTok(fallbackLight, bg) ? fallbackDark : fallbackLight
}
function isAccentLikeHex(hex) {
  const rgb = hexRgbTok(hex)
  if (!rgb) return false
  const mx = Math.max(...rgb), mn = Math.min(...rgb)
  return (mx - mn) >= 58 && mx >= 110
}

/**
 * 1-Click Vibe Reskinner (0 credits): cleanly restyles BOTH Scene Graph v2 token-bound documents
 * and dual-polarity multi-slide presentation decks (keeping dark cinematic covers/closings dark
 * while restyling light content slides, cards, charts, borders, accents, and fonts).
 */
export function restyleDeckTheme(doc, presetId) {
  if (!doc || typeof doc !== 'object') throw new Error('Invalid document')
  const presetObj = TOKEN_PRESETS[presetId]
  const meta = DECK_VIBE_META[presetId]
  if (!presetObj || !meta) throw new Error(`Unknown vibe preset "${presetId}". Options: ${Object.keys(TOKEN_PRESETS).join(', ')}`)

  // Detect whether document already uses explicit $token refs
  let tokenRefs = 0
  for (const ab of doc.artboards || []) {
    if (isTokenRef(ab.bg)) tokenRefs++
    for (const el of ab.elemen || []) {
      if (isTokenRef(el.fill) || isTokenRef(el.warna) || isTokenRef(el.font) || isTokenRef(el.radius)) tokenRefs++
    }
  }

  const prevTema = doc.tema || null
  const prevAccent = normHexToken(doc.tokens?.colors?.accent)
  const matchesAccent = hx => Boolean(hx) && (isAccentLikeHex(hx) || (prevAccent && hx === prevAccent))
  // Always update doc.tokens (and doc.tema if present)
  doc.tokens = mergeTokens(presetObj)
  if (prevTema || (doc.artboards?.length > 1 && tokenRefs === 0)) doc.tema = presetId

  // If document is primarily token-bound, tokens alone handle live styling non-destructively!
  if (tokenRefs >= 2 && !prevTema) {
    if (!doc.versi || doc.versi < 2) doc.versi = 2
    return doc.tokens
  }

  // Dual-polarity deck restyle for literal-styled slides (e.g. kanvas_presentation decks)
  const oldMeta = prevTema && DECK_VIBE_META[prevTema] ? DECK_VIBE_META[prevTema] : null
  const lightSurface = tintTok(meta.light, meta.dark, 0.055)
  const lightMuted = tintTok(meta.dark, meta.light, 0.28)
  const lightRule = tintTok(meta.light, meta.dark, 0.2)
  const darkMuted = tintTok(meta.light, meta.dark, 0.28)
  const darkRule = tintTok(meta.dark, meta.light, 0.22)

  for (const ab of doc.artboards || []) {
    if (ab.meta?.role === 'before') continue
    if (isTokenRef(ab.bg)) continue
    const abBgHex = typeof ab.bg === 'string' ? ab.bg : (Array.isArray(ab.bg?.warna) ? ab.bg.warna[ab.bg.warna.length - 1] : '#FFFFFF')
    const isDarkSlide = lumTok(abBgHex) < 0.28
    const slideBg = isDarkSlide ? meta.dark : meta.light
    const slideInk = isDarkSlide ? meta.light : meta.dark
    const slideMuted = isDarkSlide ? darkMuted : lightMuted
    const slideSurface = isDarkSlide ? meta.darkSurface : lightSurface
    const slideRule = isDarkSlide ? darkRule : lightRule

    ab.bg = isDarkSlide && typeof ab.bg === 'object' && Array.isArray(ab.bg?.warna)
      ? { warna: [meta.darkShadow, meta.dark], sudut: ab.bg.sudut ?? 128 }
      : slideBg
    if (ab.vizTheme) {
      ab.vizTheme = { ...ab.vizTheme, bg: slideBg, text: slideInk, accent: meta.accent, surface: slideSurface, muted: slideMuted, rule: slideRule, displayFont: meta.display, bodyFont: meta.body, monoFont: meta.mono }
    }

    const byId = new Map((ab.elemen || []).map(e => [e.id, e]))
    // Pass 1: restyle all containers, shapes, borders, and charts first so parent fills are final
    for (const el of ab.elemen || []) {
      if (el.kunci) continue
      if (el.tipe === 'chart') {
        if (!isTokenRef(el.accent)) el.accent = meta.accent
        if (el.chart && typeof el.chart === 'object' && !isTokenRef(el.chart.accent)) el.chart.accent = meta.accent
      } else if (el.tipe === 'kotak' || el.tipe === 'elips' || el.tipe === 'grup' || el.tipe === 'path') {
        if (typeof el.fill === 'string' && !isTokenRef(el.fill)) {
          const fh = normHexToken(el.fill)
          if (fh) {
            if (matchesAccent(fh)) el.fill = meta.accent
            else if (fh === '#FFFFFF') el.fill = isDarkSlide ? meta.darkSurface : '#FFFFFF'
            else if (lumTok(fh) < 0.25) el.fill = isDarkSlide ? meta.darkSurface : meta.dark
            else el.fill = slideSurface
          }
        }
        if (el.garis && typeof el.garis.warna === 'string' && !isTokenRef(el.garis.warna)) {
          const gh = normHexToken(el.garis.warna)
          el.garis = { ...el.garis, warna: gh && matchesAccent(gh) ? meta.accent : slideRule }
        }
      }
    }
    // Pass 2: restyle all text elements against their final local background with guaranteed WCAG AA contrast
    const localBgFor = el => {
      for (let p = el.induk ? byId.get(el.induk) : null; p; p = p.induk ? byId.get(p.induk) : null) {
        if (typeof p.fill === 'string' && !isTokenRef(p.fill)) return p.fill
      }
      return slideBg
    }
    for (const el of ab.elemen || []) {
      if (el.kunci || el.tipe !== 'teks') continue
      const isMono = /mono|consolas|courier/i.test(String(el.font || ''))
      const isDisplay = (el.ukuran || 24) >= 34 || (oldMeta && el.font === oldMeta.display)
      if (!isTokenRef(el.font)) el.font = isMono ? meta.mono : (isDisplay ? meta.display : meta.body)
      if (!isTokenRef(el.warna)) {
        const localBg = localBgFor(el)
        const oldHex = normHexToken(el.warna)
        const bgIsLight = lumTok(localBg) > 0.36
        let nextColor = bgIsLight ? meta.dark : meta.light
        if (oldHex && matchesAccent(oldHex)) {
          nextColor = contrastTok(meta.accent, localBg) >= 4.5 ? meta.accent : readableInkTok(slideInk, localBg, meta.dark, '#FFFFFF')
        } else if (oldHex && bgIsLight) {
          const cand = lumTok(oldHex) > 0.25 ? lightMuted : meta.dark
          nextColor = readableInkTok(cand, localBg, meta.dark, '#FFFFFF')
        } else if (oldHex) {
          const cand = lumTok(oldHex) < 0.72 ? darkMuted : meta.light
          nextColor = readableInkTok(cand, localBg, meta.dark, '#FFFFFF')
        }
        el.warna = readableInkTok(nextColor, localBg, meta.dark, '#FFFFFF')
      }
    }
  }
  return doc.tokens
}
