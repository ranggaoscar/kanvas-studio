import { layoutTeksServer } from './layout.js'
import { ensureInkContrast } from './dataviz.js'
import { landscape, printMark, printTheme, soundWaves } from './illustration.js'
import { ART_NAMES, ART_PALETTES, artPlate } from './art-series.js'

// A continuous folded ribbon of ellipses, stored as one recolorable vector.
function ribbon(w, h, reverse) {
  const paths = []
  for (let i = 0; i < 32; i++) {
    const t = i / 31
    const cx = w * (.21 + .58 * t), cy = h * (.5 + (reverse ? -1 : 1) * .13 * Math.cos(t * Math.PI))
    const a = .65 * Math.sin(2 * Math.PI * t)
    const u = [w * .195 * Math.cos(a), h * .34 * Math.sin(a)]
    const v = [-w * .12 * Math.sin(a), h * .34 * Math.cos(a)]
    const p = (x, y) => [Math.round(cx + x * u[0] + y * v[0]), Math.round(cy + x * u[1] + y * v[1])].join(' ')
    const k = .552285
    paths.push(['M', p(1,0), 'C', p(1,k), p(k,1), p(0,1), p(-k,1), p(-1,k), p(-1,0),
      p(-1,-k), p(-k,-1), p(0,-1), p(k,-1), p(1,-k), p(1,0), 'Z'].join(' '))
  }
  return paths.join(' ')
}

export function posterBoard(fmt, cfg, index, x, composition, [w, h]) {
  if (!['ig-feed', 'ig-story', 'a4', 'ig-square'].includes(fmt)) throw Error('Poster: ig-feed, ig-story, ig-square or a4.')
  const { headline, subhead, details, cta, imageSrc, logoSrc, palette, fonts } = cfg
  const theme = printTheme(headline + ' ' + subhead)
  const [night, sun, sky] = cfg.branded ? [palette.text, palette.accent, palette.bg] : theme.colors
  const paper = cfg.sampledAccent || sun
  const art = ART_PALETTES[composition]
  const bg = art && !cfg.branded ? art.bg : composition === 'print' ? paper : composition === 'landscape' ? night : palette.bg
  const printInk = ensureInkContrast(night, bg, 7)
  const ink = ensureInkContrast(art && !cfg.branded ? art.ink : composition === 'landscape' ? sky : composition === 'print' ? printInk : palette.text, bg)
  const accent = ensureInkContrast(palette.accent, bg, 2.2)
  const m = Math.round(w * .06), cw = w - 2 * m, edge = fmt === 'ig-story' ? 200 : m
  const bottom = h - edge, els = [], id = 'poster' + index
  function add(nama, tipe, props) {
    els.push({ id: id + '_' + els.length, nama, tipe, ...props })
  }
  function copy(name, teks, x, y, width, height, size, style = {}, singleLine = false) {
    if (!teks) return 0
    const el = { x, y, w: width, teks, warna: ink, font: fonts.body, tebal: 600, lh: 1.15, ...style }
    for (let uk = Math.round(size * w / 1080); uk >= Math.round(w * .021); uk -= 2) {
      el.ukuran = uk
      const box = layoutTeksServer({ ...el, w: width * .88 })
      if (box.h > height || box.lw > width * .9 || (singleLine && box.lines.length > 1)) continue
      add(name, 'teks', { ...el, slotHeight: height })
      return Math.ceil(box.h)
    }
    throw Object.assign(Error('Persingkat teks ' + name + ' agar poster tetap terbaca.'), { code: 'poster-fit' })
  }

  const tall = imageSrc && cfg.imageAspect > 0 && cfg.imageAspect < .92 && fmt !== 'ig-story'
  const gap = Math.round(w * .03)
  const logo = logoSrc ? Math.round(w * .072) : 0
  const artAccent = art && ensureInkContrast(cfg.sampledAccent || (cfg.branded ? palette.accent : art.accent), bg, 2.3)
  const board = nama => ({ id, nama: nama + ' · ' + fmt, x, y: 0, w, h, bg, elemen: els,
    meta: { poster: { fmt, composition, branded: cfg.branded, imageAspect: cfg.imageAspect,
      accent: artAccent || (composition === 'landscape' ? ensureInkContrast(paper, sky, 1.45) : composition === 'print' ? paper : accent),
      sampledAccent: cfg.sampledAccent, fonts, palette } } })

  if (art) {
    const colors = { ...art, bg, ink, accent: artAccent }
    const floral = composition === 'botani', grid = composition === 'bauhaus'
    const display = cfg.branded ? fonts.display : floral ? 'Georgia' : 'Arial'
    const small = { font: fonts.mono, tebal: 600, kapital: true, spasi: 2 }
    const footer = Math.round(w * .13)
    const end = bottom - (details || cta ? footer + gap : 0)
    if (logo) add('Logo', 'gambar', { x: m, y: edge, w: logo, h: logo, src: logoSrc, fit: 'contain' })
    const inset = logo ? logo + gap : 0
    const start = edge + Math.max(logo, copy('merek', cfg.eyebrow, m + inset, edge, cw - inset, w * .08, 25,
      { ...small, rata: floral ? 'tengah' : 'kiri' })) + (logo || cfg.eyebrow ? gap : 0)
    let plate
    if (floral) {
      const titleH = copy('judul', headline, m, start, cw, (end - start) * .34, 147,
        { font: display, tebal: 500, rata: 'tengah', lh: 1.04, spasi: -2 })
      const y = start + titleH + gap
      const info = subhead ? .12 * w : 0
      const size = Math.floor(Math.min(cw, end - y - info))
      plate = { x: (w - size) / 2, y, w: size, h: size }
      copy('subjudul', subhead, m, end - info + 10, cw, info - 10, 38,
        { font: display, miring: true, tebal: 400, rata: 'tengah' })
    } else if (grid) {
      const side = Math.round(cw * .315), size = cw - side - gap
      const topH = Math.min(size, Math.floor((end - start) * .62))
      plate = { x: w - m - size, y: start, w: size, h: topH }
      add('Tanda cetak', 'kotak', { x: m, y: start, w: side, h: 12, fill: colors.accent })
      copy('subjudul', subhead, m, start + gap, side, topH - gap, 38, { tebal: 700 })
      const y = start + topH + gap
      copy('judul', headline, m, y, cw, end - y, 192, { font: display, tebal: 900, lh: .99, spasi: -3 })
    } else {
      const infoH = subhead ? Math.round(w * .09) : 0
      const from = start + infoH, size = Math.floor(Math.min(cw, (end - from) * .71))
      copy('subjudul', subhead, m, start, cw, infoH, 31, { ...small, rata: 'kanan' })
      plate = { x: (w - size) / 2, y: from, w: size, h: size }
      copy('judul', headline, m, from + size + 6, cw, end - from - size - 6, 166,
        { font: display, kapital: true, miring: true, tebal: 900, spasi: -2, lh: .99 })
    }
    artPlate(add, plate, composition, colors, theme.seed, imageSrc)
    if (details || cta) {
      const y = bottom - footer
      const half = details && cta ? Math.floor(cw * .62) : cw
      add('Garis kaki', 'kotak', { x: m, y, w: cw, h: grid ? 8 : 3, fill: grid ? ink : colors.accent })
      copy('detail', details, m, y + gap, half, footer - gap, 30, { font: fonts.body, tebal: 500 })
      const bx = details ? m + half + gap : m
      copy('CTA', cta, bx, y + gap, w - m - bx, footer - gap, 31, { tebal: 800, rata: 'kanan' })
    }
    return board(ART_NAMES[composition])
  }

  if (composition === 'landscape') {
    const short = headline.length <= 14 && subhead.length + details.length < 65
    const height = Math.round(h * (fmt === 'ig-story' ? .48 : short ? .61 : .52))
    if (imageSrc) add('Foto utama', 'gambar', { x: 0, y: 0, w, h: height, src: imageSrc, fit: 'cover' })
    else landscape(add, w, height, theme, [night, ensureInkContrast(paper, sky, 1.45), sky])
    const left = m + (logo ? logo + gap : 0)
    if (logo) add('Logo', 'gambar', { x: m, y: height + gap, w: logo, h: logo, src: logoSrc, fit: 'contain' })
    const titleY = height + gap
    const titleH = copy('judul', headline, left, titleY, w - m - left, (bottom - titleY) * .56, 160,
      { font: cfg.branded ? fonts.display : 'Georgia', tebal: 700, lh: 1.05, spasi: -2 }, headline.length <= 14)
    const railY = Math.max(titleY + Math.max(titleH, logo) + gap, bottom - Math.round(w * .165))
    add('Horizon', 'kotak', { x: m, y: railY, w: cw, h: 4, fill: ensureInkContrast(paper, bg, 2.5) })
    const y = railY + gap, infoH = bottom - y, infoW = cta ? Math.floor(cw * .64) : cw
    const line = [cfg.eyebrow, subhead].filter(Boolean).join('  /  ')
    const used = copy('subjudul', line, m, y, infoW, details ? infoH * .52 : infoH, 38, { tebal: 700 })
    if (details) copy('detail', details, m, y + used + 10, infoW, infoH - used - 10, 28, { tebal: 400 })
    if (cta) copy('CTA', cta, m + infoW + gap, y, cw - infoW - gap, infoH, 33, { warna: ensureInkContrast(paper, bg), rata: 'kanan', tebal: 800 })
    return board(imageSrc ? 'Sinematik' : theme.music ? 'Kota' : 'Senja')
  }

  if (composition === 'print') {
    const mast = [cfg.eyebrow, subhead].filter(Boolean).join('  /  ')
    const left = m + (logo ? logo + gap : 0)
    if (logo) add('Logo', 'gambar', { x: m, y: edge, w: logo, h: logo, src: logoSrc, fit: 'contain' })
    const mastH = copy('subjudul', mast, left, edge, w - m - left, w * .10, 35,
      { kapital: true, font: fonts.mono, rata: 'tengah', spasi: 2 })
    const titleY = edge + Math.max(mastH, logo) + gap
    const titleH = copy('judul', headline, m, titleY, cw, (bottom - titleY) * .44, 226,
      { kapital: true, rata: 'tengah', font: cfg.branded ? fonts.display : 'Arial', tebal: 900, lh: .96, spasi: -3 })
    const footH = details || cta ? Math.round(w * .143) : 0
    const y = titleY + titleH + gap, artH = bottom - footH - y
    if (imageSrc) {
      add('Foto utuh', 'gambar', { x: m, y, w: cw, h: artH, src: imageSrc, fit: 'contain' })
    } else {
      const size = Math.min(cw, artH)
      printMark(add, { x: (w - size) / 2, y: y + (artH - size) / 2, w: size, h: size }, theme, ink, bg)
    }
    if (footH) {
      const footerY = bottom - footH + gap
      add('Batas cetak', 'kotak', { x: m, y: footerY, w: cw, h: 7, fill: ink })
      const infoW = cta && details ? Math.round(cw * .62) : cw
      copy('detail', details, m, footerY + 20, infoW, footH - gap - 20, 34, { tebal: 700 })
      const bx = details ? m + infoW + gap : m
      copy('CTA', cta, bx, footerY + 20, w - m - bx, footH - gap - 20, 34, { rata: details ? 'kanan' : 'tengah', tebal: 800 })
    }
    return board('Cetak')
  }

  const heroBottom = bottom - (cta || details || (!tall && subhead) ? Math.round(h * .145) + gap : 0)
  const titleW = tall ? Math.round(cw * .46) : cw
  if (logo) add('Logo', 'gambar', { x: m, y: edge, w: logo, h: logo, src: logoSrc, fit: 'contain' })
  const start = m + (logo ? logo + gap : 0)
  add('Signal', 'kotak', { x: start, y: edge, w: titleW + m - start, h: 8, fill: accent })
  const eyebrow = copy('merek', cfg.eyebrow, start, edge + 22, titleW + m - start, w * .08, 24, { kapital: true, spasi: 2, font: fonts.mono })
  const titleY = edge + Math.max(logo, eyebrow ? eyebrow + 22 : 8) + gap
  const titleH = copy('judul', headline, m, titleY, titleW, (heroBottom - titleY) * (tall ? .68 : .47), tall ? 112 : 163,
    { font: fonts.display, tebal: 800, lh: 1.02, spasi: -2 })
  const afterTitle = titleY + titleH + gap
  const rect = tall ? { x: m + titleW + gap, y: edge, w: cw - titleW - gap, h: heroBottom - edge }
    : { x: m, y: afterTitle, w: cw, h: heroBottom - afterTitle }
  if (imageSrc) {
    const ratio = cfg.imageAspect / (rect.w / rect.h)
    add('Foto', 'gambar', { ...rect, src: imageSrc, fit: ratio > 1.35 || (ratio > 0 && ratio < .74) ? 'contain' : 'cover' })
  }
  else if (theme.music) add('Frekuensi', 'path', { ...rect, vb: [1000, 500], d: soundWaves(theme.seed), fill: null, garis: { warna: accent, tebal: 4 } })
  else add('Lipatan', 'path', { ...rect, vb: [rect.w, rect.h], d: ribbon(rect.w, rect.h, cfg.direction === 'brutalism'),
    fill: null, garis: { warna: accent, tebal: Math.max(3, Math.round(w / 220)) } })

  if (tall) copy('subjudul', subhead, m, afterTitle, titleW, heroBottom - afterTitle, 38)
  const left = tall ? details : subhead || details
  const right = !tall && subhead ? details : ''
  const split = cta && (left || right)
  const infoW = split ? Math.floor(cw * .64) : cw
  const y = heroBottom + gap, infoH = bottom - y
  const used = copy(tall || !subhead ? 'detail' : 'subjudul', left, m, y, infoW, right ? infoH * .51 : infoH, 42, { tebal: 700 })
  if (right) copy('detail', right, m, y + used + 12, infoW, infoH - used - 12, 29, { font: fonts.mono, tebal: 500 })
  if (cta) {
    const bx = split ? m + infoW + gap : m
    add('Garis CTA', 'kotak', { x: bx, y, w: w - m - bx, h: 6, fill: accent })
    copy('CTA', cta, bx, y + 20, w - m - bx, infoH - 20, 36, { tebal: 800 })
  }
  return board('Editorial')
}
